/* Human-AI Systems training library: menu and video player.
   The pages work without this file: the menu links are in the footer too, and each video is a plain
   <video controls> that the browser plays itself. This script adds the poster with its play button,
   playback speed, chapters, adaptive streaming where the browser needs help, and "up next".
   Nothing is stored on the visitor's device (SITE_RULES: no localStorage). Speed and autoplay carry
   from one module to the next in the link itself.
   Plays are counted without cookies (17 Dec 2026): each play gets a random id held in memory only, and
   beacons to the website assistant's Worker (/v1/vv) carry running totals: seconds played, furthest point,
   speed, captions, how the play started. The Worker adds country and phone or computer; no IP is kept. */
(function () {
  'use strict';

  var HLS_JS = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.17/hls.min.js';
  var HLS_SRI = 'sha384-9v3HcdYrO3D+OPDTjZ40RXocgE4GtXVCd3/mCS62JsM93JXgI1afJVuwjFvsu6ni';
  var COUNTDOWN = 8;

  /* ── Counting (cookieless). Only on the site's own addresses; the Worker refuses other origins too. ── */
  var HOST = location.hostname;
  var COUNTABLE = /(^|\.)human-ai-systems\.com$|(^|\.)has-site\.pages\.dev$/.test(HOST);
  var COUNT_API = /(^|\.)human-ai-systems\.com$/.test(HOST) ? 'https://assistant.human-ai-systems.com' : 'https://assistant-dev.human-ai-systems.com';
  function qs(name) {
    var m = location.search.match(new RegExp('[?&]' + name + '=([^&#]*)'));
    try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
  }
  function beacon(o) {
    if (!COUNTABLE || !navigator.sendBeacon) return;
    o.p = location.pathname; o.r = document.referrer || ''; o.u = qs('utm_source'); o.c = qs('utm_campaign');
    try { navigator.sendBeacon(COUNT_API + '/v1/vv', new Blob([JSON.stringify(o)], { type: 'text/plain' })); } catch (e) {}
  }
  function newId() {
    var a = [], c = window.crypto;
    if (c && c.getRandomValues) { var u = new Uint8Array(8); c.getRandomValues(u); a = Array.prototype.slice.call(u); }
    else { for (var i = 0; i < 8; i++) a.push(Math.floor(Math.random() * 256)); }
    return a.map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  /* Players with a play in progress, so leaving the page sends their last totals */
  var flushers = [];
  function flushAll() { flushers.slice().forEach(function (f) { f(); }); }
  window.addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushAll(); });

  /* ── Mobile menu (same behaviour as the rest of the site) ── */
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    var closeMenu = function () {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('menu-open');
    };
    toggle.addEventListener('click', function () {
      if (toggle.getAttribute('aria-expanded') === 'true') { closeMenu(); return; }
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      document.body.classList.add('menu-open');
    });
    Array.prototype.forEach.call(menu.querySelectorAll('a'), function (a) { a.addEventListener('click', closeMenu); });
  }

  /* ── Player ── initPlayer runs once for a watch page, and again for each video opened in the pop-up */
  function initPlayer(box, scope, autostart) {
  var video = box.querySelector('video');
  if (!video) return null;

  var bar = scope.querySelector('[data-lv-bar]');
  var endCard = box.querySelector('[data-lv-end]');
  var posterSrc = box.querySelector('template[data-lv-poster]');
  var chapterList = scope.querySelector('[data-lv-chapters]');
  var nextUrl = box.getAttribute('data-next-url') || '';
  var nextTitle = box.getAttribute('data-next-title') || '';
  var nextLabel = box.getAttribute('data-next-label') || 'Up next';
  var homeUrl = box.getAttribute('data-home-url') || '';
  var homeLabel = box.getAttribute('data-home-label') || 'Back';
  var doneTitle = box.getAttribute('data-done-title') || 'That was the last one';
  var title = box.getAttribute('data-title') || 'Video';

  var opts = scope === document ? readHash() : { play: false, speed: 1, auto: true };
  var started = false, attached = false, hlsObj = null, timer = null, poster = null;

  /* Counting state for this player. A new play starts with each press of play after the end or a close. */
  var slug = ((video.getAttribute('data-mp4') || video.getAttribute('data-hls') || '').match(/\/videos\/([a-z0-9-]+)\//) || [])[1] || '';
  var ctx = scope === document ? 'watch' : 'popup';
  var nextVia = autostart ? 'popup' : (opts.play ? 'upnext' : 'click');
  var play = null, lastT = null, beat = null, sent = '';
  var r1 = function (n) { return Math.round(n * 10) / 10; };
  function captionsOn() {
    var t = video.textTracks;
    if (!t) return false;
    for (var i = 0; i < t.length; i++) if (t[i].mode === 'showing') return true;
    return false;
  }
  function sendPlay() {
    if (!play || !slug) return;
    if (captionsOn()) play.cc = 1;
    var o = { k: 'play', id: play.id, v: slug, x: ctx, via: play.via,
      d: isFinite(video.duration) ? r1(video.duration) : 0, w: r1(play.w), wl: r1(play.wl), f: r1(play.f),
      s: video.playbackRate || 1, cc: play.cc, e: play.e };
    var key = JSON.stringify(o);
    if (key === sent) return;
    sent = key;
    beacon(o);
  }
  function endPlay() {
    sendPlay();
    if (beat) { clearInterval(beat); beat = null; }
    var i = flushers.indexOf(sendPlay);
    if (i >= 0) flushers.splice(i, 1);
    play = null; lastT = null; sent = '';
  }
  video.addEventListener('play', function () {
    if (!play) {
      play = { id: newId(), via: nextVia, w: 0, wl: 0, f: video.currentTime || 0, cc: 0, e: 0 };
      nextVia = 'click';
      flushers.push(sendPlay);
      sendPlay();
    }
    lastT = video.currentTime;
    if (!beat) beat = setInterval(function () { if (!video.paused) sendPlay(); }, 15000);
  });
  video.addEventListener('timeupdate', function () {
    if (!play) return;
    var t = video.currentTime, rate = video.playbackRate || 1;
    if (lastT !== null && !video.paused && !video.seeking) {
      var dt = t - lastT;
      /* Normal playback moves a fraction of a second between updates; a bigger jump is a seek */
      if (dt > 0 && dt < 1.5 * Math.max(1, rate)) { play.w += dt; play.wl += dt / rate; if (t > play.f) play.f = t; }
    }
    lastT = t;
  });
  video.addEventListener('seeking', function () { lastT = null; });
  video.addEventListener('seeked', function () { lastT = video.currentTime; });
  video.addEventListener('pause', function () { if (play && !video.ended) sendPlay(); });
  video.addEventListener('ended', function () { if (play) { play.e = 1; endPlay(); } });

  /* Gap jump. Some streams leave a split second between two segments, and a browser playing the stream
     itself can stall there for good (seen 17 Dec 2026, a few seconds before the end). If playback has
     not moved for two seconds and buffered video starts just ahead, step over the gap. */
  var gapTimer = null, gapAt = -1, gapStill = 0;
  video.addEventListener('playing', function () {
    if (gapTimer) return;
    gapTimer = setInterval(function () {
      if (video.paused || video.ended || video.seeking) { gapStill = 0; gapAt = -1; return; }
      var t = video.currentTime;
      if (t !== gapAt) { gapAt = t; gapStill = 0; return; }
      if (++gapStill < 2) return;
      gapStill = 0;
      var b = video.buffered;
      for (var i = 0; i < b.length; i++) {
        var s = b.start(i);
        if (s > t && s - t < 1) { lastT = s; video.currentTime = s + 0.01; break; }
      }
    }, 1000);
  });
  if (video.textTracks && video.textTracks.addEventListener) video.textTracks.addEventListener('change', function () { if (play && captionsOn()) play.cc = 1; });

  function readHash() {
    var o = { play: false, speed: 1, auto: true };
    location.hash.replace(/^#/, '').split('&').forEach(function (part) {
      var kv = part.split('=');
      if (kv[0] === 'play') o.play = true;
      if (kv[0] === 'speed') { var s = parseFloat(kv[1]); if (s >= 0.5 && s <= 2) o.speed = s; }
      if (kv[0] === 'auto') o.auto = kv[1] !== '0';
    });
    return o;
  }
  function carry(url) {
    var bits = ['play'];
    if (video.playbackRate !== 1) bits.push('speed=' + video.playbackRate);
    if (autoBox && !autoBox.checked) bits.push('auto=0');
    return url + '#' + bits.join('&');
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* Poster with a play button. The browser's own controls show once playback starts. */
  function showPoster() {
    if (!posterSrc || poster) return;
    poster = el('button', 'lv-poster');
    poster.type = 'button';
    poster.setAttribute('aria-label', 'Play: ' + title);
    poster.appendChild(posterSrc.content.cloneNode(true));
    poster.appendChild(el('span', 'playdot'));
    poster.addEventListener('click', function () { start(); });
    video.removeAttribute('controls');
    box.appendChild(poster);
  }
  function hidePoster() {
    if (poster) { poster.remove(); poster = null; }
    video.setAttribute('controls', '');
  }

  /* Adaptive streaming. Safari and phones play the stream themselves; other browsers get hls.js,
     loaded only when someone presses play, and fall back to the MP4 if it cannot run. */
  function attach(done) {
    if (attached) return done();
    attached = true;
    var hls = video.getAttribute('data-hls');
    if (!hls || video.canPlayType('application/vnd.apple.mpegurl')) return done();
    var s = document.createElement('script');
    s.src = HLS_JS;
    s.integrity = HLS_SRI;
    s.crossOrigin = 'anonymous';
    s.onload = function () {
      if (!window.Hls || !window.Hls.isSupported()) return done();
      hlsObj = new window.Hls({ capLevelToPlayerSize: true });
      var ready = false;
      hlsObj.on(window.Hls.Events.MANIFEST_PARSED, function () { if (!ready) { ready = true; done(); } });
      hlsObj.on(window.Hls.Events.ERROR, function (ev, data) {
        if (!data || !data.fatal) return;
        var at = video.currentTime || 0;
        try { hlsObj.destroy(); } catch (e) {}
        hlsObj = null;
        var mp4 = video.getAttribute('data-mp4');
        if (mp4) { video.src = mp4; video.currentTime = at; }
        if (!ready) { ready = true; done(); } else { tryPlay(); }
      });
      hlsObj.loadSource(hls);
      hlsObj.attachMedia(video);
    };
    s.onerror = function () { done(); };
    document.head.appendChild(s);
  }

  function tryPlay() {
    var p = video.play();
    if (p && p.catch) p.catch(function () { if (video.currentTime === 0 && video.paused) { started = false; showPoster(); } });
  }
  function start(seekTo) {
    hideEnd();
    hidePoster();
    started = true;
    attach(function () {
      video.playbackRate = opts.speed;
      if (typeof seekTo === 'number') {
        if (video.readyState >= 1) video.currentTime = seekTo;
        else video.addEventListener('loadedmetadata', function once() { video.removeEventListener('loadedmetadata', once); video.currentTime = seekTo; });
      }
      tryPlay();
    });
  }

  /* Speed and autoplay bar */
  var autoBox = null;
  if (bar) {
    bar.hidden = false;
    var speedButtons = bar.querySelectorAll('[data-speed]');
    var markSpeed = function () {
      Array.prototype.forEach.call(speedButtons, function (b) {
        b.setAttribute('aria-pressed', String(parseFloat(b.getAttribute('data-speed')) === video.playbackRate));
      });
    };
    Array.prototype.forEach.call(speedButtons, function (b) {
      b.addEventListener('click', function () {
        opts.speed = parseFloat(b.getAttribute('data-speed'));
        video.playbackRate = opts.speed;
        markSpeed();
      });
    });
    video.addEventListener('ratechange', function () { opts.speed = video.playbackRate; markSpeed(); });
    video.playbackRate = opts.speed;
    markSpeed();
    autoBox = bar.querySelector('[data-lv-auto]');
    if (autoBox) autoBox.checked = opts.auto;
  }

  /* Chapters: jump to a point, and show which one is playing */
  if (chapterList) {
    var rows = chapterList.querySelectorAll('li[data-t]');
    Array.prototype.forEach.call(rows, function (li) {
      var b = li.querySelector('button');
      if (b) b.addEventListener('click', function () {
        var t = parseFloat(li.getAttribute('data-t')) || 0;
        if (!started) { nextVia = 'chapter'; start(t); } else { video.currentTime = t; tryPlay(); }
        box.scrollIntoView({ block: 'nearest' });
      });
    });
    video.addEventListener('timeupdate', function () {
      var now = video.currentTime, on = null;
      Array.prototype.forEach.call(rows, function (li) { if (parseFloat(li.getAttribute('data-t')) <= now + 0.25) on = li; });
      Array.prototype.forEach.call(rows, function (li) { li.classList.toggle('on', li === on); });
    });
  }

  /* End of the video: up next, or the close of the course */
  function hideEnd() {
    if (timer) { clearInterval(timer); timer = null; }
    if (endCard) { endCard.hidden = true; endCard.textContent = ''; }
  }
  function leaveFullscreen() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen();
    } catch (e) {}
  }
  function showEnd() {
    if (!endCard) return;
    leaveFullscreen();
    endCard.textContent = '';
    var wrap = el('div');
    var actions = el('div', 'e-actions');
    var again = el('button', 'btn btn-ghost', 'Watch again');
    again.type = 'button';
    again.addEventListener('click', function () { video.currentTime = 0; start(); });

    if (nextUrl) {
      var auto = !autoBox || autoBox.checked;
      wrap.appendChild(el('div', 'e-eyebrow', 'Up next · ' + nextLabel));
      wrap.appendChild(el('div', 'e-title', nextTitle));
      var sub = el('div', 'e-sub', '');
      sub.setAttribute('aria-live', 'polite');
      wrap.appendChild(sub);
      var go = el('a', 'btn btn-light', 'Play now');
      go.href = carry(nextUrl);
      actions.appendChild(go);
      if (auto) {
        var left = COUNTDOWN;
        var stop = el('button', 'btn btn-ghost', 'Cancel');
        stop.type = 'button';
        var tick = function () { sub.textContent = 'Starts in ' + left + ' second' + (left === 1 ? '' : 's'); };
        tick();
        timer = setInterval(function () {
          left -= 1;
          if (left <= 0) { clearInterval(timer); timer = null; location.href = carry(nextUrl); return; }
          tick();
        }, 1000);
        stop.addEventListener('click', function () {
          if (timer) { clearInterval(timer); timer = null; }
          sub.textContent = '';
          stop.replaceWith(again);
        });
        actions.appendChild(stop);
      } else {
        actions.appendChild(again);
      }
    } else {
      wrap.appendChild(el('div', 'e-eyebrow', 'Finished'));
      wrap.appendChild(el('div', 'e-title', doneTitle));
      wrap.appendChild(el('div', 'e-sub', ''));
      if (homeUrl) { var home = el('a', 'btn btn-light', homeLabel); home.href = homeUrl; actions.appendChild(home); }
      actions.appendChild(again);
    }
    wrap.appendChild(actions);
    endCard.appendChild(wrap);
    endCard.hidden = false;
  }
  video.addEventListener('ended', showEnd);
  video.addEventListener('play', hideEnd);

  /* Space and K play or pause when the page, not a control, has focus */
  if (scope === document) document.addEventListener('keydown', function (e) {
    if (e.target !== document.body || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      if (!started) start(); else if (video.paused) tryPlay(); else video.pause();
    }
  });

  showPoster();
  if (opts.play || autostart) start();
  return {
    video: video,
    stop: function () {
      if (play) endPlay();
      if (gapTimer) { clearInterval(gapTimer); gapTimer = null; }
      hideEnd();
      try { video.pause(); } catch (e) {}
      if (hlsObj) { try { hlsObj.destroy(); } catch (e) {} hlsObj = null; }
    }
  };
  }

  var pageBox = document.querySelector('[data-lv]');
  if (pageBox) initPlayer(pageBox, document, false);

  /* ── Pop-up on a course page: a module's video and its slides, switched by tabs.
     Without JavaScript (or <dialog>) the buttons are plain links to the watch and slides pages. ── */
  (function () {
    var dlg = document.querySelector('dialog[data-lm]');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var body = dlg.querySelector('[data-lm-body]');
    var tEye = dlg.querySelector('[data-lm-eyebrow]');
    var tTitle = dlg.querySelector('[data-lm-title]');
    var tabs = dlg.querySelectorAll('[data-lm-tab]');
    var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
    var current = null, player = null, opener = null;

    function tpl(slug) {
      if (!/^[a-z0-9-]+$/.test(slug)) return null;
      return document.querySelector('template[data-lm-item="' + slug + '"]');
    }
    function setHash(h) {
      try { history.replaceState(null, '', h ? '#' + h : location.pathname + location.search); } catch (e) {}
    }
    function stopPlayer() { if (player) { player.stop(); player = null; } }

    /* Slides: one at a time, with Previous and Next, the arrow keys, and a swipe on touch screens */
    var deck = null;
    function buildDeck() {
      var list = body.querySelector('[data-lm-pane="slides"] .slide-list');
      if (!list) return null;
      var items = list.querySelectorAll('li');
      if (!items.length) return null;
      list.classList.add('is-show');
      var bar = document.createElement('div');
      bar.className = 'deck-bar';
      var prev = document.createElement('button');
      prev.type = 'button'; prev.className = 'deck-btn'; prev.setAttribute('aria-label', 'Previous slide');
      prev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg><span>Previous</span>';
      var next = document.createElement('button');
      next.type = 'button'; next.className = 'deck-btn'; next.setAttribute('aria-label', 'Next slide');
      next.innerHTML = '<span>Next</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
      var where = document.createElement('div');
      where.className = 'deck-where'; where.setAttribute('aria-live', 'polite');
      bar.appendChild(prev); bar.appendChild(where); bar.appendChild(next);
      list.parentNode.insertBefore(bar, list.nextSibling);
      var d = { list: list, items: items, at: 0, prev: prev, next: next, where: where };
      prev.addEventListener('click', function () { go(d.at - 1); });
      next.addEventListener('click', function () { go(d.at + 1); });
      /* Click the right or left half of the slide to move on or back */
      list.addEventListener('click', function (e) {
        var r = list.getBoundingClientRect();
        go(d.at + (e.clientX - r.left > r.width / 2 ? 1 : -1));
      });
      var x0 = null;
      list.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      list.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) go(d.at + (dx < 0 ? 1 : -1));
      });
      return d;
    }
    function go(n) {
      if (!deck) return;
      var last = deck.items.length - 1;
      n = Math.max(0, Math.min(last, n));
      deck.at = n;
      each(deck.items, function (li, i) {
        li.hidden = i !== n;
        /* Load this slide and the next now, so moving on never waits */
        if (i === n || i === n + 1) { var img = li.querySelector('img'); if (img) img.loading = 'eager'; }
      });
      deck.prev.disabled = n === 0;
      deck.next.disabled = n === last;
      var img = deck.items[n].querySelector('img');
      var title = img ? (img.getAttribute('alt') || '').replace(/^Slide \d+: /, '') : '';
      deck.where.innerHTML = '';
      var c = document.createElement('strong'); c.textContent = (n + 1) + ' / ' + deck.items.length;
      var s = document.createElement('span'); s.textContent = title;
      deck.where.appendChild(c); deck.where.appendChild(s);
      if (current && current.view === 'slides') setHash(current.slug + '/slides/' + (n + 1));
    }

    function show(view) {
      if (!current) return;
      if (view === 'slides' && !current.slides) view = 'video';
      each(body.querySelectorAll('[data-lm-pane]'), function (p) { p.hidden = p.getAttribute('data-lm-pane') !== view; });
      each(tabs, function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-lm-tab') === view)); });
      if (view === 'video') {
        var pane = body.querySelector('[data-lm-pane="video"]');
        var box = pane && pane.querySelector('[data-lv]');
        if (box && !player) player = initPlayer(box, pane, true);
      } else if (player) {
        player.video.pause();
      }
      body.scrollTop = 0;
      current.view = view;
      if (view === 'slides') {
        if (!current.slidesCounted) { current.slidesCounted = true; beacon({ k: 'slides', v: current.media || current.slug }); }
        if (!deck) deck = buildDeck();
        go(deck ? deck.at : 0);
        if (!deck) setHash(current.slug + '/slides');
      } else {
        setHash(current.slug + '/' + view);
      }
    }

    function open(slug, view, trigger, slideNo) {
      var t = tpl(slug);
      if (!t) return false;
      stopPlayer();
      deck = null;
      body.textContent = '';
      body.appendChild(t.content.cloneNode(true));
      current = { slug: slug, slides: t.getAttribute('data-lm-has-slides') === 'true' };
      /* Count slides under the same name as the module's video, so the two can be read together */
      var mv = body.querySelector('video[data-mp4], video[data-hls]');
      var mm = mv && (mv.getAttribute('data-mp4') || mv.getAttribute('data-hls') || '').match(/\/videos\/([a-z0-9-]+)\//);
      if (mm) current.media = mm[1];
      tEye.textContent = t.getAttribute('data-lm-eyebrow') || '';
      tTitle.textContent = t.getAttribute('data-lm-title') || '';
      each(tabs, function (b) { b.disabled = b.getAttribute('data-lm-tab') === 'slides' && !current.slides; });
      each(body.querySelectorAll('[data-lm-tab-go]'), function (b) {
        b.addEventListener('click', function () { show(b.getAttribute('data-lm-tab-go')); });
      });
      opener = trigger || null;
      document.documentElement.classList.add('lm-lock');
      if (!dlg.open) dlg.showModal();
      if (view === 'slides' && slideNo) { deck = buildDeck(); if (deck) deck.at = slideNo - 1; }
      show(view);
      /* Focus the tab that is showing, so the other one does not look chosen */
      each(tabs, function (b) { if (b.getAttribute('aria-selected') === 'true') b.focus({ preventScroll: true }); });
      return true;
    }

    /* Closing by the button, Escape or a click outside all end here */
    dlg.addEventListener('close', function () {
      stopPlayer();
      deck = null;
      body.textContent = '';
      current = null;
      document.documentElement.classList.remove('lm-lock');
      setHash('');
      if (opener && opener.focus) opener.focus();
      opener = null;
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (!deck || !current || current.view !== 'slides' || e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); go(deck.at + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(deck.at - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); }
      else if (k === 'End') { e.preventDefault(); go(deck.items.length - 1); }
    });
    each(dlg.querySelectorAll('[data-lm-close]'), function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    each(tabs, function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-lm-tab')); }); });
    each(document.querySelectorAll('[data-lm-open]'), function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
        if (open(a.getAttribute('data-lm-open'), a.getAttribute('data-lm-view'), a)) e.preventDefault();
      });
    });
    /* A link such as /learn/claude-foundations/#meet-claude/slides opens the pop-up straight away */
    var m = location.hash.match(/^#([a-z0-9-]+)\/(video|slides)(?:\/(\d{1,3}))?$/);
    if (m) open(m[1], m[2], null, m[3] ? parseInt(m[3], 10) : 0);
  })();
})();
