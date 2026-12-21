/**
 * Hand Goodness — forms backend (Google Apps Script)
 * ------------------------------------------------------
 * Replaces the old dashboard + API. The website sends its forms here:
 *   • donations          → sheet "التبرعات"        + email with the receipt attached
 *   • volunteer requests → sheet "طلبات التطوع"    + email
 *   • newsletter         → sheet "النشرة البريدية" + a welcome email to the new subscriber
 *   • contact messages   → sheet "رسائل التواصل"     + email (reply goes straight to the sender)
 *                          + an automatic "we got your message" email to the sender
 * Receipts are saved privately in Google Drive. Nothing is public.
 * (Visitor reviews were removed: the website shows only the reviews written into assets/js/data.js.
 *  Old rows in the sheet "الآراء" are kept but no longer read or written.)
 *
 * Setup: see README.md in this folder.
 */

// ===== Settings =====
var SCRIPT_VERSION = "2026-12-21 contact-reply";
var NOTIFY_EMAIL = "handgoodness1@gmail.com";
var DRIVE_FOLDER = "Hand Goodness — الإيصالات وصور الآراء";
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
    headers: ["التاريخ", "الاسم", "البريد الإلكتروني", "واتساب", "الموضوع", "الرسالة", "اللغة", "الحالة", "ملاحظات"],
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
      else if (type === "contact") extra.reply = handleContact_(data);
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
  return json_({ ok: true, service: "Hand Goodness forms", version: SCRIPT_VERSION });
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
  try { return sendWelcome_(email, d.name, d.locale) || "sent"; } catch (err) { console.error("welcome email: " + err); return "error: " + (err && err.message || err); }
}

// ===== Welcome email for new newsletter subscribers (site colours: black #121212, yellow #f4e400) =====
var SITE = "https://handgoodness.org";
function sendWelcome_(email, name, locale) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  var en = String(locale || "").toLowerCase().indexOf("en") === 0;
  var msg = {
    to: email,
    subject: en ? "Welcome to the Hand Goodness family" : "أهلاً بك في عائلة هاند چودنس",
    htmlBody: welcomeHtml_(name, en),
    body: en
      ? "Thank you for subscribing to the Hand Goodness newsletter. You will now receive the latest news about our campaigns and their impact in Gaza. " + SITE
      : "شكراً لاشتراكك في النشرة البريدية لهاند چودنس. من اليوم ستصلك آخر أخبار حملاتنا وأثرها في غزة. " + SITE,
    name: en ? "Hand Goodness" : "هاند چودنس",
    replyTo: NOTIFY_EMAIL
  };
  return sendMail_(msg);
}
function welcomeHtml_(name, en) {
  return brandedHtml_(name, en, en ? {
    title: "Welcome to the Hand Goodness family",
    p1: "Thank you for subscribing to our newsletter. From today, you will receive the latest news about our campaigns and their impact in Gaza.",
    p2: "Every act of giving brings hope to a family. Thank you for being part of it.",
    note: "To unsubscribe, simply reply to this email."
  } : {
    title: "أهلاً بك في عائلة هاند چودنس",
    p1: "شكراً لاشتراكك في نشرتنا البريدية. من اليوم ستصلك آخر أخبار حملاتنا وأثرها في غزة.",
    p2: "كل عطاء يزرع أملاً في بيت عائلة. شكراً لأنك جزء من هذا الأثر.",
    note: "لإلغاء الاشتراك، يكفي أن ترد على هذه الرسالة."
  });
}

