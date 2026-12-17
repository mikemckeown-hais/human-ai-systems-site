/* Human-AI Systems: cookieless play counting for every video on the site outside the training library player
   (which counts its own plays in assets/learn/learn.js). Added 18 Dec 2026.
   - Self-hosted <video> elements: counted directly.
   - YouTube players the pages create with YT.Player (the thumbnail-and-play films): counted through YouTube's own
     player events. This script wraps YT.Player as the YouTube API arrives, so page scripts need no change.
   - Plain YouTube embeds (<iframe src=".../embed/ID?enablejsapi=1">): attached through the same API.
   Each play gets a random id held in memory only. Beacons go to the website assistant's Worker (/v1/vv) with
   running totals: seconds played, real time, furthest point, speed. Nothing is stored on the device. */
(function () {
  'use strict';
  var HOST = location.hostname;
  if (!/(^|\.)human-ai-systems\.com$|(^|\.)has-site\.pages\.dev$/.test(HOST) || !navigator.sendBeacon) return;
  var API = /(^|\.)human-ai-systems\.com$/.test(HOST) ? 'https://assistant.human-ai-systems.com' : 'https://assistant-dev.human-ai-systems.com';
  var YT_ID = /^[A-Za-z0-9_-]{11}$/;

  function qs(name) {
    var m = location.search.match(new RegExp('[?&]' + name + '=([^&#]*)'));
    try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
  }
  function beacon(o) {
    o.p = location.pathname; o.r = document.referrer || ''; o.u = qs('utm_source'); o.c = qs('utm_campaign');
    try { navigator.sendBeacon(API + '/v1/vv', new Blob([JSON.stringify(o)], { type: 'text/plain' })); } catch (e) {}
  }
  function newId() {
    var a = [], c = window.crypto;
    if (c && c.getRandomValues) { var u = new Uint8Array(8); c.getRandomValues(u); a = Array.prototype.slice.call(u); }
    else { for (var i = 0; i < 8; i++) a.push(Math.floor(Math.random() * 256)); }
    return a.map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  var r1 = function (n) { return Math.round((+n || 0) * 10) / 10; };

  /* One counter per video element or YouTube player. src() returns its current position, length, speed and
     whether captions are on; the counter adds up time actually played and ignores jumps (seeks). */
  var counters = [];
  function Counter(slug, src) {
    this.slug = slug; this.src = src; this.play = null; this.last = null; this.sent = '';
  }
  Counter.prototype.start = function () {
    if (!this.play) {
      var st = this.src();
      this.play = { id: newId(), w: 0, wl: 0, f: st.t || 0, cc: 0, e: 0 };
      this.send();
    }
    this.last = this.src().t;
  };
  Counter.prototype.tick = function (playing) {
    if (!this.play) return;
    var st = this.src(), rate = st.rate || 1;
    if (playing && this.last !== null) {
      var dt = st.t - this.last;
      if (dt > 0 && dt < 2.5 * Math.max(1, rate)) { this.play.w += dt; this.play.wl += dt / rate; if (st.t > this.play.f) this.play.f = st.t; }
    }
    if (st.cc) this.play.cc = 1;
    this.last = st.t;
  };
  Counter.prototype.send = function () {
    if (!this.play) return;
    var st = this.src();
    var o = { k: 'play', id: this.play.id, v: this.slug, x: 'page', via: 'click', d: r1(st.d), w: r1(this.play.w), wl: r1(this.play.wl),
      f: r1(this.play.f), s: st.rate || 1, cc: this.play.cc, e: this.play.e };
    var key = JSON.stringify(o);
    if (key === this.sent) return;
    this.sent = key;
    beacon(o);
  };
  Counter.prototype.end = function () { if (!this.play) return; this.play.e = 1; this.send(); this.play = null; this.last = null; this.sent = ''; };
  function flushAll() { counters.forEach(function (c) { c.send(); }); }
  window.addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushAll(); });
  setInterval(flushAll, 15000);

  /* ── Self-hosted videos (not the training library player, which counts its own) ── */
  function mediaSlug(v) {
    var s = v.currentSrc || v.getAttribute('src') || '';
    if (!s) { var so = v.querySelector('source[src]'); s = so ? so.getAttribute('src') : ''; }
    var m = s.match(/\/videos\/([a-z0-9-]+)\//);
    return m ? m[1] : '';
  }
  function watchVideo(v) {
    if (v.__hasCount || (v.closest && v.closest('[data-lv]'))) return;
    v.__hasCount = true;
    var c = null;
    var src = function () {
      var cc = false, t = v.textTracks;
      if (t) for (var i = 0; i < t.length; i++) if (t[i].mode === 'showing') cc = true;
      return { t: v.currentTime || 0, d: isFinite(v.duration) ? v.duration : 0, rate: v.playbackRate || 1, cc: cc };
    };
    v.addEventListener('play', function () {
      if (!c) { var slug = mediaSlug(v); if (!slug) return; c = new Counter(slug, src); counters.push(c); }
      c.start();
    });
    v.addEventListener('timeupdate', function () { if (c) c.tick(!v.paused && !v.seeking); });
    v.addEventListener('seeking', function () { if (c) c.last = null; });
    v.addEventListener('seeked', function () { if (c) c.last = v.currentTime; });
    v.addEventListener('pause', function () { if (c && !v.ended) c.send(); });
    v.addEventListener('ended', function () { if (c) c.end(); });
  }

  /* ── YouTube ── */
  function ytCounter(player, id) {
    var c = null, timer = null;
    var src = function () {
      var o = { t: 0, d: 0, rate: 1, cc: false };
      try { o.t = player.getCurrentTime() || 0; o.d = player.getDuration() || 0; o.rate = player.getPlaybackRate() || 1; } catch (e) {}
      return o;
    };
    return function (state) {
      if (!YT_ID.test(id || '')) {
        try { id = player.getVideoData().video_id; } catch (e) {}
        if (!YT_ID.test(id || '')) return;
      }
      if (state === 1) { // playing
        if (!c) { c = new Counter('yt-' + id, src); counters.push(c); }
        c.start();
        if (!timer) timer = setInterval(function () { c.tick(true); }, 1000);
      } else {
        if (timer) { clearInterval(timer); timer = null; }
        if (!c) return;
        c.tick(false);
        if (state === 0) c.end(); else if (state === 2) c.send(); // ended, paused
        if (state === 3) c.last = null; // buffering, often after a seek
      }
    };
  }
  function idFrom(x) {
    if (typeof x === 'string') { var m = x.match(/\/embed\/([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; }
    return '';
  }
  var wrapped = false;
  function wrapPlayer() {
    var Y = window.YT;
    if (wrapped || !Y || typeof Y.Player !== 'function') return;
    wrapped = true;
    var Orig = Y.Player;
    var Wrap = function (el, opts) {
      opts = opts || {};
      var ev = opts.events = opts.events || {}, prev = ev.onStateChange, id = opts.videoId || '', fn = null, self = null;
      if (!id && el && el.tagName === 'IFRAME') id = idFrom(el.src);
      ev.onStateChange = function (e) {
        try { if (!fn) fn = ytCounter(e.target, id); fn(e.data); } catch (x) {}
        if (prev) return prev.apply(this, arguments);
      };
      /* An embed that started playing before we attached (autoplay on click) sends no "playing" change: catch it here */
      var prevReady = ev.onReady;
      ev.onReady = function (e) {
        var r = prevReady ? prevReady.apply(this, arguments) : undefined;
        try { if (e.target.getPlayerState() === 1) { if (!fn) fn = ytCounter(e.target, id); fn(1); } } catch (x) {}
        return r;
      };
      self = new Orig(el, opts);
      try { var fr = self.getIframe && self.getIframe(); if (fr) fr.__hasCount = true; } catch (x) {}
      return self;
    };
    Wrap.prototype = Orig.prototype;
    for (var k in Orig) if (Object.prototype.hasOwnProperty.call(Orig, k)) Wrap[k] = Orig[k];
    Y.Player = Wrap;
  }
  /* Page scripts set window.onYouTubeIframeAPIReady before loading the API; keep whatever they set, and wrap
     YT.Player just before it runs. */
  (function hookReady() {
    var current = window.onYouTubeIframeAPIReady;
    try {
      Object.defineProperty(window, 'onYouTubeIframeAPIReady', {
        configurable: true,
        get: function () { var f = current; return function () { wrapPlayer(); if (f) return f.apply(this, arguments); }; },
        set: function (f) { current = f; }
      });
    } catch (e) {}
    if (window.YT && window.YT.Player) wrapPlayer();
  })();
  /* Plain embeds: <iframe src="https://www.youtube.com/embed/ID?enablejsapi=1">. Load the API only if the page has one. */
  function attachIframes() {
    var frames = Array.prototype.filter.call(document.querySelectorAll('iframe[src*="youtube"]'), function (f) {
      return !f.__hasCount && /enablejsapi=1/.test(f.src) && idFrom(f.src);
    });
    if (!frames.length) return;
    var go = function () { wrapPlayer(); frames.forEach(function (f) { f.__hasCount = true; try { new window.YT.Player(f, {}); } catch (e) {} }); };
    if (window.YT && window.YT.Player) return go();
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); go(); };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      var t = document.createElement('script'); t.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(t);
    }
  }

  function scan() {
    Array.prototype.forEach.call(document.querySelectorAll('video'), watchVideo);
    attachIframes();
  }
  scan();
  if (window.MutationObserver) new MutationObserver(function (m) {
    for (var i = 0; i < m.length; i++) for (var j = 0; j < m[i].addedNodes.length; j++) {
      var n = m[i].addedNodes[j];
      if (n.nodeType === 1 && (n.tagName === 'VIDEO' || n.tagName === 'IFRAME' || (n.querySelector && n.querySelector('video, iframe')))) { scan(); return; }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
