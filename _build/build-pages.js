// Generates the static HTML pages of the Hand Goodness site.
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
  ["telegram", "Telegram", "https://t.me/handgoodness"],
];
const socialLinks = () => SOCIAL.map(([ic, name, url]) => `<a href="${url}" target="_blank" rel="noopener me" aria-label="${name}">${I(ic)}</a>`).join("\n          ");
const I = (n, cls = "") => `<svg class="i ic-${n} ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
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
    ${"" /* no small label above the page title (removed at Dina's request) */}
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
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  play: '<path d="M7 5v14l12-7Z"/>',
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
  linkedin: '',
  whatsapp: '',
  telegram: '<path d="M21.2 4.2 2.9 11.3c-.8.3-.8 1.4 0 1.7l4.6 1.6 1.8 5.6c.2.7 1.1.9 1.6.4l2.6-2.4 4.7 3.5c.6.4 1.4.1 1.6-.6l3.2-14.6c.2-.8-.6-1.5-1.4-1.2Z"/><path d="m7.5 14.6 10.3-7.2-7.4 8.5"/>',
  youtube: '<path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/>',
  tiktok: '<path d="M9 12a4 4 0 1 0 4 4V3a5 5 0 0 0 5 5"/>',
  "wifi-off": '<path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2-1.52"/><path d="M2 8.82a15 15 0 0 1 4.18-2.64"/><path d="M22 8.82a15 15 0 0 0-11.29-3.76"/><path d="m2 2 20 20"/>',
  "x-logo": '<path fill="currentColor" stroke="none" d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78Zm-1.08 16.2h1.7L7.4 4.73H5.57Z"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  rewind: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/><path d="M10.5 9.5v5"/><path d="M13.5 9.5h2.5v5h-2.5z"/>',
  forward: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/><path d="M8.5 9.5v5"/><path d="M11.5 9.5H14v5h-2.5z"/>',
  volume: '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>',
  "volume-x": '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
  settings: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
};
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS)
  .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join("")}</defs></svg>`;
const WA_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>`;

/* ---------------- chrome ---------------- */
const QUICK = [
  ["about.html", "leaf", "من نحن", "About Us", "قصتنا ورسالتنا وقيمنا", "Our story, mission & values"],
  ["campaigns.html", "layers", "حملاتنا", "Our Campaigns", "جميع مبادراتنا الإنسانية", "All our humanitarian initiatives"],
  ["work.html", "image", "أعمالنا", "Our Work", "صور وفيديوهات من الميدان", "Photos & videos from the field"],
  ["donate.html", "heart", "تبرع", "Donate", "طرق التبرع المتاحة", "Ways to give"],
  ["reviews.html", "quote", "آراء الداعمين", "Testimonials", "ماذا يقول الناس عنّا", "What people say about us"],
  ["contact.html", "mail", "تواصل معنا", "Contact Us", "البريد وواتساب", "Email & WhatsApp"],
];
// header and footer show the same pages as the home "browse" buttons, in the same order
// (the yellow Donate button already stands for "تبرع", so the text menu leaves it out)
// TEMPORARY: true = /campaigns/ shows an "under update" apology; false = the full page comes back,
// and the home hero button goes back to "Browse Projects" -> /campaigns/.
// The single campaign pages (/campaigns/<slug>) and donations are not affected.
const CAMPAIGNS_PAUSED = true;
const PAGE_KEY = { "about.html": "about", "campaigns.html": "campaigns", "work.html": "gallery", "reviews.html": "reviews", "contact.html": "contact", "donate.html": "donate" };
const NAV = [["index.html", "الرئيسية", "Home", "home"], ...QUICK.filter((q) => q[0] !== "donate.html").map(([href, , ar, en]) => [href, ar, en, PAGE_KEY[href]])];
const BRAND = (tag = "a") => `<a class="brand" href="index.html" ${attr("aria-label", "هاند چودنس — الصفحة الرئيسية", "Hand Goodness — home")}>
  <span class="brand-mark"><img src="assets/img/brand/logo.png" alt="" width="798" height="1056"></span>
  <span class="brand-text"><span class="brand-ar">هاند چودنس</span><span class="brand-en">HANDGOODNESS</span></span>
