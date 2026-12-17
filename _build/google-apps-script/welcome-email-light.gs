/**
 * LIGHT welcome email (plain personal letter: no images, one link).
 * Tried on 2026-12-17 to avoid spam; Gmail still flagged it, so Code.gs went back to the branded version.
 * Kept for reference. To switch: replace sendWelcome_ and welcomeHtml_ in Code.gs with the functions below.
 */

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
