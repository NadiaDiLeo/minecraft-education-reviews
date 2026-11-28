/* Minecraft Education in user reviews. Talk runtime.
   Plain script (no modules) so it also runs from file:// with no server. */
(function () {
  'use strict';

  var WG = window.WG;
  var W = 1600, H = 900;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var stage = $('#stage');
  var scale = 1, fluid = false, lk = 0.6;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  // next frame, with a timer fallback so a throttled tab never stalls a transition
  var frame = function () { return new Promise(function (r) { var done = false; var go = function () { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 60); }); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var fmt = function (v) { return Math.round(v).toLocaleString('en-GB'); };

  /* ------------------------------------------------------------------ prefs */
  var osReduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var prefs = { reduceMotion: osReduce };
  try {
    var saved = JSON.parse(localStorage.getItem('mee-prefs') || '{}');
    if (typeof saved.reduceMotion === 'boolean') prefs.reduceMotion = saved.reduceMotion;
  } catch (e) { /* storage unavailable: keep defaults */ }
  function savePrefs() { try { localStorage.setItem('mee-prefs', JSON.stringify(prefs)); } catch (e) { /* ignore */ } }
  function rm() { return prefs.reduceMotion; }
  // stage-wide effects (zoom rects, block wipe, the laptop flight) only make sense on the fixed stage
  function fxOff() { return prefs.reduceMotion || fluid; }
  function applyPrefs() {
    root.classList.toggle('rm', rm());
    $('#opt-motion').checked = rm();
  }

  /* ------------------------------------------------------------------ layout mode */
  function fit() {
    var w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight;
    var s = Math.min(w / W, h / H);
    var wasFluid = fluid;
    // phones and tablets reflow instead of shrinking the text; a projector or laptop keeps the stage
    var touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    fluid = s < 0.6 || (touch && s < 0.7);
    root.classList.toggle('fluid', fluid);
    scale = fluid ? 1 : s;
    root.style.setProperty('--s', scale);
    // bleed: how far the viewport reaches past the stage on each side, in stage pixels (+2 to hide rounding)
    var bx = fluid ? 0 : Math.ceil(Math.max(0, (w / scale - W) / 2)) + 2;
    var by = fluid ? 0 : Math.ceil(Math.max(0, (h / scale - H) / 2)) + 2;
    root.style.setProperty('--bx', bx + 'px');
    root.style.setProperty('--by', by + 'px');
    if (!fluid) fxGrid(bx, by);
    if (fluid) {
      lk = clamp(h * 0.48 / 580, 0.42, 0.8);
      root.style.setProperty('--lk', lk);
      root.style.setProperty('--tk', Math.min(1, (w - 32) / 840, h * 0.62 / 640));
    }
    if (wasFluid !== fluid) { hideLabel(); hideTip(); if (popupOpen()) closePopup(true); }
  }
  function sRect(el) {
    var r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale };
  }
  function oRect(el) { return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }; }

  /* ================================================================== PIXELS
     Sprites from data.js and small procedural textures, drawn once on canvases. */
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var spriteCache = {};
  function spriteCanvas(name, rows) {
    rows = rows || WG.sprites[name];
    var c = canvas(16, 16), x = c.getContext('2d');
    if (!rows) return c;
    var w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var ox = Math.floor((16 - w) / 2), oy = Math.floor((16 - rows.length) / 2);
    rows.forEach(function (r, j) {
      for (var i = 0; i < r.length; i++) {
        var col = WG.pal[r[i]];
        if (!col) continue;
        x.fillStyle = col; x.fillRect(ox + i, oy + j, 1, 1);
      }
    });
    return c;
  }
  function sprite(name) {
    if (!spriteCache[name]) spriteCache[name] = spriteCanvas(name).toDataURL();
    return spriteCache[name];
  }
  function paintSprites(scope) {
    $$('img.spr[data-spr]', scope).forEach(function (img) {
      if (img.dataset.done) return;
      var s = +(img.dataset.s || 2);
      img.src = sprite(img.dataset.spr);
      img.width = img.height = 16 * s;
      img.dataset.done = '1';
    });
  }
  function sprImg(name, s, cls) {
    return '<img class="spr' + (cls ? ' ' + cls : '') + '" src="' + sprite(name) + '" width="' + (16 * s) + '" height="' + (16 * s) + '" alt="">';
  }

  // texture painter: fn(x, y, r) returns a colour or null, on a w x h grid
  function tex(w, h, seed, fn) {
    var c = canvas(w, h), x = c.getContext('2d'), r = rng(seed);
    for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
      var col = fn(i, j, r);
      if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    }
    return c;
  }
  function url(c) { return "url('" + c.toDataURL() + "')"; }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

  var TEX = {};
  function buildTextures() {
    // the wall: woven diagonal lattice, after freaksaint.neocities.org (main page)
    TEX.lattice = tex(36, 36, 1, function (x, y) {
      var u = (x + y) % 36, v = (x - y + 36) % 36;
      var a = (u % 6 < 2) && (u < 18), b = (v % 6 < 2) && (v >= 18);
      if (a && b) return 'rgba(196,92,138,.20)';
      if (a || b) return 'rgba(196,92,138,.11)';
      return null;
    });
    // dark pages: a woven tartan, after freaksaint.neocities.org (about page)
    TEX.woven = tex(48, 48, 2, function (x, y, r) {
      var tx = x % 4 === 0, ty = y % 4 === 0, bx = x % 24 < 3, by = y % 24 < 3;
      if (bx && by) return 'rgba(196,92,138,.20)';
      if (bx || by) return 'rgba(196,92,138,.09)';
      if (tx && ty) return 'rgba(255,255,255,.05)';
      if (tx || ty) return r() < .6 ? 'rgba(255,255,255,.035)' : null;
      return r() < .08 ? 'rgba(0,0,0,.18)' : null;
    });
    TEX.dots = tex(4, 4, 3, function (x, y) { return x === 0 && y === 0 ? 'rgba(196,92,138,.09)' : null; });
    TEX.check = tex(2, 2, 4, function (x, y) { return (x + y) % 2 ? 'rgba(26,20,22,.07)' : null; });
    TEX.stone = tex(16, 16, 6, function (x, y, r) { var t = r(); return t < .18 ? '#8f877c' : t < .3 ? '#bdb5aa' : '#a49c91'; });
    TEX.dirt = tex(16, 16, 7, function (x, y, r) { var t = r(); return t < .14 ? '#2c211e' : t < .24 ? '#4b3a34' : t < .3 ? '#53403a' : '#3b2e2a'; });
    TEX.fog = tex(16, 16, 8, function (x, y, r) { var t = r(); return ((x + y) % 2 === 0 && t < .5) ? '#bcb4a9' : t < .1 ? '#d9d2c8' : '#cbc4ba'; });
    // map terrain: smoothed random heights on a wrapping 4 x 4 grid, read as meadow, sand and blossom
    TEX.terrain = (function () {
      var r = rng(9), g = [], i;
      for (i = 0; i < 16; i++) g.push(r());
      var at = function (x, y) { return g[((y % 4) + 4) % 4 * 4 + ((x % 4) + 4) % 4]; };
      return tex(16, 16, 19, function (x, y, rr) {
        var fx = x / 4, fy = y / 4, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        var h = at(x0, y0) * (1 - tx) * (1 - ty) + at(x0 + 1, y0) * tx * (1 - ty) + at(x0, y0 + 1) * (1 - tx) * ty + at(x0 + 1, y0 + 1) * tx * ty;
        h += (rr() - .5) * .12;
        return h > .68 ? '#e3a6c1' : h > .52 ? '#f5dfe9' : h > .36 ? '#f9e7cb' : h > .24 ? '#a9bf72' : '#7f9b4e';
      });
    })();
    TEX.keys = tex(10, 8, 10, function (x, y) {
      if (x === 9 || y === 7) return null;
      if (y === 6) return '#9a9085';
      if (x === 0 || y === 0) return '#f4efe8';
      return '#e2dbd1';
    });
    // wood: the shelf and window use the planks of case 02, headers and signs the darker planks of case 15
    TEX.oak = blockTexture(SPINE_TEX.mee, 21);
    TEX.wood = blockTexture(SPINE_TEX.slides, 34);
    // Box textures are drawn as one large image that covers the whole box. Safari leaves thin light
    // lines where a repeat edge meets its own drawing grid, so a box must contain no repeat edges.
    var big = function (c, nx, ny) {
      var b = canvas(c.width * nx, c.height * ny), x = b.getContext('2d');
      for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) x.drawImage(c, i * c.width, j * c.height);
      return b;
    };
    var vars = { lattice: TEX.lattice, woven: TEX.woven, stone: TEX.stone, fog: TEX.fog, terrain: TEX.terrain, keys: TEX.keys,
      dots: big(TEX.dots, 128, 128), check: big(TEX.check, 256, 16), dirt: big(TEX.dirt, 20, 4),
      oak: big(TEX.oak, 32, 6), wood: big(TEX.wood, 32, 6),
      leaves: big(blockTexture(SPINE_TEX.free, 29), 32, 6) };  // the leaves of case 10, for the first slide's headers
    Object.keys(vars).forEach(function (k) { root.style.setProperty('--tex-' + k, url(vars[k])); });
    // sprite parts used from CSS
    var chest = WG.sprites.chest;
    root.style.setProperty('--spr-chestlid', 'url("' + rowsUrl(chest.slice(0, 5)) + '")');
    root.style.setProperty('--spr-chestbody', 'url("' + rowsUrl(chest.slice(5)) + '")');
    root.style.setProperty('--spr-x', 'url("' + rowsUrl(['.......', '.w...w.', '..w.w..', '...w...', '..w.w..', '.w...w.', '.......']) + '")');
  }
  function rowsUrl(rows) {
    var w = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    var c = canvas(w, rows.length), x = c.getContext('2d');
    rows.forEach(function (r, j) { for (var i = 0; i < r.length; i++) { var col = WG.pal[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } } });
    return c.toDataURL();
  }

  // block textures for the spines on the shelf
  var SPINE_TEX = {
    serious:  ['wool',   '#e3a6c1', '#f5dfe9', '#c45c8a'],
    mee:      ['planks', '#b57d4f', '#8a5636', '#d39b68'],
    rq:       ['stone',  '#a49c91', '#8f877c', '#cfc8bc'],
    corpus:   ['ore',    '#a49c91', '#8f877c', '#e8a44a'],
    codebook: ['bricks', '#c45c8a', '#9e3d6b', '#e3a6c1'],
    pipeline: ['ore',    '#8f877c', '#6f6861', '#c45c8a'],
    thin:     ['wool',   '#f9e7cb', '#fffdf9', '#e8a44a'],
    stars:    ['bricks', '#e8a44a', '#b8761f', '#f9e7cb'],
    align:    ['planks', '#e3a6c1', '#9e3d6b', '#f5dfe9'],
    free:     ['leaves', '#7f9b4e', '#56703a', '#a9bf72'],
    adults:   ['wool',   '#c45c8a', '#e3a6c1', '#9e3d6b'],
    gap:      ['dirt',   '#5e3a24', '#3b2e2a', '#8a5636'],
    limits:   ['leaves', '#e3a6c1', '#c45c8a', '#f5dfe9'],
    answers:  ['ore',    '#e8a44a', '#b8761f', '#fffdf9'],
    slides:   ['planks', '#8a5636', '#5e3a24', '#b57d4f'],
    end:      ['leaves', '#f5dfe9', '#e3a6c1', '#fffdf9'],
    refs:     ['bricks', '#6f6861', '#4a4246', '#a49c91']
  };
  function blockTexture(spec, seed) {
    var kind = spec[0], a = spec[1], b = spec[2], c = spec[3];
    return tex(16, 16, seed, function (x, y, r) {
      var t = r();
      if (kind === 'wool') return t < .22 ? b : t < .3 ? c : a;
      if (kind === 'stone') return t < .2 ? b : t < .32 ? c : a;
      if (kind === 'dirt') return t < .18 ? b : t < .28 ? c : a;
      if (kind === 'leaves') return t < .16 ? b : t < .26 ? c : (t < .3 ? 'rgba(0,0,0,0)' : a);
      if (kind === 'planks') {
        var row = Math.floor(y / 4), seam = y % 4 === 3, joint = ((x + (row % 2 ? 8 : 0)) % 16) === 0;
        if (seam || joint) return b;
        return t < .14 ? c : a;
      }
      if (kind === 'bricks') {
        var br = Math.floor(y / 4), mortar = y % 4 === 3 || ((x + (br % 2 ? 4 : 0)) % 8) === 7;
        if (mortar) return b;
        return t < .18 ? c : a;
      }
      if (kind === 'ore') {
        var blob = (Math.floor(x / 3) * 7 + Math.floor(y / 3) * 13 + seed) % 9 === 0;
        if (blob && t < .75) return c;
        return t < .2 ? b : a;
      }
      return a;
    });
  }

  /* ------------------------------------------------------------------ sequence */
  var items = WG.items, byId = {}, seq = [];
  items.forEach(function (it, i) {
    it.index = i; byId[it.id] = it;
    it.pages.forEach(function (p, j) { seq.push({ item: it, pi: j, id: p.id }); });
  });
  function seqIndex(itemId, pi) {
    for (var i = 0; i < seq.length; i++) if (seq[i].item.id === itemId && seq[i].pi === (pi || 0)) return i;
    return -1;
  }
  var pos = -1, visited = {}, screen = 'title', busy = false;
  function live(msg) { $('#live').textContent = msg; }

  /* ================================================================== FX */

  /* zoom rects: dashed outlines travelling from a to b */
  function zoomRects(a, b, opts) {
    opts = opts || {};
    if (fxOff() || !a || !b) return Promise.resolve();
    var layer = $('#zoom-layer'), n = opts.n || 7, dur = opts.dur || 240, made = [];
    return new Promise(function (resolve) {
      var i = 0;
      function step() {
        i++;
        var t = i / n, e = 1 - Math.pow(1 - t, 2);
        var d = document.createElement('div');
        d.className = 'zr';
        d.style.left = (a.x + (b.x - a.x) * e) + 'px';
        d.style.top = (a.y + (b.y - a.y) * e) + 'px';
        d.style.width = (a.w + (b.w - a.w) * e) + 'px';
        d.style.height = (a.h + (b.h - a.h) * e) + 'px';
        layer.appendChild(d); made.push(d);
        if (made.length > 3) layer.removeChild(made.shift());
        if (i < n) setTimeout(step, dur / n);
        else setTimeout(function () { made.forEach(function (m) { if (m.parentNode) m.parentNode.removeChild(m); }); resolve(); }, dur / n);
      }
      step();
    });
  }

  function animate(dur, fn) {
    return new Promise(function (resolve) {
      var t0 = performance.now(), ended = false;
      function tick() {
        if (ended) return;
        var t = clamp((performance.now() - t0) / dur, 0, 1);
        fn(t);
        if (t < 1) requestAnimationFrame(tick); else { ended = true; resolve(); }
      }
      requestAnimationFrame(tick);
      setTimeout(function () { if (!ended) { fn(1); ended = true; resolve(); } }, dur + 250);
    });
  }

  /* block wipe: the stage fills with blocks from left to right, then clears */
  var BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  // the grid covers the whole viewport, not just the stage: blocks of 50 stage pixels, centred on the stage
  var fx = $('#fx'), fctx = fx.getContext('2d'), CELL = 5, BLOCK = 50, COLS = 32, ROWS = 18, fxKey = '';
  var cellThr = [], cellCol = [];
  function fxGrid(bx, by) {
    var cols = Math.ceil((W + 2 * bx) / BLOCK / 2) * 2, rows = Math.ceil((H + 2 * by) / BLOCK / 2) * 2;
    if (fxKey === cols + 'x' + rows) return;
    fxKey = cols + 'x' + rows; COLS = cols; ROWS = rows;
    fx.width = COLS * CELL; fx.height = ROWS * CELL;
    fx.style.width = (COLS * BLOCK) + 'px'; fx.style.height = (ROWS * BLOCK) + 'px';
    fx.style.left = ((W - COLS * BLOCK) / 2) + 'px'; fx.style.top = ((H - ROWS * BLOCK) / 2) + 'px';
    cellThr = []; cellCol = [];
    var wr = rng(11);
    for (var cy = 0; cy < ROWS; cy++) for (var cx = 0; cx < COLS; cx++) {
      cellThr.push(0.5 * (BAYER[(cy & 7) * 8 + (cx & 7)] / 64) + 0.48 * (cx / (COLS - 1)));
      var t = wr();
      cellCol.push(t < .12 ? ['#f9e7cb', '#fffdf9', '#f2c98d'] : t < .5 ? ['#f5dfe9', '#fffdf9', '#e3a6c1'] : ['#f2d3e1', '#fbeef4', '#d995b4']);
    }
  }
  fxGrid(0, 0);
  function drawFx(t, covering) {
    fctx.clearRect(0, 0, fx.width, fx.height);
    for (var i = 0; i < cellThr.length; i++) {
      var on = covering ? cellThr[i] < t : cellThr[i] >= t;
      if (!on) continue;
      var x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL, c = cellCol[i];
      fctx.fillStyle = c[0]; fctx.fillRect(x, y, CELL, CELL);
      fctx.fillStyle = c[1]; fctx.fillRect(x, y, CELL, 1); fctx.fillRect(x, y, 1, CELL);
      fctx.fillStyle = c[2]; fctx.fillRect(x, y + CELL - 1, CELL, 1); fctx.fillRect(x + CELL - 1, y, 1, CELL);
    }
  }
  function wipe(mid) {
    if (fxOff()) { mid(); return Promise.resolve(); }
    fx.style.display = 'block';
    return animate(280, function (t) { drawFx(t * 1.02, true); })
      .then(function () { mid(); return frame(); })
      .then(function () { return animate(320, function (t) { drawFx(t * 1.02, false); }); })
      .then(function () { fx.style.display = 'none'; });
  }

  /* dithered fade for a single element, using a stepped Bayer mask */
  var maskCache = [];
  function bayerMask(k) {
    if (maskCache[k]) return maskCache[k];
    var r = '';
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) if (BAYER[y * 8 + x] < k) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" shape-rendering="crispEdges">' + r + '</svg>';
    maskCache[k] = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    return maskCache[k];
  }
  function ditherIn(el, dur, cell) {
    if (rm()) { el.style.opacity = 1; return Promise.resolve(); }
    cell = cell || 6;
    el.style.opacity = 1;
    var set = function (k) {
      if (k >= 64) { el.style.webkitMaskImage = el.style.maskImage = ''; return; }
      el.style.webkitMaskImage = el.style.maskImage = bayerMask(k);
      el.style.webkitMaskSize = el.style.maskSize = (cell * 8) + 'px ' + (cell * 8) + 'px';
    };
    set(0);
    return animate(dur, function (t) { set(Math.round(t * 64)); });
  }

  function typeInto(el, text, speed) {
    el.textContent = '';
    if (rm()) { el.textContent = text; return Promise.resolve(); }
    var run = introRun;
    return new Promise(function (resolve) {
      var i = 0;
      (function step() {
        if (run !== introRun) { el.textContent = text; resolve(); return; }
        i++;
        el.textContent = text.slice(0, i);
        if (i < text.length) setTimeout(step, speed); else resolve();
      })();
    });
  }

  /* ================================================================== TOOLTIP */
  var tip = $('#tip');
  function showTip(html, el) {
    if (fluid) return;
    tip.innerHTML = html;
    tip.classList.add('on');
    var r = sRect(el), tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = r.x + r.w / 2 - tw / 2, y = r.y - th - 14;
    if (y < 10) y = r.y + r.h + 14;
    tip.style.left = clamp(x, 10, W - tw - 10) + 'px';
    tip.style.top = y + 'px';
  }
  function hideTip() { tip.classList.remove('on'); }

  /* ================================================================== LIGHTBOX */
  var lb = $('#lightbox');
  function openLightbox(img) {
    var i = $('img', lb);
    i.src = img.currentSrc || img.src; i.alt = img.alt;
    lb.hidden = false;
    $('.lb-close', lb).focus();
  }
  function closeLightbox() { lb.hidden = true; }
  lb.addEventListener('click', closeLightbox);

  /* ================================================================== FLOATING WINDOWS */
  var zTop = 30;
  function openWin(id, fromEl) {
    var w = document.getElementById(id);
    if (!w) return;
    var page = w.closest('.page');
    $$('.win-float', page).forEach(function (o) { if (o !== w) o.hidden = true; });
    w.hidden = false;
    w.style.zIndex = ++zTop;
    var to = sRect(w);
    w.style.visibility = 'hidden';
    var from = fromEl ? sRect(fromEl) : { x: to.x + to.w / 2 - 20, y: to.y + to.h / 2 - 20, w: 40, h: 40 };
    if (fromEl) fromEl.classList.add('is-done');
    return zoomRects(from, to).then(function () { w.style.visibility = ''; });
  }
  function closeFloats(page) { $$('.win-float', page || document).forEach(function (w) { w.hidden = true; }); }

  stage.addEventListener('click', function (e) {
    var close = e.target.closest('.win-float .win-x');
    if (close) { close.closest('.win-float').hidden = true; return; }
    var im = e.target.closest('.win-img img');
    if (im) openLightbox(im);
    // files that are also steps open through doStep, so Next and a click do the same thing
    var f = e.target.closest('.file[data-open]');
    if (f && !f.hasAttribute('data-step')) openWin(f.dataset.open, f);
  });

  // drag floating windows by their title bar (large screens only)
  (function () {
    var drag = null;
    stage.addEventListener('pointerdown', function (e) {
      if (fluid) return;
      var bar = e.target.closest('.win-float .win-bar');
      if (!bar || e.target.closest('button')) return;
      var w = bar.parentNode;
      w.style.zIndex = ++zTop;
      drag = { w: w, x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop };
      w.classList.add('dragging');
      bar.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      drag.w.style.left = clamp(drag.l + (e.clientX - drag.x) / scale, -200, W - 120) + 'px';
      drag.w.style.top = clamp(drag.t + (e.clientY - drag.y) / scale, 0, H - 60) + 'px';
    });
    stage.addEventListener('pointerup', function () { if (drag) { drag.w.classList.remove('dragging'); drag = null; } });
  })();

  /* ================================================================== LIBRARY */
  var FLOOR = 732;
  // x: left edge; w, h: size of the spine; lying: the closed laptop; lean: tilt in degrees
  var LAYOUT = {
    title:    { x: 196, w: 262, h: 48, lying: true },
    serious:  { x: 470, w: 42, h: 420 },
    mee:      { x: 514, w: 42, h: 452 },
    rq:       { x: 558, w: 40, h: 372 },
    corpus:   { x: 716, w: 42, h: 430 },
    codebook: { x: 760, w: 40, h: 392 },
    pipeline: { x: 804, w: 42, h: 456 },
    thin:     { x: 880, w: 40, h: 380 },
    stars:    { x: 924, w: 42, h: 440 },
    align:    { x: 970, w: 42, h: 410 },
    free:     { x: 1016, w: 40, h: 452 },
    adults:   { x: 1060, w: 40, h: 396 },
    gap:      { x: 1130, w: 42, h: 432 },
    limits:   { x: 1176, w: 40, h: 386 },
    answers:  { x: 1220, w: 42, h: 420 },
    slides:   { x: 1300, w: 40, h: 362 },
    end:      { x: 1344, w: 40, h: 344 },
    refs:     { x: 1388, w: 40, h: 330, lean: 5 }
  };
  var OBJECTS = [
    { spr: 'pot', x: 104, w: 80, h: 80 },
    { spr: 'grass', x: 622, w: 64, h: 64 },
    { spr: 'lantern', x: 1450, w: 56, h: 56 }
  ];
  var shelf = $('#shelf');
  var caseEls = {}, selId = null;

  function buildShelf() {
    OBJECTS.forEach(function (o) {
      var el = document.createElement('span');
      el.className = 'obj';
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = 'left:' + o.x + 'px;top:' + (FLOOR - (o.b || 0) - o.h) + 'px;width:' + o.w + 'px;height:' + o.h + 'px;background-image:url("' + sprite(o.spr) + '")';
      shelf.appendChild(el);
    });

    var seed = 20;
    items.forEach(function (it) {
      var L = LAYOUT[it.id];
      if (!L) return;
      var el = document.createElement('button');
      el.type = 'button';
      el.dataset.id = it.id;
      el.className = 'case' + (L.lying ? ' lying' : '');
      el.style.left = L.x + 'px';
      el.style.width = L.w + 'px';
      el.style.height = L.h + 'px';
      el.style.top = (FLOOR - (L.b || 0) - L.h) + 'px';
      if (L.lean) { el.style.setProperty('--lean', L.lean + 'deg'); el.style.setProperty('--ox', L.lean < 0 ? '0%' : '100%'); }
      el.setAttribute('aria-label', (it.kind === 'title' ? '' : it.num + '. ') + it.title);
      if (L.lying) {
        el.innerHTML = '<span class="slab"><i class="led"></i></span>';
      } else {
        var t = SPINE_TEX[it.id] || ['wool', '#e3a6c1', '#f5dfe9', '#c45c8a'];
        el.innerHTML = '<span class="sp" style="--sp:' + url(blockTexture(t, seed++)) + '">' +
          '<span class="sp-title">' + it.title + '</span></span><span class="sticker">' + it.num + '</span>';
      }
      shelf.appendChild(el);
      caseEls[it.id] = el;
    });
  }

  var label = $('#hover-label');
  function showLabel(id) {
    var el = caseEls[id];
    if (!el) return;
    var r = oRect(el);
    label.textContent = byId[id].title;
    label.classList.add('on');
    var lh = label.offsetHeight, lw = label.offsetWidth;
    var top = Math.max(fluid ? 250 : 210, r.y - lh - 18);
    // keep clear of the dataset panel on the left of the wall
    var minX = 200, q = $('.lib-qr');
    if (!fluid && q && top < q.offsetTop + q.offsetHeight) minX = q.offsetLeft + q.offsetWidth + 24 + lw / 2;
    label.style.left = clamp(r.x + r.w / 2, minX, W - 200) + 'px';
    label.style.top = top + 'px';
  }
  function hideLabel() { label.classList.remove('on'); }

  function select(id) {
    if (selId && caseEls[selId]) caseEls[selId].classList.remove('is-sel');
    selId = id;
    if (id && caseEls[id]) { caseEls[id].classList.add('is-sel'); showLabel(id); } else hideLabel();
  }

  shelf.addEventListener('pointerover', function (e) {
    var el = e.target.closest('.case');
    if (el && !popupOpen()) showLabel(el.dataset.id);
  });
  shelf.addEventListener('pointerout', function (e) {
    var el = e.target.closest('.case');
    if (el && !el.contains(e.relatedTarget)) { if (selId && !popupOpen()) showLabel(selId); else if (!popupOpen()) hideLabel(); }
  });
  shelf.addEventListener('focusin', function (e) {
    var el = e.target.closest('.case');
    if (el && !popupOpen()) select(el.dataset.id);
  });
  shelf.addEventListener('click', function (e) {
    if (busy) return;
    var el = e.target.closest('.case');
    if (el) openPopup(el.dataset.id);
  });

  /* ---------- pop-up ---------- */
  var popup = $('#popup');
  var popId = null;
  function popupOpen() { return !popup.hidden; }
  function openPopup(id) {
    var it = byId[id], el = caseEls[id];
    if (!it || !el) return;
    if (popupOpen()) closePopup(true);
    popId = id;
    select(id);
    hideLabel();
    el.classList.add('is-pulled');
    $('#pop-num').textContent = it.kind === 'title' ? 'Title screen' : 'No. ' + it.num + (it.group ? ', ' + WG.groups[it.group].title : '');
    $('#pop-title').textContent = it.kind === 'title' ? 'Minecraft Education in user reviews' : it.title;
    $('#pop-blurb').textContent = it.blurb;
    var ic = $('#pop-icon'); ic.src = sprite(it.icon); ic.width = ic.height = 48;
    var ol = $('#pop-pages');
    ol.innerHTML = '';
    if (it.pages.length > 1) {
      it.pages.forEach(function (p, j) {
        var li = document.createElement('li');
        li.innerHTML = '<button type="button" data-pi="' + j + '"><span class="pp-n">' + (j + 1) + '</span><span></span></button>';
        li.lastChild.lastChild.textContent = p.label;
        ol.appendChild(li);
      });
      ol.hidden = false;
    } else ol.hidden = true;
    $('#pop-open').innerHTML = (it.kind === 'title' ? 'Open the laptop' : 'Open') + ' <svg class="ic"><use href="#i-arrow"/></svg>';

    popup.hidden = false;
    if (fluid) { ($('#pop-pages button') || $('#pop-open')).focus({ preventScroll: true }); return; }
    popup.style.visibility = 'hidden';
    var r = oRect(el), pw = popup.offsetWidth, ph = popup.offsetHeight;
    var left = (r.x + r.w / 2 < W / 2 + 40) ? r.x + r.w + 34 : r.x - 34 - pw;
    if (el.classList.contains('lying')) left = r.x + r.w + 30;
    left = clamp(left, 40, W - pw - 40);
    var top = clamp(r.y - 10, 170, FLOOR - ph - 20);
    if (el.classList.contains('lying')) top = FLOOR - 60 - ph;
    popup.style.left = left + 'px'; popup.style.top = top + 'px';
    zoomRects(sRect(el), { x: left, y: top, w: pw, h: ph }, { n: 6, dur: 200 }).then(function () {
      if (popId !== id) return;
      popup.style.visibility = '';
      ($('#pop-pages button') || $('#pop-open')).focus({ preventScroll: true });
    });
  }
  function closePopup(quiet) {
    if (popId && caseEls[popId]) caseEls[popId].classList.remove('is-pulled');
    popup.hidden = true;
    var id = popId; popId = null;
    if (!quiet && id && caseEls[id]) caseEls[id].focus({ preventScroll: true });
  }
  $('#pop-open').addEventListener('click', function () { if (popId) openItem(popId, 0); });
  $('#pop-pages').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-pi]');
    if (b && popId) openItem(popId, +b.dataset.pi);
  });
  $('#scr-library').addEventListener('click', function (e) {
    if (e.target.closest('[data-act="pop-close"]')) { closePopup(); return; }
    if (popupOpen() && !e.target.closest('#popup') && !e.target.closest('.case')) closePopup(true);
  });

  function openItem(id, pi) {
    var it = byId[id];
    if (it.kind === 'title') { closePopup(true); toTitle(); return; }
    var idx = seqIndex(id, pi);
    if (idx < 0) return;
    enterDeck(idx, caseEls[id]);
  }

  function refreshLibrary() {
    Object.keys(caseEls).forEach(function (id) { caseEls[id].classList.toggle('seen', !!visited[id]); });
    $('#btn-continue .lbl').textContent = pos > 0 ? 'Continue' : 'Start';
  }
  function resumeIndex() { return pos < 1 ? 1 : Math.min(pos + 1, seq.length - 1); }
  function revealCase(id) {
    if (!fluid || !caseEls[id]) return;
    var sc = $('.lib-scroll'), r = oRect(caseEls[id]);
    sc.scrollLeft = Math.max(0, (r.x + r.w / 2) * lk - sc.clientWidth / 2);
  }

  $('#btn-continue').addEventListener('click', continueFromLibrary);
  function continueFromLibrary() {
    if (busy) return;
    var idx = resumeIndex(), it = seq[idx].item;
    closePopup(true);
    select(it.id);
    var el = caseEls[it.id];
    if (el) el.classList.add('is-pulled');
    busy = true;
    wait(fxOff() ? 0 : 320).then(function () { busy = false; enterDeck(idx, el); });
  }

  /* ================================================================== SCREENS */
  function show(name) {
    $$('.screen').forEach(function (s) { s.classList.toggle('is-active', s.id === 'scr-' + name); });
    screen = name;
    if (fluid) window.scrollTo(0, 0);
  }

  function enterDeck(idx, fromEl) {
    if (busy) return;
    busy = true;
    var from = fromEl ? sRect(fromEl) : null;
    closePopup(true);
    hideLabel();
    var go = function () {
      $$('.case.is-pulled').forEach(function (c) { c.classList.remove('is-pulled'); });
      select(null);
      show('deck');
      showPage(idx, { dir: 1 });
      busy = false;
    };
    if (from && !fxOff()) zoomRects(from, { x: 24, y: 24, w: W - 48, h: H - 48 }, { n: 8, dur: 300 }).then(go);
    else go();
  }

  function toLibrary() {
    if (busy) return;
    busy = true;
    var cur = seq[pos], el = cur && caseEls[cur.item.id];
    leavePage();
    hideTip();
    show('library');
    refreshLibrary();
    var done = function () {
      busy = false;
      if (el) { revealCase(cur.item.id); select(cur.item.id); el.focus({ preventScroll: true }); }
    };
    if (el && !fxOff()) {
      el.style.visibility = 'hidden';
      zoomRects({ x: 24, y: 24, w: W - 48, h: H - 48 }, sRect(el), { n: 8, dur: 300 }).then(function () { el.style.visibility = ''; done(); });
    } else done();
    live('Library'); setHash('library');
  }

  /* ---------- title screen: the laptop ---------- */
  var lid = $('#lid'), scr = $('#scr'), lapWrap = $('.lap-wrap'), ttBg = $('.tt-bg');
  var LID_OPEN = '6deg', LID_SHUT = '-90deg', FLY = 'transform .72s cubic-bezier(.5,0,.2,1)';
  function setLid(angle, dur) {
    lid.style.transition = dur ? 'transform ' + dur + 'ms cubic-bezier(.42,0,.3,1)' : 'none';
    lid.style.setProperty('--lid', angle);
  }
  function titleUi(on) {
    $$('.title-cta, .code').forEach(function (e) { e.style.opacity = on ? '' : 0; });
  }
  // Opening, the way a hand does it: the lid lifts off the base, pauses for a moment,
  // swings up a little past its resting angle and settles back. `still` stops it if the intro is skipped.
  var OPEN_MS = 1300;
  function openLid(still) {
    var inOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var out = function (t) { return 1 - Math.pow(1 - t, 3); };
    lid.style.transition = 'none';
    return animate(OPEN_MS, function (t) {
      if (still && !still()) return;
      var ms = t * OPEN_MS, a;
      if (ms < 240) a = -90 + 8 * out(ms / 240);                    // lift off the base
      else if (ms < 1020) a = -82 + 92 * inOut((ms - 240) / 780);   // swing up to 10 degrees
      else a = 10 - 4 * inOut((ms - 1020) / 280);                    // settle back to 6 degrees
      lid.style.setProperty('--lid', a.toFixed(2) + 'deg');
    });
  }
  // the transform that carries the closed laptop from the title screen onto its place on the shelf
  function shelfMove() {
    var keep = lapWrap.style.transform;
    lapWrap.style.transform = 'none';
    var a = sRect(lid), b = sRect($('.base-front')), o = sRect(lapWrap), t = sRect(caseEls.title);
    lapWrap.style.transform = keep;
    var x0 = Math.min(a.x, b.x), x1 = Math.max(a.x + a.w, b.x + b.w);
    var y0 = Math.min(a.y, b.y), y1 = Math.max(a.y + a.h, b.y + b.h);
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = t.w / (x1 - x0);
    return {
      origin: (cx - o.x) + 'px ' + (cy - o.y) + 'px',
      to: 'translate(' + (t.x + t.w / 2 - cx) + 'px, ' + (t.y + t.h / 2 - cy) + 'px) scale(' + k + ')'
    };
  }
  function clearFlight() {
    lapWrap.style.transition = lapWrap.style.transform = lapWrap.style.transformOrigin = lapWrap.style.opacity = '';
    ttBg.style.transition = ttBg.style.opacity = '';
    $('#scr-title').classList.remove('lifting');
    caseEls.title.style.visibility = '';
  }

  // Start: the screen switches off, the lid closes, and the closed laptop flies onto the shelf
  // while the title background fades to show the library underneath.
  function startGame() {
    if (busy || screen !== 'title') return;
    busy = true;
    var lib = $('#scr-library'), tit = $('#scr-title');
    refreshLibrary();
    stopIntro();
    if (fxOff()) { show('library'); busy = false; caseEls.serious.focus({ preventScroll: true }); return; }
    titleUi(false);
    scr.classList.add('off');
    wait(180).then(function () {
      setLid(LID_SHUT, 640);
      return wait(640);
    }).then(function () {
      lib.classList.add('is-active');
      tit.classList.add('lifting');
      caseEls.title.style.visibility = 'hidden';
      var m = shelfMove();
      lapWrap.style.transformOrigin = m.origin;
      lapWrap.style.transition = FLY;
      ttBg.style.transition = 'opacity .55s linear';
      lapWrap.style.transform = m.to;
      ttBg.style.opacity = 0;
      return wait(720);
    }).then(function () {
      caseEls.title.style.visibility = '';
      lapWrap.style.transition = 'opacity .12s';
      lapWrap.style.opacity = 0;
      return wait(130);
    }).then(function () {
      show('library');
      clearFlight();
      busy = false;
      select('title');
      wait(260).then(function () { if (selId === 'title') select(null); });
      live('Library. Pick a case from the shelf.'); setHash('library');
    });
  }

  function resetTitleOpen() {
    clearFlight();
    setLid(LID_OPEN, 0);
    scr.classList.remove('off');
    titleUi(true);
  }

  // back to the title: the same flight in reverse, then the lid opens
  function toTitle() {
    if (busy) return;
    leavePage();
    hideTip();
    if (screen === 'deck' || fxOff()) {
      wipe(function () { show('title'); resetTitleOpen(); setHash(''); });
      return;
    }
    busy = true;
    var tit = $('#scr-title');
    titleUi(false);
    setLid(LID_SHUT, 0);
    scr.classList.add('off');
    ttBg.style.transition = 'none'; ttBg.style.opacity = 0;
    lapWrap.style.transition = 'none'; lapWrap.style.opacity = 0;
    tit.classList.add('is-active', 'lifting');
    var m = shelfMove();
    lapWrap.style.transformOrigin = m.origin;
    lapWrap.style.transform = m.to;
    frame().then(frame).then(function () {
      lapWrap.style.transition = 'opacity .12s';
      lapWrap.style.opacity = 1;
      return wait(130);
    }).then(function () {
      caseEls.title.style.visibility = 'hidden';
      lapWrap.style.transition = FLY;
      lapWrap.style.transform = 'none';
      ttBg.style.transition = 'opacity .55s linear';
      ttBg.style.opacity = 1;
      return wait(740);
    }).then(function () {
      show('title');
      clearFlight();
      return openLid();
    }).then(function () {
      scr.classList.remove('off');
      titleUi(true);
      busy = false;
      $('#btn-start').focus({ preventScroll: true }); setHash('');
    });
  }

  /* code on the title screen: illustrative lines in the spirit of the pipeline */
  var CODE_L = [
    [['c', '# collect']],
    [['k', 'from'], ['', ' google_play_scraper '], ['k', 'import'], ['', ' reviews_all']],
    [['', 'gp = reviews_all('], ['s', '"com.mojang.minecraftedu"'], ['', ',']],
    [['', '                 lang='], ['s', '"en"'], ['', ')']],
    [['', 'ios = app_store_feed(id='], ['n', '1196524622'], ['', ')']],
    [['', 'corpus = dedupe(gp + ios)']],
    [['', 'len(corpus)          '], ['c', '# 27036']]
  ];
  var CODE_R = [
    [['c', '# code']],
    [['', 'codebook = load('], ['s', '"codebook.yaml"'], ['', ')']],
    [['', 'gold = adjudicate(coder_a, coder_b)']],
    [['', 'kappa(coder_a, coder_b)   '], ['c', '# 0.74']],
    [['', 'llm = DeepSeek('], ['s', '"v4-flash"'], ['', ',']],
    [['', '             reasoning='], ['s', '"high"'], ['', ')']],
    [['', 'macro_f1(llm.code(sample), gold)'], ['c', ' # 0.84']],
    [['', 'labels = llm.code(corpus, codebook)']]
  ];
  var introTimers = [], introRun = 0, TITLE_TEXT = null;
  function stopIntro() {
    introTimers.forEach(clearTimeout); introTimers = []; introRun++;
    // whatever the intro had not finished yet is shown in full
    $$('.scr-title .tt').forEach(function (t, i) { t.textContent = TITLE_TEXT[i]; });
    $$('.scr-band, .scr-sub, .scr-author, .title-cta').forEach(function (e) { e.style.opacity = ''; e.style.webkitMaskImage = e.style.maskImage = ''; });
    $('.code-l').innerHTML = codeHtml(CODE_L, CODE_L.length - 1, 1e9);
    $('.code-r').innerHTML = codeHtml(CODE_R, CODE_R.length - 1, 1e9);
  }
  function codeHtml(lines, upto, partial) {
    var out = '';
    lines.forEach(function (ln, i) {
      if (i > upto) return;
      var text = ln.map(function (s) { return s[1]; }).join('');
      var n = i < upto ? text.length : partial;
      var used = 0;
      ln.forEach(function (s) {
        if (used >= n) return;
        var part = s[1].slice(0, n - used); used += part.length;
        part = part.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        out += s[0] ? '<span class="' + s[0] + '">' + part + '</span>' : part;
      });
      out += '\n';
    });
    return out;
  }
  function typeCode(el, lines, delay) {
    if (rm()) { el.innerHTML = codeHtml(lines, lines.length - 1, 1e9); return; }
    var li = 0, ch = 0;
    function step() {
      var text = lines[li].map(function (s) { return s[1]; }).join('');
      ch += 2;
      if (ch > text.length) { li++; ch = 0; }
      if (li >= lines.length) { el.innerHTML = codeHtml(lines, lines.length - 1, 1e9) + '<span class="cur"></span>'; return; }
      el.innerHTML = codeHtml(lines, li, ch) + '<span class="cur"></span>';
      introTimers.push(setTimeout(step, ch === 0 ? 160 : 34));
    }
    introTimers.push(setTimeout(step, delay));
  }

  function intro() {
    var tts = $$('.scr-title .tt'), texts = TITLE_TEXT;
    var band = $('.scr-band'), sub = $('.scr-sub'), author = $('.scr-author'), cta = $('.title-cta');
    if (rm() || screen !== 'title') { stopIntro(); return; }
    var run = ++introRun;
    // each stage checks that the intro has not been skipped meanwhile
    var still = function (v) { if (run !== introRun) throw new Error('skipped'); return v; };
    tts.forEach(function (t) { t.textContent = ''; });
    [band, sub, author, cta].forEach(function (e) { e.style.opacity = 0; });
    setLid(LID_SHUT, 0);
    scr.classList.add('off');
    lapWrap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
    typeCode($('.code-l'), CODE_L, 500);
    typeCode($('.code-r'), CODE_R, 1300);
    wait(480).then(still).then(function () {
      return openLid(function () { return run === introRun; });
    }).then(still).then(function () {
      scr.classList.remove('off');
      return wait(300);
    }).then(still).then(function () {
      band.style.opacity = '';
      return typeInto(tts[0], texts[0], 46);
    }).then(still).then(function () { return typeInto(tts[1], texts[1], 46); })
      .then(still).then(function () { return typeInto(tts[2], texts[2], 46); })
      .then(still).then(function () {
        sub.style.transition = author.style.transition = 'opacity .35s';
        sub.style.opacity = ''; return wait(200);
      }).then(still).then(function () {
        author.style.opacity = ''; return wait(260);
      }).then(still).then(function () {
        return ditherIn(cta, 380, 3);
      }).then(still).then(function () { cta.style.opacity = ''; })
      .catch(function () { /* skipped: stopIntro already showed everything */ });
  }

  /* ================================================================== DECK */
  var pagesEl = $('#pages');
  function pageEl(i) { return document.getElementById(seq[i].id); }

  function leavePage() {
    if (pos < 0) return;
    var p = pageEl(pos);
    if (!p) return;
    closeFloats(p);
    hideTip();
  }

  function enterAnim(p) {
    $$('.in', p).forEach(function (el, k) {
      if (el._in) el._in.cancel();
      if (rm()) return;
      // once finished the animation is dropped, so Safari does not keep the box on its own layer
      el._in = el.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }],
        { duration: 480, delay: 80 + k * 70, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
      el._in.onfinish = function () { this.cancel(); };
    });
  }

  function showPage(i, opts) {
    opts = opts || {};
    if (i < 1 || i >= seq.length) return;
    if (pos >= 0 && pos !== i) leavePage();
    pos = i;
    var s = seq[i], p = pageEl(i);
    $$('.page.is-current').forEach(function (o) { if (o !== p) o.classList.remove('is-current'); });
    p.classList.add('is-current');
    if (fluid) window.scrollTo(0, 0);
    enterWidgets(p, opts.dir < 0 || fluid);
    resetSteps(p, opts.dir < 0 || fluid);
    enterAnim(p);
    visited[s.item.id] = true;
    updateHud();
    setHash(s.id);
    live(s.item.title + (s.item.pages.length > 1 ? ', part ' + (s.pi + 1) + ' of ' + s.item.pages.length : ''));
  }
  // the address bar follows the page, so a reload (or a shared link) opens the same page
  function setHash(id) {
    try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch (e) { /* file:// in some browsers */ }
  }

  function go(i, dir) {
    if (busy || i < 0 || i >= seq.length || i === pos) return;
    if (i === 0) { toTitle(); return; }
    var sameItem = pos >= 0 && seq[i].item === seq[pos].item;
    if (sameItem || fxOff()) { showPage(i, { dir: dir }); return; }
    busy = true;
    wipe(function () { showPage(i, { dir: dir }); }).then(function () { busy = false; });
  }

  function next() {
    if (screen !== 'deck') return;
    var st = nextStep(pageEl(pos));
    if (st) { doStep(st); return; }
    if (pos < seq.length - 1) go(pos + 1, 1);
  }
  function prev() {
    if (screen !== 'deck') return;
    if (pos > 1) go(pos - 1, -1);
    else toLibrary();
  }

  /* ---------- steps: revealed one at a time with Next ---------- */
  var REVEAL = '.quest, .toast, .regime, .node, .gate, .fz, .g-mark, .chest';
  function steps(p) {
    return $$('[data-step]', p).sort(function (a, b) { return (+a.dataset.step) - (+b.dataset.step); });
  }
  function nextStep(p) {
    var all = steps(p);
    for (var i = 0; i < all.length; i++) if (!all[i].classList.contains('is-done')) return all[i];
    return null;
  }
  function resetSteps(p, revealAll) {
    steps(p).forEach(function (el) {
      el.classList.remove('is-done', 'shown');
      el.classList.toggle('pending', el.matches(REVEAL));
    });
    closeFloats(p);
    resetPage(p);
    if (revealAll) steps(p).forEach(function (el) { doStep(el, true); });
  }
  function doStep(el, instant) {
    var p = el.closest('.page');
    if (el.classList.contains('is-done')) { toggleStep(el); return; }
    el.classList.remove('pending');
    el.classList.add('is-done');
    if (!instant && !rm()) {
      el.classList.add('shown');
      // the reveal animation is removed when it ends, for the same reason as the entry animation
      el.addEventListener('animationend', function done(e) { if (e.target === el) { el.classList.remove('shown'); el.removeEventListener('animationend', done); } });
    }
    var id = p.id;
    if (id === 'p-serious') cutCubes(true, instant);
    if (el.id === 'lever') setLever(true);
    if (id === 'p-mee') craftIt(instant);
    if (id === 'p-codebook') invExample(true);
    if (el.classList.contains('node')) powerCircuit(instant);
    if (el.classList.contains('g-mark') && el.closest('#g-f1')) $('#g-f1').classList.add('filled');
    if (el.dataset.map) mapPhase(el.dataset.map, +el.dataset.phase, instant);
    if (el.dataset.hb) hbPhase(+el.dataset.hb);
    if (el.classList.contains('gate')) { if (!$$('.gate[data-step]:not(.is-done)').length) $('#gates').classList.add('done'); }
    if (el.classList.contains('chest')) openChest(instant);
    if (el.classList.contains('toast')) $('.toasts').classList.toggle('all-done', !$$('.toast:not(.is-done)').length);
    // a file icon opens its window; when the page is shown already complete (going back, phones) it stays closed
    if (el.matches('.file[data-open]')) { if (instant) el.classList.add('is-done'); else openWin(el.dataset.open, el); }
  }
  // a second press on some steps undoes them, so they can be shown again
  function toggleStep(el) {
    var id = el.closest('.page').id;
    if (el.matches('.file[data-open]')) { var w = document.getElementById(el.dataset.open); if (w.hidden) openWin(w.id, el); else w.hidden = true; return; }
    if (id === 'p-serious') { var on =!$('#cuts').classList.contains('cut-open'); cutCubes(on); return; }
    if (el.id === 'lever') { setLever(el.getAttribute('aria-checked') !== 'true'); return; }
    if (id === 'p-mee') { resetCraft(); placeIngredients(true); craftIt(); return; }
    if (id === 'p-codebook') { invExample(!$('#inv').classList.contains('ex')); return; }
  }

  pagesEl.addEventListener('click', function (e) {
    var st = e.target.closest('[data-step]');
    if (!st || st.hidden) return;
    if (st.tagName === 'A') e.preventDefault();
    // reveal earlier steps of the same kind first, so Next continues from here
    var p = st.closest('.page'), n = +st.dataset.step;
    if (!st.classList.contains('is-done') && st.matches(REVEAL) && !st.matches('.fz')) {
      steps(p).forEach(function (o) { if (+o.dataset.step < n && !o.classList.contains('is-done')) doStep(o); });
    }
    doStep(st);
  });

  /* ================================================================== WIDGETS */
  function enterWidgets(p, instant) {
    $$('[data-count]', p).forEach(function (el) {
      var to = +el.dataset.count, sep = !!el.dataset.sep;
      var f = function (v) { v = Math.round(v); return sep ? v.toLocaleString('en-GB') : String(v); };
      if (instant || rm()) { el.textContent = f(to); return; }
      el.textContent = f(0);
      animate(1100, function (t) { el.textContent = f(to * (1 - Math.pow(1 - t, 3))); });
    });
    if (p.id === 'p-mee') placeIngredients(instant);
    if (p.id === 'p-corpus') buildStacks(instant);
    if (p.id === 'p-stars') growBars(instant);
    if (p.id === 'p-free') drawNet(instant);
  }
  function resetPage(p) {
    if (p.id === 'p-serious') { buildCubes(); cutCubes(false, true); }
    if (p.id === 'p-trial') setLever(false);
    if (p.id === 'p-mee') { /* reset happens in placeIngredients */ }
    if (p.id === 'p-codebook') { buildInv(); invExample(false); }
    if (p.id === 'p-pipeline') powerCircuit(true);
    if (p.id === 'p-gate') $('#g-f1').classList.remove('filled');
    if (p.id === 'p-thin') mapPhase('thin', 0, true);
    if (p.id === 'p-adults') mapPhase('adults', 0, true);
    if (p.id === 'p-stars') hbPhase(0);
    if (p.id === 'p-align') buildAbars();
    if (p.id === 'p-gap') $('#gates').classList.remove('done');
    if (p.id === 'p-slides') { $('#chest-box').classList.remove('open'); }
    if (p.id === 'p-answers') $('.toasts').classList.remove('all-done');
  }

  /* --- 01 two blocks, cut in half --- */
  var cubesBuilt = false;
  function noiseTex(w, h, seed, fn) { return url(tex(w, h, seed, fn)); }
  function chocolate(r) { var t = r(); return t < .16 ? '#5e3622' : t < .3 ? '#a76b43' : '#7a4a2e'; }
  function broccoli(r) { var t = r(); return t < .2 ? '#56703a' : t < .34 ? '#a9bf72' : '#7f9b4e'; }
  function mixed(x, y, r, seed) {
    var n = Math.sin((x + seed) * 1.3) + Math.cos((y - seed) * 1.1) + Math.sin((x + y) * .7) + (r() - .5) * 1.2;
    return n > 0 ? chocolate(r) : broccoli(r);
  }
  function buildCubes() {
    if (cubesBuilt) return;
    cubesBuilt = true;
    var S = 150, hw = S / 2, T = 20;   // cube size, half width, texels across a full face
    $$('.cut').forEach(function (fig, fi) {
      var kind = fig.dataset.kind, cube = $('.cube', fig), seed = 40 + fi * 17;
      var surface = function (w, h, s) {
        return noiseTex(w, h, s, function (x, y, r) { return kind === 'dip' ? chocolate(r) : mixed(x, y, r, s); });
      };
      var section = function (s) {
        return noiseTex(T, T, s, function (x, y, r) {
          if (kind === 'dip') return (x < 2 || y < 2 || x > T - 3 || y > T - 3) ? chocolate(r) : broccoli(r);
          return mixed(x, y, r, s);
        });
      };
      ['l', 'r'].forEach(function (side, si) {
        var half = document.createElement('div');
        half.className = 'half half-' + side;
        var faces = [
          // [width, height, transform, texture]
          [hw, S, 'translateZ(' + hw + 'px)', surface(T / 2, T, seed + si * 7 + 1)],
          [hw, S, 'rotateY(180deg) translateZ(' + hw + 'px)', surface(T / 2, T, seed + si * 7 + 2)],
          [S, S, 'rotateY(90deg) translateZ(' + (hw / 2) + 'px)', side === 'l' ? section(seed + 3) : surface(T, T, seed + si * 7 + 3)],
          [S, S, 'rotateY(-90deg) translateZ(' + (hw / 2) + 'px)', side === 'r' ? section(seed + 3) : surface(T, T, seed + si * 7 + 4)],
          [hw, S, 'rotateX(90deg) translateZ(' + hw + 'px)', surface(T / 2, T, seed + si * 7 + 5)],
          [hw, S, 'rotateX(-90deg) translateZ(' + hw + 'px)', surface(T / 2, T, seed + si * 7 + 6)]
        ];
        // the top of a chocolate-dipped block shows chocolate only; the section face of the left half is what the cut reveals
        half.innerHTML = faces.map(function (f) {
          return '<i class="face" style="width:' + f[0] + 'px;height:' + f[1] + 'px;left:' + (-f[0] / 2) + 'px;top:' + (-f[1] / 2) + 'px;transform:' + f[2] + ';background-image:' + f[3] + '"></i>';
        }).join('');
        cube.appendChild(half);
      });
    });
  }
  function cutCubes(open, instant) {
    buildCubes();
    $('#cuts').classList.toggle('cut-open', open);
    $$('.cut').forEach(function (fig, k) {
      var l = $('.half-l', fig), r = $('.half-r', fig);
      var tr = instant || rm() ? 'none' : '';
      l.style.transition = r.style.transition = tr;
      if (!instant && !rm()) { l.style.transitionDelay = r.style.transitionDelay = (k * 260) + 'ms'; }
      l.style.transform = 'translateX(' + (open ? -64 : -37.5) + 'px)';
      r.style.transform = open ? 'translateX(96px) translateY(-6px) rotateY(14deg)' : 'translateX(37.5px)';
    });
    $('#cut-go').textContent = open ? 'Put back' : 'Cut';
  }

  /* --- 01 the lever --- */
  function setLever(on) {
    var lv = $('#lever'), win = lv.closest('.lever-win');
    lv.setAttribute('aria-checked', on ? 'true' : 'false');
    win.classList.toggle('on', on);
    $$('#cmp dd').forEach(function (dd, k) {
      var txt = on ? dd.dataset.b : dd.dataset.a;
      if (dd.textContent === txt) return;
      dd.textContent = txt;
      if (!rm()) { dd.classList.remove('flip'); void dd.offsetWidth; dd.style.animationDelay = (k * 70) + 'ms'; dd.classList.add('flip'); }
    });
  }

  /* --- 02 crafting --- */
  var CRAFT = [
    { spr: 'grass', name: 'Minecraft’s open-ended building' },
    { spr: 'code', name: 'Coding tools' },
    { spr: 'book', name: 'Lesson content' },
    { spr: 'board', name: 'Classroom management' }
  ];
  var craftTimers = [];
  function resetCraft() {
    craftTimers.forEach(clearTimeout); craftTimers = [];
    $$('#craft .cr-grid .slot').forEach(function (s) { s.innerHTML = ''; });
    $('#craft .slot-out').innerHTML = '';
    $('#craft').classList.remove('made');
    $$('#cr-legend li').forEach(function (li) { li.classList.remove('on'); });
  }
  function placeIngredients(instant) {
    resetCraft();
    var slots = $$('#craft .cr-grid .slot');
    CRAFT.forEach(function (c, i) {
      var put = function () {
        slots[i].innerHTML = sprImg(c.spr, 4, instant || rm() ? '' : 'pop');
        $('#cr-legend li[data-i="' + i + '"]').classList.add('on');
      };
      if (instant || rm()) put(); else craftTimers.push(setTimeout(put, 500 + i * 380));
    });
  }
  function craftIt(instant) {
    var go = function () {
      $$('#craft .cr-grid .slot').forEach(function (s, i) { if (!s.innerHTML) { s.innerHTML = sprImg(CRAFT[i].spr, 4); $('#cr-legend li[data-i="' + i + '"]').classList.add('on'); } });
      $('#craft').classList.add('made');
      var out = function () { $('#craft .slot-out').innerHTML = sprImg('mee', 5, instant || rm() ? '' : 'pop'); $('#cr-legend .cr-out').classList.add('on'); };
      if (instant || rm()) out(); else craftTimers.push(setTimeout(out, 720));
    };
    craftTimers.forEach(clearTimeout); craftTimers = [];
    go();
  }
  $('#craft').addEventListener('pointerover', function (e) {
    var s = e.target.closest('.slot'); if (!s) return;
    if (s.classList.contains('slot-out')) { if (s.innerHTML) showTip('<b>Minecraft Education</b>Released by Mojang and Microsoft in 2016', s); return; }
    var c = CRAFT[+s.dataset.i]; if (c && s.innerHTML) showTip('<b>' + c.name + '</b>', s);
  });
  $('#craft').addEventListener('pointerout', hideTip);

  /* --- 04 stacked blocks --- */
  function buildStacks(instant) {
    var box = $("#stacks"), r = WG.corpus.ratings, BLK = 22;
    var html = '';
    r.forEach(function (c, i) {
      var full = Math.floor(c / 1000), part = (c % 1000) / 1000, blocks = '';
      for (var b = 0; b < full; b++) blocks += '<i class="blk s' + (i + 1) + '" style="--k:' + b + '"></i>';
      if (part > 0.02) blocks += '<i class="blk part s' + (i + 1) + '" style="--k:' + full + ';height:' + Math.max(4, Math.round((BLK - 2) * part)) + 'px"></i>';
      var hgt = full * BLK + (part > 0.02 ? Math.round((BLK - 2) * part) + 2 : 0);
      html += '<div class="stk">' + blocks + '<span class="stk-n" style="bottom:' + (hgt + 10) + 'px">' + fmt(c) + '</span></div>';
    });
    box.innerHTML = html;
    var x = box.nextElementSibling;
    if (!x || !x.classList.contains('stk-x')) {
      x = document.createElement('div'); x.className = 'stk-x';
      x.innerHTML = [1, 2, 3, 4, 5].map(function (n) { return '<span>' + n + sprImg('star', 1.5) + '</span>'; }).join('');
      box.parentNode.insertBefore(x, box.nextSibling);
    }
    if (instant || rm()) return;
    $$('.blk', box).forEach(function (b, k) {
      var col = b.parentNode, idx = Array.prototype.indexOf.call(col.parentNode.children, col);
      b.animate([{ opacity: 0, translate: '0 -40px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 300 + idx * 90 + (+b.style.getPropertyValue('--k')) * 40, easing: 'steps(4)', fill: 'backwards' });
    });
    $$('.stk-n', box).forEach(function (n, k) { n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 700 + k * 90 + 500, fill: 'backwards' }); });
  }

  /* --- 05 inventory --- */
  var invBuilt = false;
  function buildInv() {
    if (invBuilt) return;
    invBuilt = true;
    $('#inv').innerHTML = WG.cats.map(function (c, i) {
      return '<button class="slot" type="button" role="option" data-i="' + i + '" aria-label="' + c.name + '">' + sprImg(c.icon, 4) + '</button>';
    }).join('');
    var show = function (i) {
      var c = WG.cats[i];
      $('#inv .slot.sel') && $('#inv .slot.sel').classList.remove('sel');
      $('#inv .slot[data-i="' + i + '"]').classList.add('sel');
      $('#inv-info .ii-name').innerHTML = c.name + '<small>' + c.code + '</small>';
      $('#inv-info .ii-def').textContent = c.def;
    };
    $('#inv').addEventListener('pointerover', function (e) { var s = e.target.closest('.slot'); if (s) show(+s.dataset.i); });
    $('#inv').addEventListener('focusin', function (e) { var s = e.target.closest('.slot'); if (s) show(+s.dataset.i); });
    $('#inv').addEventListener('click', function (e) { var s = e.target.closest('.slot'); if (s) show(+s.dataset.i); });
  }
  var EXAMPLE = ['access', 'tech', 'free'];
  function invExample(on) {
    buildInv();
    var inv = $('#inv');
    inv.classList.toggle('ex', on);
    $$('.slot', inv).forEach(function (s) {
      var hit = on && EXAMPLE.indexOf(WG.cats[+s.dataset.i].id) >= 0;
      s.classList.toggle('hl', hit);
      s.classList.toggle('sel', hit);
    });
    if (on) {
      $('#inv-info .ii-name').innerHTML = 'Example';
      $('#inv-info .ii-def').textContent = 'A review describing a school-account failure, a crash and a comparison with regular Minecraft: access and licence, technical problems, free Minecraft.';
      $('.inv-go').textContent = 'Clear';
    } else {
      $('#inv-info .ii-name').innerHTML = 'Point at a category';
      $('#inv-info .ii-def').textContent = 'Each slot is one of the fifteen categories. Its name and definition appear here.';
      $('.inv-go').textContent = 'Example review';
    }
  }

  /* --- 06 circuit --- */
  function powerCircuit() {
    var nodes = $$('#circuit .node'), on = nodes.filter(function (n) { return n.classList.contains('is-done'); }).length;
    $('#circuit .dust').style.width = on <= 1 ? '0' : ((on - 1) / (nodes.length - 1) * 100) + '%';
  }

  /* --- review maps: one square per ten reviews --- */
  var MAPS = {
    thin:   { canvas: '#map-thin', phases: [[], [[0, 1057, '#e3a6c1']], [[0, 1057, '#e3a6c1'], [0, 786, '#9e3d6b']]] },
    adults: { canvas: '#map-adults', phases: [[], [[0, 40, '#c45c8a']], [[0, 40, '#c45c8a'], [40, 47, '#e8a44a']]] }
  };
  var N = 52, CELLS = 2704, CS = 8;
  var mapState = {};
  function mapBase(seed) {
    var r = rng(seed), base = [];
    for (var i = 0; i < CELLS; i++) { var t = r(); base.push(t < .18 ? '#e7dccb' : t < .32 ? '#f3ecdf' : '#eee5d6'); }
    return base;
  }
  function mapColors(key, phase) {
    var st = mapState[key], cols = st.base.slice();
    (MAPS[key].phases[phase] || []).forEach(function (rg) { for (var i = rg[0]; i < rg[1]; i++) cols[i] = rg[2]; });
    return cols;
  }
  function drawMap(key, cols) {
    var c = $(MAPS[key].canvas), x = c.getContext('2d');
    x.fillStyle = '#d8ccb8'; x.fillRect(0, 0, c.width, c.height);
    for (var i = 0; i < CELLS; i++) {
      x.fillStyle = cols[i];
      x.fillRect((i % N) * CS, Math.floor(i / N) * CS, CS - 1, CS - 1);
    }
  }
  function mapPhase(key, phase, instant) {
    if (!mapState[key]) mapState[key] = { base: mapBase(key === 'thin' ? 71 : 72), cur: null, raf: 0 };
    var st = mapState[key], to = mapColors(key, phase), from = st.cur || mapColors(key, 0);
    var win = $(MAPS[key].canvas).closest('.map-win');
    win.classList.toggle('chat-on', key === 'thin' && phase >= 1);
    win.classList.toggle('ph1', phase >= 1); win.classList.toggle('ph2', phase >= 2);
    cancelAnimationFrame(st.raf);
    if (instant || rm()) { st.cur = to; drawMap(key, to); return; }
    // cells change in random order, like chunks loading
    var order = [], r = rng(phase * 31 + 7), changed = [];
    for (var i = 0; i < CELLS; i++) if (from[i] !== to[i]) changed.push(i);
    for (var j = changed.length - 1; j > 0; j--) { var k = Math.floor(r() * (j + 1)); var tmp = changed[j]; changed[j] = changed[k]; changed[k] = tmp; }
    order = changed;
    var cur = from.slice(), t0 = performance.now(), dur = 700;
    (function tick() {
      var t = clamp((performance.now() - t0) / dur, 0, 1), n = Math.floor(order.length * t);
      for (var q = 0; q < n; q++) cur[order[q]] = to[order[q]];
      st.cur = cur.slice();
      drawMap(key, cur);
      if (t < 1) st.raf = requestAnimationFrame(tick); else { st.cur = to; drawMap(key, to); }
    })();
  }

  /* --- 08 bars by star rating --- */
  var barsBuilt = false;
  function growBars(instant) {
    var box = $('#hbars'), max = WG.cats[0].n;
    if (!barsBuilt) {
      barsBuilt = true;
      box.innerHTML = WG.cats.map(function (c, i) {
        var sum = c.stars.reduce(function (a, b) { return a + b; }, 0);
        var segs = c.stars.map(function (v, k) { return '<i class="s' + (k + 1) + '" style="width:' + (v / sum * 100) + '%"></i>'; }).join('');
        var key = (c.id === 'access' || c.id === 'tech') ? ' key' : '';
        return '<div class="hb-row' + key + '" data-i="' + i + '"><span class="hb-name">' + c.name + '</span><span class="hb-track"><span class="hb-bar" data-w="' + (c.n / max * 100) + '">' + segs + '</span></span><span class="hb-n">' + fmt(c.n) + '</span></div>';
      }).join('');
      box.addEventListener('pointerover', function (e) {
        var row = e.target.closest('.hb-row'); if (!row) return;
        var c = WG.cats[+row.dataset.i];
        showTip('<b>' + c.name + '</b>' + fmt(c.n) + ' reviews' + (c.mean ? ', mean rating ' + c.mean.toFixed(2) : '') +
          '<small>' + c.stars.map(function (v, k) { return (k + 1) + ' star' + (k ? 's' : '') + ' ' + v + '%'; }).join(', ') + '</small>', $('.hb-bar', row));
      });
      box.addEventListener('pointerout', function (e) { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.hb-row')) hideTip(); });
    }
    var bars = $$('.hb-bar', box);
    bars.forEach(function (b) { b.style.transition = 'none'; b.style.width = '0'; });
    void box.offsetWidth;
    bars.forEach(function (b, k) {
      b.style.transition = (instant || rm()) ? 'none' : '';
      b.style.transitionDelay = (instant || rm()) ? '' : (200 + k * 45) + 'ms';
      b.style.width = b.dataset.w + '%';
    });
  }
  function hbPhase(n) {
    var box = $('#hbars');
    box.classList.toggle('one', n >= 1);
    box.classList.toggle('spot', n >= 2);
    $$('#p-stars .stat').forEach(function (s) { s.classList.toggle('hot', n >= 2); });
  }

  /* --- 09 alignment bars --- */
  var ALIGN_NOTE = {
    class: function (a) { return a[0] + '% agreement'; },
    worlds: function (a) { return a[0] + '% agreement'; },
    multi: function (a) { return a[0] + '% agree, ' + a[2] + '% disagree'; },
    access: function (a) { return a[2] + '% disagreement'; },
    tech: function (a) { return a[2] + '% disagreement'; }
  };
  var abarsBuilt = false;
  function buildAbars() {
    if (abarsBuilt) return;
    abarsBuilt = true;
    var byKey = {}; WG.cats.forEach(function (c) { byKey[c.id] = c; });
    $$('.abar').forEach(function (el) {
      var c = byKey[el.dataset.c], a = c.align, sum = a.reduce(function (x, y) { return x + y; }, 0);
      el.innerHTML = '<p class="ab-name"><span>' + c.name + '</span><b>' + ALIGN_NOTE[c.id](a) + '</b></p><div class="ab-bar">' +
        a.map(function (v, k) { return v ? '<i class="al' + k + '" style="width:' + (v / sum * 100) + '%"></i>' : ''; }).join('') + '</div>';
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', c.name + ': agreement ' + a[0] + '%, mixed ' + a[1] + '%, disagreement ' + a[2] + '%, cannot be compared ' + a[3] + '%.');
    });
  }

  /* --- 10 co-occurrence lines --- */
  var NET = [
    { k: 'pos', n: 1540, pts: [[138, 196], [300, 196], [300, 46], [462, 46]] },
    { k: 'feat', n: 528, pts: [[138, 214], [462, 214]] },
    { k: 'access', n: 493, pts: [[138, 228], [300, 228], [300, 354], [462, 354]] }
  ];
  function drawNet(instant) {
    var svg = $('#net .net-svg'), html = '';
    NET.forEach(function (l, i) {
      var w = Math.max(8, l.n / 1540 * 28), d = 'M' + l.pts.map(function (p) { return p.join(' '); }).join('L');
      var len = 0; for (var j = 1; j < l.pts.length; j++) len += Math.abs(l.pts[j][0] - l.pts[j - 1][0]) + Math.abs(l.pts[j][1] - l.pts[j - 1][1]);
      html += '<path class="ln" d="' + d + '" stroke-width="' + (w + 6) + '"/>';
      html += '<path class="lf" d="' + d + '" stroke="' + (i === 0 ? '#c45c8a' : i === 1 ? '#e8a44a' : '#9e3d6b') + '" stroke-width="' + w + '" stroke-dasharray="' + len + '" stroke-dashoffset="' + (instant || rm() ? 0 : len) + '" data-len="' + len + '"/>';
    });
    NET.forEach(function (l) {
      var p = l.pts[l.pts.length - 1], lx = 352, ly = p[1];
      html += '<g class="lb"><rect x="' + (lx - 4) + '" y="' + (ly - 17) + '" width="78" height="34"/><text x="' + (lx + 35) + '" y="' + (ly + 8) + '" text-anchor="middle">' + fmt(l.n) + '</text></g>';
    });
    svg.innerHTML = html;
    if (instant || rm()) return;
    var lines = $$('.lf', svg);
    void svg.getBoundingClientRect();
    lines.forEach(function (ln, k) { setTimeout(function () { ln.style.strokeDashoffset = 0; }, 350 + k * 260); });
    $$('.lb', svg).forEach(function (g, k) { g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 900 + k * 260, fill: 'backwards' }); });
  }

  /* --- 15 the chest --- */
  function openChest(instant) {
    var box = $('#chest-box');
    if (instant || rm()) { box.classList.add('open'); return; }
    setTimeout(function () { box.classList.add('open'); }, 320);
  }

  /* ================================================================== HUD */
  var hb = $('#hb-slots');
  function buildHotbar() {
    var lastGroup = null;
    items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button';
      var g = it.group || (it.kind === 'title' ? 'title' : 'end');
      b.className = 'hb' + (i > 0 && g !== lastGroup ? ' gap' : '');
      lastGroup = g;
      b.dataset.id = it.id;
      b.setAttribute('aria-label', (it.kind === 'title' ? '' : it.num + '. ') + it.title);
      b.innerHTML = sprImg(it.icon, 2);
      hb.appendChild(b);
    });
    hb.addEventListener('click', function (e) {
      var b = e.target.closest('.hb'); if (!b) return;
      var idx = seqIndex(b.dataset.id, 0);
      hideTip();
      if (idx === 0) toTitle(); else go(idx, idx > pos ? 1 : -1);
    });
    hb.addEventListener('pointerover', function (e) {
      var b = e.target.closest('.hb'); if (!b) return;
      var it = byId[b.dataset.id];
      showTip('<b>' + (it.kind === 'title' ? '' : it.num + ' ') + it.title + '</b>' + (it.group ? WG.groups[it.group].title : ''), b);
    });
    hb.addEventListener('pointerout', hideTip);
  }
  function updateHud() {
    var s = seq[pos];
    $$('.hb', hb).forEach(function (b) {
      b.classList.toggle('cur', b.dataset.id === s.item.id);
      b.classList.toggle('seen', !!visited[b.dataset.id]);
    });
    $('#xp-fill').style.width = (pos / (seq.length - 1) * 100) + '%';
    var nb = $('#btn-next'), lbl = $('#next-lbl');
    if (pos >= seq.length - 1) { nb.disabled = true; lbl.textContent = 'Next'; }
    else {
      nb.disabled = false;
      var n = seq[pos + 1];
      lbl.textContent = n.item === s.item ? 'Next' : 'Next: ' + n.item.title;
    }
  }
  $('#btn-next').addEventListener('click', next);
  $('#btn-prev').addEventListener('click', prev);

  /* ================================================================== SETTINGS, FULLSCREEN, BLACKOUT */
  var settings = $('#settings');
  function openSettings() { settings.hidden = false; $('#opt-motion').focus(); }
  function closeSettings() { settings.hidden = true; }
  $('#opt-motion').addEventListener('change', function (e) { prefs.reduceMotion = e.target.checked; savePrefs(); applyPrefs(); });
  function toggleFullscreen() {
    var d = document;
    if (!d.fullscreenElement && !d.webkitFullscreenElement) {
      var el = d.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen || function () {}).call(el);
    } else (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d);
  }
  var blackout = $('#blackout');
  blackout.addEventListener('click', function () { blackout.hidden = true; });

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]');
    if (!a) return;
    var act = a.dataset.act;
    if (act === 'library') toLibrary();
    if (act === 'settings') openSettings();
    if (act === 'settings-close') closeSettings();
  });
  $('#btn-start').addEventListener('click', startGame);

  /* ================================================================== KEYBOARD */
  var order = items.map(function (it) { return it.id; });
  function moveSel(d) {
    var i = selId ? order.indexOf(selId) : (d > 0 ? -1 : order.length);
    i = clamp(i + d, 0, order.length - 1);
    if (popupOpen()) closePopup(true);
    select(order[i]);
    revealCase(order[i]);
    caseEls[order[i]].focus({ preventScroll: true });
  }

  var NAV_KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'PageDown', 'PageUp', ' ', 'Enter', 'Escape', 'm', 'M', 'Home', 'End', 'Backspace'];
  document.addEventListener('keydown', function (e) { onKey(e.key, e, 0); });
  function onKey(k, e, tries) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var act = document.activeElement;
    if (busy && NAV_KEYS.indexOf(k) >= 0) {
      e.preventDefault();
      if (tries < 24) setTimeout(function () { onKey(k, { preventDefault: function () {} }, tries + 1); }, 150);
      return;
    }
    if (!blackout.hidden) { blackout.hidden = true; e.preventDefault(); return; }
    if (!lb.hidden) { if (k === 'Escape' || k === 'Enter' || k === ' ') { closeLightbox(); e.preventDefault(); } return; }
    if (!settings.hidden) { if (k === 'Escape' || k === 's' || k === 'S') { closeSettings(); e.preventDefault(); } return; }
    if (k === 'f' || k === 'F') { toggleFullscreen(); return; }
    if (k === 'b' || k === 'B') { blackout.hidden = false; return; }
    if (k === 's' || k === 'S') { openSettings(); e.preventDefault(); return; }

    if (screen === 'title') {
      if (k === 'Enter' || k === ' ' || k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); startGame(); }
      return;
    }

    if (screen === 'library') {
      var onButton = act && act.closest && act.closest('#popup button');
      if (k === 'Escape') { if (popupOpen()) closePopup(); else select(null); e.preventDefault(); return; }
      if (k === 'ArrowDown') { e.preventDefault(); moveSel(1); return; }
      if (k === 'ArrowUp') { e.preventDefault(); moveSel(-1); return; }
      if (k === 'Enter') {
        if (onButton) return;
        e.preventDefault();
        if (popupOpen() && popId) openItem(popId, 0);
        else if (selId) openPopup(selId);
        else continueFromLibrary();
        return;
      }
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') {
        e.preventDefault();
        if (popupOpen() && popId) openItem(popId, 0);
        else if (selId && selId !== 'title') openItem(selId, 0);
        else continueFromLibrary();
        return;
      }
      if (k === 'ArrowLeft' || k === 'PageUp') {
        e.preventDefault();
        if (pos > 0) enterDeck(pos, caseEls[seq[pos].item.id]);
        return;
      }
      if (k === 'Home') toTitle();
      return;
    }

    if (screen === 'deck') {
      // keys on a focused control inside a page act on that control
      if ((k === ' ' || k === 'Enter') && act && act.closest && act.closest('.page button, .page a')) return;
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { e.preventDefault(); next(); return; }
      if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); prev(); return; }
      if (k === 'Escape') {
        var open = $$('.page.is-current .win-float').filter(function (w) { return !w.hidden; });
        if (open.length) { open.forEach(function (w) { w.hidden = true; }); return; }
        toLibrary(); return;
      }
      if (k === 'm' || k === 'M') { toLibrary(); return; }
      if (k === 'Home') { toTitle(); return; }
      if (k === 'End') go(seq.length - 1, 1);
    }
  }

  /* ================================================================== BOOT */
  TITLE_TEXT = $$('.scr-title .tt').map(function (t) { return t.textContent; });
  buildTextures();
  paintSprites(document);
  window.addEventListener('resize', fit);
  fit();
  applyPrefs();
  buildShelf();
  buildHotbar();
  var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, wait(1500)]).then(function () {
    var h = location.hash.slice(1), idx = seqIndex.apply(null, (function () {
      for (var i = 1; i < seq.length; i++) if (seq[i].id === h) return [seq[i].item.id, seq[i].pi];
      return ['', 0];
    })());
    if (idx > 0) { stopIntro(); refreshLibrary(); show('deck'); showPage(idx, { dir: 1 }); return; }
    if (h === 'library') { stopIntro(); refreshLibrary(); show('library'); return; }
    intro();
  });

})();
