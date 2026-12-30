/* Webtoon & Maktab — Maktab Uz moduli.
 *
 * - 3-ekran: fanlar plitalari (window.WT_MAKTAB.subjects)
 * - 4-ekran: fan ichi — 1–4-sinf Matematika yoki til kitoblari bo'limlari ro'yxati
 *   (Koreys tili 1A, Ingliz tili A1, Rus tili A1: har bo'limda 2 ta tugma — 📘 Darslik 10 sahifa va ✍️ Amaliy daftar 8 sahifa · 30 ball)
 * - 5-ekran: o'quvchi — Matematika (1–4-sinf, har biri 10 qism), Koreys tili 1A / Ingliz tili A1 / Rus tili A1 Darslik (1–2-bo'lim)
 *   yoki Amaliy daftar (1–2-bo'lim, 8 sahifa):
 *   tablar, varaqlar (lazy), javob kalitlari (Matematika),
 *   layk (WTStore: CloudStorage + localStorage, maktab_{N}sinf_epM_liked / koreys_1a_uN_liked / koreys_1a_wbN_liked /
 *   ingliz_a1_uN_liked / ingliz_a1_wbN_liked / rus_a1_uN_liked / rus_a1_wbN_liked),
 *   pure-JS JPEG -> A4 PDF (/DCTDecode), to'liq ekran lightbox (swipe, 1x/2x zoom, klaviatura).
 */
