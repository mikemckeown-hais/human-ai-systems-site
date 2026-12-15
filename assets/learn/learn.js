/* Human-AI Systems training library: menu and video player.
   The pages work without this file: the menu links are in the footer too, and each video is a plain
   <video controls> that the browser plays itself. This script adds the poster with its play button,
   playback speed, chapters, adaptive streaming where the browser needs help, and "up next".
   Nothing is stored on the visitor's device (SITE_RULES: no localStorage). Speed and autoplay carry
   from one module to the next in the link itself. */
(function () {
  'use strict';

  var HLS_JS = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.17/hls.min.js';
  var HLS_SRI = 'sha384-9v3HcdYrO3D+OPDTjZ40RXocgE4GtXVCd3/mCS62JsM93JXgI1afJVuwjFvsu6ni';
  var COUNTDOWN = 8;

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

  /* ── Player ── */
  var box = document.querySelector('[data-lv]');
  if (!box) return;
  var video = box.querySelector('video');
  if (!video) return;

  var bar = document.querySelector('[data-lv-bar]');
  var endCard = box.querySelector('[data-lv-end]');
  var posterSrc = box.querySelector('template[data-lv-poster]');
  var chapterList = document.querySelector('[data-lv-chapters]');
  var nextUrl = box.getAttribute('data-next-url') || '';
  var nextTitle = box.getAttribute('data-next-title') || '';
  var nextLabel = box.getAttribute('data-next-label') || 'Up next';
  var homeUrl = box.getAttribute('data-home-url') || '';
  var homeLabel = box.getAttribute('data-home-label') || 'Back';
  var doneTitle = box.getAttribute('data-done-title') || 'That was the last one';
  var title = box.getAttribute('data-title') || 'Video';

  var opts = readHash();
  var started = false, attached = false, hlsObj = null, timer = null, poster = null;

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
        if (!started) start(t); else { video.currentTime = t; tryPlay(); }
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
  document.addEventListener('keydown', function (e) {
    if (e.target !== document.body || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' || e.key === 'k') {
      e.preventDefault();
      if (!started) start(); else if (video.paused) tryPlay(); else video.pause();
    }
  });

  showPoster();
  if (opts.play) start();
})();
