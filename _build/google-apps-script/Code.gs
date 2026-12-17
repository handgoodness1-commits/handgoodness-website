/**
 * Hand of Goodness — forms backend (Google Apps Script)
 * ------------------------------------------------------
 * Replaces the old dashboard + API. The website sends its forms here:
 *   • donations          → sheet "التبرعات"        + email with the receipt attached
 *   • volunteer requests → sheet "طلبات التطوع"    + email
 *   • newsletter         → sheet "النشرة البريدية" + a welcome email to the new subscriber
 *   • contact messages   → sheet "رسائل التواصل"     + email (reply goes straight to the sender)
 * Receipts are saved privately in Google Drive. Nothing is public.
 * (Visitor reviews were removed: the website shows only the reviews written into assets/js/data.js.
 *  Old rows in the sheet "الآراء" are kept but no longer read or written.)
 *
 * Setup: see README.md in this folder.
 */

// ===== Settings =====
var SCRIPT_VERSION = "2026-12-17 welcome-light";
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
  newsletter: {
    name: "النشرة البريدية",
    headers: ["التاريخ", "البريد الإلكتروني", "الاسم", "اللغة"]
  },
  contact: {
    name: "رسائل التواصل",
    headers: ["التاريخ", "الاسم", "البريد الإلكتروني", "الهاتف / واتساب", "الموضوع", "الرسالة", "اللغة", "الحالة", "ملاحظات"],
    status: { col: 8, values: ["جديد", "تم الرد", "مغلق"] }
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

    var lock = LockService.getScriptLock(), extra = {};
    lock.waitLock(20000);
    try {
      if (type === "donation") handleDonation_(data);
      else if (type === "volunteer") handleVolunteer_(data);
      else if (type === "newsletter") extra.welcome = handleNewsletter_(data);
      else if (type === "contact") handleContact_(data);
    } finally {
      lock.releaseLock();
    }
    return json_(Object.assign({ ok: true, version: SCRIPT_VERSION }, extra));
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/** Health check only (the public reviews feed was removed). */
function doGet() {
  return json_({ ok: true, service: "Hand of Goodness forms", version: SCRIPT_VERSION });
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

function handleNewsletter_(d) {
  req_(d.email, "email");
  var sh = sheet_("newsletter"), email = String(d.email).trim().toLowerCase();
  var existing = sh.getLastRow() > 1 ? sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues() : [];
  for (var i = 0; i < existing.length; i++) if (String(existing[i][0]).toLowerCase() === email) return "already subscribed";
  append_("newsletter", [new Date(), email, d.name, d.locale]);
  try { sendWelcome_(email, d.name, d.locale); return "sent"; } catch (err) { console.error("welcome email: " + err); return "error: " + (err && err.message || err); }
}

// ===== Welcome email for new newsletter subscribers (site colours: black #121212, yellow #f4e400) =====
var SITE = "https://handgoodness.org";
function sendWelcome_(email, name, locale) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  var en = String(locale || "").toLowerCase().indexOf("en") === 0;
  var T = welcomeText_(name, en);
  MailApp.sendEmail({
    to: email,
    subject: T.subject,
    htmlBody: welcomeHtml_(T, en),
    body: [T.hello, "", T.p1, "", T.p2, "", T.sign, T.team, "", T.why].join("\n"),
    name: en ? "Hand of Goodness" : "هاند چودنس",
    replyTo: NOTIFY_EMAIL
  });
}
// A short, personal-looking letter: no images, one link, plain wording (lands in the inbox, not in spam)
function welcomeText_(name, en) {
  var who = name && String(name).trim() ? String(name).trim() : "";
  return en ? {
    subject: "Thank you for subscribing to the Hand of Goodness newsletter",
    hello: who ? "Hello " + who + "," : "Hello,",
    p1: "Thank you for subscribing to our newsletter. From now on, we will share with you news of our work with families in Gaza and the impact of your support.",
    p2: "You can follow our campaigns at any time on our website: " + SITE.replace("https://", ""),
    sign: "With gratitude,", team: "The Hand of Goodness team",
    why: "You received this message because you subscribed on our website. To unsubscribe, simply reply to this email."
  } : {
    subject: "شكراً لاشتراكك في نشرة هاند چودنس",
    hello: who ? "أهلاً " + who + "،" : "أهلاً بك،",
    p1: "شكراً لاشتراكك في نشرتنا البريدية. من الآن سنشاركك أخبار عملنا مع العائلات في غزة وأثر دعمك.",
    p2: "يمكنك متابعة حملاتنا في أي وقت عبر موقعنا: " + SITE.replace("https://", ""),
    sign: "مع الامتنان،", team: "فريق هاند چودنس",
    why: "وصلتك هذه الرسالة لأنك اشتركت عبر موقعنا. لإلغاء الاشتراك، يكفي أن ترد على هذه الرسالة."
  };
}
function welcomeHtml_(T, en) {
  var dir = en ? "ltr" : "rtl", align = en ? "left" : "right", host = SITE.replace("https://", "");
  var p = function (t, css) { return '<p style="margin:0 0 14px;text-align:justify;text-align-last:' + align + ';' + (css || "") + '">' + t + "</p>"; };
  var link = '<a href="' + SITE + '" style="color:#121212;font-weight:bold;text-decoration:underline;text-decoration-color:#f4e400;" dir="ltr">' + host + "</a>";
  return '<div dir="' + dir + '" style="max-width:560px;margin:0 auto;padding:8px 4px;font-family:Tahoma,Arial,Helvetica,sans-serif;font-size:15px;line-height:1.85;color:#121212;text-align:' + align + ';">' +
    '<div style="height:4px;width:56px;background:#f4e400;border-radius:4px;margin:0 0 18px;"></div>' +
    p("<b>" + esc_(T.hello) + "</b>") +
    p(esc_(T.p1)) +
    p(esc_(T.p2.replace(/\S+$/, "")) + link) +
    p(esc_(T.sign) + "<br><b>" + esc_(T.team) + "</b>", "margin-top:22px;") +
    '<p style="margin:26px 0 0;padding-top:12px;border-top:1px solid #e6e5dd;font-size:12px;line-height:1.7;color:#77756b;">' + esc_(T.why) + "</p>" +
  "</div>";
}

/** Run once from the editor to see the welcome email in your own inbox. */
function testWelcome() { sendWelcome_(NOTIFY_EMAIL, "هاند چودنس", "ar"); sendWelcome_(NOTIFY_EMAIL, "Hand of Goodness", "en"); }

function handleContact_(d) {
  req_(d.full_name, "full_name"); req_(d.email, "email"); req_(d.message, "message");
  append_("contact", [new Date(), d.full_name, d.email, d.phone, d.subject, d.message, d.locale, "جديد", ""]);
  mail_("رسالة جديدة من الموقع: " + (d.subject || "تواصل") + " — " + d.full_name, [
    ["الاسم", d.full_name], ["البريد", d.email], ["الهاتف / واتساب", d.phone], ["الموضوع", d.subject], ["الرسالة", d.message]
  ], d.email, []);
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
