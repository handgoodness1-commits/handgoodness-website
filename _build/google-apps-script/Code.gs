/**
 * Hand of Goodness — forms backend (Google Apps Script)
 * ------------------------------------------------------
 * Replaces the old dashboard + API. The website sends its forms here:
 *   • donations          → sheet "التبرعات"        + email with the receipt attached
 *   • volunteer requests → sheet "طلبات التطوع"    + email
 *   • reviews            → sheet "الآراء"          + email (published only when ticked)
 *   • newsletter         → sheet "النشرة البريدية"
 * Receipts are saved privately in Google Drive. Nothing is public except the
 * reviews you tick as "منشور" (published).
 *
 * Setup: see README.md in this folder.
 */

// ===== Settings =====
var NOTIFY_EMAIL = "handgoodness1@gmail.com";
var DRIVE_FOLDER = "Hand of Goodness — الإيصالات وصور الآراء";
var MAX_RECEIPT_MB = 10;
var MAX_PHOTO_MB = 3;

var SHEETS = {
  donation: {
    name: "التبرعات",
    headers: ["التاريخ", "الاسم الكامل", "البريد الإلكتروني", "واتساب", "البلد", "الحملة", "زكاة", "المبلغ (USD)", "طريقة الدفع", "الإيصال", "الحالة", "ملاحظات"],
    status: { col: 11, values: ["معلّق", "مقبول", "مرفوض"] }
  },
  volunteer: {
    name: "طلبات التطوع",
    headers: ["التاريخ", "الاسم الكامل", "البريد الإلكتروني", "الهاتف / واتساب", "البلد", "العنوان", "نبذة", "لماذا يريد الانضمام", "كيف يمكنه المساعدة", "الحالة", "ملاحظات"],
    status: { col: 10, values: ["جديد", "تم التواصل", "مقبول", "غير مناسب"] }
  },
  review: {
    name: "الآراء",
    headers: ["التاريخ", "الاسم", "البلد", "رمز البلد", "البريد (خاص)", "الرأي", "الصورة", "منشور ✓"],
    publishCol: 8
  },
  newsletter: {
    name: "النشرة البريدية",
    headers: ["التاريخ", "البريد الإلكتروني", "الاسم", "اللغة"]
  }
};

// ===== Entry points =====

/** Website → form submissions (POST, JSON body sent as text/plain). */
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (data.website) return json_({ ok: true }); // honeypot: bots fill the hidden field
    var type = String(data.type || "");
    if (!SHEETS[type]) return json_({ ok: false, error: "unknown form" });

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (type === "donation") handleDonation_(data);
      else if (type === "volunteer") handleVolunteer_(data);
      else if (type === "review") handleReview_(data);
      else if (type === "newsletter") handleNewsletter_(data);
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/** Website → published reviews (GET ?action=reviews). Returns public fields only. */
function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action !== "reviews") return json_({ ok: true, service: "Hand of Goodness forms" });
  var cfg = SHEETS.review, sh = sheet_("review");
  var rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, cfg.headers.length).getValues() : [];
  var out = [];
  for (var i = rows.length - 1; i >= 0; i--) {          // newest first
    var r = rows[i];
    if (r[cfg.publishCol - 1] !== true) continue;
    out.push({ name: r[1], country: r[2], countryCode: r[3], content: r[5], image: publicImage_(r[6]) });
    if (out.length >= 50) break;
  }
  return json_({ ok: true, reviews: out });
}

/** Run once from the editor: creates the sheets, the Drive folder and asks for permissions. */
function setup() {
  Object.keys(SHEETS).forEach(function (k) { sheet_(k); });
  folder_();
  var first = SpreadsheetApp.getActive().getSheetByName("Sheet1") || SpreadsheetApp.getActive().getSheetByName("الورقة1");
  if (first && first.getLastRow() === 0 && SpreadsheetApp.getActive().getSheets().length > 1) SpreadsheetApp.getActive().deleteSheet(first);
  MailApp.getRemainingDailyQuota(); // triggers the email permission prompt
}

// ===== Handlers =====

function handleDonation_(d) {
  req_(d.full_name, "full_name"); req_(d.email, "email"); req_(d.amount, "amount"); req_(d.payment_method, "payment_method");
  var receipt = d.receipt ? saveFile_(d.receipt, MAX_RECEIPT_MB, ["image/png", "image/jpeg", "image/webp", "application/pdf"], "receipt", false) : null;
  var campaign = d.is_zakat ? "زكاة" : (d.campaign || "—");
  append_("donation", [
    new Date(), d.full_name, d.email, d.phone, d.country, campaign, d.is_zakat ? "نعم" : "لا",
    Number(d.amount) || d.amount, d.payment_method, receipt ? receipt.url : "", "معلّق", ""
  ]);
  mail_("تبرع جديد: $" + d.amount + " — " + d.full_name, [
    ["الاسم", d.full_name], ["البريد", d.email], ["واتساب", d.phone], ["البلد", d.country],
    ["الحملة", campaign], ["المبلغ", "$" + d.amount + " USD"], ["طريقة الدفع", d.payment_method],
    ["الإيصال", receipt ? '<a href="' + receipt.url + '">فتح على Drive</a> (مرفق أيضًا)' : "—"]
  ], d.email, receipt ? [receipt.blob] : []);
}

