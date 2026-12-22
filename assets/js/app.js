/* ==========================================================================
   Hand Goodness — site script
   Language (AR/EN) · theme (light/dark) · content rendering · forms
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------
     Settings — edit here
     ------------------------------------------------------------------ */
  var CONFIG = {
    // Google Apps Script web app that receives the forms (see _build/google-apps-script/README.md).
    // Leave empty until it is deployed: forms then offer WhatsApp / email instead.
    formsEndpoint: "https://script.google.com/macros/s/AKfycbxxwlPa4Q6CWeoxWbmIZLKm8vQF1wX1PPT-jnv8V8Q9irR3Sup2VqN0oBX_iTblvslGyg/exec",
    whatsapp: "972567090719",
    email: "handgoodness1@gmail.com",
    ensany: "https://handgoodness.ensany.com/show/8689/campaign"
  };

  var DATA = window.HG_DATA || { campaigns: [], gallery: [], partners: [], reviews: [], settings: {} };
  var root = document.documentElement;

  /* ------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------ */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lang() { return root.getAttribute("data-lang") === "en" ? "en" : "ar"; }
  function tr(ar, en) { return lang() === "en" ? en : ar; }
  /* Bilingual inline text: both languages in the DOM, CSS shows the active one */
  function L(ar, en) {
    ar = ar == null || ar === "" ? en : ar;
    en = en == null || en === "" ? ar : en;
    if (ar === en) return esc(ar);
    return '<span data-l="ar">' + esc(ar) + '</span><span data-l="en">' + esc(en) + "</span>";
  }
  function LT(o) { return o ? L(o.ar, o.en) : ""; }
  function icon(name, cls) {
    return '<svg class="i ic-' + name + ' ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }
  function money(n) {
    return "$" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
  }
  function fmtDate(s) {
    if (!s) return "";
    var d = new Date(s);
    if (isNaN(d)) return "";
    var o = { year: "numeric", month: "long", day: "numeric" };
    return L(d.toLocaleDateString("ar", o), d.toLocaleDateString("en-GB", o));
  }
  function initial(name) { return esc(((name || "?").trim()[0] || "?").toUpperCase()); }
  function flag(code) {
    if (!code || code.length !== 2) return "";
    var A = 0x1f1e6;
    return String.fromCodePoint.apply(null, code.toUpperCase().split("").map(function (c) { return A + c.charCodeAt(0) - 65; }));
  }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  function wa(text) { return "https://wa.me/" + CONFIG.whatsapp + (text ? "?text=" + encodeURIComponent(text) : ""); }

  /* YouTube */
  function ytId(url) {
    if (!url) return "";
    var m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : "";
  }
  function ytThumb(url) { var id = ytId(url); return id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : ""; }
  function ytEmbed(url) { var id = ytId(url); return id ? "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0" : ""; }

  /* ------------------------------------------------------------------
     Theme
     ------------------------------------------------------------------ */
  function setTheme(t, remember) {
    root.setAttribute("data-theme", t);
    if (remember) { try { localStorage.setItem("hg-theme", t); } catch (e) {} }
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "dark" ? "#0e0e0d" : "#ffffff");
    $$(".theme-toggle").forEach(function (b) {
      b.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
    });
  }

  /* ------------------------------------------------------------------
     Language
     ------------------------------------------------------------------ */
  var ATTRS = ["placeholder", "aria-label", "alt", "title", "content"];
  function applyLangAttrs(scope) {
    var l = lang();
    ATTRS.forEach(function (a) {
      $$("[data-" + l + "-" + a + "]", scope).forEach(function (el) {
        el.setAttribute(a, el.getAttribute("data-" + l + "-" + a));
      });
    });
  }
  function setLang(l, silent) {
    root.setAttribute("data-lang", l);
    root.setAttribute("lang", l);
    root.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
    try { localStorage.setItem("hg-lang", l); } catch (e) {}
    var t = root.getAttribute("data-title-" + l);
    if (t) document.title = t;
    applyLangAttrs(document);
    if (!silent) document.dispatchEvent(new CustomEvent("hg:lang"));
  }

  /* ------------------------------------------------------------------
     Header, menu, announcement
     ------------------------------------------------------------------ */
  function initChrome() {
    $$(".theme-toggle").forEach(function (b) {
      b.addEventListener("click", function () {
        var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!document.startViewTransition || still || document.visibilityState !== "visible") { setTheme(next, true); return; }
        var r = b.getBoundingClientRect();
        root.style.setProperty("--vt-x", Math.round(r.left + r.width / 2) + "px");
        root.style.setProperty("--vt-y", Math.round(r.top + r.height / 2) + "px");
        root.classList.add("theme-vt");
        var applied = false, end = function () { root.classList.remove("theme-vt"); };
        var t = document.startViewTransition(function () { applied = true; setTheme(next, true); });
        t.finished.then(end, end);
        if (t.ready) t.ready.catch(function () {});
        if (t.updateCallbackDone) t.updateCallbackDone.catch(function () {});
        // never leave the visitor waiting: if the animation cannot start, switch at once
        setTimeout(function () { if (!applied) { setTheme(next, true); end(); if (t.skipTransition) t.skipTransition(); } }, 400);
      });
    });
    $$(".lang-toggle").forEach(function (b) {
      b.addEventListener("click", function () {
        var next = lang() === "ar" ? "en" : "ar";
        // remember what is at the top of the screen, so the switch doesn't jump you elsewhere
        var hh = ($(".site-header") || {}).offsetHeight || 0, anchor = null, before = 0;
        if (window.scrollY > 200) {
          anchor = document.elementFromPoint(innerWidth / 2, hh + 24);
          while (anchor && anchor !== document.body && anchor.getBoundingClientRect().height > innerHeight) anchor = anchor.firstElementChild;
          if (anchor) before = anchor.getBoundingClientRect().top;
        }
        var swap = function () {
          setLang(next);
          if (anchor && anchor.isConnected) window.scrollBy({ top: anchor.getBoundingClientRect().top - before, behavior: "instant" });
        };
        var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!document.startViewTransition || still || document.visibilityState !== "visible") return swap();
        root.classList.add("lang-vt");
        var done = false, end = function () { root.classList.remove("lang-vt"); };
        var t = document.startViewTransition(function () { done = true; swap(); });
        t.finished.then(end, end);
        if (t.ready) t.ready.catch(function () {});
        if (t.updateCallbackDone) t.updateCallbackDone.catch(function () {});
        setTimeout(function () { if (!done) { swap(); if (t.skipTransition) t.skipTransition(); } }, 400);
        setTimeout(end, 1000);
      });
    });

    // Header: shadow once scrolled, hides while reading down and returns on the way up,
    // plus a thin progress line showing how far down the page you are.
    var header = $(".site-header"), lastY = window.scrollY, ticking = false;
    var onScroll = function () {
      ticking = false;
      if (!header) return;
      var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      header.classList.toggle("is-scrolled", y > 8);
      var keep = document.body.classList.contains("menu-open") || header.contains(document.activeElement);
      if (y > lastY + 6 && y > 480 && !keep) header.classList.add("is-hidden");
      else if (y < lastY - 6 || y < 480 || keep) header.classList.remove("is-hidden");
      if (Math.abs(y - lastY) > 6) lastY = y;
      header.style.setProperty("--progress", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      var tt = $(".to-top"); if (tt) tt.style.setProperty("--read", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    if (header) header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
    var toTop = document.createElement("button");
    toTop.type = "button"; toTop.className = "to-top";
    toTop.setAttribute("data-ar-aria-label", "العودة للأعلى"); toTop.setAttribute("data-en-aria-label", "Back to top");
    toTop.setAttribute("aria-label", lang() === "ar" ? "العودة للأعلى" : "Back to top");
    toTop.innerHTML = icon("arrow-right", "up") + '<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.5" pathLength="100"/></svg>';
    toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    document.body.appendChild(toTop);
    window.addEventListener("scroll", function () { toTop.classList.toggle("is-on", window.scrollY > 900); }, { passive: true });
    onScroll();

    var toggle = $(".menu-toggle"), nav = $(".mobile-nav");
    if (toggle && nav) {
      var setMenu = function (open, fromBack) {
        var was = nav.classList.contains("is-open");
        if (open && !was) history.pushState({ hgLayer: "menu" }, "");
        if (!open && was && !fromBack && history.state && history.state.hgLayer === "menu") history.back();
        nav.classList.toggle("is-open", open);
        document.body.classList.toggle("menu-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.innerHTML = icon(open ? "x" : "menu");
      };
      toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
      $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false, true); }); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") setMenu(false);
        if (e.key === "Tab" && nav.classList.contains("is-open")) trapTab(e, [toggle].concat($$("a, button", nav)));
      });
      window.addEventListener("resize", function () { if (window.innerWidth > 1080) setMenu(false); });
      window.addEventListener("popstate", function () { if (nav.classList.contains("is-open")) setMenu(false, true); });
    }

    var ann = $(".announce");
    if (ann) {
      try { if (sessionStorage.getItem("hg-announce") === "0") ann.classList.add("is-hidden"); } catch (e) {}
      var c = $(".announce-close", ann);
      if (c) c.addEventListener("click", function () {
        ann.classList.add("is-hidden");
        try { sessionStorage.setItem("hg-announce", "0"); } catch (e) {}
      });
    }
    $$("[data-lightbox]").forEach(function (b) {
      b.addEventListener("click", function () { lbOpen([{ type: "IMAGE", src: b.getAttribute("data-lightbox") }], 0); });
    });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-campaign]");
      if (a) { try { sessionStorage.setItem("hg-donate-campaign", a.getAttribute("data-campaign")); } catch (err) {} }
    });
    var skip = $(".skip-link");
    if (skip) skip.addEventListener("click", function (e) {
      e.preventDefault();
      var m = $("#main"); m.setAttribute("tabindex", "-1"); m.focus();
    });
    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  /* ------------------------------------------------------------------
     Reveal on scroll + counters
     ------------------------------------------------------------------ */
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("is-in");
      // the stagger delay is only for the entrance, not for later hover effects
      if (en.target.style.getPropertyValue("--rd")) setTimeout(function () { en.target.style.removeProperty("--rd"); }, 1500);
      if (en.target.hasAttribute("data-count")) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;

  function observe(scope) {
    $$(".reveal:not(.is-in), [data-count]:not(.counted)", scope).forEach(function (el) {
      // cards in the same row come in one after another
      var p = el.parentElement, sib = p ? [].filter.call(p.children, function (c) { return c.classList.contains("reveal"); }) : [];
      if (sib.length > 1) el.style.setProperty("--rd", Math.min(sib.indexOf(el), 5) * 140 + "ms");
      if (io) io.observe(el); else { el.classList.add("is-in"); if (el.hasAttribute("data-count")) countUp(el); }
    });
  }
  function countUp(el) {
    el.classList.add("counted");
    var target = parseFloat(el.getAttribute("data-count")) || 0, from = parseFloat(el.getAttribute("data-from")) || 0;
    var plain = el.hasAttribute("data-plain"), fmt = function (v) { return plain ? String(v) : v.toLocaleString("en-US"); };
    var prefix = el.getAttribute("data-prefix") || "", suffix = el.getAttribute("data-suffix") || "";
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || target < 10) { el.textContent = prefix + fmt(target) + suffix; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur), v = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      el.textContent = prefix + fmt(v) + suffix;
      if (p < 1) requestAnimationFrame(step); else el.classList.add("count-done");
    }
    requestAnimationFrame(step);
  }

  // Keep Tab / Shift+Tab inside an open layer (photo viewer, phone menu)
  function trapTab(e, els) {
    els = els.filter(function (x) { return x && x.offsetParent !== null && !x.disabled; });
    if (e.key !== "Tab" || !els.length) return;
    var first = els[0], last = els[els.length - 1], a = document.activeElement;
    if (els.indexOf(a) < 0) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  }
  // A tiny tap on phones that support it (Android) when something was copied
  function buzz() {
    var ua = navigator.userActivation;
    if (ua && !ua.hasBeenActive) return;   // only right after a real tap
    try { if (navigator.vibrate && !matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate(12); } catch (e) {}
  }

  /* ------------------------------------------------------------------
     Lightbox
     ------------------------------------------------------------------ */
  var LB = { items: [], index: 0, el: null, last: null };
  function lbBuild() {
    if (LB.el) return;
    var d = document.createElement("div");
    d.className = "lightbox";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.innerHTML =
      '<button class="lb-btn lb-close" type="button" data-ar-aria-label="إغلاق" data-en-aria-label="Close" aria-label="Close">' + icon("x") + "</button>" +
      '<button class="lb-btn lb-prev" type="button" data-ar-aria-label="السابق" data-en-aria-label="Previous" aria-label="Previous">' + icon("chevron-left", "flip") + "</button>" +
      '<button class="lb-btn lb-next" type="button" data-ar-aria-label="التالي" data-en-aria-label="Next" aria-label="Next">' + icon("chevron-right", "flip") + "</button>" +
      '<button class="lb-btn lb-share" type="button" data-ar-aria-label="مشاركة هذه الصورة" data-en-aria-label="Share this photo" aria-label="Share">' + icon("share") + "</button>" +
      '<div class="lb-stage"></div><div class="lb-count"></div><div class="lb-toast" role="status"></div>';
    document.body.appendChild(d);
    applyLangAttrs(d);
    LB.el = d;
    $(".lb-close", d).addEventListener("click", lbClose);
    $(".lb-share", d).addEventListener("click", function () {
      var it = LB.items[LB.index]; if (!it || it.gi == null) return;
      var url = location.origin + "/work?item=" + (it.gi + 1);
      var toast = $(".lb-toast", d);
      var said = function (m) { buzz(); toast.textContent = m; toast.classList.add("is-on"); setTimeout(function () { toast.classList.remove("is-on"); }, 1800); };
      var copy = function () {
        var fb = function () { var t = document.createElement("textarea"); t.value = url; t.style.position = "fixed"; t.style.opacity = "0"; d.appendChild(t); t.select(); try { document.execCommand("copy"); said(tr("تم نسخ رابط الصورة ✓", "Photo link copied ✓")); } catch (e) {} t.remove(); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { said(tr("تم نسخ رابط الصورة ✓", "Photo link copied ✓")); }, fb); else fb();
      };
      if (navigator.share) navigator.share({ title: document.title, url: url }).catch(function () {}); else copy();
    });
    // phones: swipe sideways for the next / previous photo, swipe down to close
    var tx = 0, ty = 0;
    d.addEventListener("touchstart", function (e) { var t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
    d.addEventListener("touchmove", function (e) {
      if (d.classList.contains("lb-zoomed") || e.touches.length !== 1) return;
      var t = e.touches[0], dx = t.clientX - tx, dy = t.clientY - ty, st = $(".lb-stage", d);
      if (!st) return;
      if (dy > 0 && dy > Math.abs(dx)) {
        st.style.transition = "none";
        st.style.transform = "translateY(" + dy + "px) scale(" + Math.max(.85, 1 - dy / 1200) + ")";
        d.style.setProperty("--lb-dim", String(Math.max(.25, 1 - dy / 380)));
      }
    }, { passive: true });
    var settle = function () {
      var st = $(".lb-stage", d);
      if (st) { st.style.transition = ""; st.style.transform = ""; }
      d.style.removeProperty("--lb-dim");
    };
    d.addEventListener("touchcancel", settle, { passive: true });
    d.addEventListener("touchend", function (e) {
      if (d.classList.contains("lb-zoomed")) return;
      var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
      settle();
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && LB.items.length > 1) lbGo((dx < 0) !== (root.dir === "rtl") ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.4) lbClose();
    }, { passive: true });
    $(".lb-prev", d).addEventListener("click", function () { lbGo(-1); });
    $(".lb-next", d).addEventListener("click", function () { lbGo(1); });
    d.addEventListener("click", function (e) { if (e.target === d || e.target.classList.contains("lb-stage")) lbClose(); });
    document.addEventListener("keydown", function (e) {
      if (!d.classList.contains("is-open")) return;
      if (e.key === "Tab") return trapTab(e, $$("button, iframe", d));
      var rtl = root.dir === "rtl";
      if (e.key === "Escape" && d.classList.contains("lb-zoomed")) return lbZoomReset();
      if (e.key === "Escape") lbClose();
      if (e.key === "ArrowRight") lbGo(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") lbGo(rtl ? 1 : -1);
    });
  }
  var Z = { on: false, x: 0, y: 0, img: null };
  function lbZoomApply() {
    if (!Z.img) return;
    Z.img.style.transform = Z.on ? "translate(" + Z.x + "px," + Z.y + "px) scale(2)" : "";
  }
  function lbZoomReset() {
    Z.on = false; Z.x = Z.y = 0; lbZoomApply();
    if (LB.el) LB.el.classList.remove("lb-zoomed");
  }
  function lbClamp() {
    var w = Z.img.offsetWidth / 2, h = Z.img.offsetHeight / 2;
    Z.x = Math.max(-w, Math.min(w, Z.x)); Z.y = Math.max(-h, Math.min(h, Z.y));
  }
  function lbZoomAt(cx, cy) {
    if (Z.on) return lbZoomReset();
    var r = Z.img.getBoundingClientRect();
    Z.on = true; Z.x = -(cx - r.left - r.width / 2); Z.y = -(cy - r.top - r.height / 2);
    lbClamp(); lbZoomApply();
    LB.el.classList.add("lb-zoomed");
  }
  function lbZoomable(img) {
    Z.img = img; lbZoomReset();
    var lastTap = 0, lastTouchZoom = 0, drag = null;
    img.addEventListener("dblclick", function (e) {
      if (Date.now() - lastTouchZoom < 600) return;
      e.preventDefault(); lbZoomAt(e.clientX, e.clientY);
    });
    img.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, y: e.clientY, ox: Z.x, oy: Z.y, moved: false, id: e.pointerId };
      if (Z.on) { try { img.setPointerCapture(e.pointerId); } catch (er) {} img.classList.add("is-dragging"); }
    });
    img.addEventListener("pointermove", function (e) {
      if (!drag || !Z.on) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      Z.x = drag.ox + dx; Z.y = drag.oy + dy; lbClamp(); lbZoomApply();
    });
    var end = function (e) {
      img.classList.remove("is-dragging");
      if (drag && !drag.moved && e.type === "pointerup" && e.pointerType !== "mouse") {
        var now = Date.now();
        if (now - lastTap < 320) { lastTap = 0; lastTouchZoom = now; lbZoomAt(e.clientX, e.clientY); }
        else lastTap = now;
      }
      drag = null;
    };
    img.addEventListener("pointerup", end);
    img.addEventListener("pointercancel", end);
  }
  function lbOpen(items, index) {
    lbBuild();
    LB.items = items; LB.index = index || 0; LB.last = document.activeElement;
    if (!LB.el.classList.contains("is-open")) history.pushState({ hgLayer: "lightbox" }, "");
    LB.el.classList.add("is-open");
    document.body.style.overflow = "hidden";
    lbRender();
    $(".lb-close", LB.el).focus();
  }
  window.addEventListener("popstate", function () { if (LB.el && LB.el.classList.contains("is-open")) lbClose(true); });
  function lbClose(fromBack) {
    if (!LB.el) return;
    if (fromBack !== true && LB.el.classList.contains("is-open") && history.state && history.state.hgLayer === "lightbox") history.back();
    LB.el.classList.remove("is-open");
    lbZoomReset(); Z.img = null;
    $(".lb-stage", LB.el).innerHTML = "";
    document.body.style.overflow = "";
    if (LB.last && LB.last.focus) LB.last.focus();
  }
  function lbGo(d) {
    var n = LB.items.length;
    LB.index = (LB.index + d + n) % n;
    lbRender();
  }
  function lbRender() {
    var it = LB.items[LB.index], stage = $(".lb-stage", LB.el);
    [1, -1].forEach(function (d) {
      var nb = LB.items[(LB.index + d + LB.items.length) % LB.items.length];
      if (nb && nb.type !== "VIDEO" && nb.src) { var pre = new Image(); pre.decoding = "async"; pre.src = nb.src; }
    });
    var multi = LB.items.length > 1;
    $(".lb-share", LB.el).style.display = it.gi == null ? "none" : "";
    $(".lb-prev", LB.el).style.display = multi ? "" : "none";
    $(".lb-next", LB.el).style.display = multi ? "" : "none";
    $(".lb-count", LB.el).textContent = multi ? (LB.index + 1) + " / " + LB.items.length : "";
    if (it.type === "VIDEO") {
      stage.innerHTML = '<div class="lb-video"><iframe src="' + esc(ytEmbed(it.src)) + '" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>';
    } else {
      var alt = String(it.caption || "").replace(/<[^>]*>/g, "").trim() || tr("صورة", "Photo") + " " + (LB.index + 1) + " / " + LB.items.length;
      stage.innerHTML = '<div><img src="' + esc(it.src) + '" alt="' + esc(alt) + '" draggable="false">' + (it.caption ? '<p class="lb-caption">' + it.caption + "</p>" : "") + "</div>";
      lbZoomable($("img", stage));
    }
    if (it.type === "VIDEO") { lbZoomReset(); Z.img = null; }
  }

  /* ------------------------------------------------------------------
     Forms backend (Google Apps Script → Google Sheet + email)
     ------------------------------------------------------------------ */
  // POST as text/plain so the browser sends it without a CORS preflight.
  // Offline (common in Gaza): keep the request and send it by itself once the connection is back
  function whenOnline() {
    if (navigator.onLine !== false) return Promise.resolve();
    document.dispatchEvent(new CustomEvent("hg:queued"));
    return new Promise(function (res) {
      var h = function () { window.removeEventListener("online", h); setTimeout(res, 800); };
      window.addEventListener("online", h);
    });
  }
  function sendForm(type, data) {
    if (!CONFIG.formsEndpoint || !window.fetch) return Promise.reject(new Error("forms endpoint not configured"));
    var payload = Object.assign({ type: type, page: location.pathname, lang: lang() }, data);
    return whenOnline().then(function () {
      return fetch(CONFIG.formsEndpoint, { method: "POST", body: JSON.stringify(payload) })
        .then(function (r) { return r.json(); })
        .then(function (res) { if (!res || !res.ok) throw new Error((res && res.error) || "submit failed"); return res; });
    }).catch(function (err) {
      if (navigator.onLine === false) return sendForm(type, data);   // dropped mid-send: wait and try again
      throw err;
    });
  }
  // File → { name, type, data(base64) } for the script
  function fileToPayload(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return resolve(null);
      var fr = new FileReader();
      fr.onload = function () { resolve({ name: file.name, type: file.type, data: String(fr.result).split(",")[1] || "" }); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsDataURL(file);
    });
  }
  function honeypot(form) { var h = form && form.querySelector('input[name="website"]'); return h ? h.value : ""; }

  /* ------------------------------------------------------------------
     Components
     ------------------------------------------------------------------ */
  // Homepage spotlight: the four flagship programmes, with their own titles and photos
  var FEATURED = [
    { keys: ["food parcels", "الطرود الغذائية"], titleAr: "حملة القسائم الشرائية", titleEn: "Shopping Vouchers Campaign", descAr: "قسائم تتيح للعائلات شراء احتياجاتها بكرامة.", descEn: "Vouchers for family needs, with dignity.", img: "/assets/img/photos/featured-vouchers.jpg" },
    { keys: ["water access", "سقيا الماء", "سُقيا الماء"], titleAr: "مشروع سقيا الماء", titleEn: "Water Access Project", descAr: "مياه شرب نظيفة وآمنة للعائلات النازحة.", descEn: "Safe water for displaced families.", img: "/assets/img/photos/featured-water.jpg" },
    { keys: ["their smile", "ابتسامتهم واجبنا"], titleAr: "حملات تعليم وترفيه الأطفال", titleEn: "Children's Learning & Play", descAr: "تعليم وأنشطة ترفيهية تعيد للأطفال طفولتهم.", descEn: "Learning and play to restore childhood.", img: "/assets/img/photos/featured-education.jpg" },
    { keys: ["isharat amal", "إشارة أمل"], titleAr: "حملات التمكين الاقتصادي", titleEn: "Economic Empowerment", descAr: "نمكّن الأسر في غزة من بناء مصدر دخل كريم.", descEn: "Helping Gaza families build a dignified income.", img: "/assets/img/photos/featured-empowerment.jpg" }
  ];
  function featuredCampaigns() {
    var out = [];
    FEATURED.forEach(function (f) {
      var c = DATA.campaigns.filter(function (x) {
        var t = ((x.title.ar || "") + " " + (x.title.en || "")).toLowerCase();
        return f.keys.some(function (k) { return t.indexOf(k.toLowerCase()) !== -1; });
      })[0];
      if (c) out.push(Object.assign({}, c, { title: { ar: f.titleAr, en: f.titleEn || c.title.en }, short: { ar: f.descAr, en: f.descEn }, cover: f.img }));
    });
    return out.length ? out : DATA.campaigns.slice(0, 4);
  }
  function slugify(t) {
    // short, readable slug: main part of the English title (before "(", ":", "–"), max 40 chars on a word boundary
    var s = String(t || "").split(/[(:\u2013\u2014]| - /)[0].toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    while (s.length > 40 && s.indexOf("-") > 0) s = s.slice(0, s.lastIndexOf("-"));
    return s;
  }
  function campaignSlug(c) { return c.slug || slugify(c.title && c.title.en) || c.id; }
  function campaignUrl(c) { return "/campaigns/" + campaignSlug(c); }
  // Donate buttons keep clean URLs: the chosen campaign is passed via sessionStorage
  // Light copy of a photo for cards and grids (assets/img/thumbs, 640px wide).
  function thumb(src) {
    return /^\/assets\/img\/(uploads|photos)\/[^/]+\.jpe?g$/i.test(src || "") ? src.replace(/\/(uploads|photos)\//, "/thumbs/") : src;
  }
  // "Share this campaign": WhatsApp, Facebook, copy link, and the phone's own share sheet
  function shareCard(c) {
    var url = location.origin + location.pathname;
    var title = (c.title && (c.title[lang()] || c.title.ar || c.title.en)) || document.title;
    var text = encodeURIComponent(title + "\n" + url);
    return '<div class="card share-card"><h2 class="h3">' + icon("share") + " " + L("شارك الحملة", "Share this campaign") + "</h2>" +
      '<p class="muted">' + L("مشاركتك بتوصّل الحملة لناس أكثر.", "Sharing brings the campaign to more people.") + "</p>" +
      '<div class="share-row">' +
      (navigator.share ? '<button type="button" class="btn btn-primary share-native" data-title="' + esc(title) + '" data-url="' + esc(url) + '">' + icon("share") + L("مشاركة", "Share") + "</button>" : "") +
      '<a class="share-btn wa" href="https://wa.me/?text=' + text + '" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">' + icon("whatsapp") + "</a>" +
      '<a class="share-btn fb" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener noreferrer" aria-label="Facebook">' + icon("facebook") + "</a>" +
      '<a class="share-btn tg" href="https://t.me/share/url?url=' + encodeURIComponent(url) + "&text=" + encodeURIComponent(title) + '" target="_blank" rel="noopener noreferrer" aria-label="Telegram">' + icon("send") + "</a>" +
      '<a class="share-btn xx" href="https://x.com/intent/post?url=' + encodeURIComponent(url) + "&text=" + encodeURIComponent(title) + '" target="_blank" rel="noopener noreferrer" aria-label="X">' + icon("x-logo") + "</a>" +
      '<button type="button" class="share-btn share-copy" data-url="' + esc(url) + '" data-ar-aria-label="نسخ الرابط" data-en-aria-label="Copy link" aria-label="' + (lang() === "ar" ? "نسخ الرابط" : "Copy link") + '">' + icon("copy") + "</button>" +
      '<button type="button" class="share-btn share-print" data-ar-aria-label="طباعة / حفظ PDF" data-en-aria-label="Print / save PDF" aria-label="' + (lang() === "ar" ? "طباعة / حفظ PDF" : "Print / save PDF") + '">' + icon("printer") + "</button>" +
      '<span class="share-done" role="status"></span></div></div>';
  }
  // After a donation: "bring a friend" — the same campaign, ready to send on WhatsApp or copy
  function donateInvite(c) {
    var box = $("#donate-invite");
    if (!box) return;
    var url = location.origin + (c ? campaignUrl(c) : "/campaigns/");
    var name = c ? (c.title[lang()] || c.title.ar) : tr("حملات هاند چودنس في غزة", "Hand Goodness campaigns in Gaza");
    var msg = tr("تبرعت لـ " + name + " — كل مساهمة بتفرق. شاركني الأجر 🤍\n", "I just donated to " + name + " — every bit helps. Join me 🤍\n") + url;
    box.innerHTML = '<h3 class="h3">' + icon("heart") + " " + L("ضاعف أثرك: ادعُ صاحب يساهم معك", "Double your impact: invite a friend") + "</h3>" +
      '<p class="muted">' + L("مشاركة واحدة ممكن توصل الحملة لمتبرع جديد.", "One share can bring the campaign a new donor.") + "</p>" +
      '<div class="share-row">' +
      '<a class="btn btn-primary" href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener noreferrer">' + icon("whatsapp") + L("أرسل على واتساب", "Send on WhatsApp") + "</a>" +
      (navigator.share ? '<button type="button" class="btn btn-outline invite-native">' + icon("share") + L("مشاركة", "Share") + "</button>" : "") +
      '<button type="button" class="btn btn-outline invite-copy">' + icon("copy") + L("نسخ الرابط", "Copy link") + "</button>" +
      '<span class="share-done" role="status"></span></div>';
    var done = $(".share-done", box);
    var cp = $(".invite-copy", box);
    if (cp) cp.addEventListener("click", function () {
      var ok = function () { done.textContent = tr("تم نسخ الرابط ✓", "Link copied ✓"); buzz(); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () {}); else ok();
    });
    var nt = $(".invite-native", box);
    if (nt) nt.addEventListener("click", function () { navigator.share({ title: name, text: msg.replace(url, "").trim(), url: url }).catch(function () {}); });
  }
  function initDonateSave() {
    var b = $("#donate-save");
    if (!b) return;
    b.addEventListener("click", function () {
      document.body.classList.add("print-success");
      var off = function () { document.body.classList.remove("print-success"); window.removeEventListener("afterprint", off); };
      window.addEventListener("afterprint", off);
      window.print();
      setTimeout(off, 1500);
    });
  }

  // 4. icon-only buttons show their name on hover (mouse), in the current language
  function initTooltips() {
    document.addEventListener("mouseover", function (e) {
      var el = e.target.closest && e.target.closest("a[aria-label], button[aria-label]");
      if (!el || el.textContent.trim()) return;
      var t = el.getAttribute("aria-label");
      if (t && el.getAttribute("title") !== t) el.setAttribute("title", t);
    }, { passive: true });
  }

  // 5. the WhatsApp bubble steps aside at the bottom of the page, so it never covers the footer links
  function initWaTuck() {
    var wa = $(".wa-float"), foot = $(".site-footer");
    if (!wa || !foot || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { wa.classList.toggle("is-tucked", en.isIntersecting); document.body.classList.toggle("at-footer", en.isIntersecting); });
    }, { rootMargin: "0px 0px -140px 0px" }).observe(foot);
  }

  // 5b. home: the hero "Donate Now" scrolls away as usual; the moment it is gone, a copy drops down from the top
  // (where it left) and waits just under the header, and it goes the moment the original shows again
  function initFloatDonate() {
    var src = $(".hero-donate"), hd = $(".site-header");
    if (!src) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fl = src.cloneNode(true), on = false;
    fl.classList.remove("hero-donate"); fl.classList.add("float-donate"); fl.setAttribute("aria-hidden", "true"); fl.tabIndex = -1;
    document.body.appendChild(fl);
    function place() {
      // where the header is heading (not where it is mid-slide), so the copy moves once, smoothly
      var r = src.getBoundingClientRect(), slid = hd && hd.classList.contains("is-hidden") && getComputedStyle(hd).transform !== "none" && !reduce;
      var edge = !hd || slid ? 0 : hd.offsetHeight;
      fl.style.width = r.width + "px"; fl.style.top = (edge + 12) + "px";
      // same column as the original (a left scrollbar on right-to-left pages shifts fixed boxes, so line it up exactly)
      var dx = fl.getBoundingClientRect().left - r.left;
      if (Math.abs(dx) > .5) fl.style.left = ((parseFloat(fl.style.left) || 0) - dx) + "px";
      return { r: r, edge: edge };
    }
    function tick() {
      var p = place(), now = p.r.bottom <= p.edge; // fully out of sight, up behind the header
      if (now === on) return; on = now;
      fl.classList.toggle("is-on", on);
      fl.tabIndex = on ? 0 : -1; if (on) fl.removeAttribute("aria-hidden"); else fl.setAttribute("aria-hidden", "true");
    }
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", function () { requestAnimationFrame(tick); });
    // the header slides in and out while scrolling: follow it at the same moment
    if (hd && "MutationObserver" in window) new MutationObserver(function () { place(); }).observe(hd, { attributes: true, attributeFilter: ["class"] });
    tick();
  }

  function donateLink(c, cls, inner) {
    return '<a class="' + cls + '" href="/donate" data-campaign="' + esc(c.id) + '">' + inner + "</a>";
  }

  function funding(c, compact) {
    if (c.type === "urgent" && c.goal > 0) {
      var p = Math.min(100, Math.round((c.raised / c.goal) * 100));
      return '<div class="funding"><div class="row"><span>' + L("تقدم التبرعات", "Donation progress") + "</span><strong>" + p + "%</strong></div>" +
        '<div class="progress" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + p + '%"></span></div>' +
        '<div class="row"><span>' + L("تم جمعه", "Raised") + ": <strong>" + money(c.raised) + "</strong></span><span>" + L("الهدف", "Goal") + ": <strong>" + money(c.goal) + "</strong></span></div></div>";
    }
    if (c.raised > 0) {
      return '<span class="raised-pill">' + icon("heart") + L("تم جمعه لهذه الحملة", "Raised for this campaign") + ": <strong>" + money(c.raised) + "</strong></span>";
    }
    return compact ? "" : '<span class="raised-pill">' + icon("heart") + L("مستمرة — كل تبرع يصنع فرقاً", "Ongoing: every donation makes a difference") + "</span>";
  }

  function campaignCard(c) {
    var urgent = c.type === "urgent";
    var cta = c.cta && (c.cta.ar || c.cta.en) ? LT(c.cta) : L("تبرع", "Donate");
    var meta = "";
    if (c.beneficiaries > 0) meta += "<span>" + icon("users") + c.beneficiaries.toLocaleString("en-US") + "+ " + L("مستفيد", "beneficiaries") + "</span>";
    if (urgent && c.end) meta += "<span>" + icon("calendar") + L("ينتهي في", "Ends") + " " + fmtDate(c.end) + "</span>";
    if (!urgent && c.stages && c.stages.length) meta += "<span>" + icon("layers") + c.stages.length + " " + L("مراحل", "phases") + "</span>";
    return '<article class="card hover campaign-card reveal">' +
      '<div class="thumb">' + (c.cover ? '<img src="' + esc(thumb(c.cover)) + '" alt="" loading="lazy" decoding="async">' : "") +
      '<div class="badges"><span class="badge dark">' + icon("heart") + L("حملة إنسانية", "Humanitarian project") + "</span>" +
      (urgent ? '<span class="badge urgent">' + L("عاجل", "Urgent") + "</span>" : "") + "</div>" +
      (c.gallery && c.gallery.length > 1 ? '<span class="photo-count">' + icon("image") + (c.gallery.length === 2 ? L("صورتين", "2 photos") : L(c.gallery.length + " صور", c.gallery.length + " photos")) + "</span>" : "") + "</div>" +
      '<div class="body"><h3><a href="' + campaignUrl(c) + '">' + LT(c.title) + "</a></h3>" +
      '<p class="desc">' + LT(c.desc) + "</p>" +
      (meta ? '<div class="meta">' + meta + "</div>" : "") + funding(c, true) +
      '<div class="actions"><a class="btn btn-outline btn-sm" href="' + campaignUrl(c) + '">' + L("التفاصيل", "Details") + "</a>" +
      donateLink(c, "btn btn-primary btn-sm", icon("heart") + cta) + "</div></div></article>";
  }

  // a review can be one text, or {ar, en}: each language version shows its own text
  function biText(v) { return v && typeof v === "object" ? L(v.ar || v.en || "", v.en || v.ar || "") : esc(v || ""); }
  function reviewCard(r) {
    var nm = r.name && typeof r.name === "object" ? (r.name.en || r.name.ar) : r.name;
    var first = function (t) { return ((t || "?").trim().replace(/^م\.\s*|^M\.\s*/, "")[0] || "?").toUpperCase(); };
    var av = r.image ? '<img src="' + esc(r.image) + '" alt="">'
      : (r.name && typeof r.name === "object" ? L(first(r.name.ar || r.name.en), first(r.name.en || r.name.ar)) : initial(nm));
    var stars = "";
    for (var i = 0; i < 5; i++) stars += icon("star", "i-fill");
    return '<article class="card review-card reveal">' +
      '<div class="rv-top">' + icon("quote", "q i-fill") + '<div class="stars" aria-label="5/5">' + stars + "</div></div>" +
      "<blockquote>" + biText(r.content) + "</blockquote>" +
      '<div class="who"><div class="avatar">' + av + '</div><div><div class="name">' + biText(r.name) + "</div>" +
      (r.country ? '<div class="country">' + icon("map-pin") + biText(r.country) + "</div>" : "") +
      "</div></div></article>";
  }

  function partnerCard(p) {
    var name = LT(p.name);
    var logo = p.logo ? '<span class="logo-wrap"><img src="' + esc(p.logo) + '" alt="" loading="lazy"></span>' : '<span class="initial">' + initial(p.name.en) + "</span>";
    var inner = logo + '<span class="pname">' + name + "</span>";
    return p.url ? '<a class="partner reveal" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>" : '<div class="partner reveal">' + inner + "</div>";
  }

  // Main partner big and first; earlier contributors as a light strip of small logos.
  // Any partner with a "url" (Instagram or other page) becomes clickable.
  function linkHost(u) {
    // platform names in the page's own language (no English words in the Arabic version)
    if (/instagram\.com/i.test(u)) return ["instagram", L("انستغرام", "Instagram"), "Instagram"];
    if (/facebook\.com/i.test(u)) return ["facebook", L("فيسبوك", "Facebook"), "Facebook"];
    if (/(x|twitter)\.com/i.test(u)) return ["x-logo", L("منصة إكس", "X"), "X"];
    if (/linkedin\.com/i.test(u)) return ["linkedin", L("لينكدإن", "LinkedIn"), "LinkedIn"];
    if (/youtube\.com/i.test(u)) return ["youtube", L("يوتيوب", "YouTube"), "YouTube"];
    if (/tiktok\.com/i.test(u)) return ["tiktok", L("تيك توك", "TikTok"), "TikTok"];
    return ["external", L("الموقع", "Website"), tr("الموقع", "Website")];
  }
  function partnersBlock(list) {
    var main = list.filter(function (p) { return p.main; }), past = list.filter(function (p) { return !p.main; });
    past = past.filter(function (p) { return p.logo; }).concat(past.filter(function (p) { return !p.logo; }));
    var out = main.map(function (p) {
      var name = LT(p.name), h = p.url ? linkHost(p.url) : null;
      var logo = p.logo ? '<img src="' + esc(p.logo) + '" alt="' + esc(name) + '" loading="lazy" decoding="async">' : '<span class="initial">' + initial(p.name.en) + "</span>";
      return '<div class="partner-main reveal">' +
        (p.url ? '<a class="pm-logo" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(name + " — " + h[2]) + '">' + logo + "</a>" : '<span class="pm-logo">' + logo + "</span>") +
        '<div class="pm-body"><span class="badge pm-badge">' + icon("heart") + L("شريكنا الدائم", "Our ongoing partner") + "</span>" +
        '<h3 class="pm-name">' + name + "</h3>" +
        (p.country ? '<p class="muted pm-country">' + icon("map-pin") + LT(p.country) + "</p>" : "") +
        '<p class="pm-text">' + L("نعمل معهم بشكل مستمر لإيصال المساعدات لأهلنا في غزة.", "We work with them continuously to bring aid to our people in Gaza.") + "</p>" +
        (p.url ? '<a class="btn btn-outline btn-sm" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + icon(h[0]) + L("تابعهم على ", "Follow them on ") + h[1] + "</a>" : "") +
        "</div></div>";
    }).join("");
    if (past.length) {
      out += '<div class="partners-past reveal"><p class="pp-title">' + L("ساهموا معنا سابقاً — شكراً لهم", "They supported us before; thank you") + "</p><ul class=\"pp-list\">" +
        past.map(function (p) {
          var name = LT(p.name);
          var inner = (p.logo ? '<img src="' + esc(p.logo) + '" alt="" loading="lazy" decoding="async">' : '<span class="initial">' + initial(p.name.en) + "</span>") + '<span class="pp-name">' + name + "</span>";
          return "<li>" + (p.url ? '<a class="pp-item" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>" : '<span class="pp-item">' + inner + "</span>") + "</li>";
        }).join("") + "</ul></div>";
    }
    return out;
  }

  function galleryItem(x, i) {
    var isVid = x.type === "VIDEO";
    var src = isVid ? ytThumb(x.src) : x.src;
    var t = x.title && (x.title.ar || x.title.en) ? LT(x.title) : "";
    var tt = (x.title ? (x.title[lang()] || x.title.ar || x.title.en || "") : "") || tr("من أعمال هاند چودنس في غزة", "Hand Goodness work in Gaza");
    return '<button type="button" class="g-item reveal" data-index="' + i + '" aria-label="' + esc((isVid ? tr("تشغيل فيديو", "Play video") : tr("فتح صورة", "Open image")) + (tt ? ": " + tt : "")) + '">' +
      (src ? '<img src="' + esc(thumb(src)) + '" alt="' + esc(tt) + '" loading="lazy" decoding="async">' : "") +
      (isVid ? '<span class="play">' + icon("play", "i-fill") + '</span><span class="badge dark g-badge">' + icon("film") + L("فيديو", "Video") + "</span>" : "") +
      (t ? '<span class="g-cap">' + t + "</span>" : "") + "</button>";
  }

  function renderGallery(container, items, filter, limit) {
    var shown = items.filter(function (x) { return filter === "ALL" || x.type === filter; });
    if (limit) shown = shown.slice(0, limit);
    if (!shown.length) { container.innerHTML = '<p class="empty">' + L("لا توجد عناصر في المعرض", "No gallery items yet") + "</p>"; return; }
    container.innerHTML = shown.map(galleryItem).join("");
    $$(".g-item", container).forEach(function (b) {
      b.addEventListener("click", function () {
        lbOpen(shown.map(function (x) {
          return { type: x.type, src: x.src, gi: DATA.gallery.indexOf(x), caption: x.title && (x.title.ar || x.title.en) ? LT(x.title) : "" };
        }), +b.getAttribute("data-index"));
      });
    });
    observe(container);
  }
  function initFilters(bar, onChange) {
    if (!bar) return;
    $$(".chip", bar).forEach(function (chip) {
      chip.addEventListener("click", function () {
        $$(".chip", bar).forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        chip.setAttribute("aria-pressed", "true");
        onChange(chip.getAttribute("data-filter"));
      });
    });
  }

  /* ------------------------------------------------------------------
     Pages
     ------------------------------------------------------------------ */
  var state = { galleryFilter: "ALL", homeGalleryFilter: "ALL" };
  var featureTimer = null;

  var pages = {
    home: function () {
      var feat = $("#hero-feature");
      if (feat && DATA.campaigns.length) {
        // the four flagship campaigns, each with its photo faded inside the box and a one-line description
        var list = featuredCampaigns(), i = 0, h = $("h3", feat), p = $(".fc-desc", feat), a = $("a", feat), dots = $(".dots", feat), media = $(".fc-media", feat);
        media.innerHTML = list.map(function (c) { return '<img src="' + esc(thumb(c.cover)) + '" alt="" loading="lazy" decoding="async">'; }).join("");
        dots.innerHTML = list.map(function () { return "<span></span>"; }).join("");
        var show = function () {
          var c = list[i];
          h.innerHTML = LT(c.title);
          if (p) p.innerHTML = c.short ? LT(c.short) : "";
          a.setAttribute("href", campaignUrl(c));
          $$("img", media).forEach(function (im, k) { im.classList.toggle("on", k === i); });
          $$("span", dots).forEach(function (d, k) { d.className = k === i ? "on" : ""; });
        };
        var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, paused = !!still;
        var ctl = $("#hero-feature-ctl") || feat, playBtn = $(".fc-play", ctl);
        var run = function () {
          clearInterval(featureTimer);
          if (!paused) featureTimer = setInterval(function () { i = (i + 1) % list.length; show(); }, 5000);
          feat.classList.toggle("is-paused", paused); ctl.classList.toggle("is-paused", paused);
          if (playBtn) { playBtn.setAttribute("aria-pressed", paused ? "true" : "false"); var lbl = paused ? tr("تشغيل التنقل", "Play") : tr("إيقاف التنقل", "Pause"); playBtn.setAttribute("aria-label", lbl); playBtn.title = lbl; }
        };
        var go = function (d) { i = (i + d + list.length) % list.length; show(); run(); };
        if (!feat.dataset.ctl) {
          feat.dataset.ctl = "1";
          var pv = $(".fc-prev", ctl), nx = $(".fc-next", ctl);
          if (pv) pv.addEventListener("click", function () { go(-1); });
          if (nx) nx.addEventListener("click", function () { go(1); });
          if (playBtn) playBtn.addEventListener("click", function () { paused = !paused; run(); });
        }
        show(); run();
      }
      var hc = $("#home-campaigns");
      if (hc) { hc.innerHTML = featuredCampaigns().map(campaignCard).join(""); observe(hc); }
      var hp = $("#home-partners");
      if (hp) { hp.innerHTML = partnersBlock(DATA.partners); observe(hp); }
      var hr = $("#home-reviews");
      if (hr) { hr.innerHTML = DATA.reviews.length ? DATA.reviews.slice(0, 6).map(reviewCard).join("") : '<p class="empty">' + L("ستُضاف الآراء قريباً.", "Reviews coming soon.") + "</p>"; observe(hr); }
      var hg = $("#home-gallery");
      if (hg) {
        var draw = function () { renderGallery(hg, DATA.gallery, state.homeGalleryFilter, 8); };
        if (!hg.dataset.ready) { hg.dataset.ready = "1"; initFilters($("#home-gallery-filters"), function (f) { state.homeGalleryFilter = f; draw(); }); }
        draw();
      }
    },

    campaigns: function () {
      var gEl = $("#campaigns-grid");
      if (gEl) { gEl.innerHTML = DATA.campaigns.length ? DATA.campaigns.map(campaignCard).join("") : '<p class="empty">' + L("لا توجد حملات متاحة حالياً", "No campaigns available right now") + "</p>"; observe(gEl); }
      var q = $("#camp-q");
      if (q && !q.dataset.ready) {
        q.dataset.ready = "1";
        // Arabic-friendly match: ignore diacritics and alef / ya / ta-marbuta spelling differences
        var norm = function (t) { return String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه"); };
        var hay = DATA.campaigns.map(function (c) { return norm([c.title && c.title.ar, c.title && c.title.en, c.desc && c.desc.ar, c.desc && c.desc.en].join(" ")); });
        // turn a typed word into a pattern that also finds أ/إ/آ, ى/ي, ة/ه and words with tashkeel
        var pattern = function (w) {
          var cls = { "ا": "[اأإآ]", "ي": "[يى]", "ه": "[هة]" };
          return w.split("").map(function (ch) { return (cls[ch] || ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) + "[\u064B-\u0652\u0640]*"; }).join("");
        };
        var unmark = function (el) { $$("mark.hit", el).forEach(function (m) { m.replaceWith(document.createTextNode(m.textContent)); }); el.normalize(); };
        var mark = function (el, re) {
          var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
          while ((n = walk.nextNode())) nodes.push(n);
          nodes.forEach(function (t) {
            re.lastIndex = 0;
            if (!re.test(t.nodeValue)) return;
            re.lastIndex = 0;
            var frag = document.createDocumentFragment(), last = 0, m2, s = t.nodeValue;
            while ((m2 = re.exec(s))) {
              if (!m2[0]) { re.lastIndex++; continue; }
              frag.appendChild(document.createTextNode(s.slice(last, m2.index)));
              var mk = document.createElement("mark"); mk.className = "hit"; mk.textContent = m2[0]; frag.appendChild(mk);
              last = m2.index + m2[0].length;
            }
            frag.appendChild(document.createTextNode(s.slice(last)));
            t.parentNode.replaceChild(frag, t);
          });
        };
        var highlight = function (words) {
          var re = words.length ? new RegExp(words.map(pattern).join("|"), "gi") : null;
          $$(".campaign-card", gEl).forEach(function (card) {
            $$("h3 a, .desc", card).forEach(function (el) { unmark(el); if (re && !card.hidden) mark(el, re); });
          });
        };
        var run = function () {
          var words = norm(q.value).split(/\s+/).filter(Boolean), shown = 0;
          $$(".campaign-card", gEl).forEach(function (card, i) {
            var ok = words.every(function (w) { return hay[i].indexOf(w) > -1; });
            card.hidden = !ok; if (ok) shown++;
          });
          highlight(words);
          var none = $("#camp-none");
          none.hidden = shown > 0;
          if (!shown && !none.dataset.ready) {
            none.dataset.ready = "1";
            var picks = DATA.campaigns.slice(0, 4).map(function (c) { return '<a class="chip" href="' + campaignUrl(c) + '">' + LT(c.title) + "</a>"; }).join("");
            none.insertAdjacentHTML("beforeend", '<span class="none-try">' + L("ممكن تكون بتدور على:", "Maybe you're looking for:") + "</span>" +
              '<span class="none-picks">' + picks + '<button type="button" class="chip none-clear">' + icon("x") + L("اعرض كل الحملات", "Show all campaigns") + "</button></span>");
            $(".none-clear", none).addEventListener("click", function () { clearQ(); q.focus(); });
          }
          $("#camp-count").textContent = words.length ? shown + " " + tr("من", "of") + " " + DATA.campaigns.length : "";
        };
        // the search lives in the link (?q=water), so it can be shared and survives "back"
        var saveQ = function () {
          if (!history.replaceState) return;
          var u = new URL(location.href), v = q.value.trim();
          if (v) u.searchParams.set("q", v); else u.searchParams.delete("q");
          history.replaceState(history.state, "", u.pathname + u.search + u.hash);
        };
        var qt;
        q.addEventListener("input", function () { run(); clearTimeout(qt); qt = setTimeout(saveQ, 350); });
        var clr = $("#camp-clear");
        var syncClr = function () { if (clr) clr.hidden = !q.value; };
        var clearQ = function () { q.value = ""; run(); saveQ(); syncClr(); };
        q.addEventListener("input", syncClr);
        if (clr) clr.addEventListener("click", function () { clearQ(); q.focus(); });
        q.addEventListener("keydown", function (e) { if (e.key === "Escape" && q.value) { e.preventDefault(); clearQ(); } });
        // "/" jumps to the search box (like many sites), unless you're already typing somewhere
        document.addEventListener("keydown", function (e) {
          if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
          var t = e.target, tag = t && t.tagName;
          if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
          e.preventDefault(); q.focus(); q.select();
        });
        var fromUrl = new URLSearchParams(location.search).get("q");
        if (fromUrl) { q.value = fromUrl; run(); }
        syncClr();
      }
      renderRecent();
      var n = $("#stat-campaigns");
      if (n) { n.setAttribute("data-count", DATA.campaigns.length); n.textContent = DATA.campaigns.length; }
    },

    campaign: function () {
      var rootEl = $("#campaign-root");
      if (!rootEl) return;
      var id = document.body.getAttribute("data-campaign-id");
      var slug = decodeURIComponent(location.pathname.replace(/\/+$/, "").split("/").pop() || "");
      var c = DATA.campaigns.filter(function (x) { return x.id === id; })[0] ||
              DATA.campaigns.filter(function (x) { return campaignSlug(x) === slug; })[0];
      var is404 = document.body.getAttribute("data-page") === "404";
      if (is404) {
        if (!c) return;                      // a genuine 404: keep the not-found message
        var nf = $("#notfound"); if (nf) nf.hidden = true;
      }
      if (!c) {
        rootEl.innerHTML = '<section class="section"><div class="container center"><h1>' + L("الحملة غير موجودة", "Campaign not found") + '</h1><p class="lead">' +
          L("ربما انتهت هذه الحملة أو تغيّر رابطها.", "This campaign may have ended or moved.") +
          '</p><div class="btn-row center"><a class="btn btn-primary" href="/campaigns/">' + L("العودة للحملات", "Back to campaigns") + "</a></div></div></section>";
        return;
      }
      rememberCampaign(c.id);
      var printUrl = decodeURI(location.origin + campaignUrl(c));
      root.setAttribute("data-title-ar", c.title.ar + " | هاند چودنس");
      root.setAttribute("data-title-en", c.title.en + " | Hand Goodness");
      document.title = root.getAttribute("data-title-" + lang());

      var showProgress = c.type === "urgent" && c.goal > 0;
      var info = "";
      if (c.beneficiaries > 0) info += "<li>" + icon("users") + "<span><strong>" + c.beneficiaries.toLocaleString("en-US") + "+</strong> " + L("مستفيد", "beneficiaries") + "</span></li>";
      if (c.start) info += "<li>" + icon("calendar") + "<span>" + L("البداية", "Started") + ": " + fmtDate(c.start) + "</span></li>";
      if (c.type === "urgent" && c.end) info += "<li>" + icon("calendar") + "<span>" + L("الانتهاء", "Ends") + ": " + fmtDate(c.end) + "</span></li>";
      if (c.location && (c.location.ar || c.location.en)) info += "<li>" + icon("map-pin") + "<span>" + L("الموقع", "Location") + ": " + LT(c.location) + "</span></li>";
      if (c.volunteers > 0) info += "<li>" + icon("user-check") + "<span>" + c.volunteers + " " + L("متطوع", "volunteers") + "</span></li>";

      var stages = "";
      if (c.stages && c.stages.length) {
        stages = '<div class="card reveal"><h2 class="h3">' + icon("layers") + " " + L("مراحل الحملة", "Campaign stages") + "</h2>" +
          c.stages.map(function (s, i) {
            return '<div class="stage"><div class="stage-head"><span class="n">' + (i + 1) + "</span><h3>" + LT(s.title) + "</h3></div>" +
              (s.desc && (s.desc.ar || s.desc.en) ? "<p>" + LT(s.desc) + "</p>" : "") +
              '<p class="muted">' + (s.goal > 0 ? L("هدف المرحلة", "Stage goal") + ": <strong>" + money(s.goal) + "</strong> " : "") +
              (s.target > 0 ? " · " + L("الهدف: عائلات / أشخاص", "Target families / people") + ": <strong>" + s.target + "</strong>" : "") + "</p>" +
              (s.images.length ? '<div class="thumbs" data-set="stage-' + i + '">' + s.images.map(function (src, k) { return '<button type="button" data-k="' + k + '"><img src="' + esc(thumb(src)) + '" data-full="' + esc(src) + '" alt="" loading="lazy"></button>'; }).join("") + "</div>" : "") +
              "</div>";
          }).join("") + "</div>";
      }
      var gallery = c.gallery && c.gallery.length ? '<div class="card reveal"><h2 class="h3">' + L("معرض الصور", "Gallery") + '</h2><div class="thumbs" data-set="gallery">' +
        c.gallery.map(function (src, k) { return '<button type="button" data-k="' + k + '" aria-label="Open image"><img src="' + esc(thumb(src)) + '" data-full="' + esc(src) + '" alt="" loading="lazy" decoding="async"></button>'; }).join("") + "</div></div>" : "";
      // "other campaigns" = the next three after this one (wrapping), so each page suggests different ones
      var all = DATA.campaigns, at = all.indexOf(c), n = all.length;
      var others = [];
      for (var k = 1; k < n && others.length < 3; k++) others.push(all[(at + k) % n]);
      var pager = "";
      if (n > 1) {
        var prev = all[(at - 1 + n) % n], next = all[(at + 1) % n];
        pager = '<nav class="camp-pager reveal" aria-label="' + tr("التنقل بين الحملات", "Campaign navigation") + '">' +
          '<a class="pg prev" href="' + esc(campaignUrl(prev)) + '" rel="prev">' + icon("chevron-left", "flip") +
          '<span><small>' + L("الحملة السابقة", "Previous campaign") + "</small>" + LT(prev.title) + "</span></a>" +
          '<a class="pg next" href="' + esc(campaignUrl(next)) + '" rel="next"><span><small>' + L("الحملة التالية", "Next campaign") + "</small>" + LT(next.title) + "</span>" +
          icon("chevron-right", "flip") + "</a></nav>";
      }
      var s = DATA.settings || {};
      var cta = c.cta && (c.cta.ar || c.cta.en) ? LT(c.cta) : L("تبرع الآن", "Donate now");

      rootEl.innerHTML =
        '<section class="detail-hero">' + (c.cover ? '<img src="' + esc(c.cover) + '" alt="">' : "") +
        '<div class="container" data-print-url="' + esc(printUrl) + '"><nav class="crumbs" aria-label="' + tr("مسار الصفحة", "Breadcrumb") + '"><ol>' +
        '<li><a href="/">' + L("الرئيسية", "Home") + '</a></li><li><a href="/campaigns/">' + L("الحملات", "Campaigns") + "</a></li>" +
        '<li aria-current="page">' + LT(c.title) + "</li></ol></nav>" +
        (c.type === "urgent" ? '<div><span class="badge urgent">' + L("حملة عاجلة", "Urgent campaign") + "</span></div>" : '<div><span class="badge">' + L("حملة مستمرة", "Ongoing campaign") + "</span></div>") +
        "<h1>" + LT(c.title) + "</h1><p>" + LT(c.desc) + "</p></div></section>" +
        '<section class="section-tight"><div class="container detail-layout"><div class="stack">' +
        (c.long && (c.long.ar || c.long.en) ? '<div class="card reveal"><h2 class="h3">' + L("عن هذه الحملة", "About this campaign") + '</h2><div class="prose">' + LT(c.long) + "</div></div>" : "") +
        stages + gallery + pager + "</div>" +
        '<aside class="stack summary"><div class="card"><h2 class="h3">' + (showProgress ? L("تقدم الحملة", "Campaign progress") : L("ادعم هذه الحملة", "Support this campaign")) + "</h2>" +
        '<p class="muted">' + (showProgress ? L("ساعدنا في الوصول لهدفنا", "Help us reach our goal") : L("كل مساهمة تصل إلى العائلات مباشرة عبر فرقنا الميدانية.", "Every contribution reaches families directly through our field teams.")) + "</p>" +
        funding(c) + (info ? '<ul class="info-list">' + info + "</ul>" : "") +
        donateLink(c, "btn btn-primary btn-lg btn-block", icon("heart") + cta) +
        '<div class="trust">' + icon("shield") + "<span>" + L("100% من التبرعات تذهب لإغاثة غزة", "100% of donations go to Gaza relief") + "</span></div></div>" +
        shareCard(c) +
        '<div class="card"><h2 class="h3">' + L("تواصل معنا", "Get in touch") + '</h2><ul class="info-list">' +
        (s.whatsapp ? '<li>' + icon("whatsapp") + '<a class="ltr" href="' + wa() + '" target="_blank" rel="noopener">' + esc(s.whatsapp) + "</a></li>" : "") +
        (s.email ? "<li>" + icon("mail") + '<a href="mailto:' + esc(s.email) + '">' + esc(s.email) + "</a></li>" : "") +
        (s.location ? "<li>" + icon("map-pin") + "<span>" + LT(s.location) + "</span></li>" : "") + "</ul></div></aside></div></section>" +
        (others.length ? '<section class="section bg-soft"><div class="container"><div class="sec-head"><span class="eyebrow">' + L("استمر في العطاء", "Keep giving") + "</span><h2>" + L("حملات أخرى", "Other campaigns") + '</h2><p class="lead">' + L("استكشف مبادراتنا الإنسانية الأخرى", "Explore our other humanitarian initiatives") + '</p></div><div class="grid grid-3">' +
          others.map(campaignCard).join("") + '</div><div class="btn-row center" style="margin-top:2rem"><a class="btn btn-outline btn-lg" href="/campaigns/">' + L("عرض جميع الحملات", "View all campaigns") + icon("arrow-right", "flip") + "</a></div></div></section>" : "");

      // phones: a slim "donate to this campaign" bar while the main donate button is off screen
      if (!$(".sticky-donate")) {
        var bar = document.createElement("div");
        bar.className = "sticky-donate";
        document.body.appendChild(bar);
      }
      var sbar = $(".sticky-donate");
      sbar.innerHTML = '<span class="sd-title">' + LT(c.title) + "</span>" + donateLink(c, "btn btn-primary", icon("heart") + L("تبرع", "Donate"));
      if ("IntersectionObserver" in window) {
        var seen = { hero: true, cta: false };
        var sio = new IntersectionObserver(function (es) {
          es.forEach(function (en) { seen[en.target === heroEl ? "hero" : "cta"] = en.isIntersecting; });
          sbar.classList.toggle("is-on", !seen.hero && !seen.cta);
        });
        var heroEl = $(".detail-hero", rootEl), ctaEl = $(".summary .btn-primary", rootEl);
        if (heroEl) sio.observe(heroEl);
        if (ctaEl) sio.observe(ctaEl);
      }

      var sn = $(".share-native", rootEl);
      if (sn) sn.addEventListener("click", function () { navigator.share({ title: sn.getAttribute("data-title"), url: sn.getAttribute("data-url") }).catch(function () {}); });
      var sc = $(".share-copy", rootEl);
      if (sc) sc.addEventListener("click", function () {
        var done = function () { buzz(); var m = $(".share-done", rootEl); m.textContent = tr("تم نسخ الرابط ✓", "Link copied ✓"); sc.classList.add("copied"); setTimeout(function () { m.textContent = ""; sc.classList.remove("copied"); }, 2200); };
        var u = sc.getAttribute("data-url");
        var fallback = function () { var t = document.createElement("textarea"); t.value = u; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); try { if (document.execCommand("copy")) done(); } catch (err) {} t.remove(); };
        if (navigator.clipboard) navigator.clipboard.writeText(u).then(done, fallback); else fallback();
      });

      $$(".thumbs", rootEl).forEach(function (set) {
        var srcs = $$("img", set).map(function (im) { return { type: "IMAGE", src: im.getAttribute("data-full") || im.getAttribute("src") }; });
        var bs = $$("button", set);
        bs.forEach(function (b, k) {
          b.setAttribute("aria-label", tr("فتح الصورة ", "Open photo ") + (k + 1) + tr(" من ", " of ") + bs.length);
          b.addEventListener("click", function () { lbOpen(srcs, +b.getAttribute("data-k")); });
        });
      });
      observe(rootEl);
    },

    gallery: function () {
      var gEl = $("#gallery-grid");
      if (!gEl) return;
      var counts = { ALL: DATA.gallery.length, IMAGE: 0, VIDEO: 0 };
      DATA.gallery.forEach(function (x) { counts[x.type] = (counts[x.type] || 0) + 1; });
      $$("[data-count-of]").forEach(function (el) { el.textContent = counts[el.getAttribute("data-count-of")] || 0; });
      var draw = function () { renderGallery(gEl, DATA.gallery, state.galleryFilter); };
      if (!gEl.dataset.ready) {
        gEl.dataset.ready = "1";
        var bar = $("#gallery-filters");
        var fromUrl = (new URLSearchParams(location.search).get("type") || "").toUpperCase();
        if (fromUrl === "IMAGE" || fromUrl === "VIDEO") {
          state.galleryFilter = fromUrl;
          $$(".chip", bar).forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-filter") === fromUrl ? "true" : "false"); });
        }
        initFilters(bar, function (f) {
          state.galleryFilter = f; draw();
          var u = new URL(location.href);
          if (f === "ALL") u.searchParams.delete("type"); else u.searchParams.set("type", f.toLowerCase());
          history.replaceState(history.state, "", u.pathname + u.search + u.hash);
        });
      }
      draw();
      // a shared link to one photo (/gallery?item=3) opens it straight away
      var want = parseInt(new URLSearchParams(location.search).get("item") || "", 10);
      if (want > 0 && DATA.gallery[want - 1] && !gEl.dataset.opened) {
        gEl.dataset.opened = "1";
        if (state.galleryFilter !== "ALL") {
          state.galleryFilter = "ALL";
          $$("#gallery-filters .chip").forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-filter") === "ALL" ? "true" : "false"); });
          draw();
        }
        var btn = $$(".g-item", gEl).filter(function (b) { return +b.getAttribute("data-index") === want - 1; })[0];
        if (btn) setTimeout(function () { btn.scrollIntoView({ block: "center", behavior: "instant" }); btn.click(); }, 60);
      }
    },

    reviews: function () {
      var el = $("#reviews-list");
      if (!el) return;
      el.innerHTML = DATA.reviews.length ? DATA.reviews.map(reviewCard).join("") : '<p class="empty">' + L("ستُضاف الآراء قريباً.", "Reviews coming soon.") + "</p>";
      observe(el);
    },

    donate: function () { donate.renderCampaigns(); },

    "404": function () { if (/^\/campaigns\/[^/]+/.test(location.pathname)) pages.campaign(); }
  };

  /* ------------------------------------------------------------------
     Countries (Intl, localised)
     ------------------------------------------------------------------ */
  var ISO = "AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BA BW BR BN BG BF BI CV KH CM CA KY CF TD CL CN CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IT JM JP JE JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT PR QA RE RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VA VE VN YE ZM ZW".split(" ");
  function countryName(code, l) {
    try { return new Intl.DisplayNames([l], { type: "region" }).of(code); } catch (e) { return code; }
  }
  function fillCountries(sel) {
    if (!sel) return;
    var l = lang(), cur = sel.value;
    var opts = ISO.map(function (c) { return { c: c, n: countryName(c, l) }; })
      .sort(function (a, b) { return a.n.localeCompare(b.n, l); });
    sel.innerHTML = '<option value="">' + esc(tr("اختر بلدك", "Select your country")) + "</option>" +
      opts.map(function (o) { return '<option value="' + o.c + '">' + esc(o.n) + "</option>"; }).join("");
    sel.value = cur || (sel.hasAttribute("data-guessed") ? "" : guessCountry());
    sel.setAttribute("data-guessed", "");
  }
  // Best guess of the visitor's country from the device time zone (language is not used: Arabic
  // browsers default to ar-SA / ar-EG wherever people live). Unsure → left empty. Always editable.
  var TZ_COUNTRY = { "Asia/Gaza": "PS", "Asia/Hebron": "PS", "Asia/Amman": "JO", "Asia/Beirut": "LB", "Africa/Cairo": "EG",
    "Asia/Riyadh": "SA", "Asia/Dubai": "AE", "Asia/Qatar": "QA", "Asia/Kuwait": "KW", "Asia/Bahrain": "BH", "Asia/Muscat": "OM",
    "Asia/Baghdad": "IQ", "Africa/Tunis": "TN", "Africa/Algiers": "DZ", "Africa/Casablanca": "MA", "Africa/Tripoli": "LY",
    "Europe/Istanbul": "TR", "Asia/Karachi": "PK", "Asia/Kuala_Lumpur": "MY", "Asia/Jakarta": "ID", "Asia/Kolkata": "IN",
    "Europe/London": "GB", "Europe/Dublin": "IE", "Europe/Paris": "FR", "Europe/Berlin": "DE", "Europe/Amsterdam": "NL",
    "Europe/Brussels": "BE", "Europe/Madrid": "ES", "Europe/Rome": "IT", "Europe/Stockholm": "SE", "Europe/Oslo": "NO",
    "Europe/Copenhagen": "DK", "Europe/Vienna": "AT", "Europe/Zurich": "CH", "America/Toronto": "CA", "America/Vancouver": "CA",
    "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US", "America/Los_Angeles": "US",
    "Australia/Sydney": "AU", "Australia/Melbourne": "AU", "Pacific/Auckland": "NZ", "Africa/Johannesburg": "ZA" };
  function guessCountry() {
    try { return TZ_COUNTRY[Intl.DateTimeFormat().resolvedOptions().timeZone] || ""; } catch (e) { return ""; }
  }

  /* ------------------------------------------------------------------
     Form helpers
     ------------------------------------------------------------------ */
  function fieldError(form, name, msg) {
    var f = form.querySelector('[data-field="' + name + '"]');
    if (!f) return;
    f.classList.toggle("has-error", !!msg);
    var e = $(".error", f);
    if (e) e.textContent = msg || "";
  }
  function clearErrors(form) { $$(".field.has-error", form).forEach(function (f) { f.classList.remove("has-error"); }); }
  function focusFirstError(form) {
    var bad = $$(".field.has-error", form);
    bad.forEach(function (f) { f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake"); setTimeout(function () { f.classList.remove("shake"); }, 600); });
    var note = $(".err-count", form);
    if (!note) { note = document.createElement("p"); note.className = "err-count"; note.setAttribute("role", "alert"); var sb = $("button[type=submit]", form); if (sb) sb.parentNode.insertBefore(note, sb); }
    var n = bad.length;
    note.textContent = n ? (n === 1 ? tr("في حقل واحد ناقص، علّمناه بالأحمر.", "One field is missing; we marked it in red.")
      : n === 2 ? tr("في حقلين ناقصين، علّمناهم بالأحمر.", "Two fields are missing; we marked them in red.")
      : tr("في " + n + " حقول ناقصة، علّمناها بالأحمر.", n + " fields need attention, marked in red.")) : "";
    if (!form.dataset.errWatch) {
      form.dataset.errWatch = "1";
      form.addEventListener("input", function () { if (!$(".field.has-error", form)) note.textContent = ""; });
    }
    var f = $(".field.has-error", form);
    if (f) { f.scrollIntoView({ behavior: "smooth", block: "center" }); var i = $("input,select,textarea", f); if (i) i.focus({ preventScroll: true }); }
  }
  function busy(btn, on) {
    if (!btn) return;
    if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>' + L("جارٍ الإرسال", "Submitting"); }
    else { btn.disabled = false; if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
  }
  function showAlert(box, html, kind) {
    if (!box) return;
    box.innerHTML = '<div class="alert ' + (kind || "error") + '">' + icon(kind === "info" ? "check-circle" : "alert-circle") + "<div>" + html + "</div></div>";
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function fallbackHtml(waText) {
    return L("تعذّر الإرسال الآن. يمكنك إرسال بياناتك إلينا مباشرة عبر واتساب أو البريد الإلكتروني:", "Sending failed. You can send us your details directly by WhatsApp or email:") +
      ' <a class="link-arrow" href="' + wa(waText) + '" target="_blank" rel="noopener">WhatsApp</a> · <a class="link-arrow" href="mailto:' + CONFIG.email + '">' + CONFIG.email + "</a>";
  }
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var MSG = {
    required: function () { return tr("هذا الحقل مطلوب.", "This field is required."); },
    email: function () { return tr("الرجاء إدخال بريد إلكتروني صالح.", "Please enter a valid email."); },
    min: function (n) { return tr("الرجاء كتابة " + n + " حرفاً على الأقل.", "Please write at least " + n + " characters."); },
    country: function () { return tr("الرجاء اختيار بلدك.", "Please select your country."); }
  };

  /* Volunteer */
  function initVolunteer() {
    var form = $("#volunteer-form");
    if (!form) return;
    fillCountries($("#v-country"));
    document.addEventListener("hg:lang", function () { fillCountries($("#v-country")); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearErrors(form);
      var v = function (id) { return ($("#" + id).value || "").trim(); };
      var ok = true;
      if (!v("v-name")) { fieldError(form, "name", MSG.required()); ok = false; }
      if (!v("v-email")) { fieldError(form, "email", MSG.required()); ok = false; }
      else if (!EMAIL_RE.test(v("v-email"))) { fieldError(form, "email", MSG.email()); ok = false; }
      if (!v("v-phone")) { fieldError(form, "phone", MSG.required()); ok = false; }
      if (!v("v-country")) { fieldError(form, "country", MSG.country()); ok = false; }
      ["about", "why", "how"].forEach(function (k) { if (v("v-" + k).length < 20) { fieldError(form, k, MSG.min(20)); ok = false; } });
      if (!ok) { focusFirstError(form); return; }
      var code = v("v-country");
      var body = {
        full_name: v("v-name"), email: v("v-email"), phone: v("v-phone"),
        country_code: code, country_name: countryName(code, "en"),
        address: v("v-address") || "", about: v("v-about"), why_join: v("v-why"), how_help: v("v-how"),
        country: countryName(code, "ar") + " / " + countryName(code, "en"), website: honeypot(form)
      };
      var btn = $("button[type=submit]", form), box = $("#volunteer-alert");
      busy(btn, true);
      sendForm("volunteer", body).then(function () {
        form.hidden = true; $("#volunteer-success").hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
      }).catch(function () {
        showAlert(box, fallbackHtml("طلب تطوع — Volunteer application\n" + body.full_name + "\n" + body.email + "\n" + body.phone + "\n" + body.country_name + "\n\n" + body.about + "\n\n" + body.why_join + "\n\n" + body.how_help));
      }).then(function () { busy(btn, false); });
    });
    var again = $("#volunteer-again");
    if (again) again.addEventListener("click", function () { form.reset(); form.hidden = false; $("#volunteer-success").hidden = true; });
  }

  /* Contact: a message box that lands in the Google Sheet */
  function initContact() {
    var form = $("#contact-form");
    if (!form) return;
    var v = function (id) { var el = $("#" + id); return el ? (el.value || "").trim() : ""; };
    var check = function () {
      clearErrors(form);
      var ok = true;
      if (!v("c-name")) { fieldError(form, "name", MSG.required()); ok = false; }
      if (!v("c-email")) { fieldError(form, "email", MSG.required()); ok = false; }
      else if (!EMAIL_RE.test(v("c-email"))) { fieldError(form, "email", MSG.email()); ok = false; }
      var ph = v("c-phone").replace(/[\s().-]/g, "");
      if (!ph) { fieldError(form, "phone", MSG.required()); ok = false; }
      else if (!/^(\+|00)\d{7,15}$/.test(ph)) { fieldError(form, "phone", tr("اكتب الرقم مع المقدمة، مثل +970591234567", "Include the country code, e.g. +970591234567")); ok = false; }
      if (v("c-message").length < 10) { fieldError(form, "message", v("c-message") ? MSG.min(10) : MSG.required()); ok = false; }
      if (!ok) focusFirstError(form);
      return ok;
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!check()) return;
      var body = {
        full_name: v("c-name"), email: v("c-email"), phone: v("c-phone"),
        subject: v("c-subject"), message: v("c-message"), locale: lang(), website: honeypot(form)
      };
      var btn = $("button[type=submit]", form), box = $("#contact-alert");
      busy(btn, true);
      sendForm("contact", body).then(function () {
        form.hidden = true; $("#contact-success").hidden = false;
        try { sessionStorage.removeItem("hg-draft-contact-form"); } catch (err) {}
        $("#contact-success").scrollIntoView({ behavior: "smooth", block: "center" });
      }).catch(function () {
        showAlert(box, fallbackHtml("رسالة — Message\n" + body.full_name + "\n" + body.email + (body.phone ? "\n" + body.phone : "") + "\n" + body.subject + "\n\n" + body.message));
      }).then(function () { busy(btn, false); });
    });
    // WhatsApp: opens a chat with the foundation, the message already written
    var wa = $("#contact-wa");
    if (wa) wa.addEventListener("click", function () {
      if (!check()) return;
      var ar = lang() === "ar", now = new Date(), when;
      try {
        when = now.toLocaleString(ar ? "ar-PS-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).replace(/[\u200e\u200f]/g, "");
      } catch (err) { when = now.toString(); }
      var text = (ar ? "المرسل: " : "From: ") + v("c-name") + "\n" +
        (ar ? "الموضوع: " : "Subject: ") + (v("c-subject") || (ar ? "بدون موضوع" : "No subject")) + "\n\n" +
        (ar ? "الرسالة: " : "Message: ") + v("c-message") + "\n\n" +
        (ar ? "تاريخ التسليم: " : "Sent on: ") + when;
      window.open("https://wa.me/972567090719?text=" + encodeURIComponent(text), "_blank", "noopener");
    });
    var again = $("#contact-again");
    if (again) again.addEventListener("click", function () { form.reset(); form.hidden = false; $("#contact-success").hidden = true; $("#c-name").focus(); });
  }

  function initDropzone(zone, input, opts) {
    if (!zone || !input) return;
    var label = $(".dz-label", zone);
    var setFile = function (f) {
      if (!f) return;
      if (opts.maxMB && f.size > opts.maxMB * 1024 * 1024) { alert(tr("حجم الملف كبير جداً (الحد " + opts.maxMB + " ميغابايت).", "File is too large (max " + opts.maxMB + " MB).")); input.value = ""; return; }
      zone.classList.add("has-file");
      if (label) label.innerHTML = icon("check-circle") + " " + esc(f.name);
      zone._file = f;
    };
    input.addEventListener("change", function () { setFile(input.files[0]); });
    ["dragenter", "dragover"].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add("is-drag"); }); });
    ["dragleave", "drop"].forEach(function (ev) { zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove("is-drag"); }); });
    zone.addEventListener("drop", function (e) { if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });
  }

  /* Newsletter */
  function initNewsletter() {
    $$(".newsletter-form").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var email = ($("input[type=email]", form).value || "").trim();
        var name = ($("input[name=name]", form) || {}).value || "";
        var msg = $(".msg", form);
        msg.classList.remove("is-done");
        if (!EMAIL_RE.test(email)) { msg.innerHTML = L("الرجاء إدخال بريد إلكتروني صالح.", "Please enter a valid email."); return; }
        var btn = $("button[type=submit]", form);
        busy(btn, true);
        sendForm("newsletter", { email: email, name: name.trim(), locale: lang(), website: honeypot(form) }).then(function (res) {
          form.reset();
          msg.classList.remove("is-done"); void msg.offsetWidth; msg.classList.add("is-done");
          var row = function (ic, t) { return '<span class="nl-row">' + icon(ic) + "<span>" + t + "</span></span>"; };
          msg.innerHTML = res && res.welcome === "already subscribed"
            ? row("check-circle", L("هذا البريد مشترك مسبقاً في نشرتنا. شكراً لك!", "This email is already subscribed. Thank you!"))
            : row("check-circle", L("تم الاشتراك، شكراً لك!", "Subscribed, thank you!")) +
              row("alert-circle", L("إذا لم تصلك رسالة الترحيب، تفقّد مجلد الرسائل غير المرغوب فيها.", "If the welcome email does not arrive, please check your spam folder."));
        }).catch(function () {
          msg.innerHTML = L("حدث خطأ. حاول مرة أخرى.", "Something went wrong. Try again.");
        }).then(function () { busy(btn, false); });
      });
    });
  }

  /* ------------------------------------------------------------------
     Donate
     ------------------------------------------------------------------ */
  var WA_NUM = "+972 567090719";
  var METHODS = [
    { id: "palestine-bank", icon: "building", name: ["بنك فلسطين", "Bank of Palestine"], title: ["تفاصيل بنك فلسطين", "Bank of Palestine details"],
      fields: [[["اسم البنك", "Bank name"], "Bank of Palestine"], [["اسم صاحب الحساب", "Account holder"], "Dina Nader Suliman Abo Amra"], [["آيبان", "IBAN"], "PS60PALS044813278520013100000"], [["رمز السويفت / BIC", "SWIFT / BIC"], "PALSPS22"]] },
    { id: "credit-card", icon: "credit-card", name: ["بطاقة ائتمان/خصم", "Credit/Debit card"], title: ["الدفع بالبطاقة", "Card payment"],
      link: { url: CONFIG.ensany, label: ["تبرع مباشرة عبر منصة إنساني", "Donate directly on Ensany"], note: ["سيتم تحويلك إلى صفحة حملة هاند چودنس على منصة إنساني.", "You'll be taken to our campaign page on Ensany."] } },
    { id: "crypto", icon: "bitcoin", name: ["العملة المشفرة", "Cryptocurrency"], title: ["محافظ العملات المشفرة", "Crypto wallets"],
      fields: [[["USDT (TRC20)", "USDT (TRC20)"], "TQbvB2eUViPurYsV1LaybznGkhNzCcfZLa"]] },
    { id: "paypal", icon: "dollar", name: ["باي بال", "PayPal"], title: ["تفاصيل باي بال", "PayPal details"],
      wa: ["لا تتردد في مراسلتنا على واتساب لاستلام بيانات حساب باي بال.", "Message us on WhatsApp to get our PayPal details."] },
    { id: "vodafone", icon: "smartphone", name: ["فودافون كاش", "Vodafone Cash"], title: ["فودافون كاش", "Vodafone Cash"],
      wa: ["لا تتردد في مراسلتنا على واتساب لاستلام تفاصيل حساب فودافون.", "Message us on WhatsApp to get our Vodafone details."] },
    { id: "jawwal", icon: "smartphone", name: ["جوال باي", "Jawwal Pay"], title: ["تفاصيل جوال باي", "Jawwal Pay details"],
      fields: [[["جوال باي", "Jawwal Pay"], "0595192331"]] },
    { id: "arab-bank", icon: "building", name: ["البنك العربي", "Arab Bank"], title: ["تحويل البنك العربي", "Arab Bank transfer"],
      wa: ["لا تتردد في التواصل معنا عبر واتساب لاستلام التفاصيل البنكية المناسبة لبلدك.", "Contact us on WhatsApp to get the bank details for your country."] },
    { id: "international", icon: "globe", name: ["بنك دولي", "International bank"], title: ["تحويل بنكي دولي", "International wire transfer"],
      wa: ["لا تتردد في التواصل معنا عبر واتساب لاستلام معلومات عن طرق الدفع المناسبة لبلدك.", "Contact us on WhatsApp to learn the payment options for your country."] },
    { id: "ccp", icon: "wallet", name: ["الحساب البريدي الجاري", "CCP (Algeria Post)"], title: ["الحساب البريدي الجاري (بريد الجزائر)", "CCP (Algeria Post)"],
      wa: ["راسلنا على واتساب لاستلام إحداثيات الدفع عبر CCP.", "Message us on WhatsApp to get the CCP payment details."] },
    { id: "baridimob", icon: "smartphone", name: ["بريدي موب", "Baridi Mob"], title: ["بريدي موب (Baridi Mob)", "Baridi Mob (بريدي موب)"],
      wa: ["راسلنا على واتساب لاستلام تفاصيل الدفع عبر بريدي موب.", "Message us on WhatsApp to get the Baridi Mob payment details."] },
    { id: "sadapay", icon: "banknote", name: ["ساداباي", "SadaPay"], title: ["ساداباي (SadaPay)", "SadaPay"],
      fields: [[["الخدمة", "Service"], "SadaPay"], [["رقم ساداباي", "SadaPay number"], "03346321234"], [["صاحب الحساب", "Account holder"], "Muhammad Essa Zeeshan"]] }
  ];
  var donate = {
    method: null,
    renderCampaigns: function () {
      var sel = $("#d-campaign");
      if (!sel) return;
      var stored = null; try { stored = sessionStorage.getItem("hg-donate-campaign"); } catch (e) {}
      var cur = sel.value || stored || param("campaign") || (DATA.campaigns[0] && DATA.campaigns[0].id) || "";
      sel.innerHTML = DATA.campaigns.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(tr(c.title.ar, c.title.en)) + "</option>"; }).join("");
      if (cur) sel.value = cur;
      if (!sel.value && DATA.campaigns[0]) sel.value = DATA.campaigns[0].id;
      donate.preview();
    },
    current: function () {
      var id = ($("#d-campaign") || {}).value;
      return DATA.campaigns.filter(function (c) { return c.id === id; })[0];
    },
    preview: function () {
      var c = donate.current(), box = $("#d-preview");
      if (!box) return;
      box.innerHTML = c ? (c.cover ? '<img src="' + esc(thumb(c.cover)) + '" alt="">' : "") + "<div><h4>" + LT(c.title) + "</h4><p>" + LT(c.desc) + "</p>" + (funding(c, true) ? '<div style="margin-top:.5rem">' + funding(c, true) + "</div>" : "") + "</div>" : "";
      donate.summary();
    },
    renderMethods: function () {
      var grid = $("#d-methods");
      if (!grid) return;
      grid.innerHTML = METHODS.map(function (m) {
        return '<button type="button" class="method" aria-pressed="false" data-id="' + m.id + '"><span class="mi">' + icon(m.icon) + "</span>" + L(m.name[0], m.name[1]) + "</button>";
      }).join("");
      $$(".method", grid).forEach(function (b) {
        b.addEventListener("click", function () {
          $$(".method", grid).forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          donate.method = b.getAttribute("data-id");
          try { sessionStorage.setItem("hg-donate-method", donate.method); } catch (e) {}
          donate.details();
          donate.summary();
          var d = $("#d-details");
          if (!donate.restoring) setTimeout(function () { d.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, 60);
        });
      });
      var keep = donate.method; if (!keep) { try { keep = sessionStorage.getItem("hg-donate-method"); } catch (e) {} }
      var again = keep && $('.method[data-id="' + keep + '"]', grid);
      if (again) { donate.restoring = true; again.click(); donate.restoring = false; }
    },
    details: function () {
      var m = METHODS.filter(function (x) { return x.id === donate.method; })[0], box = $("#d-details");
      if (!box) return;
      if (!m) { box.innerHTML = ""; return; }
      var html = '<div class="pay-details"><h3>' + icon(m.icon) + L(m.title[0], m.title[1]) + "</h3>";
      if (m.fields) {
        html += '<p class="muted">' + L("انسخ التفاصيل أدناه لإكمال الدفع", "Copy the details below to complete payment") + "</p>";
        m.fields.forEach(function (f) {
          // the IBAN stays one unbroken line, exactly as the bank writes it
          var isIban = f[0][1] === "IBAN";
          html += '<div class="kv' + (isIban ? " kv-iban" : "") + '"><div><div class="k">' + L(f[0][0], f[0][1]) + '</div><div class="v' + (isIban ? " iban" : "") + '"><bdi dir="ltr">' + esc(f[1]) + "</bdi></div></div>" +
            '<button type="button" class="copy-btn" data-copy="' + esc(f[1]) + '" data-ar-aria-label="نسخ" data-en-aria-label="Copy" aria-label="Copy">' + icon("copy") + "</button></div>";
        });
      }
      if (m.fields) {
        html += '<div class="pay-tools"><button type="button" class="btn btn-sm btn-outline copy-all">' + icon("copy") + L("نسخ كل التفاصيل", "Copy all details") + "</button>" +
          '<button type="button" class="btn btn-sm btn-outline print-details">' + icon("printer") + L("طباعة / حفظ PDF", "Print / save PDF") + "</button>" +
          '<span class="share-done" role="status"></span></div>' +
          '<p class="print-only">' + L("هاند چودنس · handgoodness.org · واتساب ", "Hand Goodness · handgoodness.org · WhatsApp ") + '<bdi dir="ltr">' + WA_NUM + "</bdi></p>";
      }
      if (m.wa) {
        html += "<p>" + L(m.wa[0], m.wa[1]) + '</p><div class="kv"><div><div class="k">' + L("واتساب", "WhatsApp") + '</div><div class="v">' + WA_NUM + "</div></div>" +
          '<a class="btn btn-sm" style="background:#25d366;color:#fff;border-color:#25d366" href="' + wa(tr("مرحباً، أود التبرع عبر ", "Hello, I would like to donate via ") + m.name[1]) + '" target="_blank" rel="noopener">' + icon("whatsapp") + L("افتح واتساب", "Open WhatsApp") + "</a></div>";
      }
      if (m.link) {
        html += '<p class="muted">' + L(m.link.note[0], m.link.note[1]) + '</p><a class="btn btn-dark" href="' + esc(m.link.url) + '" target="_blank" rel="noopener">' + L(m.link.label[0], m.link.label[1]) + icon("external") + "</a>";
      }
      html += '<div class="alert info" style="margin-top:1rem">' + icon("alert-circle") + "<div><strong>" + L("مهم:", "Important:") + "</strong> " +
        L("بعد إتمام الدفع، يرجى ملء النموذج أدناه ورفع إيصال الدفع.", "After paying, please fill in the form below and upload the receipt.") + "</div></div></div>";
      box.innerHTML = html;
      applyLangAttrs(box);
      var ca = $(".copy-all", box);
      if (ca) ca.addEventListener("click", function () {
        var txt = tr(m.title[0], m.title[1]) + "\n" + m.fields.map(function (f) { return tr(f[0][0], f[0][1]) + ": " + f[1]; }).join("\n");
        var done = function () { buzz(); var st = $(".pay-tools .share-done", box); st.textContent = tr("تم نسخ كل التفاصيل ✓", "All details copied ✓"); setTimeout(function () { st.textContent = ""; }, 2200); };
        var fallback = function () { var t = document.createElement("textarea"); t.value = txt; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); try { if (document.execCommand("copy")) done(); } catch (err) {} t.remove(); };
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, fallback); else fallback();
      });
      var pd = $(".print-details", box);
      if (pd) pd.addEventListener("click", function () {
        document.body.classList.add("print-pay");
        var off = function () { document.body.classList.remove("print-pay"); window.removeEventListener("afterprint", off); };
        window.addEventListener("afterprint", off);
        window.print();
      });
      $$(".copy-btn", box).forEach(function (b) {
        b.addEventListener("click", function () {
          var val = b.getAttribute("data-copy");
          var done = function () { buzz(); b.classList.add("copied"); b.innerHTML = icon("check"); setTimeout(function () { b.classList.remove("copied"); b.innerHTML = icon("copy"); }, 1800); };
          if (navigator.clipboard) navigator.clipboard.writeText(val).then(done, function () {});
          else { var t = document.createElement("textarea"); t.value = val; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (e) {} t.remove(); }
        });
      });
    },
    summary: function () {
      var s = $("#d-summary");
      if (!s) return;
      var c = donate.current(), m = METHODS.filter(function (x) { return x.id === donate.method; })[0];
      var amt = parseFloat(String(($("#d-amount") || {}).value || "").replace(",", "."));
      var zakat = ($("#d-zakat") || {}).checked;
      s.innerHTML =
        '<div class="row"><span>' + L("الحملة", "Campaign") + "</span><span>" + (zakat ? L("زكاة", "Zakat") : c ? LT(c.title) : "—") + "</span></div>" +
        '<div class="row"><span>' + L("طريقة الدفع", "Payment method") + "</span><span>" + (m ? L(m.name[0], m.name[1]) : L("غير محدد", "Not selected")) + "</span></div>" +
        '<div class="row"><span>' + L("المبلغ", "Amount") + "</span><span>" + (amt > 0 ? money(amt) : "—") + "</span></div>" +
        '<div class="row"><span>' + L("العملة", "Currency") + "</span><span>" + L("دولار أمريكي", "USD") + "</span></div>";
    },
    init: function () {
      var form = $("#donate-form");
      if (!form) return;
      donate.renderMethods();
      donate.renderCampaigns();
      fillCountries($("#d-country"));
      document.addEventListener("hg:lang", function () { fillCountries($("#d-country")); donate.renderCampaigns(); });
      $("#d-campaign").addEventListener("change", donate.preview);
      var amt = $("#d-amount");
      if (amt && !$(".amount-chips")) {
        var chips = document.createElement("div");
        chips.className = "amount-chips";
        chips.innerHTML = [10, 25, 50, 100, 250].map(function (v) { return '<button type="button" class="chip" data-v="' + v + '">$' + v + "</button>"; }).join("");
        amt.insertAdjacentElement("afterend", chips);
        chips.addEventListener("click", function (e) {
          var b = e.target.closest(".chip"); if (!b) return;
          amt.value = b.getAttribute("data-v");
          amt.dispatchEvent(new Event("input", { bubbles: true }));
          $$(".chip", chips).forEach(function (x) { x.classList.toggle("is-on", x === b); });
        });
        amt.addEventListener("input", function () { $$(".chip", chips).forEach(function (x) { x.classList.toggle("is-on", x.getAttribute("data-v") === amt.value.trim()); }); });
      }
      ["#d-amount", "#d-zakat"].forEach(function (s) { var el = $(s); if (el) { el.addEventListener("input", donate.summary); el.addEventListener("change", donate.summary); } });
      var zone = $("#d-receipt-zone");
      initDropzone(zone, $("#d-receipt"), { maxMB: 10 });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        clearErrors(form);
        var box = $("#donate-alert");
        box.innerHTML = "";
        var v = function (id) { return ($("#" + id).value || "").trim(); };
        if (!donate.method) {
          showAlert(box, L("يرجى اختيار طريقة الدفع (الخطوة 2) — انقر أحد الرموز أعلاه.", "Please choose a payment method (step 2): tap one of the icons above."));
          $("#step-2").scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        var ok = true;
        var amount = parseFloat(v("d-amount").replace(/,/g, "."));
        if (!v("d-name")) { fieldError(form, "name", tr("يرجى إدخال الاسم الكامل.", "Please enter your full name.")); ok = false; }
        if (!EMAIL_RE.test(v("d-email"))) { fieldError(form, "email", tr("يرجى إدخال بريد إلكتروني صالح.", "Please enter a valid email.")); ok = false; }
        if (!v("d-country")) { fieldError(form, "country", tr("يرجى اختيار بلدك.", "Please select your country.")); ok = false; }
        if (!(amount > 0)) { fieldError(form, "amount", tr("يرجى إدخال مبلغ أكبر من الصفر.", "Please enter an amount above zero.")); ok = false; }
        if (!zone._file) { fieldError(form, "receipt", tr("يرجى رفع إيصال الدفع (صورة أو PDF).", "Please upload the payment receipt (image or PDF).")); ok = false; }
        if (!ok) { focusFirstError(form); return; }
        var zakat = $("#d-zakat").checked, c = donate.current();
        var m = METHODS.filter(function (x) { return x.id === donate.method; })[0];
        var body = {
          campaign: c ? c.title.ar + " / " + c.title.en : "", campaign_id: c ? c.id : "",
          payment_method: m ? m.name[0] + " / " + m.name[1] : donate.method,
          amount: amount, full_name: v("d-name"), email: v("d-email"),
          phone: v("d-phone") || "", country: countryName(v("d-country"), "en"), is_zakat: zakat,
          website: honeypot(form)
        };
        var btn = $("button[type=submit]", form);
        busy(btn, true);
        fileToPayload(zone._file).then(function (receipt) {
          body.receipt = receipt;
          return sendForm("donation", body);
        }).then(function () {
          form.closest(".donate-main").hidden = true;
          $("#donate-success").hidden = false;
          $("#donate-success-summary").innerHTML = $("#d-summary").innerHTML;
          donateInvite(zakat ? null : c);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }).catch(function () {
          var text = "تبرع — Donation\n" + body.full_name + "\n" + body.email + "\n" + (c ? c.title.en : "") + (zakat ? " (Zakat)" : "") + "\n$" + body.amount + " USD — " + body.payment_method + "\n\n" + tr("سأرفق إيصال الدفع هنا.", "I will attach the payment receipt here.");
          showAlert(box, fallbackHtml(text) + "<br>" + L("لا تنسَ إرفاق صورة الإيصال في المحادثة.", "Don't forget to attach the receipt image in the chat."));
        }).then(function () { busy(btn, false); });
      });
    }
  };

  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  // Campaigns the visitor opened lately (this device only), shown as quick links on /campaigns
  var RECENT_KEY = "hg-recent";
  function readRecent() {
    try { var a = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function rememberCampaign(id) {
    var a = readRecent().filter(function (x) { return x !== id; });
    a.unshift(id);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(a.slice(0, 4))); } catch (e) {}
  }
  function renderRecent() {
    var box = $("#camp-recent"), anchor = $(".camp-search");
    if (!anchor) return;
    var list = readRecent().map(function (id) { return DATA.campaigns.filter(function (c) { return c.id === id; })[0]; }).filter(Boolean);
    if (!list.length) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement("div");
      box.id = "camp-recent"; box.className = "recent-camps";
      anchor.parentNode.insertBefore(box, anchor.nextSibling);
      box.addEventListener("click", function (e) {
        if (!e.target.closest(".recent-clear")) return;
        try { localStorage.removeItem(RECENT_KEY); } catch (er) {}
        box.remove();
      });
    }
    box.innerHTML = '<span class="recent-label">' + icon("clock") + L("شفتها مؤخراً", "Recently viewed") + "</span>" +
      list.map(function (c) { return '<a class="recent-pill" href="' + esc(campaignUrl(c)) + '">' + L(c.title.ar, c.title.en) + "</a>"; }).join("") +
      '<button type="button" class="recent-clear" data-ar-aria-label="مسح القائمة" data-en-aria-label="Clear list" aria-label="' + (lang() === "ar" ? "مسح القائمة" : "Clear list") + '">' + icon("x") + "</button>";
    applyLangAttrs(box);
  }

  // Coming "back" to a list page puts you where you were (the lists are drawn by script,
  // so the browser's own restore often lands too early, before the cards exist)
  function initScrollMemory() {
    var p = document.body.getAttribute("data-page");
    if (["home", "campaigns", "gallery"].indexOf(p) < 0 || !window.sessionStorage) return;
    var key = "hg-scroll:" + location.pathname;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("pagehide", function () { try { sessionStorage.setItem(key, String(Math.round(window.scrollY))); } catch (e) {} });
    var nav = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
    var type = nav ? nav.type : (performance.navigation && performance.navigation.type === 2 ? "back_forward" : "navigate");
    var y = parseInt(sessionStorage.getItem(key) || "", 10);
    if ((type !== "back_forward" && type !== "reload") || !(y > 0) || location.hash) return;
    var go = function () { window.scrollTo({ top: Math.min(y, document.documentElement.scrollHeight - innerHeight), behavior: "instant" }); };
    go(); requestAnimationFrame(go); setTimeout(go, 120);
  }

  // Videos on the page pause when scrolled out of sight, and only one plays at a time
  function initVideoPause() {
    var vids = $$("video");
    if (!vids.length) return;
    vids.forEach(function (v) {
      v.addEventListener("play", function () { vids.forEach(function (o) { if (o !== v && !o.paused) o.pause(); }); });
    });
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (ens) {
      ens.forEach(function (en) { if (!en.isIntersecting && !en.target.paused) en.target.pause(); });
    }, { threshold: 0.2 });
    vids.forEach(function (v) { io.observe(v); });
  }

  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".share-print")) window.print(); });

  // "Install the app": only shown where the browser offers it (Android Chrome, desktop Chrome / Edge)
  function initInstall() {
    var btns = $$(".install-app"), evt = null;
    if (!btns.length) return;
    var standalone = window.matchMedia && matchMedia("(display-mode: standalone)").matches;
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault(); evt = e;
      if (!standalone) btns.forEach(function (b) { b.hidden = false; });
    });
    if (standalone) btns.forEach(function (b) { b.hidden = true; });
    window.addEventListener("appinstalled", function () { evt = null; btns.forEach(function (b) { b.hidden = true; }); });
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        if (!evt) {
          var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
          var tip = b.parentNode.querySelector(".install-tip");
          if (!tip) { tip = document.createElement("p"); tip.className = "install-tip"; tip.setAttribute("role", "status"); b.parentNode.appendChild(tip); }
          tip.textContent = ios
            ? tr("على الآيفون: اضغط زر المشاركة في المتصفح، ثم اختر «إضافة إلى الشاشة الرئيسية».", "On iPhone: tap the Share button, then choose “Add to Home Screen”.")
            : tr("من قائمة المتصفح (⋮)، اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».", "From the browser menu (⋮), choose “Install app” or “Add to Home screen”.");
          return;
        }
        evt.prompt();
        (evt.userChoice || Promise.resolve()).then(function () { evt = null; btns.forEach(function (x) { x.hidden = true; }); });
      });
    });
  }

  // How much of a form is done: required fields filled (texts need 20+ letters, emails must look right)
  function fieldDone(field) {
    var el = $("input:not([type=checkbox]):not(.hp input), select, textarea", field);
    if (!el) return true;
    if (el.type === "file") return !!(el.files && el.files.length);
    var v = String(el.value || "").trim();
    if (el.tagName === "TEXTAREA") return v.length >= 20;
    if (el.type === "email") return EMAIL_RE.test(v);
    if (el.id === "d-amount") return parseFloat(v.replace(",", ".")) > 0;
    return v.length > 0;
  }
  function requiredFields(form) {
    return $$(".field", form).filter(function (f) { return $(".req", f); });
  }
  function initFormProgress() {
    var form = $("#volunteer-form");
    if (!form) return;
    var box = document.createElement("div");
    box.className = "form-progress"; box.setAttribute("aria-live", "polite");
    box.innerHTML = '<div class="fp-bar"><span></span></div><span class="fp-text"></span>';
    form.insertBefore(box, form.firstChild);
    var update = function () {
      var req = requiredFields(form), done = req.filter(fieldDone).length, all = req.length;
      $(".fp-bar span", box).style.width = (all ? Math.round(done / all * 100) : 0) + "%";
      box.classList.toggle("is-done", done === all);
      $(".fp-text", box).textContent = done === all ? tr("كل الحقول المطلوبة جاهزة ✓ بتقدر ترسل", "All required fields done ✓ ready to send")
        : tr("أكملت " + done + " من " + all + " حقول مطلوبة", done + " of " + all + " required fields done");
    };
    form.addEventListener("input", update); form.addEventListener("change", update);
    form.addEventListener("reset", function () { setTimeout(update, 0); });
    document.addEventListener("hg:lang", update);
    setTimeout(update, 50);
  }
  function initDonateSteps() {
    var form = $("#donate-form");
    if (!form) return;
    var heads = $$(".donate-step .step-head .n");
    heads.forEach(function (n) { n.setAttribute("data-n", n.textContent.trim()); });
    var update = function () {
      var ok = [!!($("#d-campaign") || {}).value, !!donate.method, requiredFields(form).every(fieldDone)];
      heads.forEach(function (n, i) {
        var was = n.classList.contains("is-done");
        if (ok[i] === was) return;
        n.classList.toggle("is-done", ok[i]);
        n.innerHTML = ok[i] ? icon("check") : n.getAttribute("data-n");
      });
    };
    ["input", "change", "click"].forEach(function (t) { document.addEventListener(t, function () { setTimeout(update, 0); }); });
    form.addEventListener("reset", function () { setTimeout(update, 0); });
    setTimeout(update, 50);
  }

  function initGazaClock() {
    var el = $("#gaza-time");
    if (!el || !window.Intl) return;
    var draw = function () {
      try {
        var now = new Date();
        var t = now.toLocaleTimeString(lang() === "ar" ? "ar-PS-u-nu-latn" : "en-GB", { timeZone: "Asia/Gaza", hour: "numeric", minute: "2-digit", hour12: lang() === "ar" });
        var h = +new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Gaza", hour: "numeric", hourCycle: "h23" }).format(now);
        var awake = h >= 8 && h < 23;
        el.innerHTML = icon("clock") + "<span>" + tr("الساعة الآن بغزة: ", "Time in Gaza now: ") + "<strong>" + esc(t) + "</strong> · " +
          (awake ? tr("فريقنا عادةً متواجد", "our team is usually around") : tr("وقت متأخر هناك، رح نرد عليك الصبح", "it's late there; we'll reply in the morning")) + "</span>";
        el.classList.toggle("is-night", !awake);
      } catch (e) {}
    };
    draw(); setInterval(draw, 30000);
    document.addEventListener("hg:lang", draw);
  }

  function markExternal(scope) {
    $$('a[target="_blank"]', scope || document).forEach(function (a) {
      if (a.dataset.ext || a.classList.contains("btn") || a.classList.contains("card") || a.closest(".share-row, .share-btns, .footer-social, .social, .wa-float, .lb") || !a.textContent.trim() || a.querySelector("img")) return;
      a.dataset.ext = "1";
      a.insertAdjacentHTML("beforeend", '<span class="ext" aria-hidden="true">↗</span><span class="sr-only">' + L(" (يفتح بنافذة جديدة)", " (opens in a new tab)") + "</span>");
    });
  }

  function renderPage() {
    var p = document.body.getAttribute("data-page");
    if (pages[p]) pages[p]();
  }
  function boot() {
    root.classList.remove("no-js");
    setLang(lang(), true);
    setTheme(root.getAttribute("data-theme") || "light");
    // no theme picked by hand yet: follow the phone / computer setting, also when it changes (e.g. dark at night)
    if (window.matchMedia) {
      var mq = matchMedia("(prefers-color-scheme: dark)");
      var follow = function () {
        var saved = null; try { saved = localStorage.getItem("hg-theme"); } catch (e) {}
        if (saved !== "light" && saved !== "dark") setTheme(mq.matches ? "dark" : "light");
      };
      if (mq.addEventListener) mq.addEventListener("change", follow); else if (mq.addListener) mq.addListener(follow);
    }
    // images fade in softly once loaded (cards, galleries, frames)
    var markLoaded = function (img) { img.classList.add("is-loaded"); };
    document.addEventListener("load", function (e) { if (e.target.tagName === "IMG") markLoaded(e.target); }, true);
    document.addEventListener("error", function (e) { if (e.target.tagName === "IMG") markLoaded(e.target); }, true);
    $$("img").forEach(function (im) { if (im.complete) markLoaded(im); });
    // faster repeat visits + readable offline (see /sw.js)
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
    }
    initChrome();
    donate.init();
    renderPage();
    initVolunteer();
    initNewsletter();
    initContactCopy();
    observe(document);
    initNetNotice();
    ["donate-form", "volunteer-form", "contact-form"].forEach(keepDraft);
    initDigits();
    initEmailHints();
    initPhoneHints();
    initKeyboards();
    initOfflinePage();
    initBrandFit();
    initLineFit();
    initDonateSave();
    initTooltips();
    initSelectableText();
    initHeroLead();
    initWaTuck();
    initPrefetch();
    initWaMessage();
    initLiveValidation();
    init404();
    initCounters();
    initScrollMemory();
    initVideoPause();
    initInstall();
    initFloatDonate();
    initGazaClock();
    initContact();
    markExternal();
    document.addEventListener("hg:lang", function () { markExternal(); });
    initFormProgress();
    initDonateSteps();
    document.addEventListener("hg:lang", function () {
      // donate selects and countries are refreshed by their own listeners
    });
  }
  // A small bar when the connection drops ("you're offline: showing saved pages") and when it comes back
  function initNetNotice() {
    var bar = document.createElement("div");
    bar.className = "net-notice"; bar.setAttribute("role", "status"); bar.setAttribute("aria-live", "polite");
    document.body.appendChild(bar);
    var hideT;
    var show = function (on) {
      clearTimeout(hideT);
      bar.className = "net-notice is-on " + (on ? "online" : "offline");
      bar.innerHTML = icon(on ? "check" : "alert-circle") + "<span>" + (on
        ? tr("رجع الاتصال بالإنترنت ✓", "You're back online ✓")
        : tr("انقطع الاتصال بالإنترنت. بتقدر تتصفح الصفحات اللي زرتها قبل.", "You're offline. Pages you've already visited still open.")) + "</span>";
      if (on) hideT = setTimeout(function () { bar.classList.remove("is-on"); }, 3500);
    };
    window.addEventListener("offline", function () { show(false); });
    document.addEventListener("hg:queued", function () {
      clearTimeout(hideT);
      bar.className = "net-notice is-on offline";
      bar.innerHTML = icon("clock") + "<span>" + tr("ما في إنترنت هلأ. طلبك محفوظ، وبينبعت لحاله أول ما يرجع الاتصال. خلّي الصفحة مفتوحة.", "No internet right now. Your form is saved and will send by itself once you're back online. Keep the page open.") + "</span>";
      $$("button[disabled]").forEach(function (b) { if ($(".spinner", b)) b.innerHTML = '<span class="spinner"></span>' + L("بانتظار رجوع النت", "Waiting for connection"); });
    });
    window.addEventListener("online", function () { show(true); });
    if (navigator.onLine === false) show(false);
  }

  // Forms remember what was typed (this tab only) if the page reloads or the connection drops; cleared after sending
  function keepDraft(id) {
    var form = document.getElementById(id);
    if (!form) return;
    var key = "hg-draft-" + id;
    var fields = function () { return $$("input, select, textarea", form).filter(function (f) { return f.id && f.type !== "file" && f.type !== "hidden" && f.type !== "password" && !f.closest(".hp"); }); };
    var save = function () {
      var d = {};
      fields().forEach(function (f) { d[f.id] = (f.type === "checkbox" || f.type === "radio") ? f.checked : f.value; });
      try { sessionStorage.setItem(key, JSON.stringify(d)); } catch (e) {}
    };
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(key) || "null"); } catch (e) {}
    if (saved) {
      var restored = 0;
      fields().forEach(function (f) {
        if (!(f.id in saved)) return;
        var v = saved[f.id], changed = false;
        if (f.type === "checkbox" || f.type === "radio") { if (f.checked !== v) { f.checked = v; changed = true; } }
        else if (v && f.value !== v && (!f.value || f.hasAttribute("data-guessed"))) { f.value = v; changed = f.value === v; }
        if (changed) { restored++; f.dispatchEvent(new Event("change", { bubbles: true })); }
      });
      if (restored) {
        var note = document.createElement("div");
        note.className = "alert info draft-note";
        note.innerHTML = icon("check") + "<div>" + tr("رجّعنالك المعلومات اللي كنت كاتبها قبل.", "We restored what you typed earlier.") +
          ' <button type="button" class="link-btn">' + tr("مسح", "Clear") + "</button></div>";
        form.insertBefore(note, form.firstChild);
        $(".link-btn", note).addEventListener("click", function () {
          try { sessionStorage.removeItem(key); } catch (e) {}
          form.reset(); note.remove();
        });
      }
    }
    form.addEventListener("input", save);
    form.addEventListener("change", save);
    form.addEventListener("reset", function () {
      setTimeout(function () { try { sessionStorage.removeItem(key); } catch (e) {} var n = $(".draft-note", form); if (n) n.remove(); }, 0);
    });
  }

  // Pages open almost instantly: fetch a page in the background when the finger / mouse rests on its link
  function initPrefetch() {
    var conn = navigator.connection;
    if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ""))) return;
    var done = {};
    var go = function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target || a.hasAttribute("download") || a.origin !== location.origin) return;
      var u = a.pathname;
      if (done[u] || u === location.pathname || /\.[a-z0-9]{2,4}$/i.test(u)) return;
      done[u] = 1;
      var l = document.createElement("link"); l.rel = "prefetch"; l.href = u; document.head.appendChild(l);
    };
    document.addEventListener("mouseover", function (e) { clearTimeout(go.t); go.t = setTimeout(function () { go(e); }, 80); }, { passive: true });
    document.addEventListener("touchstart", go, { passive: true });
    document.addEventListener("focusin", go);
  }

  // WhatsApp button opens with a ready message that fits the page (campaign name, donating, volunteering)
  function initWaMessage() {
    var b = $(".wa-float");
    if (!b) return;
    var set = function () {
      var page = document.body.getAttribute("data-page"), msg = "";
      if (page === "campaign") {
        var name = document.title.split(" | ")[0].trim();
        if (name) msg =tr("مرحباً، عندي سؤال عن حملة: ", "Hello, I have a question about the campaign: ") + name;
      } else if (page === "donate") msg = tr("مرحباً، بدي أتبرع وعندي سؤال.", "Hello, I would like to donate and have a question.");
      else msg = tr("مرحباً هاند چودنس، ", "Hello Hand Goodness, ");
      b.href = wa(msg);
    };
    set();
    document.addEventListener("hg:lang", function () { setTimeout(set, 0); });
  }

  // Forms check each field as the visitor leaves it, and clear the message as soon as it is fixed
  function initLiveValidation() {
    $$("form[novalidate]").forEach(function (form) {
      var check = function (el, soft) {
        var f = el.closest(".field[data-field]");
        if (!f || el.type === "file" || el.type === "checkbox" || el.closest(".hp")) return;
        var name = f.getAttribute("data-field"), v = String(el.value || "").trim(), msg = "";
        var req = !!$(".req", f);
        if (req && !v) msg = el.tagName === "SELECT" && /country/.test(el.id) ? MSG.country() : MSG.required();
        else if (v && el.type === "email" && !EMAIL_RE.test(v)) msg = MSG.email();
        if (soft && msg && !f.classList.contains("has-error")) return; // while typing: only clear, never nag
        fieldError(form, name, msg);
      };
      form.addEventListener("focusout", function (e) { if (e.target.matches("input,select,textarea")) check(e.target, false); });
      form.addEventListener("input", function (e) { if (e.target.matches("input,select,textarea")) check(e.target, true); });
      form.addEventListener("change", function (e) { if (e.target.matches("select")) check(e.target, true); });
    });
  }

  /* ---------------- UX pass 14: friendlier forms on phones ---------------- */

  // 1. Arabic / Persian digits (١٢٣ / ۱۲۳) become 123 in numbers, phones and emails, so the form accepts them
  function initDigits() {
    var ARABIC = /[٠-٩۰-۹٫٬]/g;
    document.addEventListener("input", function (e) {
      var el = e.target;
      if (!el || !el.matches || !el.matches('input[type=tel], input[type=email], input[inputmode=decimal], input[inputmode=numeric]')) return;
      var v = el.value;
      if (!ARABIC.test(v)) return;
      ARABIC.lastIndex = 0;
      var pos = el.selectionStart;
      el.value = v.replace(ARABIC, function (c) {
        var code = c.charCodeAt(0);
        if (c === "٫") return ".";   // Arabic decimal separator
        if (c === "٬") return ",";   // Arabic thousands separator
        return String(code >= 0x06F0 ? code - 0x06F0 : code - 0x0660);
      });
      try { if (pos != null) el.setSelectionRange(pos, pos); } catch (err) {}
    }, true);
  }

  // 2. "Did you mean @gmail.com?" for common email typos
  function editDistance(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function suggestEmail(v) {
    var at = v.lastIndexOf("@");
    if (at < 1) return "";
    var user = v.slice(0, at), dom = v.slice(at + 1).toLowerCase();
    var KNOWN = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "icloud.com", "live.com", "msn.com", "aol.com", "protonmail.com", "hotmail.co.uk", "yahoo.co.uk", "outlook.sa"];
    if (!dom || KNOWN.indexOf(dom) > -1) return "";
    var best = "", bestD = 3;
    KNOWN.forEach(function (k) { var dd = editDistance(dom, k); if (dd < bestD) { bestD = dd; best = k; } });
    if (!best) {
      var fixed = dom.replace(/\.(con|cmo|ocm|cm|comm|om|co)$/, ".com");
      if (fixed !== dom && /^(gmail|hotmail|outlook|yahoo|icloud|live)\./.test(fixed)) best = fixed;
    }
    return best ? user + "@" + best : "";
  }
  function initEmailHints() {
    $$('input[type=email]').forEach(function (el) {
      var field = el.closest(".field") || el.parentNode;
      var box = document.createElement("p");
      box.className = "email-hint"; box.hidden = true; box.setAttribute("aria-live", "polite");
      (el.closest(".field") ? field : el).insertAdjacentElement(el.closest(".field") ? "beforeend" : "afterend", box);
      var check = function () {
        var s = suggestEmail(String(el.value || "").trim());
        if (!s) { box.hidden = true; box.innerHTML = ""; return; }
        box.innerHTML = tr("قصدك ", "Did you mean ") + '<bdi dir="ltr"><b>' + esc(s) + "</b></bdi>" + tr("؟ ", "? ") +
          '<button type="button" class="link-btn">' + tr("صحّحه", "Fix it") + "</button>";
        box.hidden = false;
        $("button", box).addEventListener("click", function () {
          el.value = s; box.hidden = true; box.innerHTML = "";
          el.dispatchEvent(new Event("input", { bubbles: true })); el.focus();
        });
      };
      el.addEventListener("change", check);
      el.addEventListener("blur", check);
      el.addEventListener("input", function () { if (!box.hidden && !suggestEmail(String(el.value || "").trim())) box.hidden = true; });
    });
  }

  // 3. Phone numbers: "00970..." becomes "+970...", and a local number (059...) gets a gentle reminder to add the country code
  function initPhoneHints() {
    $$('input[type=tel]').forEach(function (el) {
      var field = el.closest(".field"); if (!field) return;
      var box = document.createElement("p");
      box.className = "email-hint phone-hint"; box.hidden = true; box.setAttribute("aria-live", "polite");
      field.appendChild(box);
      var check = function () {
        var v = String(el.value || "").trim();
        if (/^00[1-9]/.test(v)) { el.value = "+" + v.slice(2); v = el.value; el.dispatchEvent(new Event("input", { bubbles: true })); }
        var local = /^0[1-9]/.test(v.replace(/[\s-]/g, "")) && v.replace(/\D/g, "").length >= 7;
        box.hidden = !local;
        box.innerHTML = local ? tr("اكتب الرقم مع رمز الدولة عشان نقدر نتواصل معك على واتساب، مثلاً ", "Add the country code so we can reach you on WhatsApp, e.g. ") + '<bdi dir="ltr"><b>+970 59 123 4567</b></bdi>' : "";
      };
      el.addEventListener("blur", check);
      el.addEventListener("input", function () { if (!box.hidden) check(); });
    });
  }

  // 4. The phone keyboard fits each field, and "Enter" moves to the next one instead of sending half a form
  function initKeyboards() {
    $$("form[novalidate]").forEach(function (form) {
      var inputs = $$("input, select, textarea", form).filter(function (f) { return f.type !== "hidden" && f.type !== "file" && f.type !== "checkbox" && f.type !== "radio" && !f.closest(".hp"); });
      inputs.forEach(function (f, i) {
        if (f.type === "email") { f.setAttribute("autocapitalize", "off"); f.setAttribute("autocorrect", "off"); f.spellcheck = false; f.setAttribute("inputmode", "email"); }
        if (f.type === "tel") f.setAttribute("inputmode", "tel");
        if (f.tagName === "INPUT") f.setAttribute("enterkeyhint", i === inputs.length - 1 ? "send" : "next");
      });
      form.addEventListener("keydown", function (e) {
        var t = e.target;
        if (e.key !== "Enter" || e.isComposing || t.tagName !== "INPUT" || t.type === "checkbox") return;
        var i = inputs.indexOf(t);
        if (i < 0 || i === inputs.length - 1) return;   // last field: Enter sends as usual
        e.preventDefault();
        inputs[i + 1].focus();
      });
    });
  }

  // Offline page: list the pages saved on this phone, and reopen the wanted page once the connection is back
  // Logo: "HANDGOODNESS" spans exactly the width of "هاند چودنس" above it (edge to edge)
  function fitBrand() {
    Array.prototype.forEach.call(document.querySelectorAll(".brand-text"), function (t) {
      var ar = t.querySelector(".brand-ar"), en = t.querySelector(".brand-en");
      if (!ar || !en || !en.offsetParent) return;
      en.style.letterSpacing = "0px"; en.style.marginInlineEnd = "0px";
      var target = ar.getBoundingClientRect().width, w0 = en.getBoundingClientRect().width, n = en.textContent.length;
      if (!target || n < 2) return;
      var sp = (target - w0) / (n - 1);
      en.style.letterSpacing = sp + "px";
      en.style.marginInlineEnd = (-sp) + "px"; // no extra space after the last letter
    });
  }
  function initBrandFit() {
    fitBrand();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBrand);
    window.addEventListener("load", fitBrand);
    var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fitBrand, 120); }, { passive: true });
  }

  /* -------------------------------------------------------
     Line rules for text (team rule, 2026-12-17)
     1. English takes the same number of lines as the Arabic of the same text
        (up to 15% smaller if it is longer; same size for all cards in one row).
     2. Text runs edge to edge between the header lines; if a 2-line text would leave
        only a few words (about 5 or fewer) on the 2nd line, the two lines are split evenly.
     ------------------------------------------------------- */
  var LF_SEL = "main :is(h1, h2, h3, h4, p, li, blockquote, .lead, .desc)";
  var LF_SKIP = ".hero-lead, .btn, .chip, .stat, .pp-item, .method, .dropzone, .field, .badge, .quick-link, .recent-pill, .crumbs, .stars, .lb-caption, .review-card, [hidden]";
  function lfLines(el) {
    var r = document.createRange(); r.selectNodeContents(el);
    var tops = [];
    Array.prototype.forEach.call(r.getClientRects(), function (q) {
      if (q.width < 1) return;
      var t = Math.round(q.top);
      if (!tops.some(function (x) { return Math.abs(x - t) < 4; })) tops.push(t);
    });
    tops.sort(function (a, b) { return a - b; });
    return tops;
  }
  function lfLastRatio(el, tops) {
    // width of the last line compared to the text box
    var r = document.createRange(); r.selectNodeContents(el);
    var last = tops[tops.length - 1], w = 0;
    Array.prototype.forEach.call(r.getClientRects(), function (q) { if (Math.abs(Math.round(q.top) - last) < 4) w += q.width; });
    var box = el.getBoundingClientRect().width;
    return box ? w / box : 1;
  }
  function lfReset(el) { el.style.fontSize = ""; el.style.maxWidth = ""; el.style.textWrap = ""; el.style.textAlign = ""; el.removeAttribute("data-lf"); }
  // the Arabic twin of a visible English text: inline spans inside el, or a sibling <p data-l="ar">
  function lfArabicLines(el) {
    var en = el.getAttribute("data-l") === "en" ? el : null;
    if (en) {
      var tw = en.previousElementSibling;
      if (!tw || tw.getAttribute("data-l") !== "ar" || tw.tagName !== en.tagName) return 0;
      en.style.setProperty("display", "none", "important"); tw.style.setProperty("display", "block", "important");
      var n = lfLines(tw).length;
      tw.style.removeProperty("display"); en.style.removeProperty("display");
      return n;
    }
    var a = el.querySelector(':scope > [data-l="ar"]'), e = el.querySelector(':scope > [data-l="en"]');
    if (!a || !e) return 0;
    a.style.setProperty("display", "inline", "important"); e.style.setProperty("display", "none", "important");
    var m = lfLines(el).length;
    a.style.removeProperty("display"); e.style.removeProperty("display");
    return m;
  }
  // the group an element belongs to: same tag and class inside the same grid or list,
  // so cards side by side always keep one font size (balance rule)
  function lfGroup(el) {
    var p = el.parentElement, depth = 0;
    while (p && depth < 6) {
      var d = getComputedStyle(p).display;
      if ((d === "grid" || d === "flex") && p.children.length > 1) break;
      p = p.parentElement; depth++;
    }
    return p && depth < 6 ? p : el;
  }
  var LF_FLOOR = 0.85;
  function fitLines() {
    var isEn = lang() === "en", items = [];
    Array.prototype.forEach.call(document.querySelectorAll(LF_SEL), function (el) {
      if (el.closest(LF_SKIP)) return;
      lfReset(el);
      if (!el.offsetParent || el.textContent.trim().length < 12) return;
      if (el.querySelector("p, li, h1, h2, h3, h4, ul, ol, div")) return; // only leaf text blocks
      items.push(el);
    });
    // rule 1: English takes the same number of lines as the Arabic (a little smaller if needed)
    if (isEn) {
      var need = new Map();
      items.forEach(function (el) {
        var target = lfArabicLines(el), tops = lfLines(el);
        if (!target || tops.length <= target) return;
        var base = parseFloat(getComputedStyle(el).fontSize), k = 1;
        while (tops.length > target && k > LF_FLOOR) { k -= 0.01; el.style.fontSize = (base * k) + "px"; tops = lfLines(el); }
        el.style.fontSize = "";
        need.set(el, { k: Math.max(k, LF_FLOOR), base: base });
      });
      var groups = new Map();
      need.forEach(function (v, el) {
        var g = lfGroup(el), key = el.tagName + "." + el.className;
        var m = groups.get(g) || {}; m[key] = Math.min(m[key] || 1, v.k); groups.set(g, m);
      });
      items.forEach(function (el) {
        var g = groups.get(lfGroup(el)); if (!g) return;
        var k = g[el.tagName + "." + el.className]; if (!k || k >= 1) return;
        var base = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = (base * k) + "px"; el.setAttribute("data-lf", "fit");
      });
    }
    // (no even-split rule: every line but the last is justified edge to edge)
  }
  function initLineFit() {
    var run = function () { try { fitLines(); } catch (e) {} };
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    window.addEventListener("load", run);
    document.addEventListener("hg:lang", function () { setTimeout(run, 30); });
    var t, w0 = window.innerWidth;
    window.addEventListener("resize", function () { if (window.innerWidth === w0) return; w0 = window.innerWidth; clearTimeout(t); t = setTimeout(run, 150); }, { passive: true });
    window.hgFitLines = run; // re-run after lists are drawn by JS
  }


  // Every text on the site can be selected and copied: link text selects instead of dragging the link,
  // a click that ends a selection does not open the link, and campaign cards open on click without a cover layer.
  function initSelectableText() {
    var sel = function () { var x = window.getSelection && window.getSelection(); return x && String(x).trim().length > 0; };
    var mark = function (root) { Array.prototype.forEach.call((root || document).querySelectorAll("a[href]"), function (a) { a.setAttribute("draggable", "false"); }); };
    mark();
    if (window.MutationObserver) new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { if (n.matches && n.matches("a[href]")) n.setAttribute("draggable", "false"); mark(n); } }); }); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (a && sel() && window.getSelection().containsNode(a, true)) { e.preventDefault(); return; }
      var card = !a && e.target.closest && e.target.closest(".campaign-card");
      if (card && !e.target.closest("button, input, select, textarea, label, .desc, .meta, .funding, h3") && !sel()) {
        var link = card.querySelector("h3 a[href]");
        if (link) { if (e.ctrlKey || e.metaKey) window.open(link.href, "_blank"); else location.href = link.href; }
      }
    }, true);
  }


  // hero description: always exactly the two lines the team wrote; the font steps down only as far as needed to fit
  function fitHeroLead() {
    Array.prototype.forEach.call(document.querySelectorAll(".hero-lead"), function (p) {
      p.style.fontSize = ""; p.classList.remove("is-wrapped");
      if (!p.offsetParent) return;
      var lines = p.querySelectorAll(".ln"), avail = p.clientWidth, widest = 0;
      Array.prototype.forEach.call(lines, function (l) {
        var m = l.cloneNode(true); m.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:inherit"; p.appendChild(m);
        widest = Math.max(widest, m.getBoundingClientRect().width); m.remove();
      });
      var base = parseFloat(getComputedStyle(p).fontSize);
      if (widest > avail && widest > 0) {
        var need = Math.floor(base * avail / widest * 10) / 10 - 0.2;
        // on narrow phones two lines would make the text too small to read: each sentence then starts its own line and wraps
        if (need < 15) p.classList.add("is-wrapped"); else p.style.fontSize = need + "px";
      }
    });
  }
  // the icon line under the hero buttons spans exactly the width of the description's longest line (items spread evenly)
  function fitHeroValues() {
    var hv = document.querySelector(".hero-values"), p = document.querySelector(".hero-lead");
    if (!hv) return;
    hv.style.width = ""; hv.classList.remove("is-spread");
    var lead = Array.prototype.filter.call(document.querySelectorAll(".hero-lead"), function (x) { return x.offsetParent; })[0];
    if (!lead || lead.classList.contains("is-wrapped")) return;
    var widest = 0;
    Array.prototype.forEach.call(lead.querySelectorAll(".ln"), function (l) { widest = Math.max(widest, l.getBoundingClientRect().width); });
    var need = 0, items = hv.children, gap = 16;
    for (var i = 0; i < items.length; i++) need += items[i].getBoundingClientRect().width + (i ? gap : 0);
    if (widest > 0 && need <= widest) { hv.style.width = Math.round(widest) + "px"; hv.classList.add("is-spread"); }
  }
  // footer: the registration line takes the exact width of the line above it (font grows or shrinks to match)
  function fitFooterOrg() {
    var org = document.querySelector(".footer-org");
    if (!org) return;
    var top = org.querySelector(".footer-strong"), note = org.querySelector(".footer-note");
    if (!top || !note) return;
    note.style.fontSize = ""; top.style.fontSize = "";
    var vis = function (el) { return Array.prototype.filter.call(el.querySelectorAll("[data-l]"), function (x) { return x.offsetParent || x.getClientRects().length; })[0] || el; };
    var cs = getComputedStyle(org), avail = org.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var tw0 = vis(top).getBoundingClientRect().width;
    if (tw0 > avail) top.style.fontSize = (Math.floor(parseFloat(getComputedStyle(top).fontSize) * avail / tw0 * 100) / 100) + "px";
    var tw = vis(top).getBoundingClientRect().width, nw = vis(note).getBoundingClientRect().width;
    if (!tw || !nw) return;
    var base = parseFloat(getComputedStyle(note).fontSize);
    note.style.fontSize = (Math.floor(base * tw / nw * 100) / 100) + "px";
  }
  function initHeroLead() {
    var run = function () { try { fitHeroLead(); } catch (e) {} try { fitHeroValues(); } catch (e) {} try { fitFooterOrg(); } catch (e) {} };
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    window.addEventListener("load", run);
    document.addEventListener("hg:lang", function () { setTimeout(run, 30); });
    var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(run, 120); }, { passive: true });
  }

  function initOfflinePage() {
    if (document.body.getAttribute("data-page") !== "offline") return;
    var retry = $("#off-retry");
    var back = function () { location.reload(); };
    if (retry) retry.addEventListener("click", back);
    window.addEventListener("online", back);
    if (!window.caches) return;
    var NAMES = { "/": ["الرئيسية", "Home", "home"], "/donate": ["تبرع الآن", "Donate", "heart"], "/campaigns/": ["الحملات", "Campaigns", "layers"],
      "/contact": ["تواصل معنا", "Contact", "mail"], "/about": ["من نحن", "About", "users"],
      "/work": ["أعمالنا", "Our Work", "image"], "/gallery": ["أعمالنا", "Our Work", "image"], "/reviews": ["آراء الناس", "Reviews", "message-circle"] };
    caches.keys().then(function (keys) {
      var k = keys.filter(function (x) { return /-pages$/.test(x); })[0];
      return k ? caches.open(k).then(function (c) { return c.keys(); }) : [];
    }).then(function (reqs) {
      var seen = {}, items = [];
      reqs.forEach(function (rq) {
        var p = new URL(rq.url).pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
        if (seen[p] || p === "/offline" || p === "/404") return;
        seen[p] = 1;
        var nm = NAMES[p], camp = !nm && (DATA.campaigns || []).filter(function (c) { return campaignUrl(c) === p; })[0];
        if (nm) items.push('<a class="quick-link" href="' + p + '"><span class="ql-icon">' + icon(nm[2]) + "</span><span class=\"ql-text\">" + L(nm[0], nm[1]) + "</span></a>");
        else if (camp) items.push('<a class="quick-link" href="' + p + '"><span class="ql-icon">' + icon("heart") + "</span><span class=\"ql-text\">" + LT(camp.title) + "</span></a>");
      });
      if (items.length) { $("#off-list").innerHTML = items.join(""); $("#off-saved").hidden = false; }
    }).catch(function () {});
  }

  // 404: suggest the closest campaign for a mistyped address, plus the main pages
  function init404() {
    var box = $("#nf-suggest");
    if (!box || !DATA.campaigns) return;
    var words = decodeURIComponent(location.pathname).toLowerCase().split(/[^a-z0-9\u0600-\u06ff]+/).filter(function (w) { return w.length > 2 && w !== "campaigns"; });
    var best = null, bestScore = 0;
    DATA.campaigns.forEach(function (c) {
      var hay = ((c.title.en || "") + " " + (c.title.ar || "") + " " + (c.slug || "")).toLowerCase();
      var score = words.filter(function (w) { return hay.indexOf(w) > -1; }).length;
      if (score > bestScore) { bestScore = score; best = c; }
    });
    if (!best) return;
    var href = campaignUrl(best);
    box.innerHTML = '<p class="muted">' + L("يمكن كنت بتدور على:", "Were you looking for:") + '</p><a class="btn btn-primary" href="' + esc(href) + '">' + LT(best.title) + icon("arrow-right", "flip") + "</a>";
    box.hidden = false;
  }

  function initCounters() {
    ["v-about", "v-why", "v-how", "c-message"].forEach(function (id) {
      var ta = document.getElementById(id);
      if (!ta) return;
      var min = id === "c-message" ? 10 : 20, out = document.createElement("span");
      out.className = "char-count"; out.setAttribute("aria-live", "polite");
      ta.insertAdjacentElement("afterend", out);
      var upd = function () {
        var n = ta.value.trim().length;
        out.classList.toggle("ok", n >= min);
        out.textContent = n >= min ? "✓ " + n : n + " / " + min + " " + tr("حرف على الأقل", "characters minimum");
      };
      ta.addEventListener("input", upd);
      document.addEventListener("hg:lang", upd);
      upd();
    });
  }

  // Contact page: copy the email / WhatsApp number with one tap
  function initContactCopy() {
    if (document.body.getAttribute("data-page") !== "contact") return;
    $$(".contact-card").forEach(function (card) {
      var href = card.getAttribute("href") || "", val = "";
      if (href.indexOf("mailto:") === 0) val = href.slice(7);
      else if (/wa\.me/.test(href)) val = (DATA.settings && DATA.settings.whatsapp) || "";
      if (!val) return;
      var wrap = document.createElement("div");
      wrap.className = "contact-wrap";
      if (card.classList.contains("reveal")) { card.classList.remove("reveal"); wrap.classList.add("reveal"); } // card and button fade in together
      card.parentNode.insertBefore(wrap, card); wrap.appendChild(card);
      var b = document.createElement("button");
      b.type = "button"; b.className = "copy-btn contact-copy";
      b.setAttribute("aria-label", tr("نسخ: ", "Copy: ") + val);
      b.innerHTML = icon("copy");
      b.addEventListener("click", function () {
        var done = function () { buzz(); b.classList.add("copied"); b.innerHTML = icon("check"); setTimeout(function () { b.classList.remove("copied"); b.innerHTML = icon("copy"); }, 1800); };
        var fallback = function () { var t = document.createElement("textarea"); t.value = val; t.style.position = "fixed"; t.style.opacity = "0"; document.body.appendChild(t); t.select(); try { if (document.execCommand("copy")) done(); } catch (err) {} t.remove(); };
        if (navigator.clipboard) navigator.clipboard.writeText(val).then(done, fallback); else fallback();
      });
      wrap.appendChild(b);
    });
  }


  /* ------------------------------------------------------------------
     Vertical video player: opens over the page in its own window
     Trigger: <button class="vp-open" data-vp-base="/assets/video/x-" data-vp-q="1080,720,480" data-vp-poster="...">
     Files:   x-1080.mp4, x-720.mp4, x-480.mp4
     ------------------------------------------------------------------ */
  var VP = { el: null, v: null, last: null, list: [], hinted: false, base: "", qs: [], q: "", hideT: 0, seeking: false };
  function vpFmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    return Math.floor(t / 60) + ":" + ("0" + (t % 60)).slice(-2);
  }
  function vpBtn(cls, ar, en, inner) {
    return '<button type="button" class="vp-btn ' + cls + '" data-ar-aria-label="' + ar + '" data-en-aria-label="' + en + '" aria-label="' + tr(ar, en) + '">' + inner + "</button>";
  }
  function vpBuild() {
    if (VP.el) return;
    var d = document.createElement("div");
    d.className = "vplayer";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.innerHTML =
      '<div class="vp-box">' +
        '<video class="vp-video" playsinline preload="metadata" controlslist="nodownload noremoteplayback noplaybackrate" disablepictureinpicture disableremoteplayback></video>' +
        '<canvas class="vp-slide vp-out" aria-hidden="true"></canvas><img class="vp-slide vp-inn" alt="" draggable="false">' +
        '<div class="vp-spin" aria-hidden="true"></div>' +
        '<button type="button" class="vp-big" tabindex="-1" aria-hidden="true">' + icon("play") + "</button>" +
        '<div class="vp-top">' +
          '<span class="vp-brand">' + L("هاند چودنس", "Hand Goodness") + '</span><span class="vp-title"></span>' +
          vpBtn("vp-close", "إغلاق", "Close", icon("x")) +
        "</div>" +
        '<div class="vp-bar">' +
          '<div class="vp-progress"><input type="range" class="vp-seek" min="0" max="1000" value="0" step="1" data-ar-aria-label="تقدّم الفيديو" data-en-aria-label="Video progress" aria-label="' + tr("تقدّم الفيديو", "Video progress") + '"><span class="vp-fill"></span><span class="vp-buf"></span></div>' +
          '<div class="vp-row">' +
            vpBtn("vp-play", "تشغيل", "Play", icon("play", "vp-i-play") + icon("pause", "vp-i-pause")) +
            vpBtn("vp-back", "رجوع 10 ثوانٍ", "Back 10 seconds", icon("rewind")) +
            vpBtn("vp-fwd", "تقديم 10 ثوانٍ", "Forward 10 seconds", icon("forward")) +
            '<span class="vp-time" dir="ltr"><span class="vp-cur">0:00</span> / <span class="vp-dur">0:00</span></span>' +
            '<span class="vp-sp"></span>' +
            '<div class="vp-vol">' +
              vpBtn("vp-mute", "كتم الصوت", "Mute", icon("volume", "vp-i-vol") + icon("volume-x", "vp-i-muted")) +
              '<input type="range" class="vp-volr" min="0" max="1" step="0.05" value="1" data-ar-aria-label="مستوى الصوت" data-en-aria-label="Volume" aria-label="' + tr("مستوى الصوت", "Volume") + '">' +
            "</div>" +
            '<div class="vp-qwrap">' +
              vpBtn("vp-qbtn", "الجودة", "Quality", icon("settings") + '<span class="vp-qtag"></span>') +
              '<div class="vp-qmenu" role="menu"></div>' +
            "</div>" +
            vpBtn("vp-fs", "ملء الشاشة", "Full screen", icon("maximize", "vp-i-max") + icon("minimize", "vp-i-min")) +
          "</div>" +
        "</div>" +
        '<div class="vp-hint" aria-hidden="true">' + L("اسحب يميناً أو يساراً للتنقل بين الفيديوهات", "Swipe left or right to move between videos") + "</div>" +
      "</div>" +
      vpBtn("vp-nav vp-prev", "الفيديو السابق", "Previous video", icon("chevron-right")) +
      vpBtn("vp-nav vp-next", "الفيديو التالي", "Next video", icon("chevron-left"));
    document.body.appendChild(d);
    VP.el = d; VP.v = $(".vp-video", d); VP.out = $(".vp-out", d); VP.inn = $(".vp-inn", d);
    var v = VP.v, box = $(".vp-box", d);

    function toggle() { if (v.paused || v.ended) v.play().catch(function () {}); else v.pause(); }
    function poke() {
      d.classList.add("vp-show");
      clearTimeout(VP.hideT);
      VP.hideT = setTimeout(function () { if (!v.paused && !d.querySelector(".vp-qwrap.is-open")) d.classList.remove("vp-show"); }, 2600);
    }
    function sync() {
      var p = !v.paused && !v.ended;
      d.classList.toggle("is-playing", p);
      var b = $(".vp-play", d), a = p ? ["إيقاف مؤقت", "Pause"] : ["تشغيل", "Play"];
      b.setAttribute("data-ar-aria-label", a[0]); b.setAttribute("data-en-aria-label", a[1]); b.setAttribute("aria-label", tr(a[0], a[1]));
      if (!p) d.classList.add("vp-show"); else poke();
    }
    function time() {
      var dur = v.duration || 0;
      $(".vp-cur", d).textContent = vpFmt(v.currentTime);
      $(".vp-dur", d).textContent = vpFmt(dur);
      var r = dur ? v.currentTime / dur : 0;
      if (!VP.seeking) $(".vp-seek", d).value = Math.round(r * 1000);
      $(".vp-fill", d).style.width = (r * 100) + "%";
      try { if (v.buffered.length && dur) $(".vp-buf", d).style.width = (v.buffered.end(v.buffered.length - 1) / dur * 100) + "%"; } catch (e) {}
    }
    function vol() {
      d.classList.toggle("is-muted", v.muted || v.volume === 0);
      $(".vp-volr", d).value = v.muted ? 0 : v.volume;
      var m = $(".vp-mute", d), a = (v.muted || v.volume === 0) ? ["تشغيل الصوت", "Unmute"] : ["كتم الصوت", "Mute"];
      m.setAttribute("data-ar-aria-label", a[0]); m.setAttribute("data-en-aria-label", a[1]); m.setAttribute("aria-label", tr(a[0], a[1]));
    }
    function isFs() { return (document.fullscreenElement || document.webkitFullscreenElement) === box; }
    function fs() {
      if (isFs()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      var req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) {
        var r = req.call(box);
        var lock = function () { try { screen.orientation.lock("portrait").catch(function () {}); } catch (e) {} };
        if (r && r.then) r.then(lock, function () {}); else lock();
      } else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone: native portrait player
    }
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) {
      document.addEventListener(ev, function () { d.classList.toggle("is-fs", isFs()); });
    });

    v.addEventListener("play", sync); v.addEventListener("pause", sync); v.addEventListener("ended", sync);
    v.addEventListener("timeupdate", time); v.addEventListener("loadedmetadata", time); v.addEventListener("progress", time);
    v.addEventListener("volumechange", vol);
    v.addEventListener("waiting", function () { d.classList.add("is-wait"); });
    ["playing", "canplay", "pause"].forEach(function (ev) { v.addEventListener(ev, function () { d.classList.remove("is-wait"); }); });
    // Lists of videos (data-vp-list): side arrows on every screen, swipe left / right on phones
    $(".vp-prev", d).addEventListener("click", function () { vpGo(-1); });
    $(".vp-next", d).addEventListener("click", function () { vpGo(1); });
    v.addEventListener("loadedmetadata", function () { d.classList.toggle("is-wide", v.videoWidth > v.videoHeight); });
    // The video follows the finger sideways; up / down movement does nothing
    var sx = 0, sy = 0, st = 0, swiping = false, drag = false;
    function dragBack() {
      if (!drag) return;
      drag = false;
      var from = VP.side || 1;
      v.style.transition = VP.inn.style.transition = "transform .22s ease-out";
      v.style.transform = "translateX(0)";
      VP.inn.style.transform = "translateX(" + from * 100 + "%)";
      clearTimeout(VP.slideT);
      VP.slideT = setTimeout(vpSlideClear, 240);
    }
    box.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { swiping = false; dragBack(); return; }
      swiping = VP.list.length > 1 && !e.target.closest(".vp-row, .vp-progress, .vp-close");
      if (swiping) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }
    }, { passive: true });
    box.addEventListener("touchmove", function (e) {
      if (!swiping || e.touches.length !== 1) return;
      var dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (!drag) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) { swiping = false; return; }
        vpSlideClear();
        drag = true; VP.side = 0;
      }
      var from = dx > 0 ? -1 : 1;
      if (from !== VP.side) { VP.side = from; vpSlideCover(vpNeighbour(vpStep(from))); }
      v.style.transform = "translateX(" + dx + "px)";
      VP.inn.style.transform = "translateX(" + (dx + from * box.clientWidth) + "px)";
    }, { passive: true });
    box.addEventListener("touchend", function (e) {
      swiping = false;
      if (!drag) return;
      e.preventDefault(); // a swipe is not a tap
      var dx = e.changedTouches[0].clientX - sx, far = Math.abs(dx) > box.clientWidth * .22, flick = Math.abs(dx) > 40 && Date.now() - st < 300;
      if (!far && !flick) { dragBack(); return; }
      drag = false;
      vpGo(vpStep(dx > 0 ? -1 : 1), dx);
    });
    box.addEventListener("touchcancel", function () { swiping = false; dragBack(); }, { passive: true });
    v.addEventListener("click", toggle);
    v.addEventListener("dblclick", fs);
    $(".vp-big", d).addEventListener("click", toggle);
    $(".vp-play", d).addEventListener("click", toggle);
    $(".vp-back", d).addEventListener("click", function () { v.currentTime = Math.max(0, v.currentTime - 10); poke(); });
    $(".vp-fwd", d).addEventListener("click", function () { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); poke(); });
    $(".vp-mute", d).addEventListener("click", function () { if (v.volume === 0) v.volume = 1; v.muted = !v.muted; });
    $(".vp-volr", d).addEventListener("input", function () { v.volume = +this.value; v.muted = +this.value === 0; });
    $(".vp-fs", d).addEventListener("click", fs);
    $(".vp-close", d).addEventListener("click", function () { vpClose(); });
    var seek = $(".vp-seek", d);
    seek.addEventListener("input", function () { VP.seeking = true; if (v.duration) { v.currentTime = seek.value / 1000 * v.duration; time(); } });
    seek.addEventListener("change", function () { VP.seeking = false; });
    var qw = $(".vp-qwrap", d);
    $(".vp-qbtn", d).addEventListener("click", function (e) { e.stopPropagation(); qw.classList.toggle("is-open"); poke(); });
    $(".vp-qmenu", d).addEventListener("click", function (e) {
      var b = e.target.closest("[data-q]"); if (!b) return;
      vpSetQ(b.getAttribute("data-q")); qw.classList.remove("is-open");
    });
    d.addEventListener("click", function (e) {
      if (!e.target.closest(".vp-qwrap")) qw.classList.remove("is-open");
      if (e.target === d) vpClose(); // click on the dim backdrop
    });
    d.addEventListener("pointermove", poke);
    d.addEventListener("touchstart", poke, { passive: true });
    d.addEventListener("keydown", function (e) {
      var k = e.key;
      if (k === "Escape") { if (qw.classList.contains("is-open")) qw.classList.remove("is-open"); else if (!isFs()) vpClose(); return; }
      if (e.target.matches && e.target.matches("input[type=range]") && /Arrow/.test(k)) return;
      if (k === " " || k === "k") { if (e.target.tagName === "BUTTON" && k === " ") return; e.preventDefault(); toggle(); }
      else if (k === "m") v.muted = !v.muted;
      else if (k === "f") fs();
      else if ((k === "ArrowDown" || k === "ArrowUp") && VP.list.length > 1) { e.preventDefault(); vpGo(k === "ArrowDown" ? 1 : -1); }
      else if (k === "ArrowRight") { v.currentTime = Math.min(v.duration || 0, v.currentTime + 5); poke(); }
      else if (k === "ArrowLeft") { v.currentTime = Math.max(0, v.currentTime - 5); poke(); }
      else if (k === "Tab") { // keep focus inside the player
        var f = $$("button:not([tabindex='-1']), input", d).filter(function (x) { return x.offsetParent !== null; });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  function vpSetQ(q) {
    var v = VP.v, t = v.currentTime, play = !v.paused && !v.ended;
    VP.q = q;
    v.src = VP.base + q + ".mp4";
    if (t) v.addEventListener("loadedmetadata", function once() { v.removeEventListener("loadedmetadata", once); v.currentTime = t; }, { once: true });
    if (play) v.play().catch(function () {});
    $(".vp-qtag", VP.el).textContent = q >= 1080 ? "HD" : q + "p";
    $(".vp-qmenu", VP.el).innerHTML = VP.qs.map(function (x) {
      var lab = x >= 1080 ? x + "p HD" : x + "p";
      return '<button type="button" role="menuitemradio" aria-checked="' + (x === q) + '" data-q="' + x + '">' + (x === q ? icon("check") : '<span class="vp-ck"></span>') + "<span dir=\"ltr\">" + lab + "</span></button>";
    }).join("");
    try { localStorage.setItem("hg-vp-q", q); } catch (e) {}
  }
  // Sideways slide between videos. "from" is the side the new video enters from: -1 left, 1 right.
  // Arabic reads right to left, so the next video comes from the left; in English from the right.
  function vpStep(from) { return root.dir === "rtl" ? -from : from; }
  function vpNeighbour(step) {
    var n = VP.list.length, i = VP.list.indexOf(VP.last);
    return n < 2 || i < 0 ? null : VP.list[(i + step + n) % n];
  }
  function vpSlideCover(btn) {
    VP.inn.src = btn && btn.getAttribute("data-vp-poster") || "";
    VP.inn.style.display = "block";
  }
  function vpSlideClear() {
    clearTimeout(VP.slideT);
    [VP.v, VP.inn, VP.out].forEach(function (x) { x.style.transition = x.style.transform = ""; });
    VP.inn.style.display = VP.out.style.display = "none";
  }
  function vpGo(step, dx) {
    var btn = vpNeighbour(step), v = VP.v, out = VP.out, inn = VP.inn;
    if (!btn) return;
    var swiped = typeof dx === "number";
    var slide = (swiped || matchMedia("(max-width: 600px)").matches) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!slide) { vpSlideClear(); vpOpen(btn, true); return; }
    // Keep the last frame of the current video on screen while the new one loads underneath
    var last = v.readyState >= 2 ? v : null, w = last ? v.videoWidth : 9, h = last ? v.videoHeight : 16;
    out.width = w; out.height = h;
    try {
      var c = out.getContext("2d");
      if (last) c.drawImage(v, 0, 0, w, h);
      else { var p = new Image(); p.src = v.poster; if (p.complete && p.naturalWidth) { out.width = p.naturalWidth; out.height = p.naturalHeight; c.drawImage(p, 0, 0); } }
    } catch (e) {}
    vpSlideClear();
    var from = vpStep(step), W = v.parentNode.clientWidth;
    vpSlideCover(btn);
    out.style.display = "block";
    out.style.transform = "translateX(" + (dx || 0) + "px)";
    inn.style.transform = "translateX(" + ((dx || 0) + from * W) + "px)";
    vpOpen(btn, true); // inside the tap / swipe itself, so the phone lets it play with sound
    void out.offsetWidth;
    out.style.transition = inn.style.transition = "transform .3s cubic-bezier(.22, .7, .3, 1)";
    out.style.transform = "translateX(" + -from * W + "px)";
    inn.style.transform = "translateX(0)";
    VP.slideT = setTimeout(vpSlideClear, 330);
  }
  function vpOpen(btn, moving) {
    vpBuild();
    var d = VP.el, v = VP.v, group = btn.closest("[data-vp-list]");
    VP.list = group ? $$(".vp-open", group) : [];
    d.classList.toggle("has-list", VP.list.length > 1);
    d.classList.toggle("has-title", !!btn.getAttribute("data-vp-ar"));
    d.classList.remove("is-wide");
    $(".vp-title", d).innerHTML = L(esc(btn.getAttribute("data-vp-ar") || ""), esc(btn.getAttribute("data-vp-en") || ""));
    if (VP.list.length > 1 && !VP.hinted) {
      VP.hinted = true; d.classList.add("vp-hinting");
      setTimeout(function () { d.classList.remove("vp-hinting"); }, 3200);
    }
    if (moving) btn.scrollIntoView({ block: "nearest", behavior: "instant" });
    VP.last = btn;
    VP.base = btn.getAttribute("data-vp-base");
    VP.qs = (btn.getAttribute("data-vp-q") || "720").split(",");
    v.poster = btn.getAttribute("data-vp-poster") || "";
    var saved = ""; try { saved = localStorage.getItem("hg-vp-q") || ""; } catch (e) {}
    var c = navigator.connection || {}, slow = c.saveData || /2g/.test(c.effectiveType || "");
    var want = VP.qs.indexOf(saved) > -1 ? saved : (slow ? VP.qs[VP.qs.length - 1] : (Math.max(screen.height, screen.width) * (window.devicePixelRatio || 1) >= 1800 ? VP.qs[0] : (VP.qs.indexOf("720") > -1 ? "720" : VP.qs[0])));
    v.removeAttribute("src"); v.load();
    vpSetQ(want);
    v.currentTime = 0;
    if (history.state === null || history.state.hgLayer !== "vplayer") history.pushState({ hgLayer: "vplayer" }, "");
    d.classList.add("is-open", "vp-show");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(function () { d.classList.add("is-in"); });
    v.play().catch(function () {}); // opened by a tap, so sound is allowed
    if (!moving) $(".vp-close", d).focus({ preventScroll: true });
  }
  function vpClose(fromBack) {
    var d = VP.el;
    if (!d || !d.classList.contains("is-open")) return;
    if ((document.fullscreenElement || document.webkitFullscreenElement)) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
    if (fromBack !== true && history.state && history.state.hgLayer === "vplayer") history.back();
    VP.v.pause();
    vpSlideClear();
    d.classList.remove("is-in", "is-open", "is-playing", "vp-show");
    $(".vp-qwrap", d).classList.remove("is-open");
    VP.v.removeAttribute("src"); VP.v.load();
    document.body.style.overflow = "";
    if (VP.last && VP.last.focus) VP.last.focus({ preventScroll: true });
  }
  window.addEventListener("popstate", function () { if (VP.el && VP.el.classList.contains("is-open")) vpClose(true); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".vp-open");
    if (b) { e.preventDefault(); vpOpen(b); }
  });


  /* ------------------------------------------------------------------
     Media protection: no right-click save, drag-out or long-press save
     for photos and videos anywhere on the site
     ------------------------------------------------------------------ */
  var MEDIA_SEL = "img, video, picture, svg image, .media-frame, .g-item, .thumb, .vp-open, .lb-stage, .vp-box";
  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest && e.target.closest(MEDIA_SEL)) e.preventDefault();
  });
  document.addEventListener("dragstart", function (e) {
    if (e.target.closest && e.target.closest("img, video, picture, .media-frame, .g-item, .thumb")) e.preventDefault();
  });
  function protectMedia(root) {
    $$("img", root || document).forEach(function (im) { im.setAttribute("draggable", "false"); });
    $$("video", root || document).forEach(function (v) {
      v.setAttribute("controlslist", "nodownload noremoteplayback noplaybackrate");
      v.setAttribute("disablepictureinpicture", "");
      v.setAttribute("disableremoteplayback", "");
    });
  }
  if (window.MutationObserver) {
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) protectMedia(n.tagName === "IMG" || n.tagName === "VIDEO" ? n.parentNode : n); }); });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  document.addEventListener("DOMContentLoaded", function () { protectMedia(); });
  protectMedia();

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