(function (global) {
  'use strict';

  var D = global.WT_MAKTAB;
  if (!D) return;
  var MATH = D.math || { episodes: [] };
  var SUBJECTS = D.subjects || [];
  var KOREYS = (D.koreys1a && D.koreys1a.episodes && D.koreys1a.episodes.length) ? D.koreys1a : null;
  var KOREYS_WB = (D.koreys1aWb && D.koreys1aWb.episodes && D.koreys1aWb.episodes.length) ? D.koreys1aWb : null;
  var INGLIZ = (D.ingliz1a && D.ingliz1a.episodes && D.ingliz1a.episodes.length) ? D.ingliz1a : null;
  var INGLIZ_WB = (D.ingliz1aWb && D.ingliz1aWb.episodes && D.ingliz1aWb.episodes.length) ? D.ingliz1aWb : null;
  var RUS = (D.rus1a && D.rus1a.episodes && D.rus1a.episodes.length) ? D.rus1a : null;
  var RUS_WB = (D.rus1aWb && D.rus1aWb.episodes && D.rus1aWb.episodes.length) ? D.rus1aWb : null;

  /* Til kitoblari: Koreys tili 1A, Ingliz tili A1, Rus tili A1 — har birida Darslik + Amaliy daftar */
  var LANG = [
    { key: 'koreys', subject: 'koreys-tili', book: KOREYS, wb: KOREYS_WB, flag: '🇰🇷', name: 'Koreys tili' },
    { key: 'ingliz', subject: 'ingliz-tili', book: INGLIZ, wb: INGLIZ_WB, flag: '🇬🇧', name: 'Ingliz tili' },
    { key: 'rus', subject: 'rus-tili', book: RUS, wb: RUS_WB, flag: '🇷🇺', name: 'Rus tili' }
  ];
  function langBySubject(id) {
    for (var i = 0; i < LANG.length; i++) {
      if (LANG[i].subject === id && LANG[i].book) return LANG[i];
    }
    return null;
  }
  function bookByKey(key) {
    for (var i = 0; i < LANG.length; i++) {
      if (LANG[i].key === key) return LANG[i].book;
      if (LANG[i].key + '-wb' === key) return LANG[i].wb;
    }
    return null;
  }

  /* Sinf -> ma'lumot: 1-sinf WT_MAKTAB.math, 2..4-sinf WT_MAKTAB.mathByGrade[N] */
  var BY_GRADE = { 1: MATH };
  (function () {
    var extra = D.mathByGrade || {};
    for (var k in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, k)) BY_GRADE[k] = extra[k];
    }
  })();

  function mathFor(g) {
    var m = BY_GRADE[Number(g)];
    return (m && m.episodes && m.episodes.length) ? m : null;
  }

  function readyGrades() {
    var out = [];
    for (var g = 1; g <= 4; g++) if (mathFor(g)) out.push(g);
    return out;
  }

  var state = { subject: 'matematika', book: 'math', grade: 1, ep: 1 };

  /* Kitob — o'quvchi manbasi: Matematika sinfi (book='math') yoki til kitobi
     (book='koreys'|'ingliz'|'rus' — Darslik, 'koreys-wb'|'ingliz-wb'|'rus-wb' — Amaliy daftar) */
  function currentBook() {
    var b = bookByKey(state.book);
    if (b) return b;
    return mathFor(state.grade) || MATH;
  }
  function wbEpisode(entry, num) {
    if (!entry || !entry.wb) return null;
    return episodeIn(entry.wb, num);
  }
  function episodeIn(book, n) {
    var eps = (book && book.episodes) || [];
    for (var i = 0; i < eps.length; i++) {
      if (eps[i].num === Number(n)) return eps[i];
    }
    return null;
  }
  function unitWord(book) { return (book && book.unitWord) || 'qism'; }
  function pageWord(book) { return (book && book.pageWord) || 'varaq'; }
  function pageSrc(book, e, p) {
    if (e && e.dir) return e.dir + 'p' + p + '.jpg';
    return book.base + 'ep' + e.num + '_p' + p + '.jpg';
  }
  function pdfNameOf(book, n) {
    return (book.pdfPrefix || ((book.grade || 1) + 'sinf_matematika_')) + n + (book.pdfSuffix || '_qism.pdf');
  }

  /* ---------- Yordamchilar ---------- */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function track(type, extra) {
    try {
      if (global.WUZAnalytics && typeof global.WUZAnalytics.track === 'function') {
        global.WUZAnalytics.track(type, extra);
      }
    } catch (e) {}
  }

  function subjectById(id) {
    for (var i = 0; i < SUBJECTS.length; i++) {
      if (SUBJECTS[i].id === id) return SUBJECTS[i];
    }
    return SUBJECTS[0];
  }

  /* Fan ikonkasi: til fanlari uchun inline SVG bayroq (Windows'da ham bayroq bo'lib ko'rinadi), boshqalari — emoji */
  function subjectIconHtml(s) {
    var flag = '';
    if (s.id === 'rus-tili') flag = 'ru';
    else if (s.id === 'koreys-tili') flag = 'kr';
    else if (s.id === 'ingliz-tili') flag = 'gb';
    if (flag) {
      return '<span class="hub-flag hub-flag--' + flag + '" role="img" aria-label="' + esc(s.name) + ' bayrog\'i"></span>';
    }
    return '<span class="hub-tile-emoji" aria-hidden="true">' + s.emoji + '</span>';
  }

  /* ---------- Layklar (WTStore orqali) ---------- */
  function likeKey(book, n) {
    var b = book || MATH;
    return b.likePrefix + n + (b.likeSuffix || '');
  }
  function isLiked(book, n) {
    try { return !!(global.WTStore && global.WTStore.isLiked(likeKey(book, n))); } catch (e) { return false; }
  }
  function toggleLike(book, n) {
    try {
      if (global.WTStore && typeof global.WTStore.toggle === 'function') return global.WTStore.toggle(likeKey(book, n));
    } catch (e) {}
    return false;
  }

  /* ============================================================
     3-EKRAN: FANLAR
     ============================================================ */
  function renderSubjects() {
    var box = document.getElementById('maktabSubjects');
    if (!box) return;
    var html = '';
    for (var i = 0; i < SUBJECTS.length; i++) {
      var s = SUBJECTS[i];
      html += '<button class="hub-tile hub-tile--subject' + (s.ready ? ' is-ready' : '') + '" data-subject="' + esc(s.id) + '" type="button" style="--tint:' + esc(s.tint) + ';--c:' + esc(s.color) + '">'
        + '<span class="hub-tile-icon" aria-hidden="true">' + subjectIconHtml(s) + '</span>'
        + '<span class="hub-tile-name">' + esc(s.name) + '</span>'
        + '<span class="hub-tile-sub">' + esc(s.sub) + '</span>'
        + (s.ready ? '<span class="hub-badge hub-badge--ready">TAYYOR</span>' : '<span class="hub-badge hub-badge--soon">TEZ</span>')
        + '</button>';
    }
    box.innerHTML = html;
  }

  /* ============================================================
     4-EKRAN: FAN ICHI — 1..11-SINFLAR
     ============================================================ */
  function mathFeatureHtml(s) {
    var html = '<div class="hub-featured hub-featured--set">';
    html += '<div class="hub-featured-covers">';
    var gs = readyGrades();
    for (var i = 0; i < gs.length; i++) {
      var g = gs[i];
      var m = mathFor(g);
      html += '<button class="hub-featured-cover" data-grade="' + g + '" data-grade-ready="1" data-grade-subject="' + esc(s.id) + '" type="button" aria-label="' + esc(m.title) + '">'
        + '<img src="' + esc(m.base + 'ep1_p1.jpg') + '" alt="' + esc(m.title) + '" loading="lazy">'
        + '<span class="hub-featured-cover-tag">' + g + '-sinf</span>'
        + '</button>';
    }
    html += '</div>'
      + '<div class="hub-featured-body">'
      + '<span class="hub-featured-tag">TAYYOR · PDF</span>'
      + '<span class="hub-featured-title">1–4-sinf Matematika</span>'
      + '<span class="hub-featured-meta">40 qism · 400 ta varaq · PDF</span>'
      + '</div></div>';
    return html;
  }

  /* Til kitobi (4-ekran): muqovalar + bo'limlar ro'yxati — Koreys 1A, Ingliz A1, Rus A1 bir xil tuzilma */
  function langFeatureHtml(entry) {
    var book = entry.book;
    var html = '<div class="hub-featured hub-featured--set">';
    html += '<div class="hub-featured-covers hub-featured-covers--duo">';
    for (var i = 0; i < book.episodes.length; i++) {
      var e = book.episodes[i];
      var tag = e.num + "-bo'lim";
      html += '<button class="hub-featured-cover" data-lang-subject="' + esc(entry.subject) + '" data-lang-unit="' + e.num + '" type="button" aria-label="' + esc(tag + ' ' + e.label + ' — Darslik') + '">'
        + '<img src="' + esc(pageSrc(book, e, 1)) + '" alt="' + esc(tag + ' ' + e.label) + '" loading="lazy">'
        + '<span class="hub-featured-cover-tag">' + esc(tag + ' · Darslik') + '</span>'
        + '</button>';
    }
    html += '</div>'
      + '<div class="hub-featured-body">'
      + '<span class="hub-featured-tag">TAYYOR · PDF</span>'
      + '<span class="hub-featured-title">' + esc(book.title) + ' — 1–2-bo\'lim · Darslik + Workbook</span>'
      + '<span class="hub-featured-meta">2 bo\'lim · 📘 Darslik 10 sahifa + ✍️ Amaliy daftar 8 sahifa · 30 ball</span>'
      + '</div></div>';
    return html;
  }

  function langUnitsHtml(entry) {
    var book = entry.book;
    var html = '<div class="kr-units">';
    for (var i = 0; i < book.episodes.length; i++) {
      var e = book.episodes[i];
      var w = wbEpisode(entry, e.num);
      html += '<div class="kr-unit" style="--c:' + esc(e.color) + '">'
        + '<div class="kr-unit-top">'
        + '<span class="kr-unit-cover"><img src="' + esc(pageSrc(book, e, 1)) + '" alt="" loading="lazy"></span>'
        + '<span class="kr-unit-body">'
        + '<span class="kr-unit-kicker">' + e.num + "-bo'lim</span>"
        + '<span class="kr-unit-title">' + esc(e.label) + '</span>'
        + '<span class="kr-unit-sub">' + esc(e.sub) + '</span>'
        + '<span class="kr-unit-desc">' + esc(e.desc || '') + '</span>'
        + '</span>'
        + '</div>'
        + '<div class="kr-unit-actions">'
        + '<button class="kr-unit-act kr-unit-act--book" data-lang-subject="' + esc(entry.subject) + '" data-lang-unit="' + e.num + '" type="button" aria-label="' + esc(e.num + "-bo'lim Darslik — " + (e.pages || 10) + ' sahifa') + '">'
        + '<span class="kr-unit-act-ico" aria-hidden="true">📘</span>'
        + '<span class="kr-unit-act-txt"><b>Darslik</b><small>' + (e.pages || 10) + ' sahifa</small></span>'
        + '</button>';
      if (w) {
        html += '<button class="kr-unit-act kr-unit-act--wb" data-lang-subject="' + esc(entry.subject) + '" data-lang-unit="' + e.num + '" data-lang-wb="1" type="button" aria-label="' + esc(e.num + "-bo'lim Amaliy daftar — " + (w.pages || 8) + ' sahifa · 30 ball') + '">'
          + '<span class="kr-unit-act-ico" aria-hidden="true">✍️</span>'
          + '<span class="kr-unit-act-txt"><b>Amaliy daftar</b><small>' + (w.pages || 8) + ' sahifa · 30 ball</small></span>'
          + '</button>';
      }
      html += '</div></div>';
    }
    html += '</div>';
    return html;
  }

  function renderSubject(id) {
    var s = subjectById(id || 'matematika');
    state.subject = s.id;
    var titleEl = document.getElementById('subjectTitle');
    var subEl = document.getElementById('subjectSub');
    if (titleEl) titleEl.textContent = s.name;
    if (subEl) subEl.textContent = s.headSub || (s.ready ? '1–4-sinf tayyor · 5–11-sinf tez kunda' : 'Tez kunda qo\'shiladi');
    var box = document.getElementById('subjectBody');
    if (!box) return;

    var html = '';
    var langEntry = langBySubject(s.id);

    if (s.id === 'matematika') {
      html += mathFeatureHtml(s);
    } else if (langEntry) {
      html += langFeatureHtml(langEntry);
    } else {
      html += '<div class="hub-soon-hero"><span class="hub-tile-icon" aria-hidden="true">' + subjectIconHtml(s) + '</span>'
        + '<span><b>' + esc(s.name) + ' — tez kunda!</b><br><small>Bu fan hozircha tayyor emas. @Xushnudbeki ga taklif yuborishingiz mumkin.</small></span></div>';
    }

    if (langEntry) {
      html += '<h2 class="hub-section-title">' + esc(langEntry.book.title) + ' bo\'limlari</h2>' + langUnitsHtml(langEntry);
      html += '<div class="hub-footnote">📥 Har bir bo\'lim alohida yuklab olinadi: 📘 Darslik (10 sahifa) yoki ✍️ Amaliy daftar (8 sahifa · 30 ball) — bitta A4 PDF.</div>';
    } else {
      html += '<h2 class="hub-section-title">Barcha sinflar (1–11)</h2><div class="hub-grades">';
      for (var g = 1; g <= 11; g++) {
        var ready = (s.id === 'matematika' && !!mathFor(g));
        if (ready) {
          html += '<button class="hub-grade hub-grade--ready" data-grade="' + g + '" data-grade-ready="1" data-grade-subject="' + esc(s.id) + '" type="button" style="--c:' + esc(s.color) + '">'
            + '<span class="hub-grade-num">' + g + '</span>'
            + '<span class="hub-grade-name">' + g + '-sinf</span>'
            + '<span class="hub-grade-sub">100 PDF</span>'
            + '<span class="hub-badge hub-badge--ready">TAYYOR</span>'
            + '</button>';
        } else {
          html += '<button class="hub-grade" data-grade="' + g + '" data-grade-subject="' + esc(s.id) + '" data-grade-name="' + esc(s.name) + '" type="button">'
            + '<span class="hub-grade-num">' + g + '</span>'
            + '<span class="hub-grade-name">' + g + '-sinf</span>'
            + '<span class="hub-grade-sub">Tez kunda</span>'
            + '</button>';
        }
      }
      html += '</div>';

      if (s.id === 'matematika') {
        html += '<div class="hub-footnote">📥 Har bir qismning 10 varag\'i bitta A4 PDF fayl qilib yuklab olinadi.</div>';
      } else {
        html += '<a class="hub-yellow-banner" href="https://t.me/Xushnudbeki" target="_blank" rel="noopener">'
          + '<span class="hub-yellow-ico" aria-hidden="true">💬</span>'
          + '<span><b>Bu fan kerakmi?</b><br><small>@Xushnudbeki ga yozing — qo\'shib boramiz!</small></span></a>';
      }
    }
    box.innerHTML = html;
  }

  /* ============================================================
     5-EKRAN: MATEMATIKA O'QUVCHISI (1–4-SINF)
     ============================================================ */
  function renderTabs() {
    var tabs = document.getElementById('mkTabs');
    if (!tabs) return;
    var m = currentBook();
    var eps = m.episodes || [];
    var html = '';
    for (var i = 0; i < eps.length; i++) {
      var e = eps[i];
      var on = e.num === state.ep;
      html += '<button class="mk-tab' + (on ? ' active' : '') + '" data-mk-ep="' + e.num + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" style="--c:' + esc(e.color) + '">'
        + '<span class="mk-tab-num">' + e.num + '</span>' + esc(e.short) + '</button>';
    }
    tabs.innerHTML = html;
  }

  function episodeBodyHtml(e, m) {
    var cards = '';
    var ans = '';
    var pages = e.pages || 10;
    var uw = unitWord(m);
    var pw = pageWord(m);
    var withAnswers = (m.hasAnswers !== false);
    for (var p = 1; p <= pages; p++) {
      var src = pageSrc(m, e, p);
      cards += '<figure class="mk-card" data-mk-page="' + (p - 1) + '" role="button" tabindex="0" aria-label="Kattalashtirish: ' + e.num + '-' + uw + ' ' + p + '-' + pw + '">'
        + '<img src="' + esc(src) + '" alt="' + e.num + '-' + uw + ' ' + p + '-' + pw + '" width="760" height="1014" loading="lazy">'
        + '<span class="mk-zoom" aria-hidden="true">🔍</span>'
        + '<figcaption><span>' + p + '-' + pw + '</span><span class="mk-card-tag">' + e.num + '-' + uw + '</span></figcaption></figure>';

      if (withAnswers) {
        var rows = (e.answers && e.answers[p - 1]) || [];
        if (rows.length) {
          var lis = '';
          for (var r = 0; r < rows.length; r++) lis += '<li>' + esc(rows[r]) + '</li>';
          ans += '<div class="mk-ans-card"><h4>' + p + '-' + pw + '</h4><ol>' + lis + '</ol></div>';
        } else {
          ans += '<div class="mk-ans-card"><h4>' + p + '-' + pw + '</h4><div class="mk-ans-note">🏅 Yutuq varag\'i — bajariladigan misol yo\'q, bu tantanali sertifikat!</div></div>';
        }
      }
    }

    var lastNum = (m.episodes && m.episodes.length) ? m.episodes[m.episodes.length - 1].num : 10;
    var liked = isLiked(m, e.num);
    var subTxt = e.sub + (withAnswers ? (e.num === lastNum ? ' · 10-varaq: 🏅 Yutuq varag\'i' : ' · 10 varaq') : '');
    var ansPanel = withAnswers ? ('<div class="mk-ans-panel" id="mkAns" hidden>'
      + '<h3>✅ Javoblar — ' + esc(m.title) + ' · ' + e.num + '-' + uw + ' (ota-ona tekshirishi uchun)</h3>'
      + '<div class="mk-ans-grid">' + ans + '</div>'
      + '</div>') : '';
    var ansBtn = withAnswers ? '<button class="mk-btn mk-btn--ghost" id="mkAnsBtn" data-mk-act="ans" type="button" aria-expanded="false">👁 Javoblarni ko\'rsatish</button>' : '';
    var hintTxt = m.hint || ('📥 Yuklab olish: ' + e.num + '-qismning 10 varag\'i bitta A4 PDF faylga (10 sahifa) yig\'iladi — oflayn o\'qish uchun.');

    return '<section class="mk-ep" id="mkEp" data-ep="' + e.num + '" style="--c:' + esc(e.color) + '">'
      + '<div class="mk-ep-head">'
      + '<div class="mk-ep-head-text">'
      + '<h2><span class="mk-badge">' + e.num + '-' + uw + '</span>' + esc(e.title) + '</h2>'
      + '<p class="mk-ep-sub">' + esc(subTxt) + '</p>'
      + '</div>'
      + '<button class="mk-btn mk-btn--dl mk-btn--sm" data-mk-act="pdf" type="button" aria-label="Shu ' + uw + 'ni PDF qilib yuklab olish">📥 PDF</button>'
      + '</div>'
      + '<div class="mk-grid">' + cards + '</div>'
      + ansPanel
      + '<div class="mk-actions">'
      + ansBtn
      + '<button class="mk-btn mk-btn--like' + (liked ? ' liked' : '') + '" id="mkLikeBtn" data-mk-act="like" type="button" aria-pressed="' + (liked ? 'true' : 'false') + '">' + (liked ? '♥ Yoqdi (1)' : '♡ Yoqdi (0)') + '</button>'
      + '<button class="mk-btn mk-btn--dl" id="mkPdfBtn" data-mk-act="pdf" type="button">📥 Yuklab olish (PDF)</button>'
      + '</div>'
      + '<p class="mk-hint">' + esc(hintTxt) + '</p>'
      + '</section>';
  }

  function paintLikeBtn() {
    var btn = document.getElementById('mkLikeBtn');
    if (!btn) return;
    var on = isLiked(currentBook(), state.ep);
    btn.textContent = on ? '♥ Yoqdi (1)' : '♡ Yoqdi (0)';
    btn.classList.toggle('liked', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function setMathHeader(m) {
    var titleEl = document.getElementById('mathTitle');
    var subEl = document.getElementById('mathSub');
    if (titleEl) titleEl.textContent = m.title;
    if (subEl) subEl.textContent = m.subtitle || '10 qism · 100 ta varaq · Webtoon Uz PDF';
  }

  function showEpisode(n) {
    var m = currentBook();
    var e = episodeIn(m, n) || (m.episodes && m.episodes[0]);
    if (!e) return;
    state.ep = e.num;
    renderTabs();
    var body = document.getElementById('mkBody');
    if (body) body.innerHTML = episodeBodyHtml(e, m);
    try {
      var tabs = document.getElementById('mkTabs');
      if (tabs) {
        var active = tabs.querySelector('.mk-tab.active');
        if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest', inline: 'center' });
      }
    } catch (err) {}
    track('ep_open', { work: m.title, ep: e.num });
  }

  function openMath(grade, ep) {
    var g = parseInt(grade, 10);
    if (!mathFor(g)) g = 1;
    var sameGrade = (state.book === 'math' && g === state.grade);
    state.book = 'math';
    state.subject = 'matematika';
    state.grade = g;
    var n;
    if (ep === undefined || ep === null || ep === '') n = sameGrade ? (state.ep || 1) : 1;
    else n = parseInt(ep, 10);
    if (!episodeIn(mathFor(g), n)) n = 1;
    setMathHeader(mathFor(g));
    showEpisode(n);
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function openLang(subjectId, unit, ep, wb) {
    var entry = langBySubject(subjectId);
    if (!entry) return;
    var book = (wb && entry.wb) ? entry.wb : entry.book;
    if (!book) return;
    var n = parseInt(unit, 10);
    if (!episodeIn(book, n)) n = (book.episodes[0] || {}).num || 1;
    var pn = parseInt(ep, 10);
    if (episodeIn(book, pn)) n = pn;
    state.book = (book === entry.wb) ? (entry.key + '-wb') : entry.key;
    state.subject = entry.subject;
    setMathHeader(book);
    showEpisode(n);
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function openKoreys(unit, ep, wb) {
    openLang('koreys-tili', unit, ep, wb);
  }

  function refreshLikes() {
    paintLikeBtn();
  }

  /* Saqlangan (layklar) bo'limi uchun: 1–4-sinf Matematika yoqtirilgan qismlari */
  function savedHtml() {
    var html = '';
    var gs = readyGrades();
    for (var gi = 0; gi < gs.length; gi++) {
      var g = gs[gi];
      var m = mathFor(g);
      var liked = [];
      var eps = m.episodes || [];
      for (var i = 0; i < eps.length; i++) {
        if (isLiked(m, eps[i].num)) liked.push(eps[i]);
      }
      if (!liked.length) continue;
      html += '<div class="hub-saved-group">'
        + '<div class="hub-saved-head">'
        + '<span class="hub-saved-thumb"><img src="' + esc(pageSrc(m, liked[0], 1)) + '" alt="" loading="lazy"></span>'
        + '<span><b>' + esc(m.title) + '</b><small>🧮 Maktab Uz</small></span>'
        + '</div><div class="hub-saved-list">';
      for (var j = 0; j < liked.length; j++) {
        var e = liked[j];
        html += '<button class="hub-saved-row" data-saved-math="' + e.num + '" data-saved-math-grade="' + g + '" type="button">'
          + '<span class="hub-saved-thumb"><img src="' + esc(pageSrc(m, e, 1)) + '" alt="" loading="lazy"></span>'
          + '<span class="hub-saved-text">'
          + '<span class="hub-saved-num">' + esc(m.title) + ' · ' + e.num + '-QISM</span>'
          + '<span class="hub-saved-title">' + esc(e.title) + '</span>'
          + '<span class="hub-saved-sub">♥ Saqlangan</span>'
          + '</span>'
          + '<span class="hub-saved-like">♥ 1</span>'
          + '</button>';
      }
      html += '</div></div>';
    }

    for (var li = 0; li < LANG.length; li++) {
      var entry = LANG[li];
      var book = entry.book;
      if (!book) continue;
      var likedK = [];
      for (var ki = 0; ki < book.episodes.length; ki++) {
        if (isLiked(book, book.episodes[ki].num)) likedK.push(book.episodes[ki]);
      }
      if (likedK.length) {
        html += '<div class="hub-saved-group">'
          + '<div class="hub-saved-head">'
          + '<span class="hub-saved-thumb"><img src="' + esc(pageSrc(book, likedK[0], 1)) + '" alt="" loading="lazy"></span>'
          + '<span><b>' + esc(book.title) + '</b><small>' + entry.flag + ' Maktab Uz · ' + esc(entry.name) + ' · 📘 Darslik</small></span>'
          + '</div><div class="hub-saved-list">';
        for (var kj = 0; kj < likedK.length; kj++) {
          var ek = likedK[kj];
          html += '<button class="hub-saved-row" data-lang-subject="' + esc(entry.subject) + '" data-lang-unit="' + ek.num + '" type="button">'
            + '<span class="hub-saved-thumb"><img src="' + esc(pageSrc(book, ek, 1)) + '" alt="" loading="lazy"></span>'
            + '<span class="hub-saved-text">'
            + '<span class="hub-saved-num">' + esc(book.title) + ' · 📘 Darslik · ' + ek.num + "-BO'LIM</span>"
            + '<span class="hub-saved-title">' + esc(ek.label) + '</span>'
            + '<span class="hub-saved-sub">♥ Saqlangan</span>'
            + '</span>'
            + '<span class="hub-saved-like">♥ 1</span>'
            + '</button>';
        }
        html += '</div></div>';
      }

      var wbook = entry.wb;
      if (wbook) {
        var likedW = [];
        for (var wi = 0; wi < wbook.episodes.length; wi++) {
          if (isLiked(wbook, wbook.episodes[wi].num)) likedW.push(wbook.episodes[wi]);
        }
        if (likedW.length) {
          html += '<div class="hub-saved-group">'
            + '<div class="hub-saved-head">'
            + '<span class="hub-saved-thumb"><img src="' + esc(pageSrc(wbook, likedW[0], 1)) + '" alt="" loading="lazy"></span>'
            + '<span><b>' + esc(wbook.title) + '</b><small>✍️ Maktab Uz · ' + esc(entry.name) + ' · Workbook</small></span>'
            + '</div><div class="hub-saved-list">';
          for (var wj = 0; wj < likedW.length; wj++) {
            var ew = likedW[wj];
            html += '<button class="hub-saved-row" data-lang-subject="' + esc(entry.subject) + '" data-lang-unit="' + ew.num + '" data-lang-wb="1" type="button">'
              + '<span class="hub-saved-thumb"><img src="' + esc(pageSrc(wbook, ew, 1)) + '" alt="" loading="lazy"></span>'
              + '<span class="hub-saved-text">'
              + '<span class="hub-saved-num">' + esc(wbook.title) + ' · ' + ew.num + "-BO'LIM</span>"
              + '<span class="hub-saved-title">' + esc(ew.label) + '</span>'
              + '<span class="hub-saved-sub">♥ Saqlangan</span>'
              + '</span>'
              + '<span class="hub-saved-like">♥ 1</span>'
              + '</button>';
          }
          html += '</div></div>';
        }
      }
    }
    return html;
  }

  /* ============================================================
     PDF: JPEG -> A4 (/DCTDecode), pure JS
     ============================================================ */
  var A4_W = 595.28;
  var A4_H = 841.89;
  var NL = String.fromCharCode(10);

  function strToBytes(s) {
    var u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255;
    return u;
  }
  function pad10(n) {
    var s = String(n);
    while (s.length < 10) s = '0' + s;
    return s;
  }

  function buildPdf(pages) {
    var chunks = [];
    var pos = 0;
    function put(x) {
      var b = (typeof x === 'string') ? strToBytes(x) : x;
      chunks.push(b);
      pos += b.length;
    }
    var n = pages.length;
    var pageId = [], imgId = [], cntId = [];
    var next = 3;
    for (var i = 0; i < n; i++) { pageId.push(next++); imgId.push(next++); cntId.push(next++); }
    var off = [];
    put('%PDF-1.4' + NL + '%' + String.fromCharCode(0xE2, 0xE3, 0xCF, 0xD3) + NL);
    off[1] = pos;
    put('1 0 obj' + NL + '<< /Type /Catalog /Pages 2 0 R >>' + NL + 'endobj' + NL);
    var kids = [];
    for (var k = 0; k < n; k++) kids.push(pageId[k] + ' 0 R');
    off[2] = pos;
    put('2 0 obj' + NL + '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>' + NL + 'endobj' + NL);
    for (var j = 0; j < n; j++) {
      var p = pages[j];
      var iw = p.w, ih = p.h;
      var sc = Math.min(A4_W / iw, A4_H / ih);
      var dw = iw * sc, dh = ih * sc;
      var dx = (A4_W - dw) / 2, dy = (A4_H - dh) / 2;
      var content = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ' cm /Im0 Do Q' + NL;
      off[imgId[j]] = pos;
      put(imgId[j] + ' 0 obj' + NL + '<< /Type /XObject /Subtype /Image /Width ' + iw + ' /Height ' + ih
        + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.bytes.length + ' >>' + NL + 'stream' + NL);
      put(p.bytes);
      put(NL + 'endstream' + NL + 'endobj' + NL);
      off[cntId[j]] = pos;
      put(cntId[j] + ' 0 obj' + NL + '<< /Length ' + content.length + ' >>' + NL + 'stream' + NL + content + 'endstream' + NL + 'endobj' + NL);
      off[pageId[j]] = pos;
      put(pageId[j] + ' 0 obj' + NL + '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + A4_W + ' ' + A4_H
        + '] /Resources << /XObject << /Im0 ' + imgId[j] + ' 0 R >> >> /Contents ' + cntId[j] + ' 0 R >>' + NL + 'endobj' + NL);
    }
    var xref = pos;
    var xo = 'xref' + NL + '0 ' + next + NL + '0000000000 65535 f ' + NL;
    for (var q = 1; q < next; q++) xo += pad10(off[q]) + ' 00000 n ' + NL;
    put(xo);
    put('trailer' + NL + '<< /Size ' + next + ' /Root 1 0 R >>' + NL + 'startxref' + NL + xref + NL + '%%EOF' + NL);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () {
      try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {}
    }, 2000);
  }

  function fetchBytes(url) {
    return fetch(url, { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      return new Uint8Array(buf);
    });
  }

  function pdfFileName(m, n) {
    return pdfNameOf(m, n);
  }

  function directPdfDownload(m, n) {
    var name = pdfFileName(m, n);
    var a = document.createElement('a');
    a.href = m.pdfBase + name;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () { try { document.body.removeChild(a); } catch (e) {} }, 1500);
  }

  function downloadEpisodePdf(n, btn) {
    var m = currentBook();
    var e = episodeIn(m, n);
    if (!e) return;
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Tayyorlanmoqda...';

    var urls = [];
    var sizes = [];
    var imgs = document.querySelectorAll('#mkEp .mk-card img');
    for (var i = 0; i < (e.pages || 10); i++) {
      urls.push(pageSrc(m, e, i + 1));
      var im = imgs[i];
      sizes.push({ w: (im && im.naturalWidth) || 760, h: (im && im.naturalHeight) || 1014 });
    }

    function finish(okText) {
      btn.textContent = okText;
      window.setTimeout(function () { btn.disabled = false; btn.textContent = label; }, 1800);
    }

    if (typeof fetch !== 'function') {
      try { directPdfDownload(m, n); finish('✅ Yuklandi!'); } catch (err) { finish('⚠️ Xato — qayta urinib ko\'ring'); }
      return;
    }

    window.setTimeout(function () {
      Promise.all(urls.map(fetchBytes)).then(function (arrs) {
        var pages = [];
        for (var k = 0; k < arrs.length; k++) pages.push({ bytes: arrs[k], w: sizes[k].w, h: sizes[k].h });
        saveBlob(buildPdf(pages), pdfFileName(m, n));
        finish('✅ Yuklandi!');
      }).catch(function (err) {
        try { if (global.console) global.console.warn('[Maktab] PDF fetch xatosi, tayyor PDF yuklanadi:', err); } catch (e) {}
        try { directPdfDownload(m, n); finish('✅ Yuklandi!'); } catch (e2) { finish('⚠️ Xato — qayta urinib ko\'ring'); }
      });
    }, 30);
  }

  /* ============================================================
     To'liq ekran lightbox
     ============================================================ */
  var lb = document.getElementById('mkLb');
  var lbImg = document.getElementById('mkLbImg');
  var lbTitle = document.getElementById('mkLbTitle');
  var lbStage = document.getElementById('mkLbStage');
  var lbClose = document.getElementById('mkLbClose');
  var lbPrev = document.getElementById('mkLbPrev');
  var lbNext = document.getElementById('mkLbNext');
  var lbZoom = document.getElementById('mkLbZoom');
  var lbPdf = document.getElementById('mkLbPdf');
  var lbCards = [];
  var lbBook = null;
  var lbEp = 1;
  var lbIdx = 0;
  var lbZoomed = false;
  var lbLastTouch = 0;
  var lbSuppressClick = 0;
  var lbOpener = null;

  function lbSetZoom(on, cx, cy) {
    lbZoomed = !!on;
    if (lb) lb.classList.toggle('zoomed', lbZoomed);
    if (lbZoom) {
      lbZoom.textContent = lbZoomed ? '2×' : '1×';
      lbZoom.setAttribute('aria-pressed', lbZoomed ? 'true' : 'false');
    }
    if (!lbStage) return;
    if (lbZoomed) {
      window.setTimeout(function () {
        var r = lbStage.getBoundingClientRect();
        var px = (typeof cx === 'number') ? (cx - r.left) / Math.max(1, r.width) : 0.5;
        var py = (typeof cy === 'number') ? (cy - r.top) / Math.max(1, r.height) : 0.3;
        px = Math.min(0.98, Math.max(0.02, px));
        py = Math.min(0.98, Math.max(0.02, py));
        lbStage.scrollLeft = Math.round((lbStage.scrollWidth - lbStage.clientWidth) * px);
        lbStage.scrollTop = Math.round((lbStage.scrollHeight - lbStage.clientHeight) * py);
      }, 30);
    } else {
      lbStage.scrollLeft = 0;
      lbStage.scrollTop = 0;
    }
  }

  function lbApply() {
    var card = lbCards[lbIdx];
    if (!card) return;
    var img = card.querySelector('img');
    if (img) { lbImg.src = img.src; lbImg.alt = img.alt || ''; }
    var bk = lbBook || currentBook();
    var head = bk.grade ? (bk.grade + '-sinf') : bk.title;
    lbTitle.textContent = head + ' · ' + lbEp + '-' + unitWord(bk) + ' · ' + (lbIdx + 1) + '-' + pageWord(bk) + ' (' + (lbIdx + 1) + '/' + lbCards.length + ')';
    lbPrev.disabled = lbIdx === 0;
    lbNext.disabled = lbIdx === lbCards.length - 1;
    lbSetZoom(false);
  }

  function lbOpen(book, n, i) {
    var sec = document.getElementById('mkEp');
    if (!sec || !lb) return;
    lbCards = Array.prototype.slice.call(sec.querySelectorAll('.mk-card'));
    if (!lbCards.length) return;
    lbOpener = document.activeElement;
    lbBook = book || currentBook();
    lbEp = n;
    lbIdx = Math.min(Math.max(0, i), lbCards.length - 1);
    lb.hidden = false;
    document.documentElement.classList.add('mk-lb-open');
    document.body.classList.add('mk-lb-open');
    lbApply();
    try { lbClose.focus({ preventScroll: true }); } catch (e) {}
  }

  function lbCloseFn() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.documentElement.classList.remove('mk-lb-open');
    document.body.classList.remove('mk-lb-open');
    lbSetZoom(false);
    lbImg.removeAttribute('src');
    if (lbOpener && lbOpener.focus) { try { lbOpener.focus({ preventScroll: true }); } catch (e) {} }
    lbOpener = null;
  }

  function lbGo(d) {
    var ni = lbIdx + d;
    if (ni < 0 || ni >= lbCards.length) return;
    lbIdx = ni;
    lbApply();
  }

  if (lb) {
    lbClose.addEventListener('click', lbCloseFn);
    lbPrev.addEventListener('click', function () { lbGo(-1); });
    lbNext.addEventListener('click', function () { lbGo(1); });
    lbZoom.addEventListener('click', function () { lbSetZoom(!lbZoomed, null, null); });

    lbPdf.addEventListener('click', function () {
      var card = lbCards[lbIdx];
      var im = card ? card.querySelector('img') : null;
      if (!im) return;
      var pageNo = lbIdx + 1;
      var epNo = lbEp;
      var m = lbBook || currentBook();
      var label = '📥 PDF';
      lbPdf.disabled = true;
      lbPdf.textContent = '⏳...';

      function finish(txt) {
        lbPdf.textContent = txt;
        window.setTimeout(function () { lbPdf.disabled = false; lbPdf.textContent = label; }, 1400);
      }
      function fallback() {
        try {
          var name = pdfFileName(m, epNo);
          var a = document.createElement('a');
          a.href = m.pdfBase + name;
          a.download = name;
          document.body.appendChild(a);
          a.click();
          window.setTimeout(function () { try { document.body.removeChild(a); } catch (e) {} }, 1500);
          finish('✅');
        } catch (e) { finish('⚠️'); }
      }

      window.setTimeout(function () {
        if (typeof fetch !== 'function') { fallback(); return; }
        fetchBytes(im.src).then(function (bytes) {
          var w = im.naturalWidth || 760;
          var h = im.naturalHeight || 1014;
          saveBlob(buildPdf([{ bytes: bytes, w: w, h: h }]), pdfFileName(m, epNo).replace(/\.pdf$/, '') + '_' + pageNo + '_' + pageWord(m) + '.pdf');
          finish('✅');
        }).catch(function () { fallback(); });
      }, 20);
    });

    lb.addEventListener('click', function (e) {
      if (Date.now() - lbSuppressClick < 350) return;
      if (e.target === lbStage || e.target === lb) lbCloseFn();
    });

    lbImg.addEventListener('dblclick', function (e) {
      if (Date.now() - lbLastTouch < 700) return;
      lbSetZoom(!lbZoomed, e.clientX, e.clientY);
      e.preventDefault();
    });

    var tX = 0, tY = 0, tT = 0, tTrack = false;
    var lastTapT = 0, lastTapX = 0, lastTapY = 0;
    lb.addEventListener('touchstart', function (e) {
      lbLastTouch = Date.now();
      if (e.touches.length !== 1) { tTrack = false; return; }
      tTrack = true;
      tX = e.touches[0].clientX; tY = e.touches[0].clientY; tT = Date.now();
    }, { passive: true });
    lb.addEventListener('touchmove', function (e) {
      if (lbZoomed) return;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    lb.addEventListener('touchend', function (e) {
      lbLastTouch = Date.now();
      if (!tTrack) return;
      tTrack = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - tX, dy = t.clientY - tY;
      var adx = Math.abs(dx), ady = Math.abs(dy);
      var dt = Date.now() - tT;
      if (!lbZoomed && adx > 50 && adx > ady * 1.4 && dt < 900) {
        lbSuppressClick = Date.now();
        if (dx < 0) lbGo(1); else lbGo(-1);
        lastTapT = 0;
        return;
      }
      if (adx < 14 && ady < 14 && dt < 350) {
        var now = Date.now();
        if (lastTapT && now - lastTapT < 330 && Math.abs(t.clientX - lastTapX) < 44 && Math.abs(t.clientY - lastTapY) < 44) {
          lastTapT = 0;
          lbSuppressClick = now;
          if (e.target === lbImg) lbSetZoom(!lbZoomed, t.clientX, t.clientY);
          return;
        }
        lastTapT = now; lastTapX = t.clientX; lastTapY = t.clientY;
        if (e.target === lbStage || e.target === lb) { lbSuppressClick = now; lbCloseFn(); }
      }
    }, { passive: true });
  }

  document.addEventListener('keydown', function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); lbCloseFn(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); lbGo(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); lbGo(1); }
  });

  /* ============================================================
     Bosishlar (delegatsiya)
     ============================================================ */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || typeof t.closest !== 'function') return;
    var el;

    /* 1..10 qism tablari */
    el = t.closest('[data-mk-ep]');
    if (el) {
      showEpisode(parseInt(el.getAttribute('data-mk-ep'), 10));
      return;
    }

    /* Varaq kartasi -> lightbox */
    el = t.closest('[data-mk-page]');
    if (el) {
      var pageIdx = parseInt(el.getAttribute('data-mk-page'), 10) || 0;
      lbOpen(currentBook(), state.ep, pageIdx);
      return;
    }

    /* Amallar: javoblar / layk / PDF */
    el = t.closest('[data-mk-act]');
    if (el) {
      var act = el.getAttribute('data-mk-act');
      if (act === 'ans') {
        var panel = document.getElementById('mkAns');
        if (!panel) return;
        var willOpen = panel.hasAttribute('hidden');
        if (willOpen) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
        el.textContent = willOpen ? '🙈 Javoblarni yashirish' : '👁 Javoblarni ko\'rsatish';
        el.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      } else if (act === 'like') {
        var m = currentBook();
        var nowLiked = toggleLike(m, state.ep);
        paintLikeBtn();
        track(nowLiked ? 'like' : 'unlike', { work: m.title, ep: state.ep });
      } else if (act === 'pdf') {
        downloadEpisodePdf(state.ep, el);
      }
      return;
    }
  });

  /* Klaviatura: varaq kartasida Enter/Space -> lightbox */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    if (!t || typeof t.closest !== 'function') return;
    var card = t.closest('.mk-card[data-mk-page]');
    if (!card) return;
    e.preventDefault();
    lbOpen(currentBook(), state.ep, parseInt(card.getAttribute('data-mk-page'), 10) || 0);
  });

  /* ============================================================
     Tashqi API
     ============================================================ */
  global.WTMaktab = {
    renderSubjects: renderSubjects,
    renderSubject: renderSubject,
    openMath: openMath,
    openLang: openLang,
    openKoreys: openKoreys,
    showEpisode: showEpisode,
    refreshLikes: refreshLikes,
    savedHtml: savedHtml,
    closeLightbox: lbCloseFn
  };
})(window);
