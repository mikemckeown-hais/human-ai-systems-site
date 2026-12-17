/* Human-AI Systems: cookieless page engagement (17 Dec 2026, R-002250).
   Counts how a page is used, never who uses it. Each page load gets a random id held in memory only:
   nothing is written to the device (no cookies, no storage), so two visits cannot be linked.
   Sends: the page path, the referring site, utm_source/medium/campaign, seconds of active reading,
   how far down the page was seen, and which links, buttons and forms were used (a path, a host or a
   name, never anything typed). The Worker adds country and a coarse device, browser and system class;
   no IP address and no user agent string are kept. Other page code can report a named event with
   window.hasTrack("name") (for example the video player). Described on /privacy/. */
(function () {
  "use strict";
  var HOST = location.hostname;
  if (!/(^|\.)human-ai-systems\.com$|(^|\.)has-site\.pages\.dev$/.test(HOST)) return;
  if (window.hasTrack || !navigator.sendBeacon || !window.JSON) return;
  var API = (/(^|\.)human-ai-systems\.com$/.test(HOST) ? "https://assistant.human-ai-systems.com" : "https://assistant-dev.human-ai-systems.com") + "/v1/ev";

  function rid() {
    var a = new Uint8Array(10), s = "", i;
    try { crypto.getRandomValues(a); } catch (e) { for (i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); }
    for (i = 0; i < a.length; i++) s += (a[i] < 16 ? "0" : "") + a[i].toString(16);
    return s;
  }
  function send(o) {
    try { navigator.sendBeacon(API, new Blob([JSON.stringify(o)], { type: "text/plain" })); } catch (e) { /* best effort */ }
  }

  var ID = rid(), PATH = location.pathname, q = null;
  try { q = new URLSearchParams(location.search); } catch (e) { q = null; }
  var UTM = q && q.get("utm_source"), MED = q && q.get("utm_medium"), CAMP = q && q.get("utm_campaign");
  var REF = document.referrer || "";
  var WD = navigator.webdriver === true ? 1 : 0;

  // Active reading time: seconds the page is visible with a scroll, click, key press, tap or mouse move
  // in the last 30 seconds. Arriving counts as activity, so someone reading without moving still counts.
  var IDLE = 30000, engaged = 0, lastTick = Date.now(), lastActive = Date.now(), interacted = 0, maxScroll = 0, seq = 0;
  function visible() { return document.visibilityState !== "hidden"; }
  function tick() {
    var now = Date.now();
    if (visible() && now - lastActive < IDLE) engaged += Math.min(now - lastTick, 5000) / 1000;
    lastTick = now;
  }
  function scrolled() {
    var d = document.documentElement, b = document.body;
    var h = Math.max(d.scrollHeight, b ? b.scrollHeight : 0), seen = (window.scrollY || d.scrollTop || 0) + window.innerHeight;
    var pct = h <= window.innerHeight ? 100 : Math.min(100, Math.round(seen / h * 100));
    if (pct > maxScroll) maxScroll = pct;
  }
  function active(e) {
    tick(); lastActive = Date.now();
    if (e && e.type !== "mousemove") interacted = 1;
  }
  function view() {
    tick(); scrolled();
    send({ k: "v", id: ID, p: PATH, r: REF, u: UTM, m: MED, c: CAMP, t: Math.round(engaged * 10) / 10, s: maxScroll, i: interacted, wd: WD });
  }
  function click(kind, target) {
    if (seq >= 200 || !target) return;
    target = String(target).replace(/[^A-Za-z0-9._:\/-]/g, "").slice(0, 120);
    if (target) send({ k: "c", id: ID, p: PATH, n: seq++, kind: kind, tg: target });
  }

  // A link, button or form becomes a kind and a target. data-track="name" on any element names it a call to action.
  var BOOKING = /calendar\.app\.google|calendly\.com|cal\.com/;
  var FILE = /\.(pdf|docx?|xlsx?|pptx?|zip|mp3|mp4)$/i;
  function classify(el) {
    var named = el.closest("[data-track]");
    if (named) return ["cta", named.getAttribute("data-track")];
    var a = el.closest("a[href]");
    if (!a) {
      var btn = el.closest("button, [role=button]");
      return btn && btn.id ? ["event", "button:" + btn.id] : null;
    }
    var href = a.getAttribute("href") || "";
    if (/^mailto:/i.test(href)) return ["mailto", "mailto"];
    if (/^tel:/i.test(href)) return ["tel", "tel"];
    if (/^#/.test(href)) return null;
    var u;
    try { u = new URL(href, location.href); } catch (e) { return null; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (BOOKING.test(u.hostname)) return ["cta", u.hostname];
    if (FILE.test(u.pathname)) return ["download", u.pathname];
    var own = u.hostname === location.hostname || /(^|\.)human-ai-systems\.com$/.test(u.hostname);
    if (!own) return ["outbound", u.hostname.replace(/^www\./, "")];
    if (/^\/start\//.test(u.pathname) || a.classList.contains("btn") || a.classList.contains("cta") || a.classList.contains("nav-cta")) return ["cta", u.pathname];
    if (u.pathname === PATH) return null;
    return ["nav", u.pathname];
  }

  document.addEventListener("click", function (e) {
    active(e);
    var t = e.target && e.target.nodeType === 1 ? e.target : e.target && e.target.parentElement;
    if (!t || !t.closest) return;
    var c = classify(t);
    if (c) click(c[0], c[1]);
  }, true);
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (f && f.nodeType === 1) click("form", f.getAttribute("data-track") || f.id || f.getAttribute("name") || "form");
  }, true);
  ["scroll", "keydown", "touchstart", "mousemove"].forEach(function (type) {
    window.addEventListener(type, function (e) { active(e); if (type === "scroll") scrolled(); }, { passive: true, capture: true });
  });

  // Other page code (the video player, forms) can report a named event: window.hasTrack("video:play:meet-claude").
  window.hasTrack = function (name) { click("event", name); };

  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", function () { if (!visible()) view(); else lastTick = Date.now(); });
  window.addEventListener("pagehide", view);
  // One beacon on arrival so every page load is counted, even one that is closed before it is hidden.
  if (document.readyState === "complete") { scrolled(); view(); } else window.addEventListener("load", function () { scrolled(); view(); });
})();
