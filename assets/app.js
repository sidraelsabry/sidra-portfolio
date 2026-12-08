/* ============================================================
   Sidra — page behaviour
   1. language toggle (EN / العربية)
   2. builds the video grids from assets/config.js
   3. opens YouTube videos and shorts in a lightbox player
   Nothing here needs editing to swap links: edit config.js.
   ============================================================ */

(function () {
  "use strict";

  var cfg = window.SIDRA_CONFIG || {};
  var root = document.documentElement;
  var PLAY = '<span class="play-btn" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M8 5.5v13l11-6.5-11-6.5Z"/></svg></span>';
  var EXT = '<svg class="ext-icon" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3ZM5 5h6v2H7v10h10v-4h2v6H5V5Z"/></svg>';

  function node(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function formatDate(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T12:00:00");
    var lang = root.getAttribute("data-lang") === "ar" ? "ar-EG" : "en-GB";
    try {
      return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(d);
    } catch (e) {
      return iso;
    }
  }

  function thumbImg(src, alt) {
    var img = document.createElement("img");
    img.className = "thumb-img";
    img.src = src;
    img.alt = alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", function () {
      img.classList.add("is-missing");
    });
    return img;
  }

  /* ---------- language ---------- */
  var toggle = document.getElementById("lang-toggle");

  function setLang(lang) {
    var isAr = lang === "ar";
    root.setAttribute("data-lang", isAr ? "ar" : "en");
    root.setAttribute("lang", isAr ? "ar" : "en");
    root.setAttribute("dir", isAr ? "rtl" : "ltr");
    if (toggle) {
      toggle.textContent = isAr ? "EN" : "ع";
      toggle.setAttribute("aria-label", isAr ? "Switch to English" : "التبديل إلى العربية");
    }
    try { localStorage.setItem("sidra-lang", isAr ? "ar" : "en"); } catch (e) {}
    paintDates();
  }

  var saved = null;
  try { saved = localStorage.getItem("sidra-lang"); } catch (e) {}
  setLang(saved === "ar" ? "ar" : "en");

  if (toggle) {
    toggle.addEventListener("click", function () {
      setLang(root.getAttribute("data-lang") === "ar" ? "en" : "ar");
    });
  }

  /* ---------- links ---------- */
  var links = { youtube: cfg.youtubeChannel || "", facebook: cfg.facebookPage || "" };
  Array.prototype.forEach.call(document.querySelectorAll("[data-link]"), function (a) {
    var href = links[a.getAttribute("data-link")];
    if (href) {
      a.setAttribute("href", href);
      a.setAttribute("target", "_blank");
      a.hidden = false;
    } else {
      a.hidden = true;
    }
  });

  var mailBtn = document.getElementById("contact-email");
  if (mailBtn && cfg.contactEmail) {
    mailBtn.setAttribute("href", "mailto:" + cfg.contactEmail);
    mailBtn.hidden = false;
  }

  /* ---------- counts ---------- */
  var sv = document.getElementById("stat-videos");
  var ss = document.getElementById("stat-shorts");
  if (sv) sv.textContent = String((cfg.videos || []).length);
  if (ss) ss.textContent = String((cfg.shorts || []).length);

  /* ---------- lightbox ---------- */
  var lb = document.getElementById("lightbox");
  var lbFrame = document.getElementById("lightbox-frame");
  var lbClose = document.getElementById("lightbox-close");
  var lastFocus = null;

  function openVideo(id, kind) {
    if (!lb || !lbFrame) return;
    lastFocus = document.activeElement;
    lbFrame.innerHTML = "";
    lbFrame.className = "lightbox-frame" + (kind === "short" ? " is-short" : "");
    var frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    frame.title = "Video player";
    frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    lbFrame.appendChild(frame);
    lb.hidden = false;
    document.body.classList.add("lb-open");
    if (lbClose) lbClose.focus();
  }

  function closeVideo() {
    if (!lb || lb.hidden) return;
    lbFrame.innerHTML = "";
    lb.hidden = true;
    document.body.classList.remove("lb-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  if (lb) {
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.getAttribute("data-close")) closeVideo();
    });
  }
  if (lbClose) lbClose.addEventListener("click", closeVideo);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeVideo();
  });

  /* ---------- youtube videos ---------- */
  var grid = document.getElementById("youtube-grid");
  if (grid) {
    (cfg.videos || []).forEach(function (v) {
      var card = node("article", "vcard");

      var btn = node("button", "vthumb");
      btn.type = "button";
      btn.setAttribute("data-id", v.id);
      btn.setAttribute("data-kind", "video");
      btn.setAttribute("aria-label", "Play: " + v.title);
      btn.appendChild(thumbImg(v.thumb, ""));
      btn.insertAdjacentHTML("beforeend", PLAY);
      btn.appendChild(node("span", "thumb-tag", "YouTube"));
      if (v.duration) btn.appendChild(node("span", "thumb-dur", v.duration));
      btn.addEventListener("click", function () { openVideo(v.id, "video"); });

      var body = node("div", "vbody");
      body.appendChild(node("h3", "vtitle", v.title));
      var meta = node("p", "vmeta");
      meta.setAttribute("data-date", v.date || "");
      meta.textContent = formatDate(v.date);
      body.appendChild(meta);

      card.appendChild(btn);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  /* ---------- shorts ---------- */
  var strip = document.getElementById("shorts-strip");
  if (strip) {
    (cfg.shorts || []).forEach(function (s) {
      var card = node("article", "scard");
      var btn = node("button", "sthumb");
      btn.type = "button";
      btn.setAttribute("data-id", s.id);
      btn.setAttribute("data-kind", "short");
      btn.setAttribute("aria-label", "Play short: " + s.title);
      btn.appendChild(thumbImg(s.thumb, ""));
      btn.insertAdjacentHTML("beforeend", '<span class="play-btn play-btn-sm" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M8 5.5v13l11-6.5-11-6.5Z"/></svg></span>');
      btn.addEventListener("click", function () { openVideo(s.id, "short"); });
      card.appendChild(btn);
      card.appendChild(node("h3", "stitle", s.title));
      strip.appendChild(card);
    });
  }

  /* ---------- facebook ---------- */
  var fbGrid = document.getElementById("facebook-grid");
  var fbPlaceholder = document.getElementById("fb-placeholder");
  var fbItems = cfg.facebookVideos || [];
  if (fbGrid && fbItems.length) {
    fbItems.forEach(function (v) {
      var card = node("article", "fcard");
      var a = node("a", "fthumb");
      a.href = v.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Watch on Facebook: " + v.title);
      a.appendChild(thumbImg(v.thumb, ""));
      a.insertAdjacentHTML("beforeend", '<span class="fb-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12Z"/></svg></span>');
      card.appendChild(a);

      var body = node("div", "fbody");
      var h = node("h3", "ftitle");
      h.appendChild(document.createTextNode(v.title + " "));
      h.insertAdjacentHTML("beforeend", EXT);
      body.appendChild(h);
      var meta = node("p", "vmeta");
      meta.setAttribute("data-date", v.date || "");
      meta.textContent = formatDate(v.date);
      body.appendChild(meta);
      card.appendChild(body);
      fbGrid.appendChild(card);
    });
    fbGrid.hidden = false;
    if (fbPlaceholder) fbPlaceholder.hidden = true;
  }

  function paintDates() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-date]"), function (el) {
      el.textContent = formatDate(el.getAttribute("data-date"));
    });
  }
  paintDates();

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
