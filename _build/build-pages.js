// Generates the static HTML pages of the Hand of Goodness site.
const fs = require("fs");
const path = require("path");
const OUT = process.argv[2];

/* ---------------- helpers ---------------- */
const L = (ar, en) => `<span data-l="ar">${ar}</span><span data-l="en">${en}</span>`;
const P = (ar, en, cls = "") => `<p data-l="ar"${cls ? ` class="${cls}"` : ""}>${ar}</p><p data-l="en"${cls ? ` class="${cls}"` : ""}>${en}</p>`;
const ALT = (ar, en) => `<span class="alt-title"><span data-l="ar" lang="en">${en}</span><span data-l="en" lang="ar">${ar}</span></span>`;
// official accounts (confirmed by the team 2026-12-16): change them here only
const SOCIAL = [
  ["instagram", "Instagram", "https://www.instagram.com/handgoodness1"],
  ["x-logo", "X", "https://x.com/handgoodness1"],
  ["tiktok", "TikTok", "https://www.tiktok.com/@handgoodness1"],
  ["youtube", "YouTube", "https://www.youtube.com/@handgoodness1"],
  ["linkedin", "LinkedIn", "https://www.linkedin.com/company/handgoodness1"],
];
const socialLinks = () => SOCIAL.map(([ic, name, url]) => `<a href="${url}" target="_blank" rel="noopener me" aria-label="${name}">${I(ic)}</a>`).join("\n          ");
const I = (n, cls = "") => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const attr = (name, ar, en) => `${name}="${ar}" data-ar-${name}="${ar}" data-en-${name}="${en}"`;

function secHead({ eyebrow, title, lead, center = true, alt = true, h = "h2", id }) {
  return `<div class="sec-head${center ? " center" : ""} reveal">
  ${eyebrow ? `<span class="eyebrow">${L(eyebrow[0], eyebrow[1])}</span>` : ""}
  <${h}${id ? ` id="${id}"` : ""}>${L(title[0], title[1])}</${h}>
  ${alt ? ALT(title[0], title[1].replace(/<[^>]+>/g, "")) : ""}
  ${lead ? P(lead[0], lead[1], "lead") : ""}
</div>`;
}
function pageHero({ eyebrow, title, lead, img, back, extra = "" }) {
  return `<section class="page-hero${img ? " has-img" : ""}">
  ${img ? `<img class="hero-bg" src="${img}" alt="" fetchpriority="high">` : ""}
  <div class="container">
    ${back ? `<a class="back-link" href="${back[0]}">${I("arrow-left", "flip")}${L(back[1], back[2])}</a>` : ""}
    <div class="reveal">
    ${eyebrow ? `<span class="eyebrow">${L(eyebrow[0], eyebrow[1])}</span>` : ""}
    <h1>${L(title[0], title[1])}</h1>
    ${ALT(title[0], title[1])}
    ${lead ? P(lead[0], lead[1], "lead") : ""}
    ${extra}
    </div>
  </div>
</section>`;
}

/* ---------------- icon sprite ---------------- */
const ICONS = {
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  "arrow-right": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  "arrow-left": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  "chevron-right": '<path d="m9 18 6-6-6-6"/>',
  "chevron-left": '<path d="m15 18-6-6 6-6"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  "map-pin": '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  "message-circle": '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  "user-check": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  droplets: '<path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  "graduation-cap": '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  "file-check": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  quote: '<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>',
  "check-circle": '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  play: '<path d="M6 3l14 9-14 9V3z"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
  building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
  "credit-card": '<rect width="20" height="14" x="2" y="5" rx="2"/><path d="M2 10h20"/>',
  bitcoin: '<path d="M11.767 19.089c4.924.868 6.14-6.025 1.216-6.894m-1.216 6.894L5.86 18.047m5.908 1.042-.347 1.97m1.563-8.864c4.924.869 6.14-6.025 1.215-6.893m-1.215 6.893-3.94-.694m5.155-6.2L8.29 4.26m5.908 1.042.348-1.97M7.48 20.364l3.126-17.727"/>',
  dollar: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  smartphone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  "hand-heart": '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  baby: '<path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
  "trending-up": '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  instagram: '<rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>',
  "alert-circle": '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>',
  youtube: '<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
  tiktok: '<path d="M9 12a4 4 0 1 0 4 4V3a5 5 0 0 0 5 5"/>',
  "wifi-off": '<path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2-1.52"/><path d="M2 8.82a15 15 0 0 1 4.18-2.64"/><path d="M22 8.82a15 15 0 0 0-11.29-3.76"/><path d="m2 2 20 20"/>',
  "x-logo": '<path fill="currentColor" stroke="none" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78Zm-1.08 16.2h1.7L7.4 4.73H5.57Z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
};
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS)
  .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join("")}</defs></svg>`;
const WA_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>`;

/* ---------------- chrome ---------------- */
const NAV = [
  ["index.html", "الرئيسية", "Home", "home"],
  ["about.html", "من نحن", "About Us", "about"],
  ["campaigns.html", "حملاتنا", "Our Campaigns", "campaigns"],
  ["gallery.html", "معرض الأعمال", "Gallery", "gallery"],
  ["contact.html", "تواصل معنا", "Contact Us", "contact"],
];
const BRAND = (tag = "a") => `<a class="brand" href="index.html" ${attr("aria-label", "هاند چودنس (يد الخير) — الصفحة الرئيسية", "Hand of Goodness — home")}>
  <span class="brand-mark"><img src="assets/img/brand/logo.png" alt="" width="798" height="1056"></span>
  <span class="brand-text"><span class="brand-ar">هاند چودنس</span><span class="brand-en">HANDGOODNESS</span></span>
</a>`;

function header(active) {
  const links = NAV.map(([href, ar, en, key]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${L(ar, en)}</a>`).join("\n      ");
  const mlinks = NAV.map(([href, ar, en, key]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${L(ar, en)}${I("chevron-left", "flip")}</a>`).join("\n    ");
  return `<div class="announce" role="region" ${attr("aria-label", "إعلان", "Announcement")}>
  <div class="container">
    <span class="dot" aria-hidden="true"></span>
    <span>${L("يدًا بيد، نعيد الأمل والكرامة إلى عائلات غزة.", "Together, we restore hope and dignity for families in Gaza.")}</span>
    <a href="campaigns.html">${L("اكتشف حملاتنا", "Explore our campaigns")}</a>
    <button class="announce-close" type="button" ${attr("aria-label", "إغلاق الشريط", "Close announcement")}>${I("x")}</button>
  </div>
</div>
<header class="site-header">
  <div class="container header-bar">
    ${BRAND()}
    <nav class="main-nav" ${attr("aria-label", "التنقل الرئيسي", "Main navigation")}>
      ${links}
    </nav>
    <div class="header-tools">
      <button class="tool-btn lang-toggle" type="button" ${attr("aria-label", "Switch to English", "التبديل إلى العربية")}>${L("EN", "ع")}</button>
      <button class="tool-btn theme-toggle" type="button" aria-pressed="false" ${attr("aria-label", "تبديل الوضع الفاتح/الداكن", "Toggle light/dark mode")}>${I("moon", "i-moon")}${I("sun", "i-sun")}</button>
      <a class="btn btn-primary header-donate" href="donate.html">${I("heart")}<span>${L("تبرع الآن", "Donate Now")}</span></a>
      <button class="tool-btn menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" ${attr("aria-label", "القائمة", "Menu")}>${I("menu")}</button>
    </div>
  </div>
  <nav class="mobile-nav" id="mobile-nav" ${attr("aria-label", "التنقل الرئيسي", "Main navigation")}>
    ${mlinks}
    <a href="volunteer.html">${L("كن متطوعًا معنا", "Become a volunteer")}${I("chevron-left", "flip")}</a>
    <a href="reviews.html">${L("آراء الداعمين", "Testimonials")}${I("chevron-left", "flip")}</a>
    <a class="btn btn-primary btn-lg" href="donate.html">${I("heart")}${L("تبرع الآن", "Donate Now")}</a>
  </nav>
</header>`;
}

const footer = `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-org">
        <a class="brand on-dark" href="index.html" aria-label="Hand of Goodness">
          <span class="brand-mark" style="width:52px"><img src="assets/img/brand/logo.png" alt="" width="798" height="1056"></span>
          <span class="brand-text"><span class="brand-ar">هاند چودنس</span><span class="brand-en">HANDGOODNESS</span></span>
        </a>
        <div style="margin-top:1.4rem">
          <p class="footer-strong" style="font-weight:600">${L("مؤسسة هاند چودنس (يد الخير) غير ربحية", "Hand of Goodness")}</p>
          <p>${L("تأسست في يوليو 2024", "Founded July 2024")}</p>
          <p>${L("مؤسسة مسجلة رسميًا لدى الدوائر الحكومية في رام الله", "Registered with the Government of Ramallah")}</p>
          <p>${L("نطاق العمل: غزة، فلسطين.", "Operating in Gaza, Palestine")}</p>
        </div>
        <div class="social" style="justify-content:flex-start;margin-top:1.4rem">
          ${socialLinks()}
          <a href="https://wa.me/972567090719" target="_blank" rel="noopener" aria-label="WhatsApp">${I("message-circle")}</a>
          <a href="mailto:handgoodness1@gmail.com" aria-label="Email">${I("mail")}</a>
        </div>
      </div>
      <div>
        <h4>${L("تواصل معنا", "Contact Us")}</h4>
        <p data-l="ar" class="footer-note">نرحب باستفساراتكم عبر القنوات التالية:</p>
        <div class="footer-contact">
          <a href="mailto:handgoodness1@gmail.com">${I("mail")}<span class="ltr">handgoodness1@gmail.com</span></a>
          <a href="https://wa.me/972567090719" target="_blank" rel="noopener">${I("message-circle")}<span>${L("واتساب", "WhatsApp")}: <span class="ltr">+972 56 709 0719</span></span></a>
        </div>
        <p class="footer-note">${L("نبذل قصارى جهدنا للرد على رسائلكم خلال 3 إلى 5 أيام عمل", "We aim to respond to all inquiries within 3–5 business days.")}</p>
        <p class="footer-note">${L("كما نوفر قناة سرية للملاحظات والشكاوى، التزاماً منا بمبدأ المساءلة وضمان تواصل مسؤول وشفاف مع الجميع.", "A confidential feedback and complaints channel is available to ensure accountability and responsible communication.")}</p>
      </div>
      <div>
        <h4>${L("روابط سريعة", "Quick Links")}</h4>
        <ul class="footer-links">
          <li><a href="about.html">${L("من نحن", "About Us")}</a></li>
          <li><a href="campaigns.html">${L("الحملات", "Campaigns")}</a></li>
          <li><a href="donate.html">${L("تبرع", "Make a Donation")}</a></li>
          <li><a href="volunteer.html">${L("كن متطوعًا معنا", "Become a volunteer")}</a></li>
          <li><a href="reviews.html">${L("آراء الداعمين", "Testimonials")}</a></li>
          <li><a href="gallery.html">${L("معرض الأعمال", "Gallery")}</a></li>
          <li><a href="contact.html">${L("تواصل معنا", "Contact Us")}</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; 2024–<span id="year">2026</span> ${L("هاند چودنس (يد الخير). جميع الحقوق محفوظة. | غزة، فلسطين", "Hand of Goodness. All rights reserved. | Gaza, Palestine")}</p>
      <button type="button" class="install-app" hidden>${I("download")}${L("ثبّت الموقع على جهازك", "Install the app")}</button>
      <p class="ltr">handgoodness.org</p>
    </div>
  </div>
</footer>
<a class="wa-float" href="https://wa.me/972567090719" target="_blank" rel="noopener" ${attr("aria-label", "تواصل عبر واتساب", "Chat on WhatsApp")}>${WA_SVG}</a>`;

/* ---------------- head: previews, security, cache-busting ---------------- */
const crypto = require("crypto");
const THEME_JS = "\n/* Apply saved language & theme before paint (prevents flashing) */\n(function(){var d=document.documentElement,t,l;try{t=localStorage.getItem(\"hg-theme\");l=localStorage.getItem(\"hg-lang\");}catch(e){}\nvar q=new URLSearchParams(location.search).get(\"lang\");if(q===\"ar\"||q===\"en\")l=q;\nif(t!==\"light\"&&t!==\"dark\")t=window.matchMedia&&matchMedia(\"(prefers-color-scheme: dark)\").matches?\"dark\":\"light\";\nif(l!==\"ar\"&&l!==\"en\"&&!/bot|crawl|spider|slurp|lighthouse|facebookexternalhit|whatsapp|preview/i.test(navigator.userAgent)){var ls=navigator.languages||[navigator.language||\"\"];l=ls.some(function(x){return /^ar(-|_|$)/i.test(x)})?\"ar\":\"en\";}\nl=l===\"en\"?\"en\":\"ar\";d.setAttribute(\"data-theme\",t);d.setAttribute(\"data-lang\",l);d.lang=l;d.dir=l===\"ar\"?\"rtl\":\"ltr\";\nvar n=d.getAttribute(\"data-title-\"+l);if(n)document.title=n;d.classList.remove(\"no-js\");})();\n";
const THEME_HASH = "sha256-" + crypto.createHash("sha256").update(THEME_JS, "utf8").digest("base64");
// Content-Security-Policy: only this site's own scripts + the theme snippet above; forms go to Google Apps Script only.
const CSP = [
  "default-src 'self'",
  `script-src 'self' '${THEME_HASH}'`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://drive.google.com https://*.googleusercontent.com https://i.ytimg.com",
  "font-src 'self'",
  "media-src 'self'",
  "connect-src 'self' https://script.google.com https://script.googleusercontent.com",
  "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "upgrade-insecure-requests",
].join("; ");
// ?v=<content hash> so browsers fetch the new file after every change
const ver = (rel) => crypto.createHash("sha1").update(fs.readFileSync(path.join(OUT, rel))).digest("hex").slice(0, 8);
// link-preview cover per page (assets/img/og/<name>.jpg, 1200x630)
function ogName(file) {
  if (file === "index.html" || file === "404.html") return "home";
  if (file === "campaigns/index.html") return "campaigns";
  if (file.startsWith("campaigns/")) return "campaign-" + file.slice(10, -5);
  return file.replace(/\.html$/, "");
}

function layout({ file, page, active, titleAr, titleEn, descAr, descEn, body, scripts = true, bodyAttrs = "", jsonld = null }) {
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl" data-lang="ar" data-theme="light" class="no-js" data-title-ar="${titleAr}" data-title-en="${titleEn}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titleAr}</title>
<meta name="description" content="${descAr}" data-ar-content="${descAr}" data-en-content="${descEn}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hand of Goodness — هاند چودنس">
<meta property="og:title" content="${titleAr}">
<meta property="og:description" content="${descAr}">
<meta property="og:image" content="https://handgoodness.org/assets/img/og/${ogName(file)}.jpg">
<meta property="og:image:secure_url" content="https://handgoodness.org/assets/img/og/${ogName(file)}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${titleAr}">
<meta property="og:locale" content="ar_AR">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${titleAr}">
<meta name="twitter:description" content="${descAr}">
<meta name="twitter:image" content="https://handgoodness.org/assets/img/og/${ogName(file)}.jpg">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="format-detection" content="telephone=no">
<link rel="icon" type="image/png" href="assets/img/brand/logo.png">
<link rel="apple-touch-icon" href="/assets/img/brand/icon-180.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="assets/fonts/IBMPlexSansArabic-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/IBMPlexSansArabic-Bold.woff2" as="font" type="font/woff2" crossorigin>
<script>${THEME_JS}</script>
<link rel="stylesheet" href="assets/css/style.css?v=${ver("assets/css/style.css")}">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>
` : ""}</head>
<body data-page="${page}"${bodyAttrs}>
${SPRITE}
<a class="skip-link" href="#main">${L("تخطَّ إلى المحتوى", "Skip to content")}</a>
${header(active)}
<main id="main">
${body}
</main>
${footer}
${scripts ? `<script src="assets/js/data.js?v=${ver("assets/js/data.js")}" defer></script>
<script src="assets/js/app.js?v=${ver("assets/js/app.js")}" defer></script>` : ""}
</body>
</html>
`;
  const dest = path.join(OUT, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, cleanUrls(html, file));
}