/** The branded email layout (logo, yellow title band, two buttons, social links). C = { title, p1, p2, note } */
function brandedHtml_(name, en, C) {
  var dir = en ? "ltr" : "rtl", align = en ? "left" : "right";
  var who = name && String(name).trim() ? esc_(String(name).trim()) : "";
  var T = en ? {
    hello: who ? "Hello " + who + "," : "Hello,",
    cta: "Browse our campaigns", donate: "Donate now", follow: "Follow us",
    foot: "Hand Goodness Foundation - Non-profit organization"
  } : {
    hello: who ? "أهلاً " + who + "،" : "أهلاً بك،",
    cta: "تصفّح حملاتنا", donate: "تبرّع الآن", follow: "تابعنا",
    foot: "مؤسسة هاند چودنس - منظمة غير ربحية"
  };
  T.title = C.title; T.p1 = C.p1; T.p2 = C.p2; T.unsub = C.note;
  var social = [["Instagram", "https://www.instagram.com/handgoodness1"], ["X", "https://x.com/handgoodness1"],
    ["TikTok", "https://www.tiktok.com/@handgoodness1"], ["YouTube", "https://www.youtube.com/@handgoodness1"],
    ["LinkedIn", "https://www.linkedin.com/company/handgoodness1"], ["Telegram", "https://t.me/handgoodness"]];
  var font = "font-family:Tahoma,Arial,Helvetica,sans-serif;";
  return '<!DOCTYPE html><html lang="' + (en ? "en" : "ar") + '" dir="' + dir + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
  '<body style="margin:0;padding:0;background:#f6f5ef;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5ef;"><tr><td align="center" style="padding:28px 12px;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="' + dir + '" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;' + font + '">' +
    // header: black with the logo
    '<tr><td align="center" style="background:#121212;padding:30px 24px 26px;">' +
      '<img src="' + SITE + '/assets/img/brand/mark.png" width="60" alt="Hand Goodness" style="display:block;width:60px;height:auto;border:0;margin:0 auto 12px;">' +
      '<div style="color:#ffffff;font-size:22px;font-weight:bold;letter-spacing:.3px;">هاند چودنس</div>' +
      '<div style="color:#cfcec4;font-size:11px;letter-spacing:3px;margin-top:4px;">HANDGOODNESS</div>' +
    '</td></tr>' +
    // yellow band with the title
    '<tr><td align="center" style="background:#f4e400;padding:16px 24px;color:#121212;font-size:19px;font-weight:bold;">' + T.title + '</td></tr>' +
    // body
    '<tr><td style="padding:30px 32px 8px;text-align:' + align + ';color:#121212;font-size:15px;line-height:1.9;">' +
      '<p style="margin:0 0 12px;font-weight:bold;font-size:16px;">' + T.hello + '</p>' +
      '<p style="margin:0 0 12px;">' + T.p1 + '</p>' +
      '<p style="margin:0;color:#4a4a44;">' + T.p2 + '</p>' +
    '</td></tr>' +
    // buttons
    '<tr><td align="center" style="padding:24px 24px 30px;">' +
      '<a href="' + SITE + '/campaigns" style="display:inline-block;background:#f4e400;color:#121212;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:999px;margin:4px;">' + T.cta + '</a>' +
      '<a href="' + SITE + '/donate" style="display:inline-block;background:#121212;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:999px;margin:4px;">' + T.donate + '</a>' +
    '</td></tr>' +
    // follow us
    '<tr><td align="center" style="padding:0 24px 26px;border-top:1px solid #ecebe3;">' +
      '<div style="color:#77756b;font-size:13px;margin:20px 0 10px;">' + T.follow + '</div>' +
      social.map(function (s) {
        return '<a href="' + s[1] + '" style="display:inline-block;margin:3px;padding:6px 12px;border:1px solid #d9d8cf;border-radius:999px;color:#121212;text-decoration:none;font-size:12px;" dir="ltr">' + s[0] + '</a>';
      }).join("") +
    '</td></tr>' +
    // footer
    '<tr><td align="center" style="background:#121212;padding:18px 24px;color:#cfcec4;font-size:12px;line-height:1.8;">' +
      T.foot + '<br><a href="' + SITE + '" style="color:#f4e400;text-decoration:none;" dir="ltr">handgoodness.org</a><br>' +
      '<span style="color:#8d8c83;">' + T.unsub + '</span>' +
    '</td></tr>' +
  '</table></td></tr></table></body></html>';
}


