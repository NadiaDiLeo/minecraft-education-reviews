/* Minecraft Education in user reviews. Dataset explorer.
   Reads the two CSV files from the main folder of the repository, then filters, counts and draws
   everything in the browser. Plain script, no build step and no libraries. */
(function () {
  'use strict';

  var WG = window.WG, PX = WG.px;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var fmt = function (v) { return Math.round(v).toLocaleString('en-GB'); };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FILES = [
    { url: '../minecraft_education_reviews.csv', src: 0, est: 6749077 },
    { url: '../minecraft_education_validation_set.csv', src: 1, est: 51564 }
  ];
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pct(a, b) {
    if (!b) return '0%';
    var p = a / b * 100;
    if (p > 0 && p < 1) return (p < .1 ? '<0.1' : p.toFixed(1)) + '%';
    if (p > 99 && p < 100) return (p > 99.9 ? '>99.9' : p.toFixed(1)) + '%';
    return Math.round(p) + '%';
  }
  function abbr(n) { return n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n); }

  // next frame, with a timer fallback so a throttled tab never stalls the page
  function frame(fn) { var done = false, go = function () { if (!done) { done = true; fn(); } }; requestAnimationFrame(go); setTimeout(go, 80); }

  /* ================================================================== VOCABULARIES */
  var CATS = WG.cats, NC = CATS.length;
  var CAT_CODE = {}, CAT_ID = {};
  CATS.forEach(function (c, i) { c.i = i; CAT_CODE[c.code] = i; CAT_ID[c.id] = i; });

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var Y0 = 2018, M0 = 8;   // the first month of the corpus: September 2018
  var YEARS = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];

  /* dimensions: k is the value in the CSV, id goes in the URL, hex colours the map and the bars */
  var DIM = {
    stars: { label: 'Stars', vals: [1, 2, 3, 4, 5].map(function (n) { return { k: String(n), id: String(n), name: n + (n > 1 ? ' stars' : ' star'), hex: ['#9e3d6b', '#c45c8a', '#e3cfc4', '#f2c98d', '#e8a44a'][n - 1], cls: 's' + n }; }) },
    sent: { label: 'Sentiment', vals: [
      { k: 'positive', id: 'pos', name: 'Positive', hex: '#c45c8a', cls: 'c-pos' },
      { k: 'negative', id: 'neg', name: 'Negative', hex: '#4a4246', cls: 'c-neg' },
      { k: 'mixed', id: 'mix', name: 'Mixed', hex: '#e8a44a', cls: 'c-mix' },
      { k: 'neutral/unclear', id: 'unclear', name: 'Unclear', hex: '#e0dbd2', cls: 'c-neu' }] },
    align: { label: 'Store description', vals: [
      { k: 'agreement', id: 'agree', name: 'Agreement', hex: '#c45c8a', cls: 'c-agree', say: 'Agrees with the store description' },
      { k: 'mixed', id: 'mixed', name: 'Mixed', hex: '#e8a44a', cls: 'c-amix', say: 'Partly agrees with the store description' },
      { k: 'disagreement', id: 'dis', name: 'Disagreement', hex: '#4a4246', cls: 'c-dis', say: 'Contradicts the store description' },
      { k: 'not_applicable_unclear', id: 'na', name: 'Cannot be compared', hex: '#e0dbd2', cls: 'c-na', say: 'Cannot be compared with the store description' }] },
    role: { label: 'Speaker', vals: [
      { k: 'student/player', id: 'student', name: 'Student or player', hex: '#e3a6c1', cls: 'c-student' },
      { k: 'parent/caregiver', id: 'parent', name: 'Parent or caregiver', hex: '#9e3d6b', cls: 'c-parent' },
      { k: 'teacher/educator', id: 'teacher', name: 'Teacher or educator', hex: '#e8a44a', cls: 'c-teacher' },
      { k: 'unclear', id: 'unclear', name: 'Unclear', hex: '#e0dbd2', cls: 'c-runclear' }] },
    spec: { label: 'Specificity', vals: [
      { k: 'low_information', id: 'low', name: 'Low information', hex: '#e0dbd2', cls: 'c-low' },
      { k: 'general_opinion', id: 'general', name: 'General opinion', hex: '#c45c8a', cls: 'c-gen' },
      { k: 'specific_experience', id: 'specific', name: 'Specific experience', hex: '#6e2449', cls: 'c-spe' },
      { k: 'feature_request', id: 'request', name: 'Feature request', hex: '#e8a44a', cls: 'c-req' },
      { k: 'narrative', id: 'narrative', name: 'Narrative', hex: '#f9e7cb', cls: 'c-nar' }] },
    plat: { label: 'Store', vals: [
      { k: 'google_play', id: 'gp', name: 'Google Play', hex: '#c45c8a', cls: 'c-gp' },
      { k: 'apple_store', id: 'as', name: 'App Store', hex: '#e8a44a', cls: 'c-as' }] },
    year: { label: 'Year', vals: YEARS.map(function (y) { return { k: String(y), id: String(y), name: String(y) }; }) },
    src: { label: 'Coded by', vals: [
      { k: 'model', id: 'model', name: 'Model', hex: '#c45c8a', cls: 'c-model' },
      { k: 'human', id: 'human', name: 'Humans (validation set)', hex: '#e8a44a', cls: 'c-human' }] }
  };
  var DKEYS = ['stars', 'sent', 'align', 'role', 'spec', 'plat', 'year', 'src'];
  DKEYS.forEach(function (d) {
    var m = DIM[d]; m.byK = {}; m.byId = {};
    m.vals.forEach(function (v, j) { v.j = j; m.byK[v.k] = j; m.byId[v.id] = j; });
  });

  /* quotes from the talk, with the review they come from */
  var QUOTES = [
    { id: '1e4c3dec-d3fc-46e3-820e-24e22589e78e', who: 'A teacher', text: 'I use it for teaching my students learn about coding. My students love this game ... As a teacher a think this game is the best for learning' },
    { id: '5c2b6cf1-a571-4052-9fa0-4ad41df59555', who: 'A parent', text: 'i get the fact that this a education game but not being able to use with a personal account then what can the people who teach there kids from home ... i dont have a school account to log into this game to help them' },
    { id: '5bc73cde-232d-40f0-a9cb-31d314160c3d', who: 'A student', text: 'Everytime I try to load into this app it starts with the red Mojang screen then slowly fades into a black screen not allowing me to play ... I need to finish a school project on this in a week' },
    { id: 'dd83a0fc-388d-4e9a-93ab-fe7e322ebca0', who: 'A teacher', text: 'Game based education is nice but having these disconnection errors isn\'t helping them learn. EDIT: Stopped using this' },
    { id: '13933695409', who: 'A student', text: 'the game won’t let us join each other and it says outdated client when I try to join my sister' },
    { id: '13969207529', who: 'A reviewer', text: 'The real Minecraft is 7 dollars so I can’t get that ... it’s literally just two minutes of a lesson and no free will' }
  ];

  /* results of the paper, each one a starting point in the explorer */
  var FINDINGS = [
    { id: 'brief', icon: 'bubble', title: 'Most reviews say very little', text: '10,566 reviews (39%) are brief reactions such as “good” or “love it”: 74% positive, and 99% cannot be compared with the store description.', set: { cats: ['low'] } },
    { id: 'onestar', icon: 'starcrack', title: 'Where the one-star reviews gather', text: 'Of the 6,390 one-star reviews, 38% are about access and licence and 37% about technical problems.', set: { stars: ['1'] } },
    { id: 'gap', icon: 'lock', title: 'The gap opens before the lesson', text: 'Access and technical problems are coded together in 1,606 reviews, the most frequent pair. 94% of them contradict the store description.', set: { cats: ['access', 'tech'], all: true } },
    { id: 'class', icon: 'board', title: 'Classroom learning', text: '1,504 reviews describe the app as a learning tool. Mean rating 4.50, and 74% agree with the store description.', set: { cats: ['class'] } },
    { id: 'multi', icon: 'duo', title: 'Multiplayer divides', text: '1,505 reviews about playing together: 35% agree with the store description, 35% contradict it.', set: { cats: ['multi'] } },
    { id: 'free', icon: 'grass', title: 'School platform or free Minecraft?', text: '3,737 reviews (14%) compare the app with regular Minecraft, often as a free version of the game.', set: { cats: ['free'] } },
    { id: 'adults', icon: 'apple', title: 'Parents and teachers', text: 'Only 473 reviews (1.75%) come from parents or caregivers (400) and teachers (73).', set: { role: ['parent', 'teacher'] } },
    { id: 'gold', icon: 'book', title: 'The human benchmark', text: '200 reviews coded by two people, then reconciled. The model had to match them before it coded the rest.', set: { src: ['human'] } }
  ];

  var COLUMNS = [
    ['review_id', 'Identifier of the review in its store: a number on the App Store, a UUID on Google Play.'],
    ['platform', '<em>google_play</em> or <em>apple_store</em>.'],
    ['rating', 'Star rating, from 1 to 5.'],
    ['title', 'Title of the review. App Store only.'],
    ['text', 'The review, verbatim.'],
    ['date', 'Date and time of the review, UTC (ISO 8601).'],
    ['app_version', 'Version of the app the review refers to. Google Play only, often empty.'],
    ['thumbs_up', 'How many users marked the review as helpful. Google Play only.'],
    ['primary_code', 'The main category: one of the fifteen codes below.'],
    ['secondary_codes', 'Further categories, separated by a vertical bar. Often empty.'],
    ['sentiment', '<em>positive</em>, <em>negative</em>, <em>mixed</em> or <em>neutral/unclear</em>.'],
    ['specificity', '<em>low_information</em>, <em>general_opinion</em>, <em>specific_experience</em>, <em>feature_request</em> or <em>narrative</em>.'],
    ['speaker_role', '<em>student/player</em>, <em>parent/caregiver</em>, <em>teacher/educator</em> or <em>unclear</em>.'],
    ['store_description_alignment', 'Whether the review supports what the official store description promises: <em>agreement</em>, <em>mixed</em>, <em>disagreement</em> or <em>not_applicable_unclear</em>.']
  ];
  var HEADER = COLUMNS.map(function (c) { return c[0]; });

  /* ================================================================== DATA (columns) */
  var N = 0, D = {};   // D.id, D.title, D.text, D.date, D.ver, D.sec, D.low: arrays of strings; the rest typed arrays
  var NM = 0;          // months covered
  var MONTH_TOTAL, ORDERS = {}, BYID = {}, SHADE;

  function parseCSV(s) {
    var out = [], row = [], i = 0, n = s.length, c, e, k, buf;
    if (s.charCodeAt(0) === 0xFEFF) i = 1;
    while (i < n) {
      c = s.charCodeAt(i);
      if (c === 34) {
        buf = ''; e = i + 1;
        for (;;) {
          k = s.indexOf('"', e);
          if (k < 0) { buf += s.slice(e); i = n; break; }
          buf += s.slice(e, k);
          if (s.charCodeAt(k + 1) === 34) { buf += '"'; e = k + 2; } else { i = k + 1; break; }
        }
        // anything between the closing quote and the delimiter is kept
        e = i;
        while (e < n) { c = s.charCodeAt(e); if (c === 44 || c === 10 || c === 13) break; e++; }
        if (e > i) buf += s.slice(i, e);
        row.push(buf); i = e;
      } else {
        e = i;
        while (e < n) { c = s.charCodeAt(e); if (c === 44 || c === 10 || c === 13) break; e++; }
        row.push(s.slice(i, e)); i = e;
      }
      if (i >= n) break;
      c = s.charCodeAt(i);
      if (c === 44) { i++; if (i === n) row.push(''); continue; }
      if (c === 13 && s.charCodeAt(i + 1) === 10) i++;
      i++;
      out.push(row); row = [];
    }
    if (row.length) out.push(row);
    return out;
  }

  function ingest(parts) {
    var rows = [];
    parts.forEach(function (p) {
      var t = parseCSV(p.text), h = t[0].map(function (x) { return x.trim(); }), at = {};
      h.forEach(function (name, j) { at[name] = j; });
      HEADER.forEach(function (name) { if (!(name in at)) throw new Error('Column ' + name + ' is missing from one of the files.'); });
      for (var r = 1; r < t.length; r++) {
        var x = t[r];
        if (x.length < 5) continue;
        rows.push({ x: x, at: at, src: p.src });
      }
    });
    N = rows.length;
    ['id', 'title', 'text', 'date', 'ver', 'sec', 'low'].forEach(function (k) { D[k] = new Array(N); });
    D.t = new Float64Array(N); D.month = new Uint16Array(N); D.prim = new Uint8Array(N); D.mask = new Uint16Array(N);
    D.thumbs = new Int32Array(N); D.len = new Uint16Array(N);
    DKEYS.forEach(function (d) { D[d] = new Uint8Array(N); });
    var bad = 0;
    rows.forEach(function (r, i) {
      var x = r.x, at = r.at, g = function (k) { var v = x[at[k]]; return v == null ? '' : v; };
      D.id[i] = g('review_id'); D.title[i] = g('title'); D.text[i] = g('text'); D.date[i] = g('date'); D.ver[i] = g('app_version');
      D.sec[i] = g('secondary_codes');
      D.low[i] = (D.title[i] + '\n' + D.text[i]).toLowerCase();
      D.len[i] = Math.min(65535, D.text[i].length);
      var th = g('thumbs_up'); D.thumbs[i] = th === '' ? -1 : (parseInt(th, 10) || 0);
      var tm = Date.parse(D.date[i]); D.t[i] = isNaN(tm) ? 0 : tm;
      var y = +D.date[i].slice(0, 4), m = +D.date[i].slice(5, 7) - 1;
      D.month[i] = Math.max(0, (y - Y0) * 12 + m - M0);
      D.year[i] = Math.max(0, Math.min(YEARS.length - 1, y - Y0));
      D.stars[i] = Math.max(0, Math.min(4, (+g('rating') || 1) - 1));
      D.plat[i] = DIM.plat.byK[g('platform')] || 0;
      D.sent[i] = pick('sent', g('sentiment'));
      D.align[i] = pick('align', g('store_description_alignment'));
      D.role[i] = pick('role', g('speaker_role'));
      D.spec[i] = pick('spec', g('specificity'));
      D.src[i] = r.src;
      var p = CAT_CODE[g('primary_code')];
      if (p == null) { p = CAT_ID.low; bad++; }
      D.prim[i] = p;
      var mask = 1 << p;
      D.sec[i].split('|').forEach(function (c) { var j = CAT_CODE[c.trim()]; if (j != null) mask |= 1 << j; });
      D.mask[i] = mask;
      BYID[D.id[i]] = i;
    });
    function pick(d, v) { var j = DIM[d].byK[v]; return j == null ? DIM[d].vals.length - 1 : j; }
    if (bad && window.console) console.warn(bad + ' reviews with an unknown primary code');

    NM = 0; for (var i = 0; i < N; i++) if (D.month[i] + 1 > NM) NM = D.month[i] + 1;
    MONTH_TOTAL = new Int32Array(NM);
    for (i = 0; i < N; i++) MONTH_TOTAL[D.month[i]]++;
    var idx = []; for (i = 0; i < N; i++) idx.push(i);
    ORDERS.date = Int32Array.from(idx.slice().sort(function (a, b) { return D.t[a] - D.t[b]; }));
    ORDERS.stars = Int32Array.from(idx.slice().sort(function (a, b) { return D.stars[a] - D.stars[b] || D.t[a] - D.t[b]; }));
    ORDERS.cat = Int32Array.from(idx.slice().sort(function (a, b) { return D.prim[a] - D.prim[b] || D.t[a] - D.t[b]; }));
    var r = PX.rng(71); SHADE = new Uint8Array(N); for (i = 0; i < N; i++) { var q = r(); SHADE[i] = q < .2 ? 1 : q < .35 ? 2 : 0; }
  }

  /* ================================================================== STATE */
  var S = freshState();
  function freshState() {
    var s = { q: '', terms: [], cats: 0, all: false, prim: false, sel: {}, preset: null };
    DKEYS.forEach(function (d) { s.sel[d] = 0; });
    return s;
  }
  var VIEW = { color: 'stars', order: 'date', tmode: 'n', sort: 'help', seed: 1 };
  var R = null;        // the last computation
  var LIST = [];       // the matched reviews, in list order
  var shown = 0, PAGE = 20;

  function anyFilter() {
    if (S.terms.length || S.cats || S.prim) return true;
    for (var k = 0; k < DKEYS.length; k++) if (S.sel[DKEYS[k]]) return true;
    return false;
  }
  function parseTerms(q) {
    var out = [], re = /"([^"]+)"|(\S+)/g, m;
    while ((m = re.exec(q.toLowerCase()))) { var t = (m[1] || m[2]).trim(); if (t) out.push(t); }
    return out;
  }

  /* one pass over the corpus: the selection, every count shown on the page, and facet counts
     (for each filter option, how many reviews the other filters would leave) */
  function compute() {
    var terms = S.terms, nt = terms.length, cats = S.cats, all = S.all, prim = S.prim;
    var cols = DKEYS.map(function (d) { return D[d]; }), masks = DKEYS.map(function (d) { return S.sel[d]; }), nd = DKEYS.length;
    var r = {
      n: 0, sum: 0, matched: new Uint8Array(N), idx: [],
      dims: {}, facets: {}, cat: new Int32Array(NC), catStars: new Int32Array(NC * 5), catSum: new Float64Array(NC), fcat: new Int32Array(NC),
      month: new Int32Array(NM), pairs: new Int32Array(NC * NC)
    };
    DKEYS.forEach(function (d) { r.dims[d] = new Int32Array(DIM[d].vals.length); r.facets[d] = new Int32Array(DIM[d].vals.length); });
    var fac = DKEYS.map(function (d) { return r.facets[d]; }), dimc = DKEYS.map(function (d) { return r.dims[d]; });
    var i, d, fail, cm, b, j, s;
    for (i = 0; i < N; i++) {
      fail = 0;
      if (nt) { s = D.low[i]; for (j = 0; j < nt; j++) if (s.indexOf(terms[j]) < 0) { fail = 1; break; } }
      cm = prim ? (1 << D.prim[i]) : D.mask[i];
      if (cats && (all ? (cm & cats) !== cats : !(cm & cats))) fail |= 2;
      for (d = 0; d < nd; d++) if (masks[d] && !(masks[d] & (1 << cols[d][i]))) fail |= 4 << d;
      if (fail === 0) {
        r.matched[i] = 1; r.idx.push(i); r.n++;
        var st = D.stars[i]; r.sum += st + 1;
        for (d = 0; d < nd; d++) { dimc[d][cols[d][i]]++; fac[d][cols[d][i]]++; }
        r.month[D.month[i]]++;
        b = cm; while (b) { j = 31 - Math.clz32(b & -b); r.cat[j]++; r.catStars[j * 5 + st]++; r.catSum[j] += st + 1; r.fcat[j]++; b &= b - 1; }
        b = D.mask[i];
        if (b & (b - 1)) {
          var bits = []; while (b) { bits.push(31 - Math.clz32(b & -b)); b &= b - 1; }
          for (var x = 0; x < bits.length; x++) for (var y = x + 1; y < bits.length; y++) r.pairs[bits[x] * NC + bits[y]]++;
        }
      } else if ((fail & (fail - 1)) === 0) {
        if (fail === 2) { if (!all) { b = cm; while (b) { j = 31 - Math.clz32(b & -b); r.fcat[j]++; b &= b - 1; } } }
        else if (fail > 2) { d = 31 - Math.clz32(fail) - 2; fac[d][cols[d][i]]++; }
      }
    }
    return r;
  }

  /* ================================================================== RENDER */
  var pending = false;
  function update(opts) {
    opts = opts || {};
    if (opts.filter) S.preset = opts.keepPreset ? S.preset : null;
    if (pending) return;
    pending = true;
    frame(function () {
      pending = false;
      if (!N) return;
      R = compute();
      renderStatus(); renderFilters(); drawMap(); renderStars(); renderDesc(); renderCats(); renderTime(); renderPairs();
      buildList(); renderList(true); renderPreset(); writeURL();
    });
  }

  /* ---------- status ---------- */
  var shownN = 27036;
  function renderStatus() {
    var n = R.n;
    countTo($('#st-n'), shownN, n); shownN = n;
    $('#st-unit').textContent = n === 1 ? 'review' : 'reviews';
    $('#st-pct').textContent = pct(n, N);
    $('#st-mean').textContent = n ? (R.sum / n).toFixed(2) : '-';
    $('#st-xp').style.width = (n / N * 100) + '%';
    $$('.n-live').forEach(function (el) { el.textContent = fmt(n); });
    $$('.mb-u').forEach(function (el) { el.textContent = n === 1 ? 'review' : 'reviews'; });
    var chips = [];
    if (S.q.trim()) chips.push(chip('q', '', 'Text', '“' + esc(S.q.trim().replace(/^"(.*)"$/, '$1')) + '”'));
    if (S.cats) {
      CATS.forEach(function (c, i) { if (S.cats & (1 << i)) chips.push(chip('cat', i, '', PX.img(c.icon, 1) + esc(c.name))); });
      if (S.all && (S.cats & (S.cats - 1))) chips.push(chip('all', '', '', 'All of these categories'));
    }
    if (S.prim) chips.push(chip('prim', '', '', 'Primary code only'));
    DKEYS.forEach(function (d) {
      DIM[d].vals.forEach(function (v, j) { if (S.sel[d] & (1 << j)) chips.push(chip('dim', d + ':' + j, DIM[d].label, esc(v.name))); });
    });
    $('#st-chips').innerHTML = chips.length ? chips.join('') : '<span class="none">No filters: every review in the corpus.</span>';
    var nf = chips.length;
    $$('.f-count').forEach(function (el) { el.textContent = nf ? '(' + nf + ')' : ''; });
    clearTimeout(renderStatus.t);
    renderStatus.t = setTimeout(function () { $('#live').textContent = fmt(n) + (n === 1 ? ' review matches.' : ' reviews match.'); }, 700);
  }
  function chip(kind, v, k, html) {
    return '<button class="fchip" type="button" data-rm="' + kind + '" data-v="' + v + '" aria-label="Remove filter">' + (k ? '<span class="fc-k">' + k + '</span>' : '') + html + '<i><svg><use href="#i-x"/></svg></i></button>';
  }
  function countTo(el, from, to) {
    if (reduce || from === to || Math.abs(to - from) < 3) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 380;
    cancelAnimationFrame(el._raf);
    (function tick() {
      var t = Math.min(1, (performance.now() - t0) / dur), e = Math.floor(t * 8) / 8;
      el.textContent = fmt(from + (to - from) * e);
      if (t < 1) el._raf = requestAnimationFrame(tick); else el.textContent = fmt(to);
    })();
  }

  /* ---------- filters ---------- */
  function buildFilters() {
    $('#f-cats').innerHTML = CATS.map(function (c, i) {
      return '<button class="slot" type="button" data-cat="' + i + '" aria-pressed="false" aria-label="' + esc(c.name) + '">' + PX.img(c.icon, 2) + '<span class="sl-n"></span></button>';
    }).join('');
    DKEYS.forEach(function (d) {
      var box = $('.opts[data-dim="' + d + '"]');
      box.innerHTML = DIM[d].vals.map(function (v, j) {
        var lead = d === 'stars' ? PX.img('star', 1) : v.cls ? '<i class="sw ' + v.cls + '"></i>' : '';
        var name = d === 'stars' ? String(j + 1) : esc(v.name);
        return '<button class="opt" type="button" data-dim="' + d + '" data-j="' + j + '" aria-pressed="false" aria-label="' + esc(v.name) + '">' + lead + '<span>' + name + '</span><span class="o-n"></span></button>';
      }).join('');
    });
    catInfo(-1);
  }
  function renderFilters() {
    $$('#f-cats .slot').forEach(function (el) {
      var i = +el.dataset.cat, on = !!(S.cats & (1 << i)), n = R.fcat[i];
      el.setAttribute('aria-pressed', on);
      el.classList.toggle('zero', !n && !on);
      $('.sl-n', el).textContent = abbr(n);
      el.setAttribute('aria-label', CATS[i].name + ', ' + fmt(n) + ' reviews');
    });
    $$('.opt').forEach(function (el) {
      var d = el.dataset.dim, j = +el.dataset.j, on = !!(S.sel[d] & (1 << j)), n = R.facets[d][j];
      el.setAttribute('aria-pressed', on);
      el.classList.toggle('zero', !n && !on);
      $('.o-n', el).textContent = fmt(n);
    });
    $$('[data-catmode]').forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.catmode === 'all') === S.all); });
    $('#prim-only').checked = S.prim;
    if (document.activeElement !== $('#q') && $('#q').value !== S.q) $('#q').value = S.q;
    if (catInfo.cur >= 0) catInfo(catInfo.cur);
  }
  function catInfo(i) {
    catInfo.cur = i;
    var box = $('#cat-info');
    if (i < 0) {
      $('.ii-name', box).textContent = 'Point at a category';
      $('.ii-def', box).textContent = 'Each slot is one of the fifteen categories. The number is how many reviews you would get by choosing it.';
      return;
    }
    var c = CATS[i];
    $('.ii-name', box).innerHTML = esc(c.name) + (R ? ' <span style="color:#fff">' + fmt(R.fcat[i]) + '</span>' : '') + '<small>' + c.code + '</small>';
    $('.ii-def', box).textContent = c.def;
  }

  function toggleBit(v, j) { return v ^ (1 << j); }
  function setDim(d, j, solo) {
    if (solo) S.sel[d] = (S.sel[d] === (1 << j)) ? 0 : (1 << j);
    else S.sel[d] = toggleBit(S.sel[d], j);
    update({ filter: true });
  }
  function setCat(i, solo) {
    if (solo) S.cats = (S.cats === (1 << i)) ? 0 : (1 << i);
    else S.cats = toggleBit(S.cats, i);
    update({ filter: true });
  }

  /* ---------- the block map: one block per review ---------- */
  var MAP = { cols: 1, rows: 1, p: 4, cell: 3, dpr: 1, hover: -1, img: null };
  var DIMCOL = ['#ece5d9', '#e8e0d3', '#efe9df'], MAPBG = '#f6f2ea', GAPBG = '#e3dbce';
  function hexToU32(h) {
    var n = parseInt(h.slice(1), 16);
    return (255 << 24 | (n & 255) << 16 | ((n >> 8) & 255) << 8 | (n >> 16) & 255) >>> 0;
  }
  function mapPalette() {
    var key = VIEW.color, vals = DIM[key].vals;
    return { col: D[key], hex: vals.map(function (v) { return v.hex; }), u32: vals.map(function (v) { return hexToU32(v.hex); }) };
  }
  function mapLayout() {
    var cv = $('#map'), box = $('#map-box'), gut = $('#map-gutter');
    var avail = box.clientWidth - gut.offsetWidth - 8 - 2 * parseFloat(getComputedStyle(cv).marginLeft || 12);
    var dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    var css = avail >= 760 ? 4 : avail >= 520 ? 3 : 2;
    var p = Math.max(1, Math.round(css * dpr));
    var cols = Math.max(20, Math.floor(avail * dpr / p)), rows = Math.ceil(N / cols);
    MAP.cols = cols; MAP.rows = rows; MAP.p = p; MAP.dpr = dpr; MAP.cell = p >= 4 ? p - 1 : p;
    cv.width = cols * p; cv.height = rows * p;
    cv.style.width = (cols * p / dpr) + 'px'; cv.style.height = (rows * p / dpr) + 'px';
    MAP.img = null;
  }
  function drawMap() {
    if (!N) return;
    var cv = $('#map'), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    if (!MAP.img || MAP.img.width !== W || MAP.img.height !== H) MAP.img = x.createImageData(W, H);
    var buf = new Uint32Array(MAP.img.data.buffer), pal = mapPalette(), order = ORDERS[VIEW.order];
    var active = anyFilter(), m = R.matched, p = MAP.p, cell = MAP.cell, cols = MAP.cols;
    var bg = hexToU32(cell < p ? GAPBG : MAPBG), dimU = DIMCOL.map(hexToU32), mapBg = hexToU32(MAPBG);
    buf.fill(active ? mapBg : bg);
    var dot = Math.max(1, Math.floor(cell / 3)), doff = Math.floor((cell - dot) / 2);
    for (var k = 0; k < N; k++) {
      var i = order[k], cx = (k % cols) * p, cy = Math.floor(k / cols) * p, c, sz = cell, off = 0;
      if (!active || m[i]) c = pal.u32[pal.col[i]];
      else if (cell >= 3) { sz = dot; off = doff; c = dimU[1]; }
      else c = mapBg;   // too small for a dot: the block disappears
      for (var yy = 0; yy < sz; yy++) {
        var row = (cy + off + yy) * W + cx + off;
        for (var xx = 0; xx < sz; xx++) buf[row + xx] = c;
      }
    }
    x.putImageData(MAP.img, 0, 0);
    MAP.hover = -1;
    mapGutter(); mapLegend(pal, active);
    var ord = { date: 'in date order', stars: 'grouped by star rating', cat: 'grouped by primary category' }[VIEW.order];
    cv.setAttribute('aria-label', 'One block for each of the ' + fmt(N) + ' reviews, ' + ord + ', coloured by ' + DIM[VIEW.color].label.toLowerCase() + '. ' + fmt(R.n) + ' are in the selection.');
  }
  function mapCell(k, color) {
    var cv = $('#map'), x = cv.getContext('2d'), p = MAP.p;
    x.fillStyle = color;
    x.fillRect((k % MAP.cols) * p, Math.floor(k / MAP.cols) * p, MAP.cell, MAP.cell);
  }
  function mapRestore(k) {
    if (k < 0 || !MAP.img) return;
    var x = $('#map').getContext('2d'), p = MAP.p;
    x.putImageData(MAP.img, 0, 0, (k % MAP.cols) * p, Math.floor(k / MAP.cols) * p, p, p);
  }
  function mapGutter() {
    var g = $('#map-gutter'), order = ORDERS[VIEW.order], cols = MAP.cols, rowPx = MAP.p / MAP.dpr, top = parseFloat(getComputedStyle($('#map')).marginTop) || 12;
    var key = VIEW.order === 'date' ? function (i) { return D.year[i]; } : VIEW.order === 'stars' ? function (i) { return D.stars[i]; } : function (i) { return D.prim[i]; };
    var html = '', last = -999, prev = -1;
    for (var k = 0; k < N; k++) {
      var v = key(order[k]);
      if (v === prev) continue;
      prev = v;
      var y = top + Math.floor(k / cols) * rowPx;
      if (y - last < 17) continue;
      last = y;
      var lab = VIEW.order === 'date' ? String(YEARS[v]) : VIEW.order === 'stars' ? (v + 1) + PX.img('star', 1) : PX.img(CATS[v].icon, 1);
      html += '<span style="top:' + y + 'px"' + (VIEW.order === 'cat' ? ' title="' + esc(CATS[v].name) + '"' : '') + '>' + lab + '</span>';
    }
    g.innerHTML = html;
  }
  function mapLegend(pal, active) {
    var vals = DIM[VIEW.color].vals, counts = R.dims[VIEW.color];
    var html = vals.map(function (v, j) { return '<span><i class="sw" style="background:' + v.hex + '"></i>' + esc(v.name) + ' <b>' + fmt(counts[j]) + '</b></span>'; }).join('');
    if (active) html += '<span class="lg-dim"><i class="sw sw-dim"></i>Outside the selection ' + fmt(N - R.n) + '</span>';
    $('#map-legend').innerHTML = html;
  }
  function mapIndexAt(ev) {
    var cv = $('#map'), r = cv.getBoundingClientRect();
    var c = Math.floor((ev.clientX - r.left) * MAP.dpr / MAP.p), rw = Math.floor((ev.clientY - r.top) * MAP.dpr / MAP.p);
    if (c < 0 || c >= MAP.cols || rw < 0) return -1;
    var k = rw * MAP.cols + c;
    if (k >= N) return -1;
    // in a sparse selection, snap to the nearest selected block within two blocks
    if (anyFilter() && !R.matched[ORDERS[VIEW.order][k]]) {
      var best = -1, bd = 99;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        var cc = c + dx, rr = rw + dy, kk = rr * MAP.cols + cc, dd = dx * dx + dy * dy;
        if (cc < 0 || cc >= MAP.cols || rr < 0 || kk >= N || dd >= bd) continue;
        if (R.matched[ORDERS[VIEW.order][kk]]) { best = kk; bd = dd; }
      }
      if (best >= 0) return best;
    }
    return k;
  }
  function bindMap() {
    var cv = $('#map');
    cv.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch' || !N) return;
      var k = mapIndexAt(ev);
      if (k === MAP.hover) return;
      mapRestore(MAP.hover);
      MAP.hover = k;
      if (k < 0) { hideTip(); return; }
      var i = ORDERS[VIEW.order][k];
      mapCell(k, '#1a1416');
      showTip(reviewTip(i, R.matched[i] || !anyFilter()), ev.clientX, ev.clientY);
    });
    cv.addEventListener('pointerleave', function () { mapRestore(MAP.hover); MAP.hover = -1; hideTip(); });
    cv.addEventListener('click', function (ev) {
      var k = mapIndexAt(ev);
      if (k >= 0) { hideTip(); openReview(ORDERS[VIEW.order][k]); }
    });
  }
  function reviewTip(i, inSel) {
    var t = D.title[i] ? D.title[i] + ': ' : '', s = (t + D.text[i]).replace(/\s+/g, ' ');
    if (s.length > 150) s = s.slice(0, 147).replace(/\s\S*$/, '') + ' ...';
    return '<span class="t-stars">' + starsHtml(D.stars[i] + 1) + '</span><b>' + esc(CATS[D.prim[i]].name) + '</b>' +
      '<small>' + esc(DIM.plat.vals[D.plat[i]].name) + ', ' + dateShort(i) + (inSel ? '' : '. Outside the selection') + '</small><q>' + esc(s) + '</q>';
  }

  /* ---------- star stacks ---------- */
  var UNITS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  function renderStars() {
    var c = R.dims.stars, max = Math.max.apply(null, c), unit = 1;
    for (var u = 0; u < UNITS.length; u++) { unit = UNITS[u]; if (max / unit <= 14) break; }
    var box = $('#stacks'), H = box.clientHeight || 300, nb = Math.max(1, Math.ceil(max / unit));
    var bh = Math.max(4, Math.min(20, Math.floor((H - 52) / nb) - 2));
    var html = '';
    c.forEach(function (n, k) {
      var full = Math.floor(n / unit), part = (n % unit) / unit, blocks = '';
      for (var b = 0; b < full; b++) blocks += '<i class="blk s' + (k + 1) + '" style="height:' + bh + 'px"></i>';
      if (part > 0.02 || (n > 0 && full === 0)) blocks += '<i class="blk s' + (k + 1) + '" style="height:' + Math.max(3, Math.round(bh * part)) + 'px"></i>';
      var hgt = full * (bh + 2) + (part > 0.02 || (n && !full) ? Math.max(3, Math.round(bh * part)) + 2 : 0);
      var on = S.sel.stars & (1 << k);
      html += '<button class="stk' + (S.sel.stars && !on ? ' dim' : '') + '" type="button" data-star="' + k + '" aria-label="' + (k + 1) + (k ? ' stars' : ' star') + ': ' + fmt(n) + ' reviews">' + blocks +
        '<span class="stk-n" style="bottom:' + (hgt + 8) + 'px">' + fmt(n) + '<span class="stk-p">' + pct(n, R.n) + '</span></span></button>';
    });
    box.innerHTML = html;
    if (!$('#stk-x').innerHTML) $('#stk-x').innerHTML = [1, 2, 3, 4, 5].map(function (n) { return '<span>' + n + PX.img('star', 1) + '</span>'; }).join('');
    $('#stk-note').textContent = 'Each block is ' + fmt(unit) + (unit === 1 ? ' review' : ' reviews');
  }

  /* ---------- descriptor bars ---------- */
  var DESC = ['sent', 'align', 'role', 'spec', 'plat', 'src'];
  var DESC_LABEL = { sent: 'Sentiment', align: 'Against the store description', role: 'Who is writing', spec: 'Specificity', plat: 'Store', src: 'Coded by' };
  function renderDesc() {
    var n = R.n;
    $('#dbars').innerHTML = DESC.map(function (d) {
      var c = R.dims[d], vals = DIM[d].vals, sel = S.sel[d];
      var segs = vals.map(function (v, j) {
        if (!c[j]) return '';
        return '<i class="' + v.cls + (sel && !(sel & (1 << j)) ? ' off' : '') + '" style="width:' + (c[j] / (n || 1) * 100) + '%" data-dim="' + d + '" data-j="' + j + '" data-tip="' + esc('<span class="tv">' + fmt(c[j]) + '</span><b>' + v.name + '</b><small>' + pct(c[j], n) + ' of the selection</small>') + '"></i>';
      }).join('');
      var leg = vals.map(function (v, j) {
        return '<button type="button" data-dim="' + d + '" data-j="' + j + '"><i class="sw ' + v.cls + '"></i>' + esc(v.name) + ' <b>' + pct(c[j], n) + '</b></button>';
      }).join('');
      return '<div class="db"><p class="db-k"><span>' + DESC_LABEL[d] + '</span></p><div class="db-bar" role="img" aria-label="' + esc(DESC_LABEL[d] + ': ' + vals.map(function (v, j) { return v.name + ' ' + pct(c[j], n); }).join(', ')) + '">' + segs + '</div><div class="db-leg">' + leg + '</div></div>';
    }).join('');
  }

  /* ---------- category bars ---------- */
  function renderCats() {
    var max = 1, n = R.n;
    for (var i = 0; i < NC; i++) if (R.cat[i] > max) max = R.cat[i];
    var box = $('#hbars'), first = !box.children.length;
    if (first) {
      box.innerHTML = CATS.map(function (c, i) {
        return '<button class="hb-row" type="button" data-cat="' + i + '"><span class="hb-name">' + esc(c.name) + PX.img(c.icon, 1) + '</span><span class="hb-track"><span class="hb-bar">' +
          '<i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><i class="s5"></i></span></span><span class="hb-n"></span></button>';
      }).join('');
    }
    $$('.hb-row', box).forEach(function (row) {
      var i = +row.dataset.cat, cn = R.cat[i];
      row.classList.toggle('sel', !!(S.cats & (1 << i)));
      row.classList.toggle('zero', !cn);
      var bar = $('.hb-bar', row);
      bar.style.width = (cn / max * 100) + '%';
      $$('i', bar).forEach(function (seg, k) { seg.style.width = cn ? (R.catStars[i * 5 + k] / cn * 100) + '%' : '0'; });
      $('.hb-n', row).innerHTML = '<b>' + fmt(cn) + '</b> <span class="hb-pct">' + pct(cn, n) + '</span>';
      var c = CATS[i];
      row.setAttribute('aria-label', c.name + ': ' + fmt(cn) + ' reviews, ' + pct(cn, n) + ' of the selection');
      row.dataset.tip = '<span class="tv">' + fmt(cn) + '</span><b>' + esc(c.name) + '</b><small>' + pct(cn, n) + ' of the selection' + (cn ? ', mean rating ' + (R.catSum[i] / cn).toFixed(2) : '') + '</small>' +
        (cn ? '<small>' + [0, 1, 2, 3, 4].map(function (k) { return (k + 1) + (k ? ' stars ' : ' star ') + pct(R.catStars[i * 5 + k], cn); }).join(', ') + '</small>' : '');
    });
  }

  /* ---------- timeline ---------- */
  function renderTime() {
    var plot = $('#tl-plot'), share = VIEW.tmode === 'share', v = [], max = 0, peak = 0;
    for (var m = 0; m < NM; m++) {
      var x = share ? (MONTH_TOTAL[m] ? R.month[m] / MONTH_TOTAL[m] : 0) : R.month[m];
      v.push(x); if (x > max) { max = x; peak = m; }
    }
    if (plot.children.length !== NM) {
      var h = '';
      for (m = 0; m < NM; m++) { var mo = (M0 + m) % 12; h += '<span class="tl-col' + (mo === 0 ? ' y0' : '') + '" data-m="' + m + '"><i></i></span>'; }
      plot.innerHTML = h;
      var xh = '', yi = 0;
      for (m = 0; m < NM; m++) {
        var mm = (M0 + m) % 12;
        if (m === 0 || mm === 0) { xh += '<span class="' + (yi % 2 ? 'odd' : '') + '" style="left:' + (m / NM * 100) + '%">' + (Y0 + Math.floor((M0 + m) / 12)) + '</span>'; yi++; }
      }
      $('#tl-x').innerHTML = xh;
    }
    $$('.tl-col', plot).forEach(function (col, k) {
      col.firstChild.style.height = max ? (v[k] / max * 100) + '%' : '0';
      var mo = (M0 + k) % 12, yr = Y0 + Math.floor((M0 + k) / 12);
      col.dataset.tip = '<span class="tv">' + (share ? pct(R.month[k], MONTH_TOTAL[k]) : fmt(R.month[k])) + '</span><b>' + MONTH[mo] + ' ' + yr + '</b><small>' + fmt(R.month[k]) + ' of the ' + fmt(MONTH_TOTAL[k]) + ' reviews written that month</small>';
    });
    var pm = (M0 + peak) % 12, py = Y0 + Math.floor((M0 + peak) / 12);
    $('#tl-peak').innerHTML = R.n ? 'Highest: <b>' + MONTH[pm] + ' ' + py + '</b>, ' + (share ? pct(R.month[peak], MONTH_TOTAL[peak]) + ' of that month' : fmt(R.month[peak]) + ' reviews') : '';
    $('#tl-plot').setAttribute('aria-label', 'Reviews in the selection for each month from September 2018 to July 2026.');
  }

  /* ---------- pairs ---------- */
  // one hue, light to dark; the lightest step still reads against the page (checked with the dataviz validator)
  var RAMP = ['#d995b4', '#c96b96', '#b04d7b', '#8a3460', '#5e1e3e'];
  function rampIx(v, max) { if (!v) return -1; return Math.min(RAMP.length - 1, Math.floor(Math.sqrt(v / max) * RAMP.length)); }
  function renderPairs() {
    var P = R.pairs, max = 0, list = [], a, b;
    for (a = 0; a < NC; a++) for (b = a + 1; b < NC; b++) { var v = P[a * NC + b]; if (v) { list.push([a, b, v]); if (v > max) max = v; } }
    list.sort(function (x, y) { return y[2] - x[2]; });
    var selPair = S.all && popcount(S.cats) === 2 ? S.cats : 0;
    var html = '';
    for (var r = 0; r < NC; r++) {
      html += '<span class="mx-l">' + esc(CATS[r].name) + '</span>';
      for (var c = 0; c < NC; c++) {
        if (c < r) {
          var n = P[c * NC + r], ix = rampIx(n, max), sel = selPair === ((1 << r) | (1 << c));
          html += '<button class="mx-c' + (sel ? ' sel' : '') + '" type="button" data-a="' + c + '" data-b="' + r + '" style="' + (ix >= 0 ? 'background:' + RAMP[ix] : '') + '" aria-label="' + esc(CATS[r].name + ' and ' + CATS[c].name + ': ' + fmt(n) + ' reviews') + '" data-tip="' + esc(pairTip(c, r, n)) + '"></button>';
        } else if (c === r) {
          html += '<button class="mx-d' + (S.cats & (1 << r) ? ' on' : '') + '" type="button" data-cat="' + r + '" aria-label="' + esc(CATS[r].name) + '" data-tip="' + esc('<span class="tv">' + fmt(R.cat[r]) + '</span><b>' + esc(CATS[r].name) + '</b><small>Reviews in the selection with this category</small>') + '">' + PX.img(CATS[r].icon, 1) + '</button>';
        } else html += '<span class="mx-e"></span>';
      }
    }
    $('#mx').innerHTML = html;
    $('#toppairs').innerHTML = list.length ? list.slice(0, 6).map(function (p) {
      return '<li><button type="button" data-a="' + p[0] + '" data-b="' + p[1] + '"><span><span class="tp-imgs">' + PX.img(CATS[p[0]].icon, 1) + PX.img(CATS[p[1]].icon, 1) + '</span>' + esc(CATS[p[0]].name) + ' + ' + esc(CATS[p[1]].name) + '</span><span class="tp-n">' + fmt(p[2]) + '</span></button></li>';
    }).join('') : '<li class="w-note">No review in the selection has two categories.</li>';
    $('#ramp').innerHTML = max ? '<div class="ramp-bar">' + RAMP.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</div><p class="ramp-l"><span>1 review</span><span>' + fmt(max) + ' reviews</span></p>' : '';
  }
  function pairTip(a, b, n) {
    return '<span class="tv">' + fmt(n) + '</span><b>' + esc(CATS[a].name) + ' + ' + esc(CATS[b].name) + '</b><small>' +
      (R.cat[a] ? pct(n, R.cat[a]) + ' of ' + esc(CATS[a].name) : '') + (R.cat[b] ? ', ' + pct(n, R.cat[b]) + ' of ' + esc(CATS[b].name) : '') + '</small><small>Click to see these reviews</small>';
  }
  function popcount(x) { var c = 0; while (x) { x &= x - 1; c++; } return c; }

  /* ---------- the list ---------- */
  function buildList() {
    var idx = R.idx.slice(), t = D.t;
    if (VIEW.sort === 'help') idx.sort(function (a, b) { return D.thumbs[b] - D.thumbs[a] || D.len[b] - D.len[a]; });
    else if (VIEW.sort === 'new') idx.sort(function (a, b) { return t[b] - t[a]; });
    else if (VIEW.sort === 'old') idx.sort(function (a, b) { return t[a] - t[b]; });
    else if (VIEW.sort === 'long') idx.sort(function (a, b) { return D.len[b] - D.len[a]; });
    else {
      var r = PX.rng(VIEW.seed * 7919 + 13);
      for (var j = idx.length - 1; j > 0; j--) { var k = Math.floor(r() * (j + 1)), tmp = idx[j]; idx[j] = idx[k]; idx[k] = tmp; }
    }
    LIST = idx;
  }
  function renderList(reset) {
    var box = $('#rvs');
    if (reset) { shown = 0; box.innerHTML = ''; }
    if (!LIST.length) {
      box.innerHTML = '<li class="empty">' + PX.img('compass', 3) + 'No review matches these filters. Remove one to widen the search.</li>';
    } else {
      var html = '', to = Math.min(LIST.length, shown + PAGE);
      for (var k = shown; k < to; k++) html += card(LIST[k]);
      box.insertAdjacentHTML('beforeend', html);
      shown = to;
    }
    $('#more').hidden = shown >= LIST.length;
    $('#more').textContent = 'Show ' + Math.min(PAGE, LIST.length - shown) + ' more';
    $('#list-note').textContent = LIST.length ? 'Showing ' + fmt(shown) + ' of ' + fmt(LIST.length) + '.' : '';
  }
  function starsHtml(n) {
    var h = '';
    for (var k = 1; k <= 5; k++) h += PX.img(k <= n ? 'star' : 'starOff', 1);
    return h;
  }
  function dateShort(i) { var s = D.date[i]; return s ? (+s.slice(8, 10)) + ' ' + MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4) : ''; }
  function dateLong(i) { var s = D.date[i]; return s ? (+s.slice(8, 10)) + ' ' + MONTH[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4) + ', ' + s.slice(11, 16) + ' UTC' : ''; }
  function mark(text) {
    var terms = S.terms;
    if (!terms.length || !text) return esc(text);
    var low = text.toLowerCase(), ranges = [];
    terms.forEach(function (t) { var p = 0; while ((p = low.indexOf(t, p)) >= 0) { ranges.push([p, p + t.length]); p += t.length; } });
    if (!ranges.length) return esc(text);
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', at = 0, cur = null;
    ranges.forEach(function (r) { if (cur && r[0] <= cur[1]) cur[1] = Math.max(cur[1], r[1]); else { if (cur) { out += esc(text.slice(at, cur[0])) + '<mark>' + esc(text.slice(cur[0], cur[1])) + '</mark>'; at = cur[1]; } cur = r.slice(); } });
    out += esc(text.slice(at, cur[0])) + '<mark>' + esc(text.slice(cur[0], cur[1])) + '</mark>' + esc(text.slice(cur[1]));
    return out;
  }
  function codesHtml(i, buttons) {
    var sec = D.mask[i] & ~(1 << D.prim[i]), h = '', tag = buttons ? 'button' : 'span';
    var one = function (j, prim) {
      return '<' + tag + (buttons ? ' type="button" data-explore="' + j + '" title="Explore this category"' : '') + ' class="code' + (prim ? ' prim' : '') + '">' + PX.img(CATS[j].icon, 1) + esc(CATS[j].name) + '</' + tag + '>';
    };
    h += one(D.prim[i], true);
    for (var j = 0; j < NC; j++) if (sec & (1 << j)) h += one(j, false);
    return h;
  }
  function card(i) {
    var text = D.text[i], cut = text.length > 420, shownText = cut ? text.slice(0, 400).replace(/\s\S*$/, '') : text;
    var p = DIM.plat.vals[D.plat[i]];
    return '<li class="rv' + (D.src[i] ? ' gold' : '') + '">' +
      '<button class="rv-open" type="button" data-open="' + i + '" aria-label="Open the review of ' + dateShort(i) + '"></button>' +
      '<div class="rv-head"><span class="stars" role="img" aria-label="' + (D.stars[i] + 1) + ' of 5 stars">' + starsHtml(D.stars[i] + 1) + '</span>' +
      '<span class="tag"><i class="sw ' + p.cls + '"></i>' + p.name + '</span><span>' + dateShort(i) + '</span>' +
      (D.thumbs[i] > 0 ? '<span>Helpful to ' + fmt(D.thumbs[i]) + '</span>' : '') +
      (D.src[i] ? '<span class="tag tag-gold">Coded by humans</span>' : '') + '</div>' +
      (D.title[i] ? '<p class="rv-title">' + mark(D.title[i]) + '</p>' : '') +
      '<p class="rv-text">' + mark(shownText) + (cut ? ' ...<span class="rv-more">Read all</span>' : '') + '</p>' +
      '<div class="rv-codes">' + codesHtml(i, false) + '</div>' +
      '<p class="rv-desc"><span>' + DIM.sent.vals[D.sent[i]].name + '</span><span>' + DIM.spec.vals[D.spec[i]].name + '</span><span>' + DIM.role.vals[D.role[i]].name + '</span><span>' + DIM.align.vals[D.align[i]].say + '</span></p>' +
      '</li>';
  }

  /* ---------- modal ---------- */
  var M = { i: -1, pos: -1, last: null };
  function openReview(i, opts) {
    opts = opts || {};
    var modal = $('#modal'), p = DIM.plat.vals[D.plat[i]];
    M.i = i; M.pos = LIST.indexOf(i);
    $('#m-title').textContent = D.src[i] ? 'Review, coded by humans' : 'Review';
    $('#m-body').innerHTML =
      '<div class="m-head"><span class="stars" role="img" aria-label="' + (D.stars[i] + 1) + ' of 5 stars">' + starsHtml(D.stars[i] + 1) + '</span><span class="tag"><i class="sw ' + p.cls + '"></i>' + p.name + '</span><span>' + dateLong(i) + '</span></div>' +
      (D.title[i] ? '<p class="m-title">' + mark(D.title[i]) + '</p>' : '') +
      '<p class="m-text">' + mark(D.text[i]) + '</p>' +
      '<dl class="m-meta">' +
      '<dt>Categories</dt><dd><div class="rv-codes">' + codesHtml(i, true) + '</div></dd>' +
      '<dt>Sentiment</dt><dd>' + DIM.sent.vals[D.sent[i]].name + '</dd>' +
      '<dt>Specificity</dt><dd>' + DIM.spec.vals[D.spec[i]].name + '</dd>' +
      '<dt>Who is writing</dt><dd>' + DIM.role.vals[D.role[i]].name + '</dd>' +
      '<dt>Store description</dt><dd>' + DIM.align.vals[D.align[i]].say + '</dd>' +
      (D.thumbs[i] >= 0 ? '<dt>Helpful</dt><dd>' + fmt(D.thumbs[i]) + (D.thumbs[i] === 1 ? ' user' : ' users') + '</dd>' : '') +
      (D.ver[i] ? '<dt>App version</dt><dd>' + esc(D.ver[i]) + '</dd>' : '') +
      '<dt>Coded by</dt><dd>' + (D.src[i] ? 'Two human coders, reconciled (validation set)' : 'The model (DeepSeek V4 Flash)') + '</dd>' +
      '<dt>Review id</dt><dd>' + esc(D.id[i]) + '</dd>' +
      '</dl>';
    $('#m-body').scrollTop = 0;
    var inList = M.pos >= 0;
    $('[data-act="m-prev"]').disabled = !inList || M.pos === 0;
    $('[data-act="m-next"]').disabled = !inList || M.pos >= LIST.length - 1;
    $('#m-pos').textContent = inList ? fmt(M.pos + 1) + ' of ' + fmt(LIST.length) : 'Outside the selection';
    if (modal.hidden) {
      M.last = document.activeElement;
      modal.hidden = false; $('#scrim').hidden = false;
      document.body.style.overflow = 'hidden';
      $('[data-act="modal-close"]').focus({ preventScroll: true });
    }
    if (opts.pop && !reduce) { modal.classList.remove('pop'); void modal.offsetWidth; modal.classList.add('pop'); }
  }
  function closeModal() {
    var modal = $('#modal');
    if (modal.hidden) return;
    modal.hidden = true;
    if (!document.body.classList.contains('f-open')) { $('#scrim').hidden = true; document.body.style.overflow = ''; }
    if (M.last && M.last.focus) M.last.focus({ preventScroll: true });
  }
  function randomReview() {
    if (!N) { toast('The reviews are still loading.'); return; }
    if (!R.n) { toast('No review matches the filters.'); return; }
    var i = R.idx[Math.floor(Math.random() * R.n)];
    openReview(i, { pop: true });
  }

  /* ---------- preset note ---------- */
  function renderPreset() {
    var f = FINDINGS.filter(function (x) { return x.id === S.preset; })[0], note = $('#preset-note');
    $$('.quest').forEach(function (q) { q.classList.toggle('is-on', q.dataset.f === S.preset); });
    if (!f) { note.hidden = true; return; }
    note.hidden = false;
    $('#pn-icon').src = PX.sprite(f.icon);
    $('#pn-title').textContent = f.title;
    $('#pn-text').textContent = f.text;
  }
  function applyPreset(id) {
    var f = FINDINGS.filter(function (x) { return x.id === id; })[0];
    if (!f) return;
    S = freshState();
    S.preset = id;
    var set = f.set;
    if (set.cats) set.cats.forEach(function (c) { S.cats |= 1 << CAT_ID[c]; });
    if (set.all) S.all = true;
    DKEYS.forEach(function (d) { if (set[d]) set[d].forEach(function (v) { var j = DIM[d].byId[v]; if (j != null) S.sel[d] |= 1 << j; }); });
    update({ filter: true, keepPreset: true });
  }

  /* ---------- URL: the selection is part of the address, so a link reopens it ---------- */
  function writeURL() {
    var p = [];
    if (S.q.trim()) p.push('q=' + encodeURIComponent(S.q.trim()));
    if (S.cats) p.push('cat=' + CATS.filter(function (c, i) { return S.cats & (1 << i); }).map(function (c) { return c.id; }).join(','));
    if (S.all) p.push('all=1');
    if (S.prim) p.push('primary=1');
    DKEYS.forEach(function (d) {
      if (S.sel[d]) p.push(d + '=' + DIM[d].vals.filter(function (v, j) { return S.sel[d] & (1 << j); }).map(function (v) { return v.id; }).join(','));
    });
    if (S.preset) p.push('finding=' + S.preset);
    if (VIEW.color !== 'stars') p.push('colour=' + VIEW.color);
    if (VIEW.order !== 'date') p.push('order=' + VIEW.order);
    if (VIEW.sort !== 'help') p.push('sort=' + VIEW.sort);
    var qs = p.length ? '?' + p.join('&') : location.pathname;
    try { history.replaceState(null, '', qs + location.hash); } catch (e) { /* file:// may refuse */ }
  }
  function readURL() {
    var q = location.search.replace(/^\?/, '');
    if (!q) return false;
    var any = false;
    q.split('&').forEach(function (kv) {
      var at = kv.indexOf('='), k = decodeURIComponent(at < 0 ? kv : kv.slice(0, at)), v = at < 0 ? '' : decodeURIComponent(kv.slice(at + 1).replace(/\+/g, ' '));
      if (k === 'q') { S.q = v; S.terms = parseTerms(v); any = true; }
      else if (k === 'cat') { v.split(',').forEach(function (c) { if (CAT_ID[c] != null) S.cats |= 1 << CAT_ID[c]; }); any = true; }
      else if (k === 'all') S.all = v === '1';
      else if (k === 'primary') S.prim = v === '1';
      else if (k === 'finding') S.preset = v;
      else if (k === 'colour' && DIM[v] && ['stars', 'sent', 'align', 'plat'].indexOf(v) >= 0) VIEW.color = v;
      else if (k === 'order' && ORDERS[v]) VIEW.order = v;
      else if (k === 'sort' && /^(help|new|old|long|rand)$/.test(v)) VIEW.sort = v;
      else if (DIM[k]) { v.split(',').forEach(function (x) { var j = DIM[k].byId[x]; if (j != null) S.sel[k] |= 1 << j; }); any = true; }
    });
    return any;
  }

  /* ---------- export ---------- */
  function csvField(v) { v = v == null ? '' : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function exportCSV() {
    if (!R || !R.n) { toast('No review matches the filters.'); return; }
    var lines = [HEADER.concat('coded_by').join(',')];
    LIST.forEach(function (i) {
      lines.push([D.id[i], DIM.plat.vals[D.plat[i]].k, D.stars[i] + 1, D.title[i], D.text[i], D.date[i], D.ver[i], D.thumbs[i] < 0 ? '' : D.thumbs[i],
        CATS[D.prim[i]].code, D.sec[i], DIM.sent.vals[D.sent[i]].k, DIM.spec.vals[D.spec[i]].k, DIM.role.vals[D.role[i]].k, DIM.align.vals[D.align[i]].k,
        D.src[i] ? 'human' : 'model'].map(csvField).join(','));
    });
    var blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'minecraft_education_reviews_selection_' + R.n + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('Saved ' + fmt(R.n) + (R.n === 1 ? ' review' : ' reviews') + ' as CSV.');
  }

  /* ---------- small things ---------- */
  var tip = $('#tip');
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.classList.add('on');
    var w = tip.offsetWidth, h = tip.offsetHeight, vw = innerWidth, vh = innerHeight;
    var left = x + 16, top = y + 18;
    if (left + w > vw - 8) left = Math.max(8, x - w - 16);
    if (top + h > vh - 8) top = Math.max(8, y - h - 14);
    tip.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  }
  function hideTip() { tip.classList.remove('on'); }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }
  function copy(text, done) {
    var ok = function () { toast(done); };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(ok, fallback); } else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { toast('Could not copy. Select the text instead.'); }
      ta.remove();
    }
  }
  function openFilters() {
    document.body.classList.add('f-open'); $('#scrim').hidden = false;
    $('.f-close').focus({ preventScroll: true });
  }
  function closeFilters() {
    if (!document.body.classList.contains('f-open')) return;
    document.body.classList.remove('f-open');
    if ($('#modal').hidden) $('#scrim').hidden = true;
  }
  function toExplorer() {
    var el = $('#ex-main').classList.contains('loading') ? $('#explorer') : $('#status');
    var y = el.getBoundingClientRect().top + scrollY - 16;
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- hero ---------- */
  var HQ = { k: 0, timer: 0, stop: false };
  function showQuote(k, anim) {
    HQ.k = (k + QUOTES.length) % QUOTES.length;
    var q = QUOTES[HQ.k], box = $('#hq');
    $('#hq-text').textContent = q.text;
    $('#hq-who').textContent = q.who;
    $('#hq-pos').textContent = (HQ.k + 1) + ' / ' + QUOTES.length;
    if (anim && !reduce) { box.classList.remove('flip'); void box.offsetWidth; box.classList.add('flip'); }
  }
  function autoQuotes() {
    clearInterval(HQ.timer);
    if (reduce || HQ.stop) return;
    HQ.timer = setInterval(function () { if (!document.hidden) showQuote(HQ.k + 1, true); }, 9000);
  }
  function countUp() {
    var el = $('#hero-n');
    if (reduce) return;
    var to = 27036, t0 = performance.now(), dur = 1400;
    (function tick() {
      var t = Math.min(1, (performance.now() - t0) / dur), e = Math.floor((1 - Math.pow(1 - t, 3)) * 24) / 24;
      el.textContent = fmt(to * e);
      if (t < 1) requestAnimationFrame(tick); else el.textContent = fmt(to);
    })();
  }
  function buildFindings() {
    $('#quests').innerHTML = FINDINGS.map(function (f) {
      return '<button class="quest" type="button" data-f="' + f.id + '"><span class="q-top"><span class="q-icon">' + PX.img(f.icon, 2) + '</span><span class="q-k">' + esc(f.title) + '</span></span>' +
        '<span class="q-q">' + esc(f.text) + '</span><span class="q-go">Show these reviews <svg class="ic"><use href="#i-arrow"/></svg></span></button>';
    }).join('');
  }
  function buildAbout() {
    $('#cols').innerHTML = COLUMNS.map(function (c) { return '<dt>' + c[0] + '</dt><dd>' + c[1] + '</dd>'; }).join('');
    renderCodebook();
  }
  function renderCodebook() {
    var n = new Int32Array(NC), sum = new Float64Array(NC);
    if (N) for (var i = 0; i < N; i++) { var b = D.mask[i]; while (b) { var j = 31 - Math.clz32(b & -b); n[j]++; sum[j] += D.stars[i] + 1; b &= b - 1; } }
    $('#cb').innerHTML = CATS.map(function (c, j) {
      var cn = N ? n[j] : c.n;
      return '<button class="cb-i" type="button" data-explore="' + j + '"><span class="slot">' + PX.img(c.icon, 2) + '</span><span class="cb-n">' + esc(c.name) + '</span><span class="cb-c">' + c.code + '</span><span class="cb-d">' + esc(c.def) + '</span>' +
        '<span class="cb-s"><b>' + fmt(cn) + '</b> reviews' + (N ? ', mean rating <b>' + (sum[j] / cn).toFixed(2) + '</b>' : '') + '</span></button>';
    }).join('');
  }

  /* ================================================================== EVENTS */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act], [data-open], [data-cat], [data-dim][data-j], [data-rm], [data-f], [data-explore], [data-a], [data-catmode], [data-star], .seg[data-ctl] button');
      if (!t) return;
      if (t.matches('.seg[data-ctl] button')) {
        var ctl = t.parentNode.dataset.ctl, v = t.dataset.v;
        $$('button', t.parentNode).forEach(function (b) { b.setAttribute('aria-pressed', b === t); });
        if (ctl === 'sort' && v === 'rand') VIEW.seed++;
        VIEW[ctl] = v;
        if (!N) return;
        if (ctl === 'color' || ctl === 'order') { drawMap(); writeURL(); }
        else if (ctl === 'tmode') renderTime();
        else if (ctl === 'sort') { buildList(); renderList(true); writeURL(); }
        return;
      }
      if (t.dataset.f) { applyPreset(t.dataset.f); toExplorer(); return; }
      if (!N && !t.dataset.act) { toast('The reviews are still loading.'); return; }
      if (t.dataset.open != null) { openReview(+t.dataset.open); return; }
      if (t.dataset.explore != null) {
        S = freshState(); S.cats = 1 << +t.dataset.explore; closeModal(); update({ filter: true }); toExplorer(); return;
      }
      if (t.dataset.rm) {
        var k = t.dataset.rm, v2 = t.dataset.v;
        if (k === 'q') S.q = '', S.terms = [];
        else if (k === 'cat') S.cats &= ~(1 << +v2);
        else if (k === 'all') S.all = false;
        else if (k === 'prim') S.prim = false;
        else if (k === 'dim') { var dv = v2.split(':'); S.sel[dv[0]] &= ~(1 << +dv[1]); }
        update({ filter: true }); return;
      }
      if (t.dataset.catmode) { S.all = t.dataset.catmode === 'all'; update({ filter: true }); return; }
      if (t.dataset.a != null) {
        var pair = (1 << +t.dataset.a) | (1 << +t.dataset.b);
        if (S.cats === pair && S.all) { S.cats = 0; S.all = false; } else { S.cats = pair; S.all = true; }
        update({ filter: true }); return;
      }
      if (t.dataset.star != null) { setDim('stars', +t.dataset.star, false); return; }
      if (t.dataset.cat != null) { setCat(+t.dataset.cat, false); return; }
      if (t.dataset.dim) { setDim(t.dataset.dim, +t.dataset.j, false); return; }
      switch (t.dataset.act) {
        case 'random': randomReview(); break;
        case 'reset': S = freshState(); update({ filter: true }); break;
        case 'open-filters': openFilters(); break;
        case 'close-filters': closeFilters(); if (t.classList.contains('f-apply')) toExplorer(); break;
        case 'copy-link': copy(location.href.split('#')[0] + '#explorer', 'Link to this selection copied.'); break;
        case 'export': exportCSV(); break;
        case 'more': renderList(false); break;
        case 'modal-close': closeModal(); break;
        case 'm-prev': if (M.pos > 0) openReview(LIST[M.pos - 1]); break;
        case 'm-next': if (M.pos >= 0 && M.pos < LIST.length - 1) openReview(LIST[M.pos + 1]); break;
        case 'preset-hide': S.preset = null; renderPreset(); writeURL(); break;
        case 'copy-cite': copy($('#cite-text').textContent, 'Reference copied.'); break;
        case 'hq-next': HQ.stop = true; clearInterval(HQ.timer); showQuote(HQ.k + 1, true); break;
        case 'hq-prev': HQ.stop = true; clearInterval(HQ.timer); showQuote(HQ.k - 1, true); break;
        case 'hq-open':
          if (!N) { toast('The reviews are still loading.'); break; }
          var qi = BYID[QUOTES[HQ.k].id];
          if (qi != null) openReview(qi, { pop: true });
          break;
      }
    });
    $('#scrim').addEventListener('click', function () { closeModal(); closeFilters(); });

    var qt;
    $('#q').addEventListener('input', function () {
      var v = this.value;
      clearTimeout(qt);
      qt = setTimeout(function () { S.q = v; S.terms = parseTerms(v); update({ filter: true }); }, 180);
    });
    $('#q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { this.blur(); if (document.body.classList.contains('f-open')) { closeFilters(); toExplorer(); } } });
    $('#prim-only').addEventListener('change', function () { S.prim = this.checked; update({ filter: true }); });

    // category info box
    var cats = $('#f-cats');
    ['pointerover', 'focusin'].forEach(function (ev) { cats.addEventListener(ev, function (e) { var s = e.target.closest('.slot'); if (s) catInfo(+s.dataset.cat); }); });
    cats.addEventListener('pointerleave', function () { if (!cats.contains(document.activeElement)) catInfo(-1); });

    // tooltips on bars and cells, by pointer and by keyboard focus
    var tipFrom = function (el) { return el && el.closest ? el.closest('[data-tip]') : null; };
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var el = tipFrom(e.target); if (el) showTip(el.dataset.tip, e.clientX, e.clientY);
    });
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var el = tipFrom(e.target); if (el && tip.classList.contains('on')) showTip(el.dataset.tip, e.clientX, e.clientY);
    });
    document.addEventListener('pointerout', function (e) { if (tipFrom(e.target) && !tipFrom(e.relatedTarget)) hideTip(); });
    document.addEventListener('focusin', function (e) {
      var el = tipFrom(e.target);
      if (el && el.matches(':focus-visible')) { var r = el.getBoundingClientRect(); showTip(el.dataset.tip, r.right, r.bottom); } else hideTip();
    });
    addEventListener('scroll', function () { if (MAP.hover < 0) hideTip(); }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { hideTip(); if (!$('#modal').hidden) closeModal(); else closeFilters(); }
      else if (!$('#modal').hidden && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        $('[data-act="' + (e.key === 'ArrowRight' ? 'm-next' : 'm-prev') + '"]').click();
      } else if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) {
        e.preventDefault();
        if (innerWidth <= 1180) openFilters();
        $('#q').focus();
      }
    });

    var rt;
    addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { if (N) { mapLayout(); drawMap(); renderStars(); } }, 150);
    });

    // phones: the bottom bar shows while the explorer is on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { $('#mbar').classList.toggle('on', en[0].isIntersecting); }, { rootMargin: '-30% 0px -10% 0px' }).observe($('.ex-grid'));
    }
  }

  /* ================================================================== LOADING */
  function fetchText(f, onp) {
    return fetch(f.url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (!r.body || !window.TextDecoder || !r.body.getReader) return r.text();
      var len = +r.headers.get('content-length') || 0, enc = r.headers.get('content-encoding');
      var est = len && !enc ? len : f.est, got = 0, dec = new TextDecoder('utf-8'), parts = [], rd = r.body.getReader();
      return (function pump() {
        return rd.read().then(function (x) {
          if (x.done) { parts.push(dec.decode()); return parts.join(''); }
          got += x.value.length; parts.push(dec.decode(x.value, { stream: true })); onp(Math.min(1, got / est));
          return pump();
        });
      })();
    });
  }
  function load() {
    var prog = [0, 0], tot = FILES[0].est + FILES[1].est;
    var bar = $('#ld-xp');
    var setP = function () { bar.style.width = Math.round((prog[0] * FILES[0].est + prog[1] * FILES[1].est) / tot * 100) + '%'; };
    Promise.all(FILES.map(function (f, k) { return fetchText(f, function (p) { prog[k] = p; setP(); }).then(function (text) { prog[k] = 1; setP(); return { text: text, src: f.src }; }); }))
      .then(function (parts) { $('#ld-msg').textContent = 'Counting ...'; return new Promise(function (res) { setTimeout(function () { res(parts); }, 30); }); })
      .then(start)
      .catch(function (err) { if (window.console) console.warn(err); offerLocal(); });
  }
  function offerLocal() {
    $('#ld-msg').textContent = 'The reviews could not be loaded.';
    $('#ld-local').hidden = false;
    var box = $('#loader');
    var read = function (files) {
      files = Array.prototype.slice.call(files).filter(function (f) { return /\.csv$/i.test(f.name); });
      if (!files.length) return;
      $('#ld-msg').textContent = 'Reading ' + files.map(function (f) { return f.name; }).join(' and ') + ' ...';
      Promise.all(files.map(function (f) {
        return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res({ text: fr.result, src: /validation/i.test(f.name) ? 1 : 0 }); }; fr.onerror = rej; fr.readAsText(f, 'utf-8'); });
      })).then(start).catch(function (e) { $('#ld-msg').textContent = 'Those files could not be read: ' + e.message; });
    };
    $('#ld-file').addEventListener('change', function () { read(this.files); });
    box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('drop'); });
    box.addEventListener('dragleave', function () { box.classList.remove('drop'); });
    box.addEventListener('drop', function (e) { e.preventDefault(); box.classList.remove('drop'); read(e.dataTransfer.files); });
  }
  function start(parts) {
    try { ingest(parts); } catch (e) { $('#ld-msg').textContent = 'The files could not be read: ' + e.message; $('#ld-local').hidden = false; return; }
    var fromURL = readURL();
    $$('.seg[data-ctl]').forEach(function (seg) { var v = VIEW[seg.dataset.ctl]; $$('button', seg).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); }); });
    $('#ex-main').classList.remove('loading');
    mapLayout();
    renderCodebook();
    update();
    if (fromURL || /^#explorer/.test(location.hash)) requestAnimationFrame(function () { requestAnimationFrame(toExplorer); });
  }

  /* ================================================================== BOOT */
  PX.textures();
  PX.paint();
  buildFindings();
  buildFilters();
  buildAbout();
  bind();
  bindMap();
  showQuote(0, false);
  autoQuotes();
  countUp();
  $('#ex-main').classList.add('loading');
  load();
})();
