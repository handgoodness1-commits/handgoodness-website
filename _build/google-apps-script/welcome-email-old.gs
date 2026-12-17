/**
 * OLD welcome email (branded: black header with the logo, yellow title band, two buttons, social links).
 * Kept for reference / to switch back. It was replaced on 2026-12-17 by a lighter letter in Code.gs
 * because Gmail put it in spam ("similar to messages identified as spam").
 *
 * To switch back: in Code.gs replace the functions sendWelcome_, welcomeText_ and welcomeHtml_
 * with the two functions below (SITE and NOTIFY_EMAIL are already defined in Code.gs).
 */

// ===== Welcome email for new newsletter subscribers (site colours: black #121212, yellow #f4e400) =====
function sendWelcome_(email, name, locale) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  var en = String(locale || "").toLowerCase().indexOf("en") === 0;
  MailApp.sendEmail({
    to: email,
    subject: en ? "Welcome to the Hand of Goodness family" : "أهلاً بك في عائلة هاند چودنس",
    htmlBody: welcomeHtml_(name, en),
    body: en
      ? "Thank you for subscribing to the Hand of Goodness newsletter. You will now receive the latest news about our campaigns and their impact in Gaza. " + SITE
      : "شكراً لاشتراكك في النشرة البريدية لهاند چودنس. من اليوم ستصلك آخر أخبار حملاتنا وأثرها في غزة. " + SITE,
    name: en ? "Hand of Goodness" : "هاند چودنس",
    replyTo: NOTIFY_EMAIL
  });
}
function welcomeHtml_(name, en) {
  var dir = en ? "ltr" : "rtl", align = en ? "left" : "right";
  var who = name && String(name).trim() ? esc_(String(name).trim()) : "";
  var T = en ? {
    hello: who ? "Hello " + who + "," : "Hello,",
    title: "Welcome to the Hand of Goodness family",
    p1: "Thank you for subscribing to our newsletter. From today, you will receive the latest news about our campaigns and their impact in Gaza.",
    p2: "Every act of giving brings hope to a family. Thank you for being part of it.",
    cta: "Browse our campaigns", donate: "Donate now", follow: "Follow us",
    foot: "Hand of Goodness Foundation - Non-profit organization", unsub: "To unsubscribe, simply reply to this email."
  } : {
    hello: who ? "أهلاً " + who + "،" : "أهلاً بك،",
    title: "أهلاً بك في عائلة هاند چودنس",
    p1: "شكراً لاشتراكك في نشرتنا البريدية. من اليوم ستصلك آخر أخبار حملاتنا وأثرها في غزة.",
    p2: "كل عطاء يزرع أملاً في بيت عائلة. شكراً لأنك جزء من هذا الأثر.",
    cta: "تصفّح حملاتنا", donate: "تبرّع الآن", follow: "تابعنا",
    foot: "مؤسسة هاند چودنس - منظمة غير ربحية", unsub: "لإلغاء الاشتراك، يكفي أن ترد على هذه الرسالة."
  };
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
      '<img src="' + SITE + '/assets/img/brand/mark.png" width="60" alt="Hand of Goodness" style="display:block;width:60px;height:auto;border:0;margin:0 auto 12px;">' +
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