function handleVolunteer_(d) {
  req_(d.full_name, "full_name"); req_(d.email, "email"); req_(d.phone, "phone");
  append_("volunteer", [new Date(), d.full_name, d.email, d.phone, d.country, d.address, d.about, d.why_join, d.how_help, "جديد", ""]);
  mail_("طلب تطوع جديد — " + d.full_name, [
    ["الاسم", d.full_name], ["البريد", d.email], ["الهاتف", d.phone], ["البلد", d.country], ["العنوان", d.address],
    ["نبذة", d.about], ["لماذا يريد الانضمام", d.why_join], ["كيف يمكنه المساعدة", d.how_help]
  ], d.email, []);
}

function handleReview_(d) {
  req_(d.full_name, "full_name"); req_(d.content, "content");
  // review photos may appear on the website once published, so they are viewable by link
  var photo = d.image ? saveFile_(d.image, MAX_PHOTO_MB, ["image/png", "image/jpeg", "image/webp"], "review", true) : null;
  append_("review", [new Date(), d.full_name, d.country, d.country_code, d.email, d.content, photo ? photo.url : "", false]);
  mail_("رأي جديد بانتظار الموافقة — " + d.full_name, [
    ["الاسم", d.full_name], ["البلد", d.country], ["البريد", d.email], ["الرأي", d.content],
    ["للنشر على الموقع", 'افتح ورقة "الآراء" وضع علامة ✓ في عمود "منشور ✓"']
  ], d.email, []);
}

function handleNewsletter_(d) {
  req_(d.email, "email");
  var sh = sheet_("newsletter"), email = String(d.email).trim().toLowerCase();
  var existing = sh.getLastRow() > 1 ? sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues() : [];
  for (var i = 0; i < existing.length; i++) if (String(existing[i][0]).toLowerCase() === email) return;
  append_("newsletter", [new Date(), email, d.name, d.locale]);
}

// ===== Helpers =====

function sheet_(type) {
  var cfg = SHEETS[type], ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(cfg.name);
  if (sh) return sh;
  sh = ss.insertSheet(cfg.name);
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, cfg.headers.length).setValues([cfg.headers])
    .setFontWeight("bold").setBackground("#f4e400").setFontColor("#121212");
  sh.setFrozenRows(1);
  sh.getRange("A:A").setNumberFormat("yyyy-mm-dd hh:mm");
  if (cfg.status) {
    var rule = SpreadsheetApp.newDataValidation().requireValueInList(cfg.status.values, true).build();
    sh.getRange(2, cfg.status.col, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  }
  if (cfg.publishCol) sh.getRange(2, cfg.publishCol, sh.getMaxRows() - 1, 1).insertCheckboxes();
  return sh;
}

function append_(type, values) {
  var sh = sheet_(type);
  var safe = values.map(function (v) {
    if (v === null || v === undefined) return "";
    if (typeof v === "string") {
      v = v.slice(0, 5000);
      if (/^[=+\-@]/.test(v)) v = "'" + v; // prevent formula injection
    }
    return v;
  });
  sh.appendRow(safe);
  var cfg = SHEETS[type];
  if (cfg.publishCol) sh.getRange(sh.getLastRow(), cfg.publishCol).insertCheckboxes().setValue(false);
}

function folder_() {
  var it = DriveApp.getFoldersByName(DRIVE_FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(DRIVE_FOLDER);
}

function saveFile_(f, maxMb, allowed, prefix, viewableByLink) {
  if (!f || !f.data) return null;
  var type = String(f.type || "").toLowerCase();
  if (allowed.indexOf(type) === -1) throw new Error("file type not allowed");
  var bytes = Utilities.base64Decode(f.data);
  if (bytes.length > maxMb * 1024 * 1024) throw new Error("file too large");
  var ext = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "application/pdf": ".pdf" }[type];
  var name = prefix + "-" + Utilities.formatDate(new Date(), "GMT", "yyyyMMdd-HHmmss") + ext;
  var blob = Utilities.newBlob(bytes, type, name);
  var file = folder_().createFile(blob);
  if (viewableByLink) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { url: file.getUrl(), id: file.getId(), blob: blob };
}

function publicImage_(url) {
  var m = String(url || "").match(/\/d\/([\w-]+)/);
  return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w300" : null;
}

function mail_(subject, rows, replyTo, attachments) {
  var html = '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:14px;line-height:1.7">' +
    '<h2 style="margin:0 0 12px;background:#f4e400;color:#121212;padding:10px 14px;border-radius:8px">' + esc_(subject) + "</h2>" +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(function (r) {
      var v = r[0] === "الإيصال" || r[0] === "للنشر على الموقع" ? (r[1] || "—") : esc_(r[1] || "—").replace(/\n/g, "<br>");
      return '<tr><td style="color:#64635b;vertical-align:top;white-space:nowrap"><b>' + esc_(r[0]) + "</b></td><td>" + v + "</td></tr>";
    }).join("") +
    '</table><p style="color:#64635b;font-size:12px;margin-top:16px">تم الحفظ تلقائيًا في Google Sheet: ' +
    '<a href="' + SpreadsheetApp.getActive().getUrl() + '">فتح الجدول</a></p></div>';
  var opts = { to: NOTIFY_EMAIL, subject: subject, htmlBody: html, name: "موقع هاند چودنس" };
  if (replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo)) opts.replyTo = replyTo;
  if (attachments && attachments.length) opts.attachments = attachments;
  MailApp.sendEmail(opts);
}

function req_(v, name) { if (v === undefined || v === null || String(v).trim() === "") throw new Error("missing " + name); }
function esc_(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