</a>`;

function header(active) {
  const links = NAV.map(([href, ar, en, key]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${L(ar, en)}</a>`).join("\n      ");
  const mlinks = NAV.map(([href, ar, en, key]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${L(ar, en)}${I("chevron-left", "flip")}</a>`).join("\n    ");
  return `<header class="site-header">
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
    <a class="btn btn-primary btn-lg" href="donate.html">${I("heart")}${L("تبرع الآن", "Donate Now")}</a>
  </nav>
</header>`;
}

const footer = `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-col footer-org">
        <a class="brand on-dark" href="index.html" aria-label="Hand Goodness">
          <span class="brand-mark" style="width:52px"><img src="assets/img/brand/logo.png" alt="" width="798" height="1056"></span>
          <span class="brand-text"><span class="brand-ar">هاند چودنس</span><span class="brand-en">HANDGOODNESS</span></span>
        </a>
        <p class="footer-strong">${L("مؤسسة هاند چودنس - منظمة غير ربحية", "Hand Goodness - Non-profit Organization")}</p>
        <p class="footer-note">${L("مسجلة رسمياً لدى الدوائر الحكومية في رام الله", "Registered with the government in Ramallah")}</p>
      </div>
      <div class="footer-col">
        <h4>${L("تواصل معنا", "Contact Us")}</h4>
        <div class="social footer-social">
          ${socialLinks()}
          <a href="https://wa.me/972567090719" target="_blank" rel="noopener" aria-label="WhatsApp">${I("whatsapp")}</a>
          <a href="mailto:handgoodness1@gmail.com" aria-label="Email">${I("mail")}</a>
        </div>
        <p class="footer-note">${L("نبذل قصارى جهدنا للرد على رسائلكم في أقرب وقت ممكن", "We do our best to reply to your messages as soon as possible")}</p>
      </div>
      <div class="footer-col">
        <h4>${L("روابط سريعة", "Quick Links")}</h4>
        <ul class="footer-links">
          ${QUICK.map(([href, , ar, en]) => `<li><a href="${href}">${L(ar, en)}</a></li>`).join("\n          ")}
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; 2024–<span id="year">2026</span> ${L("هاند چودنس. جميع الحقوق محفوظة. | غزة، فلسطين", "Hand Goodness. All rights reserved. | Gaza, Palestine")}</p>
      <button type="button" class="install-app">${I("download")}${L("ثبّت الموقع على جهازك", "Install the site on your device")}</button>
    </div>
  </div>
</footer>`;
// inner pages: no footer, just a way back to the home page (start side: right in Arabic, left in English)
const pageEnd = `<nav class="page-end" ${attr("aria-label", "العودة للرئيسية", "Back to home")}>
  <div class="container"><a class="btn btn-outline home-btn" href="index.html">${I("home")}${L("الرئيسية", "Home")}</a></div>
</nav>`;
const waFloat = `<a class="wa-float" href="https://wa.me/972567090719" target="_blank" rel="noopener" ${attr("aria-label", "تواصل عبر واتساب", "Chat on WhatsApp")}>${WA_SVG}</a>`;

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
  if (file === "work.html") return "gallery";
  return file.replace(/\.html$/, "");
}

function layout({ file, page, active, titleAr, titleEn, descAr, descEn, body, scripts = true, bodyAttrs = "", jsonld = null, og = null }) {
  const OG = Object.assign({ title: titleAr, desc: descAr, img: ogName(file), w: 1200, h: 630 }, og || {});
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl" data-lang="ar" data-theme="light" class="no-js" data-title-ar="${titleAr}" data-title-en="${titleEn}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titleAr}</title>
<meta name="description" content="${descAr}" data-ar-content="${descAr}" data-en-content="${descEn}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hand Goodness — هاند چودنس">
<meta property="og:title" content="${OG.title}">
<meta property="og:description" content="${OG.desc}">
<meta property="og:image" content="https://handgoodness.org/assets/img/og/${OG.img}.jpg">
<meta property="og:image:secure_url" content="https://handgoodness.org/assets/img/og/${OG.img}.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="${OG.w}">
<meta property="og:image:height" content="${OG.h}">
<meta property="og:image:alt" content="${OG.title}">
<meta property="og:locale" content="ar_AR">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${OG.title}">
<meta name="twitter:description" content="${OG.desc}">
<meta name="twitter:image" content="https://handgoodness.org/assets/img/og/${OG.img}.jpg">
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
${file === "index.html" ? footer : pageEnd}
${waFloat}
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
  ["home", "مأوى آمن وسكن مؤقت", "Safe shelter and temporary housing", "استعادة حق العائلات النازحة في الحماية والخصوصية، ومنحهم الاستقرار في ظل ظروف النزوح القاسية.", "Restoring displaced families' right to protection and privacy, and giving them stability in harsh displacement conditions."],
  ["droplets", "سقيا الماء في مناطق النزوح", "Water for displacement areas", "تأمين وصول مياه الشرب للمناطق التي تقل أو تنعدم فيها المصادر النظيفة، لضمان صحة وسلامة المواطنين.", "Bringing drinking water to areas where clean sources are scarce or missing, to protect people's health and safety."],
  ["utensils", "توزيع آلاف الوجبات وأرغفة الخبز", "Thousands of meals and loaves", "تأمين غذاء وخبز لتمكين الأسر من تجاوز محنتها بعزة نفسٍ ودون عوز.", "Reliable nourishment that helps families get through each day with dignity."],
  ["graduation-cap", "دعم الأطفال بالتعليم والرعاية النفسية والاجتماعية", "Children supported with education and psychosocial care", "دعم الأطفال ببيئة تعليمية آمنة وبرامج رعاية نفسية واجتماعية، تمنحهم توازن وجداني وتعيد إليهم ملامح الحياة الطبيعية.", "Giving children a safe place to learn and psychosocial care that restores their balance and a normal life."],
  ["users", "مساندة الأسر مع حفظ كرامتها", "Dignity-based family assistance", "توفير الاحتياجات الأساسية من غذاء وكساء ومستلزمات عناية، تُقدم بكل احترام وتقدير لخصوصية كل أسرة.", "Providing essential food, clothing, hygiene items, and basic household support with care and respect."],
];
const how = [
  ["users", "قيادة مجتمعية وسواعد محلية", "Community-led, locally run", "ينطلق عملنا من صلب غزة، مرتكزاً على درايتنا بأهلها واحتياجاتهم الفعلية وأولوياتهم الحقيقية.", "Our work is guided by local knowledge and real community needs."],
  ["truck", "وصول مباشر عبر فرقنا الميدانية", "Direct reach via field teams", "نعمل في الميدان مباشرةً لضمان سرعة الاستجابة، وضمان وصول الدعم إلى مستحقيه بأعلى معايير الأمانة والمسؤولية.", "We work directly in the field for a fast response, so support reaches those who deserve it with full honesty and responsibility."],
  ["target", "استحقاق مبني على الحاجة", "Needs-based selection", "نعتمد معايير دقيقة في اختيار المستفيدين، حيث نمنح الأولوية للفئات الأكثر تضرراً والأشد احتياجاً والأكثر عرضة للمخاطر.", "We use careful criteria to choose who we help, giving priority to those hit hardest, in greatest need and most at risk."],
  ["shield", "الكرامة والسلامة أولاً", "Safety aware and dignity first", "نلتزم بصون خصوصية العائلات، ونعمل في إطار من الاحترام التام، مع الالتزام بمشاركة المعلومات بمهنية ومسؤولية.", "We protect families' privacy and work with full respect, sharing information professionally and responsibly."],
  ["file-check", "شفافية تامة وتقارير دورية", "Transparent reporting", "نؤمن بالمساءلة، لذا نضع بين أيدي داعمينا تحديثات مستمرة وتقارير واضحة توثق أثر عطائهم بكل شفافية.", "We provide clear updates and accountability to those who support our work."],
];
const stats = `<section class="stats-band" ${attr("aria-label", "أرقامنا", "Our numbers")}>
  <div class="container stats">
    <div class="stat"><div class="stat-num" data-count="22000" data-suffix="+">22,000+</div><div class="stat-label">${L("مستفيد", "Beneficiaries")}</div></div>
    <div class="stat"><div class="stat-num" data-count="50" data-suffix="+">50+</div><div class="stat-label">${L("متطوع", "Volunteers")}</div></div>
    <div class="stat"><div class="stat-num" data-count="13">13</div><div class="stat-label">${L("مشروعاً", "Projects")}</div></div>
    <div class="stat"><div class="stat-num" data-count="6">6</div><div class="stat-label">${L("جهات شريكة", "Partner Organizations")}</div></div>
    <div class="stat stat-year"><div class="stat-num" data-count="2024" data-from="2015" data-plain="1">2024</div><div class="stat-label">${L("نعمل منذ", "Operating since")}</div></div>
  </div>
</section>`;

// Homepage quick links: one small box per separate page

const galleryFilters = (id) => `<div class="filters" id="${id}" role="group" ${attr("aria-label", "تصفية المعرض", "Filter gallery")}>
  <button type="button" class="chip" data-filter="ALL" aria-pressed="true">${I("grid")}${L("الكل", "All")}</button>
  <button type="button" class="chip" data-filter="IMAGE" aria-pressed="false">${I("image")}${L("صور", "Photos")}</button>
  <button type="button" class="chip" data-filter="VIDEO" aria-pressed="false">${I("film")}${L("فيديو", "Videos")}</button>
</div>`;

layout({
  file: "index.html",
  jsonld: (() => { const sb = { window: {} }; require("vm").runInNewContext(fs.readFileSync(path.join(OUT, "assets/js/data.js"), "utf8"), sb); const st = sb.window.HG_DATA.settings;
    return { "@context": "https://schema.org", "@type": "NGO", name: "Hand Goodness", alternateName: ["هاند چودنس"],
      url: "https://handgoodness.org/", logo: "https://handgoodness.org/assets/img/brand/logo.png",
      email: st.email, telephone: st.phone, areaServed: "Gaza Strip", sameAs: Object.values(st.social || {}).filter(Boolean) }; })(), page: "home", active: "home",
  og: { title: "يداً بيد، نعيدُ لغزةَ الأمل", desc: "بيد واحدة نبدأ، وبأيديكم نعيد الأمل لغزة. ادعم مساعدات إنسانية تصل العائلات بكرامة وتمنح الأطفال الرعاية التي يستحقونها.", img: "home-welcome", w: 1200, h: 800 },
  titleAr: "هاند چودنس | يداً بيد، نُعيد لغزة الأمل",
  titleEn: "Hand Goodness | Hand in Hand, Let's Restore Hope in Gaza",
  descAr: "هاند چودنس مؤسسة إنسانية مجتمعية من غزة، تأسست في يوليو 2024، تُعيد الأمل وتصون كرامة العائلات والأطفال عبر الإغاثة والتعليم والدعم المجتمعي.",
  descEn: "Hand Goodness is a community-led humanitarian organization in Gaza, founded in July 2024, restoring hope and dignity to children and families through relief, education and community support.",
  body: `
<section class="hero">
  <div class="hero-media"><img src="assets/img/photos/hero-home.jpg" alt="" width="1887" height="731" fetchpriority="high"></div>
  <div class="container hero-inner">
    <div class="hero-grid">
      <div class="hero-copy">
        <span class="hero-tag">${L("عطاءٌ لغزة وأملٌ لأهلها", "Giving for Gaza, hope for its people")}</span>
        <h1>${L('يداً بيد، نُعيد لغزة <span class="hl">الأمل</span>', 'Hand in Hand, Let\'s Restore <span class="hl">Hope</span> in Gaza')}</h1>
        ${P('<span class="ln">بيد واحدة نبدأ، وبأيديكم نعيد الأمل لغزة.</span><br><span class="ln">ادعم مساعدات إنسانية تصل العائلات بكرامة وتمنح الأطفال الرعاية التي يستحقونها.</span>', '<span class="ln">With one hand we begin, and with yours we bring hope back to Gaza.</span><br><span class="ln">Support aid that reaches families with dignity and gives children the care they deserve.</span>', "lead hero-lead")}
        <div class="btn-row" style="margin-top:1.8rem">
          <a class="btn btn-primary btn-lg hero-donate" href="donate.html">${I("heart")}${L("تبرّع الآن", "Donate Now")}</a>
          <a class="btn btn-ghost-light btn-lg" href="${CAMPAIGNS_PAUSED ? "work.html" : "#campaigns"}">${CAMPAIGNS_PAUSED ? L("استكشف أعمالنا", "Explore Our Work") : L("تصفّح المشاريع", "Browse Projects")}${I("arrow-right", "flip")}</a>
        </div>
      </div>
      <div class="fc-wrap">
      <aside class="feature-card" id="hero-feature" ${attr("aria-label", "حملات مميزة", "Featured campaigns")}>
        <div class="label">${L("حملات مميزة", "Featured Campaigns")}</div>
        <div class="fc-media" aria-hidden="true"></div>
        <h3>${L("حملاتنا الإنسانية في غزة", "Our humanitarian campaigns in Gaza")}</h3>
        <p class="fc-desc"></p>
        <a class="btn btn-primary btn-block" href="campaigns.html">${I("heart")}${L("استكشف", "Explore")}${I("arrow-right", "flip")}</a>
        <div class="dots" aria-hidden="true"></div>
      </aside>
        <div class="fc-controls" id="hero-feature-ctl">
          <button type="button" class="fc-btn fc-prev" ${attr("aria-label", "الحملة السابقة", "Previous campaign")}>${I("chevron-left", "flip")}</button>
          <button type="button" class="fc-btn fc-play" aria-pressed="false" ${attr("aria-label", "إيقاف التنقل", "Pause")}>${I("pause", "i-pause")}${I("play", "i-play")}</button>
          <button type="button" class="fc-btn fc-next" ${attr("aria-label", "الحملة التالية", "Next campaign")}>${I("chevron-right", "flip")}</button>
        </div>
      </div>
    </div>
    <div class="hero-values">
      <span>${I("map-pin")}${L("غزة، فلسطين", "Gaza, Palestine")}</span>
      <span>${I("check-circle")}${L("مؤسسة مسجلة رسمياً", "Officially registered")}</span>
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

<section class="section bg-soft" id="partners">
  <div class="container">
    ${secHead({ title: ["شراكات موثوقة، وأثر يتجاوز الحدود", "Trusted Partners &amp; Collaborations"], lead: ["نتعاون مع نخبة من الشركاء المحليين والدوليين لتعزيز التنسيق وتوسيع نطاق الأثر، مع تمسكنا بهويتنا كمبادرة محلية تنبع من قلب المجتمع \"الغزي\" وتعمل لأجله.", "We work with select local and international partners to coordinate and widen our reach, while staying a local initiative rooted in and serving the \"Gazan\" community."] })}
    <div id="home-partners"></div>
    ${P("إنّ سخاء متبرعينا هو الضمانة الحقيقية لاستدامة عملنا في الميدان واستمرار عطائنا.", "Donor generosity sustains our work on the ground.", "center muted reveal")}
  </div>
</section>

<section class="section-tight bg-brand">
  <div class="container newsletter">
    <div>
      <h2 style="margin-bottom:.4rem">${L("النشرة البريدية", "Newsletter")}</h2>
      ${P("كن على اطلاع بآخر أخبار حملاتنا وأثرها في غزة", "Stay updated on our campaigns and their impact in Gaza", "lead")}
    </div>
    <form class="newsletter-form" novalidate>
      <label class="sr-only" for="nl-email">${L("البريد الإلكتروني", "Email")}</label>
      <input class="input" id="nl-email" type="email" required autocomplete="email" dir="ltr" placeholder="you@example.com">
      <label class="sr-only" for="nl-name">${L("الاسم (اختياري)", "Name (optional)")}</label>
      <input class="input" id="nl-name" name="name" type="text" autocomplete="name" ${attr("placeholder", "الاسم (اختياري)", "Name (optional)")}>
      <button class="btn btn-dark" type="submit">${L("اشترك", "Subscribe")}</button>
      <p class="msg" role="status" aria-live="polite"></p>
      <p class="form-note" style="grid-column:1/-1;color:#3c3a12;margin:0">${L("نستخدم بريدك فقط لتحديثات هاند چودنس. يمكنك إلغاء الاشتراك في أي وقت.", "We use your email only for our updates. Unsubscribe anytime.")}</p>
    </form>
  </div>
</section>
`,
});

/* ======================================================================
   ABOUT
   ====================================================================== */
const values = [
  ["heart", "صون الكرامة الإنسانية", "Human Dignity", "نؤمن أن لكل إنسان حقاً أصيلاً في الاحترام، والرعاية، والخصوصية، ونعمل على تعزيز هذا الحق في كل خطوة.", "We believe every person has a true right to respect, care and privacy, and we protect it at every step."],
  ["eye", "الشفافية والمصداقية", "Transparency and Trust", "نلتزم بأعلى معايير المسؤولية، ونتواصل بوضوح وصدق تام مع كافة داعمينا وشركائنا.", "We act responsibly and speak openly and honestly with all our supporters and partners."],
  ["users", "تمكين المجتمع", "Community Empowerment", "نؤمن بأن المجتمعات المحلية هي الركيزة الأساسية والمنطلق الحقيقي لأي عمل إنساني مستدام وناجح.", "We believe local communities are the true base of any lasting, successful humanitarian work."],
  ["shield", "المسؤولية الأخلاقية", "Ethical Responsibility", "نلتزم بمبدأ عدم إلحاق الضرر، ونتبنى أفضل الممارسات الأخلاقية التي تضمن سلامة وأمان المستفيدين.", "We follow the do-no-harm principle and adopt the best ethical practices to keep the people we serve safe."],
];
const approach = [
  ["سيادة القرار المحلي: تنبثق قراراتنا من رؤية القيادة المحلية والمشاركة المجتمعية الفاعلة.", "Local decisions: our choices come from local leaders and active community input."],
  ["التنفيذ الميداني المباشر: نصل بمساعداتنا إلى مستحقيها مباشرة عبر فرقنا العاملة في الميدان لضمان الأمانة والسرعة.", "Direct field work: our field teams bring aid straight to those in need, honestly and quickly."],
  ["الاستحقاق المبني على الأولوية: نمنح الأولوية للفئات الأشد تضرراً والأكثر احتياجاً وفق معايير دقيقة.", "Priority-based support: we put the hardest-hit and those most in need first, using careful criteria."],
  ["استجابة عاجلة وأثر مستدام: نلبي النداء في الأزمات الطارئة، بالتوازي مع برامج دعم مجتمعي تهدف إلى الأثر طويل الأمد.", "Urgent response, lasting impact: we answer emergencies and run community programs for the long term."],
  ["صون الكرامة والخصوصية: نلتزم بأعلى معايير السلامة واحترام الخصوصية في كافة مراحل عملنا.", "Dignity and privacy: we keep the highest standards of safety and privacy at every stage of our work."],
];
layout({
  file: "about.html", page: "about", active: "about",
  titleAr: "من نحن | هاند چودنس", titleEn: "About Us | Hand Goodness",
  descAr: "تعرّف على هاند چودنس: مؤسسة غير ربحية مجتمعية من غزة، مسجلة رسمياً، تعمل منذ يوليو 2024 بقيم الكرامة والشفافية والمسؤولية.",
  descEn: "Meet Hand Goodness: a registered, community-led humanitarian organization from Gaza working since July 2024 with dignity, transparency and responsibility.",
  og: { img: "about-who", w: 1200, h: 800 },
  body: `
${pageHero({ title: ["من <span class='hl hl-x'>نحن</span>", "Who <span class='hl hl-x'>We Are</span>"], img: "assets/img/photos/about-banner.jpg",
  lead: ["هاند چودنس – مؤسسة غير ربحية محلية تنبض بروح المجتمع وتستمد قوتها من تكاتفه، انطلقت في يوليو 2024 من قلب المعاناة وسط الحرب على غزة، كمبادرةٍ ولدت من رحم المعاناة لكي تمد يد العون للأطفال والعائلات، بقيمٍ ترتكز على الكرامة والمسؤولية والاحترام التام.", "Hand Goodness is a local nonprofit organization that beats with the spirit of its community and draws its strength from its solidarity. It began in July 2024 from the heart of suffering during the war on Gaza, as an initiative born of hardship to extend a helping hand to children and families, with values rooted in dignity, responsibility and full respect."], extra: `<div class="hero-more">
    ${P("نحن مؤسسة مسجلة قانونياً لدى الدوائر الرسمية في رام الله، ونعتمد في عملنا نهجاً ميدانياً يضع الاحتياجات الفعلية لأهلنا على رأس الأولويات، مع الالتزام بأخلاقيات العمل الإنساني ومعايير الشفافية.", "We are a legally registered organization with the official authorities in Ramallah. We work in the field, putting our people's real needs first, while upholding humanitarian ethics and standards of transparency.", "lead")}
    ${P('<span class="hl">ينطلق عملنا من إيمانٍ راسخٍ بأن العطاءَ الحقيقي هو ما يصون عزة النفس ولا ينال منها</span>، وأن التغيير المنشود يُبنى بجسور الثقة وفعل الخير المشترك.', 'Our work rests on a firm belief: <span class="hl">true giving protects dignity and never takes from it</span>, and the change we seek is built on bridges of trust and shared good deeds.', "lead")}
    </div>` })}

<section class="section bg-soft">
  <div class="container split top story-split">
    <div class="reveal sticky-text">
      <div class="icon-box">${I("leaf")}</div>
      <h2>${L("بداية القصة", "How It Began")}</h2>
      ${ALT("بداية القصة", "How It Began")}
      <div class="stack">
        ${P("بدأت هاند چودنس بخطوة صغيرة: أيدٍ اجتمعت على فعل الخير في أصعب أيام غزة، حين كان التكاتف هو طوق النجاة الوحيد.", "Hand Goodness began with a small step: hands that came together to do good in Gaza's hardest days, when solidarity was the only lifeline.", "lead")}
        ${P("ومن تلك البداية البسيطة كبرت المبادرة لتصبح مؤسسة تحمل الأمل إلى العائلات، وتصون كرامتها في كل خطوة، بفضل داعمين آمنوا بالفكرة ووقفوا معنا.", "From that simple start, the initiative grew into an organization that carries hope to families and protects their dignity at every step, thanks to supporters who believed in the idea and stood with us.")}
        ${P("شاهد القصة كما عشناها في الميدان.", "Watch the story as we lived it in the field.")}
      </div>
    </div>
    <div class="reveal">
      <div class="reels" data-vp-list>
        <figure class="reel reel-a">
          <button type="button" class="vp-open reel-btn" data-vp-base="/assets/video/about-story-" data-vp-q="1080,720,480" data-vp-poster="assets/img/photos/story-cover-whoweare.jpg" ${attr("aria-label", "تشغيل فيديو: من نحن؟", "Play video: Who We Are")}>
            <img src="assets/img/photos/story-cover-whoweare.jpg" alt="" width="720" height="1280" loading="lazy">
            <span class="vp-cta" aria-hidden="true">${I("play")}</span>
            <span class="vp-len" aria-hidden="true" dir="ltr">${I("film")}0:38</span>
          </button>
        </figure>
        <figure class="reel reel-b">
          <button type="button" class="vp-open reel-btn" data-vp-base="/assets/video/feedback-" data-vp-q="1080,720,480" data-vp-poster="assets/img/photos/story-cover-feedback.jpg" ${attr("aria-label", "تشغيل فيديو: آراء المستفيدين", "Play video: Beneficiaries' Voices")}>
            <img src="assets/img/photos/story-cover-feedback.jpg" alt="" width="720" height="1280" loading="lazy">
            <span class="vp-cta" aria-hidden="true">${I("play")}</span>
            <span class="vp-len" aria-hidden="true" dir="ltr">${I("film")}1:01</span>
          </button>
        </figure>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container split top acc-split">
    <div class="reveal sticky-text">
      <div class="icon-box">${I("shield")}</div>
      <h2>${L("المساءلة وبناء الثقة", "Accountability and Trust")}</h2>
      ${ALT("المساءلة وبناء الثقة", "Accountability and Trust")}
      <div class="stack">
        ${P("نؤمن يقيناً أن الثقة هي حجر الزاوية في العمل الإنساني، وهي لا تُمنح هبة بل تُكتسب بالعمل الدؤوب، لذا تلتزم مؤسسة هاند چودنس بنهج تواصل مسؤول، وإجراءات شفافة، وتعلّم مستمر لتطوير أدائنا. نلتزم بتزويد داعمينا بتحديثات وتقارير دورية توثق مسار العطاء وأثره. كما خصصنا قناة سرية للملاحظات والشكاوى، متاحة لكل من نخدمهم وداعمينا على حد سواء، لضمان أعلى مستويات النزاهة والمساءلة.", "We believe trust is the cornerstone of humanitarian work; it is earned, not given. So Hand Goodness is committed to responsible communication, transparent procedures and constant learning. We send our supporters regular updates and reports on giving and its impact, and run a confidential channel for feedback and complaints, open to those we serve and our supporters alike.")}
        ${P("نحرص على مشاركة المعلومات بوعي تام، موازنين بدقة بين مبدأ الشفافية وبين ضرورة الحفاظ على سلامة وخصوصية فرقنا الميدانية وأهلنا المستفيدين.", "We share information thoughtfully, balancing openness with the safety of both beneficiaries and field teams.")}
      </div>
    </div>
    <div class="approval reveal">
      <h3>${L("الاعتماد الرسمي", "Official Approval")}</h3>
      <p class="muted">${L("دولة فلسطين – وزارة الداخلية", "State of Palestine – Ministry of Interior")}</p>
      <button type="button" class="g-item ap-light" style="aspect-ratio:auto;width:100%" data-lightbox="assets/img/photos/approval-light.jpg" ${attr("aria-label", "عرض وثيقة الاعتماد الرسمي", "View official approval document")}>
        <img src="assets/img/photos/approval-light.jpg" alt="" width="1080" height="1350" loading="lazy">
      </button>
      <button type="button" class="g-item ap-dark" style="aspect-ratio:auto;width:100%" data-lightbox="assets/img/photos/approval-dark.jpg" ${attr("aria-label", "عرض وثيقة الاعتماد الرسمي", "View official approval document")}>
        <img src="assets/img/photos/approval-dark.jpg" alt="" width="1080" height="1350" loading="lazy">
      </button>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   CAMPAIGNS
   ====================================================================== */
const cats = [
  ["baby", "رعاية الأم والطفل", "Mother &amp; Child Care", "دعم مخصص للأمهات والحوامل والأطفال بالمستلزمات الأساسية والدعم الغذائي.", "Support for mothers, pregnant women and children with basic supplies and nutrition."],
  ["utensils", "الغذاء والتغذية", "Food &amp; Nutrition", "برامج شاملة لتوزيع الطعام تشمل المواد الخام والوجبات المطبوخة للعائلات النازحة.", "Food distribution programs with raw supplies and cooked meals for displaced families."],
  ["droplets", "المياه والصرف الصحي", "Water &amp; Sanitation", "ضمان الحصول على المياه النظيفة وموارد الصرف الصحي الأساسية لجميع العائلات.", "Ensuring access to clean water and essential sanitation resources for all families."],
  ["heart", "الاحتياجات الأساسية", "Basic Necessities", "توزيع المواد الأساسية مثل الخبز والدقيق ومواد الطبخ لضمان الأمن الغذائي.", "Handing out staples like bread, flour and cooking supplies for food security."],
  ["graduation-cap", "التعليم والتنمية", "Education &amp; Development", "دعم استمرار التعليم من خلال المستلزمات التعليمية والخيام والدروس الخصوصية للطلاب.", "Keeping education going with school supplies, tents and private lessons for students."],
  ["shield", "الإغاثة الطارئة", "Emergency Relief", "استجابة سريعة للأزمات الإنسانية الفورية وحالات الطوارئ في غزة.", "Rapid response to immediate humanitarian crises and emergency situations in Gaza."],
];
const campaignsPausedBody = `<section class="section notfound offline-page"><div class="container">
  <div class="off-icon" style="margin-inline:0">${I("clock")}</div>
  <h1 style="font-size:2rem">${L("نعتذر، هذه الصفحة قيد التعديل", "Sorry, this page is being updated")}</h1>
  ${P("نعمل حالياً على تحديث صفحة حملاتنا، وستعود قريباً. يمكنك التبرع الآن أو مشاهدة أعمالنا.", "We are updating our campaigns page and it will be back soon. You can still donate now or see our work.", "lead")}
  <div class="btn-row center" style="margin-top:1.5rem"><a class="btn btn-primary btn-lg" href="donate.html">${I("heart")}${L("تبرع الآن", "Donate Now")}</a><a class="btn btn-outline btn-lg" href="work.html">${L("أعمالنا", "Our Work")}</a></div>
</div></section>`;
layout({
  file: "campaigns/index.html", page: "campaigns", active: "campaigns",
  titleAr: "جميع الحملات الإنسانية | هاند چودنس", titleEn: "All relief campaigns | Hand Goodness",
  descAr: "استكشف جميع مبادرات هاند چودنس الإنسانية لمساعدة العائلات النازحة في غزة: المأوى، الغذاء، المياه، التعليم، والدعم النفسي.",
  descEn: "Explore all Hand Goodness humanitarian initiatives helping displaced families in Gaza: shelter, food, water, education and psychosocial support.",
  body: CAMPAIGNS_PAUSED ? campaignsPausedBody : `
${pageHero({ eyebrow: ["حملاتنا", "Our campaigns"], title: ["جميع الحملات <span class='hl hl-x'>الإنسانية</span>", "All <span class='hl hl-x'>relief</span> campaigns"], img: "assets/img/photos/water-distribution.jpg",
  lead: ["استكشف جميع مبادراتنا الإنسانية المتخصصة الهادفة لمساعدة العائلات النازحة في غزة. كل حملة مصممة لتلبية احتياجات حرجة وجلب الأمل لمن هم في محنة.", "Explore all our humanitarian initiatives for displaced families in Gaza. Each campaign meets urgent needs and brings hope to those in hardship."] })}

<section class="stats-band">
  <div class="container stats" style="grid-template-columns:repeat(3,1fr)">
    <div class="stat"><div class="stat-num" id="stat-campaigns" data-count="13">13</div><div class="stat-label">${L("حملات نشطة", "Active Campaigns")}</div></div>
    <div class="stat"><div class="stat-num" data-count="22000" data-suffix="+">22,000+</div><div class="stat-label">${L("مستفيد", "Beneficiaries")}</div></div>
    <div class="stat"><div class="stat-num" data-count="50" data-suffix="+">50+</div><div class="stat-label">${L("متطوع", "Volunteers")}</div></div>
  </div>
</section>

<section class="section">
  <div class="container">
    ${secHead({ title: ["تصفح حملاتنا", "Browse Our Campaigns"], lead: ["انقر على أي حملة لمعرفة المزيد وتقديم تبرع", "Tap any campaign to learn more and donate"], center: false })}
    <div class="camp-search" role="search">
      <label class="sr-only" for="camp-q">${L("ابحث في الحملات", "Search campaigns")}</label>
      ${I("search")}<input type="search" id="camp-q" autocomplete="off" ${attr("placeholder", "ابحث عن حملة: ماء، أيتام، طعام", "Search: water, orphans, food…")}>
      <span class="camp-count muted" id="camp-count" aria-live="polite"></span>
      <button type="button" class="camp-clear" id="camp-clear" hidden ${attr("aria-label", "مسح البحث", "Clear search")}>${I("x")}</button>
    </div>
    <div class="grid grid-3" id="campaigns-grid"></div>
    <p class="empty" id="camp-none" hidden>${L("ما في حملة بهالاسم. جرّب كلمة ثانية.", "No campaign by that name. Try another word.")}</p>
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
    ${P("كل تبرع يخلق تغييراً حقيقياً. شاهد كيف يحوّل دعمك الحياة ويجلب الأمل للعائلات في غزة.", "Every gift makes real change. See how your support changes lives and brings hope.")}
    <div class="btn-row center" style="margin-top:1.6rem"><a class="btn btn-primary btn-lg" href="work.html">${I("play", "i-fill")}${L("اكتشف أعمالنا", "See Our Work")}</a></div>
  </div>
</section>

<section class="section">
  <div class="container split">
    <div class="reveal">
      <div class="icon-box">${I("trending-up")}</div>
      <h2>${L("أثرنا الجماعي", "Our Collective Impact")}</h2>
      ${ALT("أثرنا الجماعي", "Our Collective Impact")}
      ${P("من خلال حملاتنا، أحدثت هاند چودنس فرقاً ملموساً في حياة آلاف الأشخاص في جميع أنحاء غزة. كل حملة مصممة بهدف محدد، تلبي احتياجات حقيقية يحددها فريقنا على الأرض.", "Through our campaigns, Hand Goodness has made a real difference to thousands of lives across Gaza. Each campaign has a clear goal, meeting real needs identified by our field team.", "lead")}
    </div>
    <ul class="check-list reveal">
      <li>${I("check")}<span>${L("نهج شامل للمساعدات الإنسانية يغطي الغذاء والماء والرعاية الصحية والتعليم والإغاثة الطارئة", "Full approach to aid: food, water, health care, education and emergency relief")}</span></li>
      <li>${I("check")}<span>${L("التواصل المباشر مع المجتمعات لضمان وصول المساعدات لمن هم في أمس الحاجة إليها", "Working directly with communities so aid reaches those in greatest need")}</span></li>
      <li>${I("check")}<span>${L("تقارير شفافة ومساءلة في كل مبادرة", "Transparency and accountability")}</span></li>
      <li>${I("check")}<span>${L("دعم مستمر وتكيف بناءً على الاحتياجات المتغيرة", "Ongoing support that adapts to needs")}</span></li>
    </ul>
  </div>
</section>

<section class="section-tight">
  <div class="container">
    <div class="cta-panel brand center reveal">
      <img class="deco" src="assets/img/brand/logo.png" alt="">
      <h2>${L("أحدث فرقاً اليوم", "Make a Difference Today")}</h2>
      ${P("اختر حملة تلامس قلبك وتبرع لمساعدة المحتاجين.", "Choose a campaign that touches your heart and donate.", "lead")}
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
  let slug = c.slug || slugify(c.title.en) || c.id;
  if (usedSlugs.has(slug)) throw new Error("duplicate campaign slug: " + slug);
  usedSlugs.add(slug);
  const shortDesc = (t) => String(t || "").replace(/\s+/g, " ").slice(0, 160);
  layout({
    file: `campaigns/${slug}.html`, page: "campaign", active: "campaigns", bodyAttrs: ` data-campaign-id="${escA(c.id)}"`,
    titleAr: escA(c.title.ar) + " | هاند چودنس", titleEn: escA(c.title.en) + " | Hand Goodness",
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
  titleAr: "تبرع لغزة الآن | هاند چودنس", titleEn: "Donate to Gaza | Hand Goodness",
  descAr: "تبرع لحملات هاند چودنس في غزة عبر بنك فلسطين، البطاقة، العملات المشفرة، جوال باي وغيرها. 100% من التبرعات تذهب لإغاثة غزة.",
  descEn: "Donate to Hand Goodness campaigns in Gaza via Bank of Palestine, card, crypto, Jawwal Pay and more. 100% of donations go to Gaza relief.",
  body: `
${pageHero({ eyebrow: ["تبرّع", "Donate"], title: ["تبرع <span class='hl hl-x'>لغزة</span> الآن", "Donate to <span class='hl hl-x'>Gaza</span>"], lead: ["اختر الحملة التي تود دعمها وطريقة التبرع الأنسب لك.", "Choose the campaign you want to support and the payment method that suits you."] })}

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
          <div class="step-head"><span class="n">2</span><div><h2>${L("اختر طريقة الدفع", "Choose Payment Method")}</h2><p>${L("حدد كيف تريد التبرع", "Choose how to donate")}</p></div></div>
          <div class="methods" id="d-methods" role="group" ${attr("aria-label", "طرق الدفع", "Payment methods")}></div>
          <div id="d-details" aria-live="polite"></div>
        </div>

        <form class="card donate-step reveal" id="donate-form" novalidate>
          <div class="step-head"><span class="n">3</span><div><h2>${L("أكمل تبرعك", "Complete Your Donation")}</h2><p>${L("أدخل بياناتك وارفع إيصال الدفع", "Add your details and the receipt")}</p></div></div>
          <div id="donate-alert"></div>
          <div class="form-grid">
            ${fld("name", L("الاسم الكامل", "Full Name"), `<input class="input" id="d-name" autocomplete="name" dir="auto" ${attr("placeholder", "أدخل اسمك", "Enter your name")}>`, { id: "d-name", req: true })}
            ${fld("email", L("البريد الإلكتروني", "Email"), `<input class="input" id="d-email" type="email" autocomplete="email" dir="ltr" placeholder="your@email.com">`, { id: "d-email", req: true })}
            ${fld("country", L("البلد", "Country"), `<select class="select" id="d-country" autocomplete="country"></select>`, { id: "d-country", req: true })}
            ${fld("phone", L("رقم واتساب", "WhatsApp Number"), `<input class="input" id="d-phone" type="tel" autocomplete="tel" dir="ltr" placeholder="+970 59 000 0000">`, { id: "d-phone" })}
            ${fld("amount", L("مبلغ التبرع", "Donation Amount"), `<input class="input" id="d-amount" inputmode="decimal" dir="ltr" ${attr("placeholder", "مثال: 100 أو 250.50 (دولار أمريكي)", "e.g. 100 or 250.50 (USD)")}>`, { id: "d-amount", req: true, hint: L("المبلغ بالدولار الأمريكي", "Amount in US dollars") })}
            <div class="field"><span class="label" aria-hidden="true">&nbsp;</span><label class="checkbox"><input type="checkbox" id="d-zakat"> ${L("هذا التبرع زكاة", "This donation is Zakat")}</label></div>
            <div class="field full" data-field="receipt">
              <span class="label">${L("ارفع إيصال الدفع", "Upload Payment Receipt")} <span class="req">*</span></span>
              <label class="dropzone" id="d-receipt-zone" for="d-receipt">
                ${I("upload")}
                <strong class="dz-label">${L("انقر لرفع الإيصال", "Click to upload receipt")}</strong>
                <span class="hint">${L("صورة أو ملف مستند", "PNG, JPG, or PDF")}</span>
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
          <div class="trust">${I("shield")}<div><strong>${L("مؤسسة موثقة", "Verified Organization")}</strong><br>${L("تبرعك آمن ويصل مباشرة لمن يحتاجه", "Your donation is safe and reaches those in need")}</div></div>
          <p class="center" style="margin-top:1rem;font-weight:600">${I("heart")} ${L("100% من التبرعات تذهب لإغاثة غزة", "100% of donations go to Gaza relief")}</p>
        </div>
      </aside>
    </div>

    <div class="card success-box" id="donate-success" hidden>
      <div class="ok">${I("check")}</div>
      <h2>${L("شكراً لك!", "Thank You!")}</h2>
      ${P("تم إرسال تبرعك بنجاح. سنقوم بمعالجته وإرسال تأكيد لك.", "Your donation was sent. We will process it and send you a confirmation.", "lead")}
      <div class="success-summary"><strong>${L("ملخص التبرع:", "Donation Summary:")}</strong><div class="summary" id="donate-success-summary" style="position:static"></div></div>
      <div class="btn-row center"><button class="btn btn-outline" type="button" id="donate-save">${I("download")}${L("احفظ الملخص (PDF)", "Save summary (PDF)")}</button><a class="btn btn-primary" href="index.html">${L("العودة للصفحة الرئيسية", "Return to Homepage")}</a></div>
      <div class="invite-box" id="donate-invite"></div>
      <div class="follow-us"><p class="muted">${L("تابعونا عشان تشوفوا أثر مساعدتكم أول بأول:", "Follow us to see your impact as it happens:")}</p><div class="social">${socialLinks()}</div></div>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   GALLERY
   ====================================================================== */
// Videos on /work, in display order. Files: assets/video/work/<id>-720.mp4 and <id>-480.mp4,
// cover: assets/img/work/<id>.jpg (9:16). len = "m:ss". The first one is the large card.
const WORK_VIDEOS = [
  { id: "01", ar: "التمكين الاقتصادي", en: "Economic Empowerment", len: "1:34" },
  { id: "02", ar: "سقيا الماء", en: "Clean Drinking Water", len: "1:26" },
  { id: "03", ar: "القسائم الشرائية 1", en: "Shopping Vouchers 1", len: "1:16" },
  { id: "04", ar: "القسائم الشرائية: مشروع أهل القرآن", en: "Shopping Vouchers: People of the Quran", len: "1:21" },
  { id: "05", ar: "القسائم الشرائية 2", en: "Shopping Vouchers 2", len: "1:10" },
];
const WORK_FEEDBACK = [
  { id: "06", ar: "ماذا قالوا عنا؟ 1", en: "What they said about us 1", len: "0:17" },
  { id: "07", ar: "ماذا قالوا عنا؟ 2", en: "What they said about us 2", len: "0:17" },
  { id: "08", ar: "ماذا قالوا عنا؟ 3", en: "What they said about us 3", len: "0:55" },
];
// Only videos listed in _build/work-ready.txt are shown, so the page can go live while the rest are still being prepared
const WORK_READY = fs.readFileSync(path.join(__dirname, "work-ready.txt"), "utf8").split(/\s+/).filter(Boolean);
const workMain = WORK_VIDEOS.filter((v) => WORK_READY.includes(v.id)), workVoices = WORK_FEEDBACK.filter((v) => WORK_READY.includes(v.id));
const workCard = (v, big) => `<li${big === true ? ' class="is-big"' : ""}><button type="button" class="vp-open reel-btn work-btn" data-vp-base="/assets/video/work/${v.id}-" data-vp-q="720,480" data-vp-poster="assets/img/work/${v.id}.jpg" data-vp-ar="${v.ar}" data-vp-en="${v.en}" ${attr("aria-label", "تشغيل فيديو: " + v.ar, "Play video: " + v.en)}>
        <img src="assets/img/work/${v.id}.jpg" alt="" width="720" height="1280"${big === true ? "" : ' loading="lazy"'}>
        <span class="vp-cta" aria-hidden="true">${I("play")}</span>
        <span class="vp-len" aria-hidden="true" dir="ltr">${v.len}</span>
      </button></li>`;
layout({
  file: "work.html", page: "gallery", active: "gallery",
  og: { title: "أعمالنا | هاند چودنس", desc: "جزء يسير من أعمالنا الإغاثية، كل مشهد يروي قصة أمل وصمود.", img: "our-work", w: 1200, h: 800 },
  titleAr: "أعمالنا | هاند چودنس", titleEn: "Our Work | Hand Goodness",
  descAr: "جزء يسير من أعمالنا الإغاثية، كل مشهد يروي قصة أمل وصمود.",
  descEn: "A small part of our relief work. Every scene tells a story of hope and resilience.",
  body: `
${pageHero({ title: ["<span class='hl hl-x'>أعمالنا</span>", "Our <span class='hl hl-x'>Work</span>"], img: "assets/img/photos/work-banner.jpg",
  lead: ["جزء يسير من أعمالنا الإغاثية، كل مشهد يروي قصة أمل وصمود.", "A small part of our relief work. Every scene tells a story of hope and resilience."] })}
<section class="section-tight">
  <div class="container" data-vp-list>
    <ul class="work-grid">
      ${workMain.map((v, k) => workCard(v, k === 0 && workMain.length === WORK_VIDEOS.length)).join("\n      ")}
    </ul>
    <div class="work-voices">
      <div class="work-voices-head"><h2>${L("ماذا قالوا عنا؟", "What they said about us")}</h2>${P("أصوات من الميدان", "Voices from the field")}</div>
      <ul>
      ${workVoices.map((v) => workCard(v)).join("\n      ")}
      </ul>
    </div>
  </div>
</section>
`,
});

/* ======================================================================
   REVIEWS
   ====================================================================== */
layout({
  file: "reviews.html", page: "reviews", active: "reviews",
  og: { title: "آراء من دعموا هاند چودنس", desc: "ماذا قال أهل الخير والداعمين لمساندة المحتاجين في غزة", img: "reviews-testimonials", w: 1200, h: 800 },
  titleAr: "جميع الآراء | هاند چودنس", titleEn: "All Reviews | Hand Goodness",
  descAr: "قصص حقيقية من أشخاص رافقوا هاند چودنس في طريقها.",
  descEn: "Real stories from people who have walked with Hand Goodness.",
  body: `
${pageHero({ title: ["آراء من دعموا <span class='hl hl-x'>هاند چودنس</span>", "Voices of <span class='hl hl-x'>Hand Goodness</span> Supporters"], img: "assets/img/photos/reviews-banner.jpg", back: ["index.html", "العودة إلى الرئيسية", "Back to home"],
  lead: ["ماذا قال أهل الخير والداعمين لمساندة المحتاجين في غزة", "What supporters say about helping people in Gaza"] })}
<section class="section-tight">
  <div class="container">
    <div class="reviews-wall" id="reviews-list"></div>
  </div>
</section>
`,
});

/* ======================================================================
   CONTACT
   ====================================================================== */
layout({
  file: "contact.html", page: "contact", active: "contact",
  og: { title: "تواصل معنا | هاند چودنس", desc: "تواصلك معنا ممكن يكون محط اهتمام وتغيير للأفضل لمساعدة أهلنا النازحين والمنكوبين في غزة.", img: "contact-us", w: 1200, h: 800 },
  titleAr: "تواصل معنا | هاند چودنس", titleEn: "Contact Us | Hand Goodness",
  descAr: "تواصلك معنا ممكن يكون محط اهتمام وتغيير للأفضل لمساعدة أهلنا النازحين والمنكوبين في غزة.",
  descEn: "Contact Hand Goodness by email or WhatsApp for questions, donations and partnerships.",
  body: `
${pageHero({ title: ["تواصل <span class='hl hl-x'>معنا</span>", "Contact <span class='hl hl-x'>Us</span>"], img: "assets/img/photos/contact-banner.jpg",
  lead: ["تواصلك معنا ممكن يكون محط اهتمام وتغيير للأفضل لمساعدة أهلنا النازحين والمنكوبين في غزة.", "Reaching out to us can spark real change for displaced and affected families in Gaza."] })}
<section class="section-tight" id="message">
  <div class="container contact-form-wrap">
    <div class="card success-box" id="contact-success" hidden>
      <div class="ok">${I("check")}</div>
      <h2>${L("وصلتنا رسالتك، شكراً لك!", "We got your message, thank you!")}</h2>
      ${P("سيرد عليك فريقنا عبر بريدك الإلكتروني أو الواتساب في أقرب وقت، وأرسلنا لك رسالة تأكيد على بريدك.", "Our team will reply by email or WhatsApp as soon as possible. We also sent a confirmation to your email.")}
      <div class="btn-row center"><a class="btn btn-outline" href="index.html">${L("العودة إلى الرئيسية", "Back to home")}</a><button class="btn btn-primary" type="button" id="contact-again">${L("إرسال رسالة أخرى", "Send another message")}</button></div>
    </div>
    <form class="form-card reveal" id="contact-form" novalidate>
      <div id="contact-alert"></div>
      <div class="step-head"><span class="n">${I("send")}</span><div><h2>${L("أرسل لنا رسالة", "Send us a message")}</h2><p>${L("اكتب رسالتك، واختر إرسالها عبر البريد الإلكتروني أو الواتساب.", "Write your message, then send it by email or WhatsApp.")}</p></div></div>
      <div class="form-grid">
        ${fld("name", L("الاسم كاملاً", "Full name"), `<input class="input" id="c-name" autocomplete="name" dir="auto">`, { id: "c-name", req: true })}
        ${fld("email", L("البريد الإلكتروني", "Email"), `<input class="input" id="c-email" type="email" autocomplete="email" dir="ltr" placeholder="you@example.com">`, { id: "c-email", req: true })}
        ${fld("phone", L("رقم الواتساب مع المقدمة", "WhatsApp number with country code"), `<input class="input" id="c-phone" type="tel" autocomplete="tel" dir="ltr" placeholder="+970 59 000 0000">`, { id: "c-phone", req: true })}
        ${fld("subject", L("الموضوع (اختياري)", "Subject (optional)"), `<input class="input" id="c-subject" maxlength="150" dir="auto">`, { id: "c-subject" })}
        ${fld("message", L("رسالتك", "Your message"), `<textarea class="textarea" id="c-message" rows="5" maxlength="3000" dir="auto"></textarea>`, { id: "c-message", req: true, full: true })}
      </div>
      <div class="contact-send">
        <button class="btn btn-primary btn-lg" type="submit">${I("mail")}${L("إرسال عبر البريد الإلكتروني", "Send by email")}</button>
        <button class="btn btn-dark btn-lg" type="button" id="contact-wa">${I("whatsapp")}${L("إرسال عبر واتساب", "Send on WhatsApp")}</button>
      </div>
    </form>
    <div class="contact-info reveal">
      <p class="gaza-time" id="gaza-time" aria-live="off"></p>
      <div class="alert info">${I("clock")}<div>${L("زمن الإستجابة: نبذل قصارى جهدنا للرد على رسائلكم في أقرب وقت ممكن.", "Response time: We do our very best to reply to your messages as soon as possible.")}</div></div>
    </div>
  </div>
</section>
<section class="section-tight center contact-follow">
  <div class="container reveal">
    <h2>${L("تابعونا", "Follow Us")}</h2>
    ${P("تواصل معنا عبر قنواتنا الاجتماعية أو الواتساب.", "Contact us on social media or WhatsApp.", "muted")}
    <div class="social">
      ${socialLinks()}
      <a href="https://wa.me/972567090719" target="_blank" rel="noopener" aria-label="WhatsApp">${I("whatsapp")}</a>
    </div>
  </div>
</section>
`,
});

/* 404 */
layout({
  file: "404.html", page: "404", active: "",
  titleAr: "الصفحة غير موجودة | هاند چودنس", titleEn: "Page not found | Hand Goodness",
  descAr: "الصفحة غير موجودة.", descEn: "Page not found.",
  // GitHub Pages serves this page for any unknown path. If the path is /campaigns/<slug>
  // of a campaign added later in the dashboard, app.js renders it into #campaign-root.
  body: `<div id="campaign-root"></div>
<section class="section notfound" id="notfound"><div class="container">
  <div class="big">404</div>
  <h1 style="font-size:2rem">${L("الصفحة غير موجودة", "Page not found")}</h1>
  ${P("ربما تغيّر رابط هذه الصفحة. يمكنك العودة إلى الرئيسية أو تصفح حملاتنا.", "This page's link may have changed. Go back home or browse our campaigns.", "lead")}
  <div class="nf-suggest" id="nf-suggest" hidden></div>
  <div class="btn-row center" style="margin-top:1.5rem"><a class="btn btn-primary btn-lg" href="index.html">${L("العودة للصفحة الرئيسية", "Return to Homepage")}</a><a class="btn btn-outline btn-lg" href="campaigns.html">${L("حملاتنا", "Our Campaigns")}</a></div>
  <div class="quick-links nf-links">${QUICK.map(([href, ic, ta, te]) => `<a class="quick-link" href="${href}"><span class="ql-icon">${I(ic)}</span><span class="ql-text">${L(ta, te)}</span></a>`).join("")}</div>
</div></section>`,
});

/* offline: shown by the service worker when there is no connection and the page was never opened before */
layout({
  file: "offline.html", page: "offline", active: "",
  titleAr: "ما في اتصال بالإنترنت | هاند چودنس", titleEn: "You're offline | Hand Goodness",
  descAr: "ما في اتصال بالإنترنت.", descEn: "No internet connection.",
  body: `<section class="section notfound offline-page"><div class="container">
  <div class="off-icon">${I("wifi-off")}</div>
  <h1 style="font-size:2rem">${L("ما في اتصال بالإنترنت هلأ", "No internet connection right now")}</h1>
  ${P("هاي الصفحة بتحتاج إنترنت. أول ما يرجع الاتصال بنفتحها لحالها.", "This page needs internet. It will open by itself once you're back online.", "lead")}
  <div class="btn-row center" style="margin-top:1.2rem"><button class="btn btn-primary btn-lg" type="button" id="off-retry">${L("جرّب مرة ثانية", "Try again")}</button></div>
  <div class="off-saved" id="off-saved" hidden>
    <h2 class="h3">${L("صفحات بتشتغل بدون إنترنت", "Pages you can open offline")}</h2>
    <div class="quick-links nf-links" id="off-list" style="margin-top:0"></div>
  </div>
</div></section>`,
});

/* sitemap.xml */
fs.writeFileSync(path.join(OUT, "gallery.html"), `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>أعمالنا | هاند چودنس</title>
<meta name="robots" content="noindex"><link rel="canonical" href="https://handgoodness.org/work">
<meta http-equiv="refresh" content="1; url=/work"><script src="/assets/js/go-work.js"></script></head>
<body><p><a href="/work">أعمالنا</a></p></body></html>
`);
const urls = ["/", "/about", "/campaigns/", ...CAMPAIGN_SLUGS.map((s) => "/campaigns/" + s), "/work", "/donate", "/reviews", "/contact"];
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>https://handgoodness.org${u}</loc></url>`).join("\n") + `\n</urlset>\n`);

console.log("pages written: " + (urls.length + 1));