/**
 * Sends one email. With a Brevo key saved in Project Settings → Script Properties
 * (BREVO_API_KEY, optional BREVO_SENDER e.g. news@handgoodness.org), it goes out through Brevo
 * from the site's own domain (lands in the inbox). Without the key it falls back to Gmail (MailApp).
 */
function sendMail_(m) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty("BREVO_API_KEY");
  if (key) {
    var res = UrlFetchApp.fetch("https://api.brevo.com/v3/smtp/email", {
      method: "post", contentType: "application/json", muteHttpExceptions: true,
      headers: { "api-key": key, accept: "application/json" },
      payload: JSON.stringify({
        sender: { name: m.name, email: props.getProperty("BREVO_SENDER") || "news@handgoodness.org" },
        to: [{ email: m.to }], replyTo: { email: m.replyTo || NOTIFY_EMAIL },
        subject: m.subject, htmlContent: m.htmlBody, textContent: m.body
      })
    });
    var code = res.getResponseCode();
    if (code >= 200 && code < 300) return "sent via brevo";
    console.error("brevo " + code + ": " + res.getContentText());
  }
  MailApp.sendEmail(m);
  return key ? "sent via gmail (brevo failed)" : "sent via gmail";
}

/** Run once from the editor to see the welcome email in your own inbox. */
function testWelcome() { sendWelcome_(NOTIFY_EMAIL, "هاند چودنس", "ar"); sendWelcome_(NOTIFY_EMAIL, "Hand Goodness", "en"); }

function handleContact_(d) {
  req_(d.full_name, "full_name"); req_(d.email, "email"); req_(d.phone, "phone"); req_(d.message, "message");
  append_("contact", [new Date(), d.full_name, d.email, d.phone, d.subject, d.message, d.locale, "جديد", ""]);
  mail_("رسالة جديدة من الموقع: " + (d.subject || "تواصل") + " — " + d.full_name, [
    ["الاسم", d.full_name], ["البريد", d.email], ["واتساب", d.phone], ["الموضوع", d.subject], ["الرسالة", d.message]
  ], d.email, []);
  try { return sendContactReply_(String(d.email).trim(), d.full_name, d.locale) || "sent"; } catch (err) { console.error("contact reply: " + err); return "error: " + (err && err.message || err); }
}

/** Automatic reply to whoever sent a message from the contact page (same design as the welcome email). */
function sendContactReply_(email, name, locale) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  var en = String(locale || "").toLowerCase().indexOf("en") === 0;
  var C = en ? {
    title: "We received your message",
    p1: "Thank you for contacting Hand Goodness. Your message has reached our team, and we will get back to you by email or on your WhatsApp number as soon as possible.",
    p2: "We truly value your care for the families of Gaza.",
    note: "This is an automatic confirmation. You do not need to reply."
  } : {
    title: "وصلتنا رسالتك",
    p1: "شكراً لتواصلك مع هاند چودنس. وصلت رسالتك إلى فريقنا، وسنرد عليك عبر بريدك الإلكتروني أو رقم الواتساب الخاص بك في أقرب وقت.",
    p2: "نقدّر اهتمامك بأهلنا في غزة، وشكراً لثقتك بنا.",
    note: "هذه رسالة تأكيد تلقائية، لا حاجة للرد عليها."
  };
  return sendMail_({
    to: email,
    subject: en ? "We received your message | Hand Goodness" : "وصلتنا رسالتك | هاند چودنس",
    htmlBody: brandedHtml_(name, en, C),
    body: C.p1 + " " + SITE,
    name: en ? "Hand Goodness" : "هاند چودنس",
    replyTo: NOTIFY_EMAIL
  });
}

/** Run once from the editor to see the contact auto-reply in your own inbox. */
function testContactReply() { sendContactReply_(NOTIFY_EMAIL, "هاند چودنس", "ar"); sendContactReply_(NOTIFY_EMAIL, "Hand Goodness", "en"); }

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