/* Clean URLs: /about, /campaigns/, /campaigns/<slug> — no .html, no ?query, no #hash.
   All asset paths are root-absolute so pages in sub-folders work too. */
function pageUrl(file) {
  if (file === "index.html") return "/";
  if (file === "campaigns/index.html") return "/campaigns/";
  return "/" + file.replace(/\.html$/, "");
}
function cleanUrls(html, file) {
  return html
    .replace(/(href|src|poster|data-lightbox)="assets\//g, '$1="/assets/')
    .replace(/href="index\.html"/g, 'href="/"')
    .replace(/href="campaigns\.html"/g, 'href="/campaigns/"')
    .replace(/href="#campaigns"/g, 'href="/campaigns/"')
    // hidden anti-spam field (bots fill it, people never see it)
    .replace(/(<form\b[^>]*>)/g, '$1<div class="hp" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>')
    .replace(/href="([a-z0-9-]+)\.html(?:#[\w-]*)?"/g, 'href="/$1"')
    .replace("</title>", `</title>\n<link rel="canonical" href="https://handgoodness.org${pageUrl(file)}">\n<meta property="og:url" content="https://handgoodness.org${pageUrl(file)}">`);
}
function slugify(t) {
  // short, readable slug: main part of the English title (before "(", ":", "–"), max 40 chars on a word boundary
  var s = String(t || "").split(/[(:\u2013\u2014]| - /)[0].toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  while (s.length > 40 && s.indexOf("-") > 0) s = s.slice(0, s.lastIndexOf("-"));
  return s;
}

/* ======================================================================
   HOME
   ====================================================================== */
const impact = [
  ["home", "مأوى آمن وسكن مؤقت", "Safe shelter and temporary housing support", "استعادة حق العائلات النازحة في الحماية والخصوصية، ومنحهم الاستقرار في ظل ظروف النزوح القاسية.", "Restoring protection, privacy, and stability for displaced families."],
  ["droplets", "سقيا الماء في مناطق النزوح", "Clean drinking water in displacement areas", "تأمين وصول مياه الشرب للمناطق التي تقل أو تنعدم فيها المصادر النظيفة، لضمان صحة وسلامة المواطنين.", "Safe water access where clean sources are limited or unavailable."],
  ["utensils", "توزيع آلاف الوجبات وأرغفة الخبز", "Thousands of meals and bread distributions", "تأمين غذاء وخبز لتمكين الأسر من تجاوز محنتها بعزة نفسٍ ودون عوز.", "Reliable nourishment that helps families get through each day with dignity."],
  ["graduation-cap", "دعم الأطفال بالتعليم والرعاية النفسية والاجتماعية", "Children supported with education and psychosocial care", "دعم الأطفال ببيئة تعليمية آمنة وبرامج رعاية نفسية واجتماعية، تمنحهم توازن وجداني وتعيد إليهم ملامح الحياة الطبيعية.", "Supporting learning, emotional well-being, and a sense of normalcy."],
  ["users", "مساندة الأسر مع حفظ كرامتها", "Dignity-based family assistance", "توفير الاحتياجات الأساسية من غذاء وكساء ومستلزمات عناية، تُقدم بكل احترام وتقدير لخصوصية كل أسرة.", "Providing essential food, clothing, hygiene items, and basic household support with care and respect."],
];
const how = [
  ["users", "قيادة مجتمعية وسواعد محلية", "Community-led and locally driven", "ينطلق عملنا من صلب غزة، مرتكزًا على درايتنا بأهلها واحتياجاتهم الفعلية وأولوياتهم الحقيقية.", "Our work is guided by local knowledge and real community needs."],
  ["truck", "وصول مباشر عبر فرقنا الميدانية", "Direct delivery through field teams", "نعمل في الميدان مباشرةً لضمان سرعة الاستجابة، وضمان وصول الدعم إلى مستحقيه بأعلى معايير الأمانة والمسؤولية.", "Support is delivered directly to ensure timely and responsible assistance."],
  ["target", "استحقاق مبني على الحاجة", "Needs-based selection", "نعتمد معايير دقيقة في اختيار المستفيدين، حيث نمنح الأولوية للفئات الأكثر تضررًا والأشد احتياجًا والأكثر عرضة للمخاطر.", "Assistance is prioritized based on vulnerability and urgency."],
  ["shield", "الكرامة والسلامة أولًا", "Safety aware and dignity first", "نلتزم بصون خصوصية العائلات، ونعمل في إطار من الاحترام التام، مع الالتزام بمشاركة المعلومات بمهنية ومسؤولية.", "We protect privacy, respect dignity, and share information responsibly."],
  ["file-check", "شفافية تامة وتقارير دورية", "Transparent reporting", "نؤمن بالمساءلة، لذا نضع بين أيدي داعمينا تحديثات مستمرة وتقارير واضحة توثق أثر عطائهم بكل شفافية.", "We provide clear updates and accountability to those who support our work."],
];
const stats = `<section class="stats-band" ${attr("aria-label", "أرقامنا", "Our numbers")}>
  <div class="container stats">
    <div class="stat"><div class="stat-num" data-count="22000" data-suffix="+">22,000+</div><div class="stat-label">${L("مستفيد", "Beneficiaries")}</div></div>
    <div class="stat"><div class="stat-num" data-count="50" data-suffix="+">50+</div><div class="stat-label">${L("متطوع", "Volunteers")}</div></div>
    <div class="stat"><div class="stat-num" data-count="13">13</div><div class="stat-label">${L("مشروعًا", "Projects")}</div></div>
    <div class="stat"><div class="stat-num" data-count="5">5</div><div class="stat-label">${L("جهات شريكة", "Partner Organizations")}</div></div>
    <div class="stat"><div class="stat-num">2024</div><div class="stat-label">${L("نعمل منذ", "Operating since")}</div></div>
  </div>
</section>`;

// Homepage quick links: one small box per separate page
const QUICK = [
  ["about.html", "leaf", "من نحن", "About Us", "قصتنا ورسالتنا وقيمنا", "Our story, mission & values"],
  ["campaigns.html", "layers", "حملاتنا", "Our Campaigns", "جميع مبادراتنا الإنسانية", "All our humanitarian initiatives"],
  ["gallery.html", "image", "معرض الأعمال", "Gallery", "صور وفيديوهات من الميدان", "Photos & videos from the field"],
  ["donate.html", "heart", "تبرع", "Donate", "طرق التبرع المتاحة", "Ways to give"],
  ["volunteer.html", "hand-heart", "كن متطوعًا معنا", "Volunteer", "قدّم طلب التطوع", "Apply to volunteer"],
  ["reviews.html", "quote", "آراء الداعمين", "Testimonials", "ماذا يقول الناس عنّا", "What people say about us"],
  ["contact.html", "mail", "تواصل معنا", "Contact Us", "البريد وواتساب", "Email & WhatsApp"],
];

const galleryFilters = (id) => `<div class="filters" id="${id}" role="group" ${attr("aria-label", "تصفية المعرض", "Filter gallery")}>
  <button type="button" class="chip" data-filter="ALL" aria-pressed="true">${I("grid")}${L("الكل", "All")}</button>
  <button type="button" class="chip" data-filter="IMAGE" aria-pressed="false">${I("image")}${L("صور", "Photos")}</button>
  <button type="button" class="chip" data-filter="VIDEO" aria-pressed="false">${I("film")}${L("فيديو", "Videos")}</button>
</div>`;

layout({
  file: "index.html",
  jsonld: (() => { const sb = { window: {} }; require("vm").runInNewContext(fs.readFileSync(path.join(OUT, "assets/js/data.js"), "utf8"), sb); const st = sb.window.HG_DATA.settings;
    return { "@context": "https://schema.org", "@type": "NGO", name: "Hand of Goodness", alternateName: ["هاند چودنس", "يد الخير"],
      url: "https://handgoodness.org/", logo: "https://handgoodness.org/assets/img/brand/logo.png",
      email: st.email, telephone: st.phone, areaServed: "Gaza Strip", sameAs: Object.values(st.social || {}).filter(Boolean) }; })(), page: "home", active: "home",
  titleAr: "هاند چودنس (يد الخير) | يدًا بيد، نُعيد لغزة الأمل",
  titleEn: "Hand of Goodness | Hand in Hand, Let's Restore Hope in Gaza",
  descAr: "هاند چودنس (يد الخير) مؤسسة إنسانية مجتمعية من غزة، تأسست في يوليو 2024، تُعيد الأمل وتصون كرامة العائلات والأطفال عبر الإغاثة والتعليم والدعم المجتمعي.",
  descEn: "Hand of Goodness is a community-led humanitarian organization in Gaza, founded in July 2024, restoring hope and dignity to children and families through relief, education and community support.",
  body: `
<section class="hero">
  <div class="hero-media"><img src="assets/img/photos/bread-distribution.jpg" alt="" fetchpriority="high"></div>
  <div class="container hero-inner">
    <div class="hero-grid">
      <div class="hero-copy">
        <span class="hero-tag">${L("بقيادة محلية • شفافية • الكرامة أولًا", "Locally led • Transparent • Dignity first")}</span>
        <h1>${L('يدًا بيد، نُعيد لغزة <span class="hl">الأمل</span>', 'Hand in Hand, Let\'s Restore <span class="hl">Hope</span> in Gaza')}</h1>
        ${P("كل فعل خير يقرّب غزة من استعادة الحياة. بدعمكم، تصل المساعدة للعائلات بكرامة، ويحظى الأطفال برعاية واهتمام", "Every act of goodness brings Gaza closer to healing. Through your support, families receive aid with dignity and children grow with care.", "lead")}
        <div class="btn-row" style="margin-top:1.8rem">
          <a class="btn btn-primary btn-lg" href="donate.html">${I("heart")}${L("تبرّع الآن", "Donate Now")}</a>
          <a class="btn btn-ghost-light btn-lg" href="#campaigns">${L("تصفّح المشاريع", "Browse Projects")}${I("arrow-right", "flip")}</a>
        </div>
      </div>
      <aside class="feature-card" id="hero-feature" ${attr("aria-label", "حملة مميزة", "Featured campaign")}>
        <div class="label">${L("حملة مميزة", "Featured Campaign")}</div>
        <h3>${L("حملاتنا الإنسانية في غزة", "Our humanitarian campaigns in Gaza")}</h3>
        <a class="btn btn-primary btn-block" href="campaigns.html">${I("heart")}${L("استكشف", "Explore")}${I("arrow-right", "flip")}</a>
        <div class="dots" aria-hidden="true"></div>
      </aside>
    </div>
    <div class="hero-values">
      <span>${I("map-pin")}${L("غزة، فلسطين", "Gaza, Palestine")}</span>
      <span>${I("check-circle")}${L("مؤسسة مسجلة رسميًا", "Officially registered")}</span>
      <span>${I("shield")}${L("100% من التبرعات تذهب لإغاثة غزة", "100% of donations go to Gaza relief")}</span>
    </div>
  </div>
</section>

${stats}

<section class="quick-links-band" ${attr("aria-label", "صفحات الموقع", "Site pages")}>
  <div class="container">
    <nav class="quick-links">
      <span class="ql-label">${L("تصفّح الموقع", "Explore")}</span>
      ${QUICK.map(([href, ic, ta, te]) => `<a class="quick-link" href="${href}"><span class="ql-icon">${I(ic)}</span><span class="ql-text">${L(ta, te)}</span></a>`).join("\n      ")}
    </nav>
  </div>
</section>

<section class="section bg-soft" id="campaigns">
  <div class="container">
    ${secHead({ eyebrow: ["مبادرات تصنع أثرًا", "Local action, lasting impact"], title: ["مبادراتنا وحملاتنا", "Our Initiatives &amp; Campaigns"], lead: ["ساعدنا في حملاتنا الإنسانية المتخصصة الهادفة لمساعدة العائلات النازحة في غزة", "Help us in our specialized humanitarian campaigns aimed at helping displaced families in Gaza"] })}
    <div class="grid grid-4" id="home-campaigns"></div>
    <div class="btn-row center" style="margin-top:2.5rem">
      <a class="btn btn-outline btn-lg" href="campaigns.html">${L("عرض جميع الحملات", "View all campaigns")}${I("arrow-right", "flip")}</a>
    </div>
  </div>
</section>

<section class="section" id="impact">
  <div class="container">
    ${secHead({ eyebrow: ["أثر عطائكم", "Your impact"], title: ["أثر عطائكم", "What Your Support Makes Possible"] })}
    <div class="grid grid-3">
      ${impact.map(([ic, ta, te, da, de]) => `<div class="card hover reveal"><div class="icon-box">${I(ic)}</div><h3>${L(ta, te)}</h3>${P(da, de)}</div>`).join("\n      ")}
      <div class="card card-ink reveal" style="display:flex;flex-direction:column;justify-content:space-between;gap:1.2rem">
        <p style="color:var(--text);font-size:1.1rem;font-weight:500">${L("نلتزم بتقديم مساعداتنا بأقصى درجات المسؤولية، واضعين سلامة الإنسان وكرامته فوق كل اعتبار.", "Support is delivered responsibly, with care for safety and dignity.")}</p>
        <a class="btn btn-primary" href="donate.html">${I("heart")}${L("تبرع الآن", "Donate Now")}</a>
      </div>
    </div>
  </div>
</section>

<section class="section bg-soft" id="about">
  <div class="container">
    <div class="split">
      <div class="frame-accent reveal">
        <div class="media-frame" style="aspect-ratio:4/5"><img src="assets/img/photos/gaza-team-volunteers.jpg" alt="" loading="lazy"></div>
      </div>
      <div>
        <div class="sec-head reveal" style="margin-bottom:2rem">
          <span class="eyebrow">${L("قصتنا وأثرنا", "Our story and impact")}</span>
          <h2>${L("عن هاند چودنس", "About Hand of Goodness")}</h2>
          ${ALT("عن هاند چودنس", "About Hand of Goodness")}
          ${P("وُلدت من قلب غزة في يوليو 2024، نحوّل الألم إلى أمل بالرحمة والفعل.", "Born from the heart of Gaza in July 2024, transforming pain into hope through compassion and action.", "lead")}
        </div>
        <div class="stack">
          <div class="feature-row reveal">
            <div class="icon-box">${I("heart")}</div>
            <div><h3>${L("دعمكم يُحدث فرقًا", "Why Your Support Matters")}</h3>
            ${P("لولا مؤازرتكم لما رأى هذا العمل النور. عطاؤكم يحوّل النوايا إلى أفعال، والآمال إلى واقعٍ ملموس.", "Without the support of compassionate donors, none of this work would be possible. Your generosity is what turns intention into action and hope into reality.")}
            ${P("ما انطلق يومًا كمبادرة متواضعة، كبُر واتسع بفضل وقوفكم معنا. واليوم، نمضي معاً في مسيرتنا، نلبي النداء، ونشدُّ أزر أهلنا في غزة.", "What began as a small act of kindness has grown because people like you chose to care. Together, we continue to move, respond, and stand with Gaza.")}</div>
          </div>
          <div class="feature-row reveal">
            <div class="icon-box ink">${I("quote", "i-fill")}</div>
            <div><h3>${L("رسالتنا", "Our Mission")}</h3>
            ${P("نُحيي الأمل ونصون كرامة العائلات والأطفال في غزة، من خلال إغاثةٍ إنسانية وبرامج تعليمية ودعمٍ مجتمعيّ، نرتكز فيه على أسمى معايير الشفافية، والرعاية، والاحترام.", "We restore hope and dignity to children and families in Gaza through humanitarian relief, education, and community-led support, delivered with transparency, care, and respect.")}
            ${P("نؤمنُ يقينًا أن العطاء الحقيقي هو ما يصون عزة النفس ويسمو بالإنسان، لا ما ينالُ منه. لذا، نجعل من الكرامة والثقة المتبادلة حجر الزاوية في كل يدٍ نمدّها، وفي كل استجابةٍ نقدمها.", "We believe aid should uplift, not diminish. Every response we deliver is rooted in dignity and trust.")}</div>
          </div>
        </div>
        <div class="btn-row reveal" style="margin-top:1.8rem">
          <a class="btn btn-dark btn-lg" href="donate.html">${I("heart")}${L("تبرّع الآن", "Donate Now")}</a>
          <a class="link-arrow" href="about.html">${L("انضم إلينا في صنع الفرق.", "Join us in making a difference.")}${I("arrow-right", "flip")}</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container split">
    <div>
      ${secHead({ eyebrow: ["منهجيتنا", "Our approach"], title: ["طريقة عملنا", "How We Work"], center: false })}
      <div class="feature-list">
        ${how.map(([ic, ta, te, da, de]) => `<div class="feature-row reveal"><div class="icon-box">${I(ic)}</div><div><h3>${L(ta, te)}</h3>${P(da, de)}</div></div>`).join("\n        ")}
      </div>
    </div>
    <div class="frame-accent reveal">
      <div class="media-frame" style="aspect-ratio:4/5"><img src="assets/img/photos/gaza-food-aid.jpg" alt="" loading="lazy"></div>
    </div>
  </div>
</section>

<section class="video-band">
  <img src="assets/img/photos/children-supplies.jpg" alt="" loading="lazy">
  <div class="container reveal">
    <h2>${L("شاهد أثرنا في غزة", "Witness Our Impact in Gaza")}</h2>
    ${P("كل تبرع يخلق تغييراً حقيقياً. شاهد كيف يحوّل دعمك الحياة ويجلب الأمل للعائلات في غزة.", "Every donation creates real change. See how your support transforms lives and brings hope to families in Gaza.")}
    <div class="btn-row center" style="margin-top:1.6rem"><a class="btn btn-primary btn-lg" href="gallery.html">${I("play", "i-fill")}${L("اكتشف أعمالنا", "See Our Work")}</a></div>
  </div>
</section>

<section class="section" id="gallery">
  <div class="container">
    ${secHead({ eyebrow: ["من الميدان", "From the field"], title: ["معرض الأعمال", "Work Gallery"], lead: ["شاهد أعمالنا الإنسانية في غزة من خلال الصور والفيديوهات التي توثق تأثيرنا والأمل الذي نجلبه للعائلات", "See our humanitarian work in Gaza through photos and videos documenting our impact and the hope we bring to families."] })}
    ${galleryFilters("home-gallery-filters")}
    <div class="gallery-grid" id="home-gallery"></div>
    <div class="btn-row center" style="margin-top:2rem"><a class="btn btn-outline btn-lg" href="gallery.html">${I("external")}${L("عرض المعرض الكامل", "View Complete Gallery")}</a></div>
  </div>
</section>

<section class="section bg-soft" id="testimonials">
  <div class="container">
    ${secHead({ eyebrow: ["آراء", "Testimonials"], title: ["ماذا يقول الناس عنّا", "What people say about us"], lead: ["أصوات من الداعمين والمتطوعين والمستفيدين من حول العالم.", "Voices from supporters, volunteers and beneficiaries around the world."] })}
    <div class="grid grid-3" id="home-reviews"></div>
    <div class="btn-row center" style="margin-top:2rem">
      <a class="link-arrow" href="reviews.html">${L("اقرأ جميع الآراء", "Read all reviews")}</a>
    </div>
  </div>
</section>

<section class="section">
  <div class="container grid grid-2" style="align-items:stretch">
    <div class="cta-panel brand reveal">
      <img class="deco" src="assets/img/brand/logo.png" alt="">
      <span class="eyebrow" style="color:var(--ink)">${L("Stand With Gaza — Take Action", "ساند غزة.. كن شريك الأثر")}</span>
      <h2>${L("ساند غزة.. كن شريك الأثر", "Stand With Gaza — Take Action")}</h2>
      ${P("الاحتياجات هائلة، لكن قوتنا في تكاتفنا تفوق كل التحديات.", "The needs are real, and so is the power of standing together.", "lead")}
      ${P("يمكنك أن تضع بصمتك وتكون جزءًا من هذا العطاء عبر:", "You can be part of this work by:")}
      <ul class="ways">
        <li><span class="num">1</span>${L("الدعم المادي: لتمويل مشاريعنا التي تحفظ كرامة الإنسان.", "Donating to support dignity-first projects")}</li>
        <li><span class="num">2</span>${L("المناصرة والتطوع: عبر نشر الرسالة أو تسخير مهاراتك لخدمة القضية.", "Getting involved through advocacy or skills")}</li>
        <li><span class="num">3</span>${L("عقد الشراكات: لنتعاون معًا في توسيع نطاق العمل الإنساني وتعميق أثره.", "Partnering with us to expand humanitarian impact")}</li>
      </ul>
      <p style="font-weight:700">${L("بجهودكم نصنع الفرق، وبعطائكم نحيي الأمل.", "Every action matters. Every supporter counts.")}</p>
      <a class="btn btn-dark btn-lg" href="donate.html">${I("heart")}${L("تبرع الآن", "Donate Now")}</a>
    </div>
    <div class="cta-panel ink reveal" style="display:flex;flex-direction:column;justify-content:center">
      <img class="deco" src="assets/img/brand/logo.png" alt="">
      ${I("quote", "i-fill")}
      <h2 style="color:inherit;margin-top:1rem">${L("معًا.. نستمر في العطاء", "Together, We Keep Hope Moving")}</h2>
      ${ALT("معًا.. نستمر في العطاء", "Together, We Keep Hope Moving")}
      ${P("نشأت مؤسسة هاند چودنس (يد الخير) بفضل إيمانكم بجدوى التكاتف، وهو مستمر بوقفتكم معنا. لسنا أبطالًا ولا مجرد مشاهدين.. نحن شركاء في عمل الخير. بدعمكم، يواصل هذا العمل مسيره، بكل مسؤولية وأمل لا ينقطع.", "Hand of Goodness exists because people choose to stand together. Not as heroes, and not as spectators, but as partners in dignity and care. With your support, this work continues... quietly, responsibly, and with hope.", "lead")}
    </div>
  </div>
</section>

<section class="section bg-soft" id="partners">
  <div class="container">
    ${secHead({ eyebrow: ["شركاؤنا", "Partners"], title: ["شراكات موثوقة.. وأثر يتجاوز الحدود", "Trusted Partners &amp; Collaborations"], lead: ["نتعاون مع نخبة من الشركاء المحليين والدوليين لتعزيز التنسيق وتوسيع نطاق الأثر، مع تمسكنا بهويتنا كمبادرة محلية تنبع من قلب المجتمع وتعمل لأجله.", "We collaborate with trusted community and international partners to strengthen coordination and extend reach, while remaining locally led and community-focused."] })}
    <div id="home-partners"></div>
    ${P("إنّ سخاء متبرعينا هو الضمانة الحقيقية لاستدامة عملنا في الميدان واستمرار عطائنا.", "Donor generosity sustains our work on the ground.", "center muted reveal")}
  </div>
</section>

<section class="section bg-ink" id="join">
  <div class="container split">
    <div class="reveal">
      <span class="eyebrow">${I("sparkles")} ${L("انضم إلى الحركة", "Join the movement")}</span>
      <h2>${L('كن <span class="hl">متطوعًا</span> معنا', 'Become a <span class="hl">volunteer</span> with us')}</h2>
      ${ALT("كن متطوعًا معنا", "Become a volunteer with us")}
      ${P("امنحنا وقتك ومهاراتك وقلبك لقضية تمسّ الحياة. حدّثنا قليلًا عنك وكيف تودّ المساعدة — وسيتواصل فريقنا معك عبر البريد أو واتساب لمناقشة طلبك.", "Lend your time, skills, and heart to a cause that touches lives. Tell us a little about you and how you would like to help — our team will reach out by email or WhatsApp to chat about your application.", "lead")}
      <ul class="check-list" style="margin:1.6rem 0 2rem">
        <li>${I("check")}<span><strong>${L("اصنع أثرًا حقيقيًا", "Make real impact")}</strong> — ${L("كل مساهمة تساعد في إيصال العون إلى حيث تشتدّ الحاجة إليه.", "every contribution helps deliver aid where it matters most.")}</span></li>
        <li>${I("check")}<span><strong>${L("انضم إلى فريق عالمي", "Join a global team")}</strong> — ${L("متطوعون من جميع أنحاء العالم يدعمون مهامنا.", "volunteers from all over the world powering our missions.")}</span></li>
        <li>${I("check")}<span><strong>${L("التزام مرن", "Flexible commitment")}</strong> — ${L("ساهم بالطريقة وبالقدر من الوقت الذي يناسبك.", "contribute the way and the amount of time that suits you.")}</span></li>
      </ul>
      <div class="btn-row">
        <a class="btn btn-primary btn-lg" href="volunteer.html">${L("قدّم طلبك الآن", "Apply now")}${I("arrow-right", "flip")}</a>
        <a class="link-arrow" href="about.html">${L("تعرّف علينا أكثر", "Learn more about us")}</a>
      </div>
    </div>
    <div class="card card-ink reveal">
      <div class="member-head" style="margin-bottom:1.4rem"><div class="icon-box" style="margin:0">${I("hand-heart")}</div><div><p style="margin:0;color:var(--muted);font-size:.9rem">${L("كيف يعمل ذلك", "How it works")}</p><h3 style="margin:0">${L("ثلاث خطوات بسيطة", "Three simple steps")}</h3></div></div>
      <ol class="steps">
        <li class="step"><span class="n">1</span><div><h4>${L("املأ النموذج", "Fill out the form")}</h4><p>${L("أخبرنا من أنت وما خلفيتك وكيف تودّ المساعدة.", "Share who you are, your background, and how you'd like to help.")}</p></div></li>
        <li class="step"><span class="n">2</span><div><h4>${L("نحن نتواصل معك", "We get in touch")}</h4><p>${L("سيتواصل فريقنا معك عبر البريد أو واتساب لمعرفة المزيد.", "Our team will reach out by email or WhatsApp to learn more.")}</p></div></li>
        <li class="step"><span class="n">3</span><div><h4>${L("ابدأ صنع الأثر", "Start making impact")}</h4><p>${L("بعد انضمامك، ستشارك في مهامنا وفريقنا.", "Once onboarded, you'll join our missions and our team.")}</p></div></li>
      </ol>
    </div>
  </div>
</section>

<section class="section-tight bg-brand">
  <div class="container newsletter">
    <div>
      <h2 style="margin-bottom:.4rem">${L("النشرة البريدية", "Newsletter")}</h2>
      ${P("تواصل على اطلاع بآخر أخبار حملاتنا وأثرها في غزة.", "Get updates on our campaigns and impact in Gaza.", "lead")}
    </div>
    <form class="newsletter-form" novalidate>
      <label class="sr-only" for="nl-email">${L("البريد الإلكتروني", "Email")}</label>
      <input class="input" id="nl-email" type="email" required autocomplete="email" dir="ltr" placeholder="you@example.com">
      <label class="sr-only" for="nl-name">${L("الاسم (اختياري)", "Name (optional)")}</label>
      <input class="input" id="nl-name" name="name" type="text" autocomplete="name" ${attr("placeholder", "الاسم (اختياري)", "Name (optional)")}>
      <button class="btn btn-dark" type="submit">${L("اشترك", "Subscribe")}</button>
      <p class="msg" role="status" aria-live="polite"></p>
      <p class="form-note" style="grid-column:1/-1;color:#3c3a12;margin:0">${L("نستخدم بريدك فقط لتحديثات يد الخير. يمكنك إلغاء الاشتراك في أي وقت.", "We only use your email for Hand of Goodness updates. You can unsubscribe anytime.")}</p>
    </form>
  </div>
</section>
`,
});

/* ======================================================================
   ABOUT
   ====================================================================== */
const values = [
  ["heart", "صون الكرامة الإنسانية", "Human Dignity", "نؤمن أن لكل إنسان حقًا أصيلًا في الاحترام، والرعاية، والخصوصية، ونعمل على تعزيز هذا الحق في كل خطوة.", "Every person deserves respect, care, and privacy."],
  ["eye", "الشفافية والمصداقية", "Transparency and Credibility", "نلتزم بأعلى معايير المسؤولية، ونتواصل بوضوح وصدق تام مع كافة داعمينا وشركائنا.", "We act responsibly and communicate openly and honestly with our supporters and partners."],
  ["users", "تمكين المجتمع", "Community Empowerment", "نؤمن بأن المجتمعات المحلية هي الركيزة الأساسية والمنطلق الحقيقي لأي عمل إنساني مستدام وناجح.", "Local communities are central to sustainable humanitarian action."],
  ["shield", "المسؤولية الأخلاقية", "Humanitarian Responsibility", "نلتزم بمبدأ عدم إلحاق الضرر، ونتبنى أفضل الممارسات الأخلاقية التي تضمن سلامة وأمان المستفيدين.", "Our work follows a do-no-harm approach and adheres to ethical practices."],
];
const approach = [
  ["سيادة القرار المحلي: تنبثق قراراتنا من رؤية القيادة المحلية والمشاركة المجتمعية الفاعلة.", "Local leadership and community participation guide decision-making"],
  ["التنفيذ الميداني المباشر: نصل بمساعداتنا إلى مستحقيها مباشرة عبر فرقنا العاملة في الميدان لضمان الأمانة والسرعة.", "Humanitarian support is delivered directly by our field teams"],
  ["الاستحقاق المبني على الأولوية: نمنح الأولوية للفئات الأشد تضررًا والأكثر احتياجًا وفق معايير دقيقة.", "Assistance is prioritized based on need and vulnerability"],
  ["استجابة عاجلة وأثر مستدام: نلبي النداء في الأزمات الطارئة، بالتوازي مع برامج دعم مجتمعي تهدف إلى الأثر طويل الأمد.", "Both urgent relief and longer-term community support are addressed"],
  ["صون الكرامة والخصوصية: نلتزم بأعلى معايير السلامة واحترام الخصوصية في كافة مراحل عملنا.", "Safety, privacy, and dignity are upheld at every stage"],
];
layout({
  file: "about.html", page: "about", active: "about",
  titleAr: "من نحن | هاند چودنس (يد الخير)", titleEn: "About Us | Hand of Goodness",
  descAr: "تعرّف على هاند چودنس (يد الخير): مؤسسة غير ربحية مجتمعية من غزة، مسجلة رسميًا، تعمل منذ يوليو 2024 بقيم الكرامة والشفافية والمسؤولية.",
  descEn: "Meet Hand of Goodness: a registered, community-led humanitarian organization from Gaza working since July 2024 with dignity, transparency and responsibility.",
  body: `
${pageHero({ eyebrow: ["قصتنا", "Our story"], title: ["من نحن", "Who We Are"], img: "assets/img/photos/gaza-food-aid.jpg",
  lead: ["هاند چودنس (يد الخير) – مؤسسية غير ربحية محلية تنبض بروح المجتمع وتستمد قوتها من تكاتفه. انطلقت مسيرتنا في يوليو 2024، من قلب المعاناة وسط الحرب على غزة، كمبادرةٍ ولدت من رحم المعاناة لتمد يد العون للأطفال والعائلات، بقيمٍ ترتكز على الكرامة، والمسؤولية، والاحترام التام.", "Hand of Goodness is a community-led humanitarian organization founded in July 2024, during the war in Gaza, as a local effort to extend a hand of care to children and families guided by dignity, responsibility, and respect."] })}

<section class="section-tight">
  <div class="container">
    <div class="grid grid-3" aria-hidden="true">
      <div class="media-frame reveal" style="aspect-ratio:4/3"><img src="assets/img/photos/gaza-food-aid.jpg" alt="" loading="lazy"></div>
      <div class="media-frame reveal" style="aspect-ratio:4/3"><img src="assets/img/photos/gaza-water-aid.jpg" alt="" loading="lazy"></div>
      <div class="media-frame reveal" style="aspect-ratio:4/3"><img src="assets/img/photos/gaza-children-aid.jpg" alt="" loading="lazy"></div>
    </div>
    <div class="container-sm" style="margin:3rem auto 0">
      <div class="stack lead reveal">
        ${P("نحن مؤسسة مسجلة قانونيًا لدى الدوائر الرسمية في رام الله، ونعتمد في عملنا نهجًا ميدانيًا يضع الاحتياجات الفعلية لأهلنا على رأس الأولويات، مع الالتزام بأخلاقيات العمل الإنساني ومعايير الشفافية.", "We are legally registered with the Government of Ramallah and operate through a locally driven approach that prioritizes real needs, ethical practice, and transparent action.")}
        ${P('<span class="hl">ينطلق عملنا من إيمان راسخ بأن العطاء الحقيقي هو ما يصون عزة النفس ولا ينال منها</span>، وأن التغيير المنشود يُبنى بجسور الثقة وفعل الخير المشترك.', 'Our work is grounded in a simple belief: <span class="hl">humanitarian support should restore dignity, not diminish it</span>, and meaningful change is built through trust and collective goodwill.')}
      </div>
    </div>
  </div>
</section>

<section class="section bg-soft">
  <div class="container split">
    <div class="reveal">
      <div class="icon-box">${I("leaf")}</div>
      <h2>${L("بداية القصة", "Why We Exist")}</h2>
      ${ALT("بداية القصة", "Why We Exist")}
      <div class="stack">
        ${P("بدأت هاند چودنس (يد الخير) من أفعال خير بسيطة، في وقت كان فيه التكاتف هو طوق النجاة الوحيد.", "Hand of Goodness began with small acts of kindness at a time when communities needed each other most.", "lead")}
        ${P("ومع تعطّل تفاصيل الحياة اليومية في غزة وتفاقم الصعاب، اخترنا أن نركز على تقديم دعم عملي وإنساني ملموس، يساعد العائلات على تأمين احتياجاتها الأساسية، بمنهجيةٍ تحفظ كرامتهم وتصون عزة نفوسهم. وبدلاً من الاكتفاء برواية مآسي الأزمة، نحرص أن يكون عملنا تجسيدًا حيًا للأمل، وقوة الإرادة، وقيمة التكافل المجتمعي.", "As daily life in Gaza became increasingly disrupted, we focused on practical, humane support that helps families meet their essential needs while maintaining their dignity. Instead of focusing on crisis narratives, our work highlights hope, continuity, and the strength of community care.")}
        ${P("إن كل خطوة نخطوها اليوم ما كانت لترى النور لولا شراكة داعمينا الذين اختاروا الوقوف معنا بوعي تام ومسؤولية صادقة.", "Every step forward is made possible through the partnership of donors and supporters who choose to stand with intention and responsibility.")}
      </div>
    </div>
    <div class="reveal">
      <h3>${L("تعريف بهاند چودنس (يد الخير)", "Introduction to Hand of Goodness")}</h3>
      ${ALT("تعريف بهاند چودنس (يد الخير)", "Introduction to Hand of Goodness")}
      <div class="frame-accent"><div class="media-frame" style="aspect-ratio:16/10">
        <video src="assets/video/handgoodness-introduction.mp4" poster="assets/img/photos/children-supplies.jpg" controls playsinline preload="none" ${attr("aria-label", "تعريف بهاند چودنس (يد الخير)", "Introduction to Hand of Goodness")}></video>
      </div></div>
    </div>
  </div>
</section>

<section class="video-band">
  <img src="assets/img/photos/gaza-team-volunteers.jpg" alt="" loading="lazy">
  <div class="container reveal">
    <span class="eyebrow">${L("Our Mission", "رسالتنا")}</span>
    <h2>${L("رسالتنا", "Our Mission")}</h2>
    ${P("تتمثل رسالتنا في إحياء الأمل وصون كرامة الأطفال والعائلات في غزة، من خلال تقديم الدعم الإنساني، والتعليم، ومبادرات الإغاثة، وترميم المآوي، مرتكزين في ذلك على أسمى قيم الشفافية، والرعاية، والاحترام.", "Our mission is to restore hope and dignity to children and families in Gaza through humanitarian support, education, relief efforts, and home restoration delivered with care, transparency, and respect.")}
    ${P("هذه الرسالة هي البوصلة التي توجه خطانا ومنهجية عملنا، لنضمن أن كل يدٍ نمدها هي يد تسمو بالإنسان، وتعزز صمود المجتمع في وجه التحديات.", "This mission guides both our actions and our approach, ensuring that assistance uplifts individuals and strengthens community resilience.")}
  </div>
</section>

<section class="section">
  <div class="container container-sm">
    <div class="sec-head reveal" style="margin-bottom:2rem">
      <div class="icon-box">${I("target")}</div>
      <h2>${L("منهجية عملنا", "Our Approach")}</h2>
      ${ALT("منهجية عملنا", "Our Approach")}
      ${P("نعتمد نهجًا مجتمعيًا يستمد قوته من درايتنا بواقع أهل غزة، ومن التواصل المباشر والمستمر مع الناس في الميدان.", "Our approach is community-based, guided by local insights and direct engagement.", "lead")}
    </div>
    <ul class="check-list reveal">
      ${approach.map(([a, e]) => `<li>${I("check")}<span>${L(a, e)}</span></li>`).join("\n      ")}
    </ul>
    <div class="card reveal" style="margin-top:2rem;border-inline-start:5px solid var(--brand)">
      ${P("إن أهلنا في غزة ليسوا مجرد مستفيدين، بل هم شركاء حقيقيون، تصيغ أصواتهم وتطلعاتهم ملامح استجابتنا.", "Community members are not just passive recipients of aid; they are active participants whose voices help shape our response.", "lead")}
    </div>
  </div>
</section>

<section class="section bg-soft">
  <div class="container">
    ${secHead({ eyebrow: ["ما نؤمن به", "What we stand for"], title: ["قيمنا الجوهرية", "Our Values"], lead: ["نرتكز في كافة أعمالنا على مبادئ راسخة، تشكل هويتنا وتوجه بوصلتنا الإنسانية:", "We are guided by clear principles in everything we do:"] })}
    <div class="grid grid-4">
      ${values.map(([ic, ta, te, da, de]) => `<div class="card hover reveal"><div class="icon-box">${I(ic)}</div><h3>${L(ta, te)}</h3>${P(da, de)}</div>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container split top">
    <div class="reveal">
      <div class="icon-box">${I("shield")}</div>
      <h2>${L("المساءلة وبناء الثقة", "Accountability and Trust")}</h2>
      ${ALT("المساءلة وبناء الثقة", "Accountability and Trust")}
      <div class="stack">
        ${P("نؤمن يقينًا أن الثقة هي حجر الزاوية في العمل الإنساني، وهي لا تُمنح هبة بل تُكتسب بالعمل الدؤوب، لذا تلتزم مؤسسة هاند چودنس (يد الخير) بنهج تواصل مسؤول، وإجراءات شفافة، وتعلّم مستمر لتطوير أدائنا. نلتزم بتزويد داعمينا بتحديثات وتقارير دورية توثق مسار العطاء وأثره. كما خصصنا قناة سرية للملاحظات والشكاوى، متاحة لكل من نخدمهم وداعمينا على حد سواء، لضمان أعلى مستويات النزاهة والمساءلة.", "We understand that trust is essential and must be earned. Hand of Goodness is dedicated to responsible communication, transparent operations, and continuous learning. We provide regular updates and reports to our supporters and have established a confidential feedback and complaints channel that is accessible to those we serve and those who support us to ensure accountability and integrity.")}
        ${P("نحرص على مشاركة المعلومات بوعي تام، موازنين بدقة بين مبدأ الشفافية وبين ضرورة الحفاظ على سلامة وخصوصية فرقنا الميدانية وأهلنا المستفيدين.", "We share information thoughtfully, balancing openness with the safety of both beneficiaries and field teams.")}
      </div>
    </div>
    <div class="approval reveal">
      <h3>${L("الاعتماد الرسمي", "Official Approval")}</h3>
      <p class="muted">${L("دولة فلسطين – وزارة الداخلية", "State of Palestine – Ministry of Interior")}</p>
      <button type="button" class="g-item" style="aspect-ratio:auto;width:100%" data-lightbox="assets/img/photos/approuve.jpg" ${attr("aria-label", "عرض وثيقة الاعتماد الرسمي", "View official approval document")}>
        <img src="assets/img/photos/approuve.jpg" alt="" width="1350" height="1800" loading="lazy">
      </button>
    </div>
  </div>
</section>

<section class="section bg-soft">
  <div class="container">
    <div class="statement reveal">
      ${I("quote", "i-fill")}
      ${P("نشأت هاند چودنس (يد الخير) لأن ثمة قلوبًا اختارت أن تبادر، ونفوسًا آمنت بقيمة العطاء الواعي الممزوج بالأمل. ومعاً، نواصل مسيرتنا بكل مسؤولية، مسترشدين بقيم الكرامة الإنسانية، ومؤمنين بأن الخير المشترك هو السبيل الأسمى للتغيير.", "Hand of Goodness exists because people choose to care with humility, intention, and hope. Together, we continue this work responsibly, guided by dignity and collective goodwill.")}
      <div class="btn-row center" style="margin-top:2rem"><a class="btn btn-primary btn-lg" href="donate.html">${I("heart")}${L("ساند رسالتنا", "Support Our Mission")}${I("arrow-right", "flip")}</a></div>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   CAMPAIGNS
   ====================================================================== */
const cats = [
  ["baby", "رعاية الأم والطفل", "Mother &amp; Child Care", "دعم مخصص للأمهات والحوامل والأطفال بالمستلزمات الأساسية والدعم الغذائي.", "Dedicated support for mothers, expecting mothers, and children with essential supplies and nutritional support."],
  ["utensils", "الغذاء والتغذية", "Food &amp; Nutrition", "برامج شاملة لتوزيع الطعام تشمل المواد الخام والوجبات المطبوخة للعائلات النازحة.", "Comprehensive food distribution programs including raw materials and cooked meals for displaced families."],
  ["droplets", "المياه والصرف الصحي", "Water &amp; Sanitation", "ضمان الحصول على المياه النظيفة وموارد الصرف الصحي الأساسية لجميع العائلات.", "Ensuring access to clean water and essential sanitation resources for all families."],
  ["heart", "الاحتياجات الأساسية", "Basic Necessities", "توزيع المواد الأساسية مثل الخبز والدقيق ومواد الطبخ لضمان الأمن الغذائي.", "Distribution of essential staples like bread, flour, and cooking materials to ensure food security."],
  ["graduation-cap", "التعليم والتنمية", "Education &amp; Development", "دعم استمرار التعليم من خلال المستلزمات التعليمية والخيام والدروس الخصوصية للطلاب.", "Supporting continued learning through educational supplies, tents, and tutoring for students."],
  ["shield", "الإغاثة الطارئة", "Emergency Relief", "استجابة سريعة للأزمات الإنسانية الفورية وحالات الطوارئ في غزة.", "Rapid response to immediate humanitarian crises and emergency situations in Gaza."],
];
layout({
  file: "campaigns/index.html", page: "campaigns", active: "campaigns",
  titleAr: "جميع الحملات الإنسانية | هاند چودنس", titleEn: "All Humanitarian Campaigns | Hand of Goodness",
  descAr: "استكشف جميع مبادرات هاند چودنس الإنسانية لمساعدة العائلات النازحة في غزة: المأوى، الغذاء، المياه، التعليم، والدعم النفسي.",
  descEn: "Explore all Hand of Goodness humanitarian initiatives helping displaced families in Gaza: shelter, food, water, education and psychosocial support.",
  body: `
${pageHero({ eyebrow: ["حملاتنا", "Our campaigns"], title: ["جميع الحملات الإنسانية", "All Humanitarian Campaigns"], img: "assets/img/photos/water-distribution.jpg",
  lead: ["استكشف جميع مبادراتنا الإنسانية المتخصصة الهادفة لمساعدة العائلات النازحة في غزة. كل حملة مصممة لتلبية احتياجات حرجة وجلب الأمل لمن هم في محنة.", "Explore all of our specialized humanitarian initiatives aimed at helping displaced families in Gaza. Every campaign is designed to address critical needs and bring hope to those in distress."] })}

<section class="stats-band">
  <div class="container stats" style="grid-template-columns:repeat(3,1fr)">
    <div class="stat"><div class="stat-num" id="stat-campaigns" data-count="13">13</div><div class="stat-label">${L("حملات نشطة", "Active Campaigns")}</div></div>
    <div class="stat"><div class="stat-num" data-count="22000" data-suffix="+">22,000+</div><div class="stat-label">${L("مستفيد", "Beneficiaries")}</div></div>
    <div class="stat"><div class="stat-num" data-count="50" data-suffix="+">50+</div><div class="stat-label">${L("متطوع", "Volunteers")}</div></div>
  </div>
</section>

<section class="section">
  <div class="container">
    ${secHead({ title: ["تصفح حملاتنا", "Browse Our Campaigns"], lead: ["انقر على أي حملة لمعرفة المزيد وتقديم تبرع", "Click on any campaign to learn more and make a donation"], center: false })}
    <div class="camp-search" role="search">
      <label class="sr-only" for="camp-q">${L("ابحث في الحملات", "Search campaigns")}</label>
      ${I("search")}<input type="search" id="camp-q" autocomplete="off" ${attr("placeholder", "ابحث عن حملة: ماء، أيتام، طعام…", "Search: water, orphans, food…")}>
      <span class="camp-count muted" id="camp-count" aria-live="polite"></span>
      <button type="button" class="camp-clear" id="camp-clear" hidden ${attr("aria-label", "مسح البحث", "Clear search")}>${I("x")}</button>
    </div>
    <div class="grid grid-3" id="campaigns-grid"></div>
    <p class="empty" id="camp-none" hidden>${L("ما في حملة بهالاسم. جرّب كلمة ثانية.", "No campaign matches that. Try another word.")}</p>
  </div>
</section>

<section class="section bg-soft">
  <div class="container">
    ${secHead({ eyebrow: ["مجالات عملنا", "Where we work"], title: ["فئات الحملات", "Campaign Categories"] })}
    <div class="grid grid-3">
      ${cats.map(([ic, ta, te, da, de]) => `<div class="card hover reveal"><div class="icon-box">${I(ic)}</div><h3>${L(ta, te)}</h3>${P(da, de)}</div>`).join("\n      ")}
    </div>
  </div>
</section>

<section class="video-band">
  <img src="assets/img/photos/children-supplies.jpg" alt="" loading="lazy">
  <div class="container reveal">
    <h2>${L("شاهد أثرنا في غزة", "Witness Our Impact in Gaza")}</h2>
    ${P("كل تبرع يخلق تغييراً حقيقياً. شاهد كيف يحوّل دعمك الحياة ويجلب الأمل للعائلات في غزة.", "Every donation creates real change. See how your support transforms lives and brings hope to families in Gaza.")}
    <div class="btn-row center" style="margin-top:1.6rem"><a class="btn btn-primary btn-lg" href="gallery.html">${I("play", "i-fill")}${L("اكتشف أعمالنا", "See Our Work")}</a></div>
  </div>
</section>

<section class="section">
  <div class="container split">
    <div class="reveal">
      <div class="icon-box">${I("trending-up")}</div>
      <h2>${L("أثرنا الجماعي", "Our Collective Impact")}</h2>
      ${ALT("أثرنا الجماعي", "Our Collective Impact")}
      ${P("من خلال حملاتنا، أحدثت هاند چودنس فرقاً ملموساً في حياة آلاف الأشخاص في جميع أنحاء غزة. كل حملة مصممة بهدف محدد، تلبي احتياجات حقيقية يحددها فريقنا على الأرض.", "Through our campaigns, Hand of Goodness has made a tangible difference in the lives of thousands of people across Gaza. Every campaign is designed with a specific purpose, addressing real needs identified by our team on the ground.", "lead")}
    </div>
    <ul class="check-list reveal">
      <li>${I("check")}<span>${L("نهج شامل للمساعدات الإنسانية يغطي الغذاء والماء والرعاية الصحية والتعليم والإغاثة الطارئة", "Comprehensive approach to humanitarian aid covering food, water, healthcare, education, and emergency relief")}</span></li>
      <li>${I("check")}<span>${L("التواصل المباشر مع المجتمعات لضمان وصول المساعدات لمن هم في أمس الحاجة إليها", "Direct engagement with communities to ensure aid reaches those who need it most")}</span></li>
      <li>${I("check")}<span>${L("تقارير شفافة ومساءلة في كل مبادرة", "Transparent reporting and accountability in every initiative")}</span></li>
      <li>${I("check")}<span>${L("دعم مستمر وتكيف بناءً على الاحتياجات المتغيرة", "Continuous support and adaptation based on changing needs")}</span></li>
    </ul>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="cta-panel brand center reveal">
      <img class="deco" src="assets/img/brand/logo.png" alt="">
      <h2>${L("أحدث فرقاً اليوم", "Make a Difference Today")}</h2>
      ${P("اختر حملة تلامس قلبك وتبرع لمساعدة المحتاجين.", "Choose a campaign that resonates with your heart and make a donation to help those in need.", "lead")}
      <div class="btn-row center" style="margin-top:1.4rem"><a class="btn btn-dark btn-lg" href="donate.html">${I("heart")}${L("تبرع الآن", "Donate Now")}</a></div>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   CAMPAIGN DETAIL
   ====================================================================== */
// One static page per campaign: /campaigns/<slug>
// (campaigns added later in the dashboard are rendered by 404.html from the live API)
const escA = (s) => String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const HG = (() => {
  const sandbox = { window: {} };
  require("vm").runInNewContext(fs.readFileSync(path.join(OUT, "assets/js/data.js"), "utf8"), sandbox);
  return sandbox.window.HG_DATA;
})();
const usedSlugs = new Set();
HG.campaigns.forEach((c) => {
  let slug = slugify(c.title.en) || c.id;
  if (usedSlugs.has(slug)) throw new Error("duplicate campaign slug: " + slug);
  usedSlugs.add(slug);
  const shortDesc = (t) => String(t || "").replace(/\s+/g, " ").slice(0, 160);
  layout({
    file: `campaigns/${slug}.html`, page: "campaign", active: "campaigns", bodyAttrs: ` data-campaign-id="${escA(c.id)}"`,
    titleAr: escA(c.title.ar) + " | هاند چودنس", titleEn: escA(c.title.en) + " | Hand of Goodness",
    descAr: escA(shortDesc(c.desc.ar)), descEn: escA(shortDesc(c.desc.en)),
    body: `<div id="campaign-root"><section class="section"><div class="container center"><span class="spinner" style="margin:auto"></span></div></section></div>`,
    jsonld: { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: "https://handgoodness.org/" },
      { "@type": "ListItem", position: 2, name: "الحملات", item: "https://handgoodness.org/campaigns/" },
      { "@type": "ListItem", position: 3, name: c.title.ar, item: `https://handgoodness.org/campaigns/${slug}` }] },
  });
});
const CAMPAIGN_SLUGS = [...usedSlugs];

/* ======================================================================
   DONATE
   ====================================================================== */
const fld = (name, label, control, opts = {}) => `<div class="field${opts.full ? " full" : ""}" data-field="${name}">
  <label for="${opts.id}">${label}${opts.req ? ' <span class="req">*</span>' : ""}</label>
  ${control}
  ${opts.hint ? `<span class="hint">${opts.hint}</span>` : ""}
  <span class="error" role="alert"></span>
</div>`;
layout({
  file: "donate.html", page: "donate", active: "",
  titleAr: "تبرع لغزة الآن | هاند چودنس", titleEn: "Donate to Gaza | Hand of Goodness",
  descAr: "تبرع لحملات هاند چودنس في غزة عبر بنك فلسطين، البطاقة، العملات المشفرة، جوال باي وغيرها. 100% من التبرعات تذهب لإغاثة غزة.",
  descEn: "Donate to Hand of Goodness campaigns in Gaza via Bank of Palestine, card, crypto, Jawwal Pay and more. 100% of donations go to Gaza relief.",
  body: `
${pageHero({ eyebrow: ["تبرّع", "Donate"], title: ["تبرع لغزة الآن", "Donate to Gaza"], lead: ["اختر الحملة التي تود دعمها وطريقة التبرع الأنسب لك.", "Choose a campaign and the donation method that works best for you."] })}

<section class="section-tight">
  <div class="container">
    <div class="donate-layout donate-main">
      <div>
        <div class="card donate-step reveal" id="step-1">
          <div class="step-head"><span class="n">1</span><div><h2>${L("اختر الحملة", "Select Campaign")}</h2></div></div>
          <label class="sr-only" for="d-campaign">${L("اختر حملة", "Select a campaign")}</label>
          <select class="select" id="d-campaign"></select>
          <div class="campaign-preview" id="d-preview"></div>
        </div>

        <div class="card donate-step reveal" id="step-2">
          <div class="step-head"><span class="n">2</span><div><h2>${L("اختر طريقة الدفع", "Choose Payment Method")}</h2><p>${L("حدد كيف تريد التبرع", "Select how you want to donate")}</p></div></div>
          <div class="methods" id="d-methods" role="group" ${attr("aria-label", "طرق الدفع", "Payment methods")}></div>
          <div id="d-details" aria-live="polite"></div>
        </div>

        <form class="card donate-step reveal" id="donate-form" novalidate>
          <div class="step-head"><span class="n">3</span><div><h2>${L("أكمل تبرعك", "Complete Your Donation")}</h2><p>${L("أدخل بياناتك وارفع إيصال الدفع", "Fill in your details and upload payment receipt")}</p></div></div>
          <div id="donate-alert"></div>
          <div class="form-grid">
            ${fld("name", L("الاسم الكامل", "Full Name"), `<input class="input" id="d-name" autocomplete="name" dir="auto" ${attr("placeholder", "أدخل اسمك", "Enter your name")}>`, { id: "d-name", req: true })}
            ${fld("email", L("البريد الإلكتروني", "Email"), `<input class="input" id="d-email" type="email" autocomplete="email" dir="ltr" placeholder="your@email.com">`, { id: "d-email", req: true })}
            ${fld("country", L("البلد", "Country"), `<select class="select" id="d-country" autocomplete="country"></select>`, { id: "d-country", req: true })}
            ${fld("phone", L("رقم واتساب", "WhatsApp Number"), `<input class="input" id="d-phone" type="tel" autocomplete="tel" dir="ltr" placeholder="+970 59 000 0000">`, { id: "d-phone" })}
            ${fld("amount", L("مبلغ التبرع", "Donation Amount"), `<input class="input" id="d-amount" inputmode="decimal" dir="ltr" ${attr("placeholder", "مثال: 100 أو 250.50 (دولار أمريكي)", "e.g. 100 or 250.50 (USD)")}>`, { id: "d-amount", req: true, hint: L("المبلغ بالدولار الأمريكي (USD)", "Amount in US dollars (USD)") })}
            <div class="field"><span class="label" aria-hidden="true">&nbsp;</span><label class="checkbox"><input type="checkbox" id="d-zakat"> ${L("هذا التبرع زكاة", "This donation is Zakat")}</label></div>
            <div class="field full" data-field="receipt">
              <span class="label">${L("ارفع إيصال الدفع", "Upload Payment Receipt")} <span class="req">*</span></span>
              <label class="dropzone" id="d-receipt-zone" for="d-receipt">
                ${I("upload")}
                <strong class="dz-label">${L("انقر لرفع الإيصال", "Click to upload receipt")}</strong>
                <span class="hint">${L("PNG، JPG، أو PDF", "PNG, JPG, or PDF")}</span>
                <input class="sr-only" type="file" id="d-receipt" accept="image/png,image/jpeg,image/webp,application/pdf">
              </label>
              <span class="error" role="alert"></span>
            </div>
          </div>
          <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:1.5rem">${I("heart")}${L("إرسال التبرع", "Submit Donation")}</button>
        </form>
      </div>

      <aside class="summary">
        <div class="card">
          <h2 class="h3" style="font-size:1.2rem">${L("تبرعك", "Your Donation")}</h2>
          <div id="d-summary"></div>
          <div class="trust">${I("shield")}<div><strong>${L("مؤسسة موثقة", "Verified Organization")}</strong><br>${L("تبرعك آمن ويصل مباشرة لمن يحتاجه", "Your donation is secure and goes directly to those in need")}</div></div>
          <p class="center" style="margin-top:1rem;font-weight:600">${I("heart")} ${L("100% من التبرعات تذهب لإغاثة غزة", "100% of donations go to Gaza relief")}</p>
        </div>
      </aside>
    </div>

    <div class="card success-box" id="donate-success" hidden>
      <div class="ok">${I("check")}</div>
      <h2>${L("شكراً لك!", "Thank You!")}</h2>
      ${P("تم إرسال تبرعك بنجاح. سنقوم بمعالجته وإرسال تأكيد لك.", "Your donation has been submitted successfully. We will process it and send you a confirmation.", "lead")}
      <div style="max-width:420px;margin:1.5rem auto;text-align:start"><strong>${L("ملخص التبرع:", "Donation Summary:")}</strong><div class="summary" id="donate-success-summary" style="position:static"></div></div>
      <div class="btn-row center"><button class="btn btn-outline" type="button" id="donate-save">${I("download")}${L("احفظ الملخص (PDF)", "Save summary (PDF)")}</button><a class="btn btn-primary" href="index.html">${L("العودة للصفحة الرئيسية", "Return to Homepage")}</a></div>
      <div class="invite-box" id="donate-invite"></div>
      <div class="follow-us"><p class="muted">${L("تابعونا عشان تشوفوا أثر مساعدتكم أول بأول:", "Follow us to see the impact of your help:")}</p><div class="social">${socialLinks()}</div></div>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   GALLERY
   ====================================================================== */
layout({
  file: "gallery.html", page: "gallery", active: "gallery",
  titleAr: "معرض الأعمال | هاند چودنس", titleEn: "Our Gallery | Hand of Goodness",
  descAr: "صور وفيديوهات توثق رحلة هاند چودنس الإنسانية في غزة. كل صورة تحكي قصة أمل وصمود.",
  descEn: "Photos and videos documenting Hand of Goodness' humanitarian journey in Gaza. Every image tells a story of hope and resilience.",
  body: `
${pageHero({ eyebrow: ["من الميدان", "From the field"], title: ["معرض الأعمال", "Our Gallery"], img: "assets/img/photos/gaza-children-aid.jpg",
  lead: ["استكشف صورنا وفيديوهاتنا التي توثق رحلتنا الإنسانية في غزة. كل صورة تحكي قصة أمل وصمود.", "Explore our photos and videos documenting our humanitarian journey in Gaza. Every image tells a story of hope and resilience."] })}
<section class="section">
  <div class="container">
    <div class="filters" id="gallery-filters" role="group" ${attr("aria-label", "تصفية المعرض", "Filter gallery")}>
      <button type="button" class="chip" data-filter="ALL" aria-pressed="true">${I("grid")}${L("الكل", "All")} <span class="count" data-count-of="ALL"></span></button>
      <button type="button" class="chip" data-filter="IMAGE" aria-pressed="false">${I("image")}${L("صور", "Photos")} <span class="count" data-count-of="IMAGE"></span></button>
      <button type="button" class="chip" data-filter="VIDEO" aria-pressed="false">${I("film")}${L("فيديوهات", "Videos")} <span class="count" data-count-of="VIDEO"></span></button>
    </div>
    <div class="gallery-grid" id="gallery-grid"></div>
  </div>
</section>
`,
});

/* ======================================================================
   VOLUNTEER
   ====================================================================== */
layout({
  file: "volunteer.html", page: "volunteer", active: "",
  titleAr: "كن متطوعًا معنا | هاند چودنس", titleEn: "Become a Volunteer | Hand of Goodness",
  descAr: "قدّم طلب التطوع مع هاند چودنس (يد الخير) وكن جزءًا من فريق يصنع أثرًا حقيقيًا في غزة.",
  descEn: "Apply to volunteer with Hand of Goodness and join a team making real impact in Gaza.",
  body: `
${pageHero({ eyebrow: ["طلب التطوع", "Volunteer application"], title: ["كن متطوعًا معنا", "Become a volunteer with us"], back: ["index.html", "العودة إلى الرئيسية", "Back to home"],
  lead: ["املأ النموذج أدناه وسيعود فريقنا إليك عبر البريد أو واتساب. تبقى معلوماتك سرّية.", "Fill out the form below and our team will get back to you by email or WhatsApp. Your information stays confidential."] })}
<section class="section-tight">
  <div class="container">
    <div class="donate-layout">
      <div>
        <div class="card success-box" id="volunteer-success" hidden>
          <div class="ok">${I("check")}</div>
          <h2>${L("شكرًا لتقديم طلبك!", "Thank you for applying!")}</h2>
          ${P("لقد استلمنا طلبك وسيتواصل معك فريقنا قريبًا عبر البريد أو واتساب. نتطلع لمعرفة المزيد عنك.", "We received your application and our team will reach out to you shortly by email or WhatsApp. We can't wait to hear more from you.", "lead")}
          <div class="btn-row center"><a class="btn btn-outline" href="index.html">${L("العودة إلى الرئيسية", "Back to home")}</a><button class="btn btn-primary" type="button" id="volunteer-again">${L("إرسال طلب آخر", "Submit another application")}</button></div>
          <div class="follow-us"><p class="muted">${L("تابعونا عشان تشوفوا أثر مساعدتكم أول بأول:", "Follow us to see the impact of your help:")}</p><div class="social">${socialLinks()}</div></div>
        </div>
        <form class="form-card" id="volunteer-form" novalidate>
          <div id="volunteer-alert"></div>
          <div class="step-head"><span class="n">${I("hand-heart")}</span><div><h2>${L("عنك", "About you")}</h2><p>${L("ساعدنا على التعرّف عليك", "Help us get to know you")}</p></div></div>
          <div class="form-grid">
            ${fld("name", L("الاسم الكامل", "Full name"), `<input class="input" id="v-name" autocomplete="name" dir="auto">`, { id: "v-name", req: true })}
            ${fld("email", L("البريد الإلكتروني", "Email"), `<input class="input" id="v-email" type="email" autocomplete="email" dir="ltr" placeholder="you@example.com">`, { id: "v-email", req: true })}
            ${fld("phone", L("الهاتف / واتساب", "Phone / WhatsApp"), `<input class="input" id="v-phone" type="tel" autocomplete="tel" dir="ltr" placeholder="+1 555 000 0000">`, { id: "v-phone", req: true, hint: L("أضف رمز البلد، مثلاً +212 6 12 34 56 78", "Include country code, e.g. +212 6 12 34 56 78") })}
            ${fld("country", L("البلد", "Country"), `<select class="select" id="v-country" autocomplete="country"></select>`, { id: "v-country", req: true })}
            ${fld("address", L("العنوان", "Address"), `<input class="input" id="v-address" autocomplete="street-address" dir="auto">`, { id: "v-address", full: true, hint: L("المدينة، المنطقة، البلد — كل ما يساعدنا على تحديد موقعك للمهام القريبة.", "City, area, country — whatever helps us locate you for nearby missions.") })}
            ${fld("about", L("نبذة عنك", "About you"), `<textarea class="textarea" id="v-about" rows="4" maxlength="2000" dir="auto"></textarea>`, { id: "v-about", req: true, full: true, hint: L("نبذة قصيرة: من أنت، خلفيتك، مهاراتك.", "A short bio: who you are, your background, your skills.") })}
          </div>
          <div class="step-head" style="margin-top:2rem"><span class="n">${I("sparkles")}</span><div><h2>${L("دوافعك", "Your motivation")}</h2><p>${L("أخبرنا لماذا وكيف ترغب في المساعدة", "Tell us why and how you want to help")}</p></div></div>
          <div class="form-grid">
            ${fld("why", L("لماذا تودّ الانضمام إلينا؟", "Why do you want to join us?"), `<textarea class="textarea" id="v-why" rows="4" maxlength="2000" dir="auto"></textarea>`, { id: "v-why", req: true, full: true })}
            ${fld("how", L("كيف يمكنك مساعدتنا؟", "How can you help us?"), `<textarea class="textarea" id="v-how" rows="4" maxlength="2000" dir="auto"></textarea>`, { id: "v-how", req: true, full: true, hint: L("اللغات، المهارات، الساعات المتاحة، إجراءات محددة...", "Languages, skills, available hours, specific actions...") })}
          </div>
          <p class="form-note" style="margin-top:1.2rem">${L("بإرسال هذا النموذج، فإنك توافق على أن يتواصل فريقنا معك عبر البريد أو واتساب.", "By submitting this form you agree to be contacted by our team via email or WhatsApp.")}</p>
          <button class="btn btn-primary btn-lg btn-block" type="submit">${L("أرسل طلبي", "Submit my application")}</button>
        </form>
      </div>
      <aside class="summary">
        <div class="card">
          <h2 style="font-size:1.2rem">${L("ثلاث خطوات بسيطة", "Three simple steps")}</h2>
          <ol class="steps" style="margin-top:1rem">
            <li class="step"><span class="n">1</span><div><h4>${L("املأ النموذج", "Fill out the form")}</h4><p>${L("أخبرنا من أنت وما خلفيتك وكيف تودّ المساعدة.", "Share who you are, your background, and how you'd like to help.")}</p></div></li>
            <li class="step"><span class="n">2</span><div><h4>${L("نحن نتواصل معك", "We get in touch")}</h4><p>${L("سيتواصل فريقنا معك عبر البريد أو واتساب لمعرفة المزيد.", "Our team will reach out by email or WhatsApp to learn more.")}</p></div></li>
            <li class="step"><span class="n">3</span><div><h4>${L("ابدأ صنع الأثر", "Start making impact")}</h4><p>${L("بعد انضمامك، ستشارك في مهامنا وفريقنا.", "Once onboarded, you'll join our missions and our team.")}</p></div></li>
          </ol>
        </div>
        <div class="card" style="margin-top:1rem">
          <ul class="check-list">
            <li>${I("check")}<span><strong>${L("اصنع أثرًا حقيقيًا", "Make real impact")}</strong></span></li>
            <li>${I("check")}<span><strong>${L("انضم إلى فريق عالمي", "Join a global team")}</strong></span></li>
            <li>${I("check")}<span><strong>${L("التزام مرن", "Flexible commitment")}</strong></span></li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   REVIEWS
   ====================================================================== */
layout({
  file: "reviews.html", page: "reviews", active: "",
  titleAr: "جميع الآراء | هاند چودنس", titleEn: "All Reviews | Hand of Goodness",
  descAr: "قصص حقيقية من أشخاص رافقوا هاند چودنس في طريقها.",
  descEn: "Real stories from people who have walked with Hand of Goodness.",
  body: `
${pageHero({ eyebrow: ["آراء", "Testimonials"], title: ["جميع الآراء", "All reviews"], back: ["index.html", "العودة إلى الرئيسية", "Back to home"],
  lead: ["قصص حقيقية من أشخاص رافقونا في طريقنا.", "Real stories from people who have walked with us."] })}
<section class="section-tight">
  <div class="container">
    <div class="grid grid-3" id="reviews-list"></div>
  </div>
</section>
`,
});

/* ======================================================================
   CONTACT
   ====================================================================== */
layout({
  file: "contact.html", page: "contact", active: "contact",
  titleAr: "تواصل معنا | هاند چودنس", titleEn: "Contact Us | Hand of Goodness",
  descAr: "تواصل مع هاند چودنس (يد الخير) عبر البريد الإلكتروني أو واتساب للاستفسارات والتبرعات والشراكات.",
  descEn: "Contact Hand of Goodness by email or WhatsApp for questions, donations and partnerships.",
  body: `
${pageHero({ eyebrow: ["نسعد بتواصلكم", "We'd love to hear from you"], title: ["تواصل معنا", "Contact Us"],
  lead: ["نؤمن أن التغيير الحقيقي يبدأ بفتح آفاق الحوار والتعاون. نسعد باستفساراتكم، ودعمكم، وكافة فرص الشراكة الإنسانية.", "We welcome your questions, support, and collaboration."] })}
<section class="section-tight">
  <div class="container">
    <div class="grid grid-3">
      <a class="card hover contact-card reveal" href="mailto:handgoodness1@gmail.com"><div class="icon-box">${I("mail")}</div><h2 class="h3" style="font-size:1.1rem;margin:0">${L("البريد الإلكتروني", "Email")}</h2><span class="value">handgoodness1@gmail.com</span><span class="go">${L("انقر للإرسال", "Click to send")}${I("arrow-right", "flip")}</span></a>
      <a class="card hover contact-card reveal" href="https://wa.me/972567090719" target="_blank" rel="noopener"><div class="icon-box">${I("message-circle")}</div><h2 class="h3" style="font-size:1.1rem;margin:0">${L("واتساب", "WhatsApp")}</h2><span class="value">+972 56-709-0719</span><span class="go">${L("افتح واتساب", "Open WhatsApp")}${I("arrow-right", "flip")}</span></a>
      <div class="card contact-card reveal"><div class="icon-box">${I("map-pin")}</div><h2 class="h3" style="font-size:1.1rem;margin:0">${L("الموقع الميداني", "Location")}</h2><span class="value" style="direction:inherit">${L("غزة، فلسطين", "Gaza, Palestine")}</span></div>
    </div>
  </div>
</section>
<section class="section-tight" id="message">
  <div class="container contact-form-wrap">
    <div class="card success-box" id="contact-success" hidden>
      <div class="ok">${I("check")}</div>
      <h2>${L("وصلتنا رسالتك، شكرًا لك!", "Message received, thank you!")}</h2>
      ${P("فريقنا رح يرد عليك على بريدك الإلكتروني أو واتساب خلال 3 إلى 5 أيام عمل.", "Our team will reply by email or WhatsApp within 3–5 business days.")}
      <div class="btn-row center"><a class="btn btn-outline" href="index.html">${L("العودة إلى الرئيسية", "Back to home")}</a><button class="btn btn-primary" type="button" id="contact-again">${L("إرسال رسالة أخرى", "Send another message")}</button></div>
      <div class="follow-us"><p class="muted">${L("تابعونا عشان تشوفوا أثر مساعدتكم أول بأول:", "Follow us to see the impact of your help:")}</p><div class="social">${socialLinks()}</div></div>
    </div>
    <form class="form-card reveal" id="contact-form" novalidate>
      <div id="contact-alert"></div>
      <div class="step-head"><span class="n">${I("send")}</span><div><h2>${L("أرسل لنا رسالة", "Send us a message")}</h2><p>${L("اكتب لنا هون مباشرة، ورسالتك بتوصل للفريق.", "Write to us here and it goes straight to our team.")}</p></div></div>
      <div class="form-grid">
        ${fld("name", L("الاسم الكامل", "Full name"), `<input class="input" id="c-name" autocomplete="name" dir="auto">`, { id: "c-name", req: true })}
        ${fld("email", L("البريد الإلكتروني", "Email"), `<input class="input" id="c-email" type="email" autocomplete="email" dir="ltr" placeholder="you@example.com">`, { id: "c-email", req: true })}
        ${fld("phone", L("الهاتف / واتساب", "Phone / WhatsApp"), `<input class="input" id="c-phone" type="tel" autocomplete="tel" dir="ltr" placeholder="+1 555 000 0000">`, { id: "c-phone", hint: L("اختياري", "Optional") })}
        ${fld("subject", L("الموضوع", "Subject"), `<select class="select" id="c-subject"></select>`, { id: "c-subject" })}
        ${fld("message", L("رسالتك", "Your message"), `<textarea class="textarea" id="c-message" rows="5" maxlength="3000" dir="auto"></textarea>`, { id: "c-message", req: true, full: true })}
      </div>
      <button class="btn btn-primary btn-lg btn-block" type="submit" style="margin-top:1.2rem">${I("send")}${L("أرسل الرسالة", "Send message")}</button>
    </form>
  </div>
</section>
<section class="section-tight">
  <div class="container grid grid-2" style="align-items:stretch">
    <div class="cta-panel brand reveal">
      <div class="icon-box ink">${I("heart")}</div>
      <h2>${L("الشراكات والعمل الإنساني", "Donations &amp; Partnerships")}</h2>
      ${ALT("الشراكات والعمل الإنساني", "Donations &amp; Partnerships")}
      ${P("نرحب بكافة المبادرات الداعمة وفرص التعاون مع الأفراد والمؤسسات. للاستفسار عن طرق التبرع أو بناء شراكات إستراتيجية، يُرجى التواصل معنا عبر القنوات المذكورة أعلاه، وسيقوم فريقنا بتزويدكم بكافة التفاصيل اللازمة.", "For donation or partnership inquiries, please contact us using the details above.")}
      <a class="btn btn-dark btn-lg" href="donate.html" style="margin-top:1rem">${I("heart")}${L("تبرع الآن", "Donate Now")}</a>
    </div>
    <div class="card reveal" style="padding:clamp(2rem,5vw,3.5rem);border-radius:var(--radius-lg)">
      <div class="icon-box ink">${I("message-circle")}</div>
      <h2>${L("المساءلة والشفافية (الملاحظات والشكاوى)", "Feedback &amp; Complaints")}</h2>
      ${ALT("المساءلة والشفافية (الملاحظات والشكاوى)", "Feedback &amp; Complaints")}
      ${P("التزاماً منا بمبدأ النزاهة، خصصنا قناةً سرّية لتلقي الملاحظات والشكاوى عبر البريد الإلكتروني أو الواتساب. نضمن لكم التعامل مع رسائلكم بمنتهى الجدية والخصوصية لضمان تحسين جودة خدماتنا وتعزيز تواصلنا المسؤول.", "A confidential feedback and complaints channel is available via email or WhatsApp to ensure accountability and responsible communication.")}
      <p class="gaza-time" id="gaza-time" aria-live="off"></p>
      <div class="alert info">${I("clock")}<div>${L("زمن الاستجابة: يلتزم فريقنا بالرد على جميع المراسلات خلال 3 إلى 5 أيام عمل.", "Response time: We aim to reply within 3–5 business days.")}</div></div>
    </div>
  </div>
</section>
<section class="section center">
  <div class="container reveal">
    <h2>${L("تابعونا", "Follow Us")}</h2>
    <div class="social" style="margin:1.2rem 0">
      ${socialLinks()}
      <a href="https://wa.me/972567090719" target="_blank" rel="noopener" aria-label="WhatsApp">${I("message-circle")}</a>
    </div>
    ${P("تواصل معنا عبر قنواتنا الاجتماعية أو الواتساب.", "Reach out on social media or WhatsApp.", "muted")}
  </div>
</section>
`,
});

/* 404 */
layout({
  file: "404.html", page: "404", active: "",
  titleAr: "الصفحة غير موجودة | هاند چودنس", titleEn: "Page not found | Hand of Goodness",
  descAr: "الصفحة غير موجودة.", descEn: "Page not found.",
  // GitHub Pages serves this page for any unknown path. If the path is /campaigns/<slug>
  // of a campaign added later in the dashboard, app.js renders it into #campaign-root.
  body: `<div id="campaign-root"></div>
<section class="section notfound" id="notfound"><div class="container">
  <div class="big">404</div>
  <h1 style="font-size:2rem">${L("الصفحة غير موجودة", "Page not found")}</h1>
  ${P("ربما تغيّر رابط هذه الصفحة. يمكنك العودة إلى الرئيسية أو تصفح حملاتنا.", "This page may have moved. You can return home or browse our campaigns.", "lead")}
  <div class="nf-suggest" id="nf-suggest" hidden></div>
  <div class="btn-row center" style="margin-top:1.5rem"><a class="btn btn-primary btn-lg" href="index.html">${L("العودة للصفحة الرئيسية", "Return to Homepage")}</a><a class="btn btn-outline btn-lg" href="campaigns.html">${L("حملاتنا", "Our Campaigns")}</a></div>
  <div class="quick-links nf-links">${QUICK.map(([href, ic, ta, te]) => `<a class="quick-link" href="${href}"><span class="ql-icon">${I(ic)}</span><span class="ql-text">${L(ta, te)}</span></a>`).join("")}</div>
</div></section>`,
});

/* offline: shown by the service worker when there is no connection and the page was never opened before */
layout({
  file: "offline.html", page: "offline", active: "",
  titleAr: "ما في اتصال بالإنترنت | هاند چودنس", titleEn: "You're offline | Hand of Goodness",
  descAr: "ما في اتصال بالإنترنت.", descEn: "No internet connection.",
  body: `<section class="section notfound offline-page"><div class="container">
  <div class="off-icon">${I("wifi-off")}</div>
  <h1 style="font-size:2rem">${L("ما في اتصال بالإنترنت هلأ", "You're offline right now")}</h1>
  ${P("هاي الصفحة بتحتاج إنترنت. أول ما يرجع الاتصال بنفتحها لحالها.", "This page needs a connection. It will open by itself as soon as you're back online.", "lead")}
  <div class="btn-row center" style="margin-top:1.2rem"><button class="btn btn-primary btn-lg" type="button" id="off-retry">${L("جرّب مرة ثانية", "Try again")}</button></div>
  <div class="off-saved" id="off-saved" hidden>
    <h2 class="h3">${L("صفحات بتشتغل بدون إنترنت", "Pages you can open offline")}</h2>
    <div class="quick-links nf-links" id="off-list" style="margin-top:0"></div>
  </div>
</div></section>`,
});

/* sitemap.xml */
const urls = ["/", "/about", "/campaigns/", ...CAMPAIGN_SLUGS.map((s) => "/campaigns/" + s), "/gallery", "/donate", "/volunteer", "/reviews", "/contact"];
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>https://handgoodness.org${u}</loc></url>`).join("\n") + `\n</urlset>\n`);

console.log("pages written: " + (urls.length + 1));
