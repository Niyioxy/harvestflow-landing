// What real visitors do, for api/track.js: whether they engaged at all, read for
// 30 seconds, scrolled three-quarters down, and which onward links they used
// (register, the app, WhatsApp, email, the video). Nothing is sent until the visitor
// scrolls, taps or presses a key, so crawlers and link checkers are never counted.
// Nothing is stored on the device; the page-load id lives only in memory.
(function () {
  if (navigator.webdriver || /bot|crawl|spider|headless|lighthouse|preview|slurp/i.test(navigator.userAgent)) return;

  var URL_TRACK = "https://www.harvestflows.com/api/track";
  var id = Math.random().toString(36).slice(2, 12);
  var mobile = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  var engaged = false, sent = {};

  function send(e, t) {
    var key = e + (t || "");
    if (sent[key] && e !== "click") return;
    sent[key] = true;
    var body = JSON.stringify({ e: e, t: t, p: location.pathname, s: (window.hfSource || {}).src, d: mobile ? "mobile" : "desktop", i: id });
    // text/plain keeps it a simple request, so the blog's other host needs no preflight
    var blob = new Blob([body], { type: "text/plain" });
    if (!(navigator.sendBeacon && navigator.sendBeacon(URL_TRACK, blob))) {
      try { fetch(URL_TRACK, { method: "POST", body: body, keepalive: true, mode: "no-cors" }); } catch (err) {}
    }
  }

  function engage() {
    if (engaged) return;
    engaged = true;
    send("engaged");
    startReading();
  }
  ["scroll", "pointerdown", "keydown", "touchstart"].forEach(function (ev) {
    addEventListener(ev, engage, { passive: true, once: true });
  });

  // 30 seconds with the page in view
  function startReading() {
    var seen = 0, last = Date.now();
    var tick = setInterval(function () {
      var now = Date.now();
      if (document.visibilityState === "visible") seen += now - last;
      last = now;
      if (seen >= 30000) { send("read"); clearInterval(tick); }
    }, 1000);
  }

  addEventListener("scroll", function () {
    if (!engaged) return;
    var max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY / max >= 0.75) send("scroll");
  }, { passive: true });

  function targetOf(a) {
    var href = a.getAttribute("href") || "", url;
    try { url = new URL(href, location.href); } catch (e) { return null; }
    if (url.hash === "#register") return "register";
    if (url.hostname === "app.harvestflows.com") return "app";
    if (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com") return "whatsapp";
    if (url.protocol === "mailto:") return "email";
    return null;
  }
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest && ev.target.closest("a[href], .yt button");
    if (!el) return;
    engage();
    var t = el.tagName === "BUTTON" ? "video" : targetOf(el);
    if (t) send("click", t);
  }, true);
})();
