/* Webtoon & Maktab — asosiy ilova mantig'i (vanilla JS, kutubxonasiz).
 *
 * Ekranlar:
 *  - 1-ekran  viewHub      — Asosiy Hub (Webtoon Uz + Maktab Uz + aloqa)
 *  - 2-ekran  viewWebtoon  — Webtoon Uz ichi (Kitoblar, Hikoyalar, janrlar, Saqlangan, Qidiruv)
 *  - 2b-ekran viewKitoblar — «Kitoblar» bo'limlari: 3 ta rangli karta (Moliya va biznes, Shaxsiy rivojlanish, Adabiyot va asarlar)
 *  - 3-ekran  viewMaktab   — Maktab Uz fanlari (js/maktab.js)
 *  - 4-ekran  viewSubject  — fan ichi: 1–11-sinflar (js/maktab.js)
 *  - 5-ekran  viewMath     — 1–4-sinf Matematika o'quvchisi (js/maktab.js)
 *  - Katalog / Qidiruv / Saqlangan, hamda mavjud kitob va hikoya o'quvchilari.
 *
 *  Fayllar: js/data/works.js (WT_WORKS), js/data/<asar>.js (WT_COLLECTIONS),
 *           js/data/maktab-1sinf-matematika.js (WT_MAKTAB), js/data/maktab-{2,3,4}sinf-matematika.js,
 *           js/store.js (WTStore),
 *           js/analytics.js (WUZAnalytics), js/maktab.js (WTMaktab).
 */
(function () {
  'use strict';

  var WORKS = window.WT_WORKS || [];
  var COLLECTIONS = window.WT_COLLECTIONS || {};

  /* ---------- Telegram WebApp ---------- */
  var tg = null;
  try {
    if (window.Telegram && window.Telegram.WebApp) {
      tg = window.Telegram.WebApp;
      if (typeof tg.ready === 'function') tg.ready();
      if (typeof tg.expand === 'function') tg.expand();
    }
  } catch (e) {}

  /* ---------- Analitika (js/analytics.js) ---------- */
  function trackEvent(type, data) {
    try {
      if (window.WUZAnalytics && typeof window.WUZAnalytics.track === 'function') {
        window.WUZAnalytics.track(type, data);
      }
    } catch (e) {}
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

  function workById(id) {
    for (var i = 0; i < WORKS.length; i++) {
      if (WORKS[i].id === id) return WORKS[i];
    }
    return null;
  }

  function collectionOf(work) {
    return COLLECTIONS[work.collection] || { episodes: [], likesPrefix: work.id + '_ep', likeKeySuffix: '_liked' };
  }

  function episodesOf(work) {
    return collectionOf(work).episodes || [];
  }

  function likeKey(work, num) {
    var c = collectionOf(work);
    return c.likesPrefix + num + (c.likeKeySuffix || '');
  }

  function allLikeKeys() {
    var keys = [];
    for (var i = 0; i < WORKS.length; i++) {
      var w = WORKS[i];
      if (w.soon) continue;
      var eps = episodesOf(w);
      for (var j = 0; j < eps.length; j++) keys.push(likeKey(w, eps[j].num));
    }
    var mk = window.WT_MAKTAB && window.WT_MAKTAB.math;
    if (mk && mk.episodes) {
      for (var k = 0; k < mk.episodes.length; k++) {
        keys.push(mk.likePrefix + mk.episodes[k].num + (mk.likeSuffix || ''));
      }
    }
    /* Til kitoblari (Koreys 1A, Ingliz A1, Rus A1): Darslik va Amaliy daftar layk kalitlari */
    var langKeys = ['koreys1a', 'koreys1aWb', 'ingliz1a', 'ingliz1aWb', 'rus1a', 'rus1aWb'];
    for (var lk = 0; lk < langKeys.length; lk++) {
      var lb = window.WT_MAKTAB && window.WT_MAKTAB[langKeys[lk]];
      if (lb && lb.episodes) {
        for (var lq = 0; lq < lb.episodes.length; lq++) {
          keys.push(lb.likePrefix + lb.episodes[lq].num + (lb.likeSuffix || ''));
        }
      }
    }
    return keys;
  }

  /* ============================================================
     KUN / TUN REJIMI (localStorage: wmt_theme)
     ============================================================ */
  var THEME_KEY = 'wmt_theme';

  function getTheme() {
    try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }

  function applyTheme(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    try { document.documentElement.setAttribute('data-theme', t); } catch (e) {}
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var knob = btns[i].querySelector('.theme-knob');
      if (knob) knob.textContent = t === 'dark' ? '🌙' : '☀️';
      btns[i].setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      btns[i].setAttribute('title', t === 'dark' ? 'Tun rejimi — kun rejimiga o\'tish' : 'Kun rejimi — tun rejimiga o\'tish');
      btns[i].setAttribute('aria-label', t === 'dark' ? 'Tun rejimi — kun rejimiga o\'tish' : 'Kun rejimi — tun rejimiga o\'tish');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0b1412' : '#0f7656');
  }

  function toggleTheme() {
    var next = getTheme() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    applyTheme(next);
  }

  /* ============================================================
     KO'RINISHLAR VA NAVIGATSIYA
     ============================================================ */
  var VIEW_IDS = {
    hub: 'viewHub',
    webtoon: 'viewWebtoon',
    kitoblar: 'viewKitoblar',
    maktab: 'viewMaktab',
    subject: 'viewSubject',
    math: 'viewMath',
    catalog: 'viewCatalog',
    search: 'viewSearch',
    saved: 'viewSaved',
    detail: 'viewDetail',
    bookDetail: 'viewBookDetail',
    bookReader: 'viewBookReader',
    reader: 'viewReader'
  };

  var views = {};
  Object.keys(VIEW_IDS).forEach(function (k) {
    views[k] = document.getElementById(VIEW_IDS[k]);
  });

  var state = { view: 'hub', args: {}, workId: null, epNum: null };
  var historyStack = [];

  function fallbackPrev() {
    var v = state.view;
    if (v === 'math') {
      var langSub = (state.args && (state.args.lang || (state.args.koreys ? 'koreys-tili' : ''))) || '';
      return { view: 'subject', args: { subject: langSub || 'matematika' } };
    }
    if (v === 'subject') return { view: 'maktab', args: {} };
    if (v === 'reader') return { view: 'detail', args: {} };
    if (v === 'bookReader') return { view: 'bookDetail', args: {} };
    if (v === 'catalog' && state.args && state.args.group) return { view: 'kitoblar', args: {} };
    if (v === 'kitoblar') return { view: 'webtoon', args: {} };
    if (v === 'detail' || v === 'bookDetail' || v === 'catalog' || v === 'search' || v === 'saved') return { view: 'webtoon', args: {} };
    return { view: 'hub', args: {} };
  }

  function syncTgBack() {
    if (!tg || !tg.BackButton || typeof tg.BackButton.show !== 'function') return;
    try {
      if (state.view === 'hub') tg.BackButton.hide();
      else tg.BackButton.show();
    } catch (e) {}
  }

  if (tg && tg.BackButton && typeof tg.BackButton.onClick === 'function') {
    try { tg.BackButton.onClick(function () { handleBack(); }); } catch (e) {}
  }

  function trackView(name, args) {
    if (name === 'webtoon') {
      trackEvent('webtoon_open', { work: 'Webtoon Uz' });
    } else if (name === 'kitoblar') {
      trackEvent('webtoon_open', { work: 'Kitoblar' });
    } else if (name === 'maktab') {
      trackEvent('maktab_open', { work: 'Maktab Uz' });
    } else if (name === 'subject') {
      var sname = '';
      try {
        var subs = (window.WT_MAKTAB && window.WT_MAKTAB.subjects) || [];
        for (var i = 0; i < subs.length; i++) {
          if (subs[i].id === (args && args.subject)) sname = subs[i].name;
        }
      } catch (e) {}
      trackEvent('subject_open', { work: 'Maktab Uz · ' + (sname || '') });
    }
  }

  function activate(name, args) {
    if (!views[name]) name = 'hub';
    state.view = name;
    state.args = args || {};
    Object.keys(views).forEach(function (k) {
      if (views[k]) views[k].classList.toggle('active', k === name);
    });

    var legacy = (name === 'detail' || name === 'bookDetail' || name === 'bookReader' || name === 'reader');
    document.body.classList.toggle('legacy-dark', legacy);

    if (name === 'webtoon') {
      renderWebtoon();
    } else if (name === 'kitoblar') {
      renderKitobFolders();
    } else if (name === 'maktab') {
      if (window.WTMaktab) window.WTMaktab.renderSubjects();
    } else if (name === 'subject') {
      if (window.WTMaktab) window.WTMaktab.renderSubject(state.args.subject || 'matematika');
    } else if (name === 'math') {
      if (window.WTMaktab) {
        var langSubj = state.args.lang || (state.args.koreys ? 'koreys-tili' : '');
        if (langSubj) window.WTMaktab.openLang(langSubj, state.args.unit || 1, state.args.ep, state.args.wb);
        else window.WTMaktab.openMath(state.args.grade || 1, state.args.ep);
      }
    } else if (name === 'catalog') {
      renderCatalog(state.args.filter || 'kind-kitob', state.args.title || '', state.args.group || '');
    } else if (name === 'search') {
      var inp = document.getElementById('searchInput');
      if (inp) inp.value = '';
      renderSearch('');
      if (inp) { try { inp.focus(); } catch (e) {} }
    } else if (name === 'saved') {
      renderSaved();
    }

    try { window.scrollTo(0, 0); } catch (e) {}
    updateProgress();
    syncTgBack();
    trackView(name, state.args);
  }

  function navigate(name, args) {
    if (!views[name]) name = 'hub';
    if (name !== state.view) historyStack.push({ view: state.view, args: state.args });
    activate(name, args || {});
  }

  function handleBack() {
    var prev = historyStack.pop();
    if (!prev || prev.view === state.view) prev = fallbackPrev();
    activate(prev.view, prev.args);
  }

  /* ---------- "Tez kunda" oynasi ---------- */
  function showSoon(title, text) {
    var modal = document.getElementById('soonModal');
    if (!modal) return;
    var t = document.getElementById('soonTitle');
    var p = document.getElementById('soonText');
    if (t) t.textContent = title || 'Tez kunda';
    if (p) p.textContent = text || 'Tez kunda qo\'shiladi — @Xushnudbeki ga taklif yuborishingiz mumkin.';
    modal.hidden = false;
  }

  function hideSoon() {
    var modal = document.getElementById('soonModal');
    if (modal) modal.hidden = true;
  }

  /* ---------- Progress bar (hikoya o'quvchisi) ---------- */
  function updateProgress() {
    var bar = document.getElementById('pbar');
    if (!bar) return;
    if (state.view !== 'reader') { bar.style.width = '0%'; return; }
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    bar.style.width = pct.toFixed(1) + '%';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });

  /* ============================================================
     2-EKRAN: WEBTOON UZ ICHI
     ============================================================ */
  function renderWebtoon() {
    var strip = document.getElementById('webtoonCoverStrip');
    if (!strip) return;
    var html = '';
    for (var i = 0; i < WORKS.length; i++) {
      var w = WORKS[i];
      if (w.soon) continue;
      html += '<button class="hub-cover-thumb" data-open-work="' + esc(w.id) + '" type="button" aria-label="' + esc(w.title) + '">'
        + '<img src="' + esc(w.thumb || w.cover) + '" alt="' + esc(w.title) + '" loading="lazy">'
        + '</button>';
    }
    strip.innerHTML = html;
  }

  /* ============================================================
     KATALOG / QIDIRUV
     ============================================================ */
  function worksByFilter(filter) {
    var out = [];
    for (var i = 0; i < WORKS.length; i++) {
      var w = WORKS[i];
      if (w.soon) continue;
      if (filter === 'kind-kitob') {
        if (w.kind === 'kitob') out.push(w);
      } else if (filter === 'kind-hikoya') {
        if (w.kind === 'hikoya') out.push(w);
      } else if ((w.filters || []).indexOf(filter) !== -1) {
        out.push(w);
      }
    }
    return out;
  }

  function workCardsHtml(list) {
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      var gcol = w.genreColor ? ' style="color:' + esc(w.genreColor) + '"' : '';
      html += '<button class="hub-work" data-open-work="' + esc(w.id) + '" type="button">'
        + '<span class="hub-work-cover"><img src="' + esc(w.thumb || w.cover) + '" alt="' + esc(w.title) + '" loading="lazy"></span>'
        + '<span class="hub-work-genre"' + gcol + '>' + esc(w.genre || '') + '</span>'
        + '<span class="hub-work-title">' + esc(w.title) + '</span>'
        + '<span class="hub-work-meta">' + esc(w.meta || '') + '</span>'
        + '</button>';
    }
    return html;
  }

  /* ============================================================
     KITOBLAR — 3 TA BO'LIM KARTASI (js/data/kitob-bolimlari.js)
     ============================================================ */
  function bookGroups() {
    return window.WT_BOOK_GROUPS || [];
  }

  function bookGroupById(id) {
    var gs = bookGroups();
    for (var i = 0; i < gs.length; i++) {
      if (gs[i].id === id) return gs[i];
    }
    return null;
  }

  function groupWorks(group) {
    var out = [];
    var ids = group && group.ids ? group.ids : [];
    for (var i = 0; i < ids.length; i++) {
      var w = workById(ids[i]);
      if (w && !w.soon && w.kind === 'kitob') out.push(w);
    }
    return out;
  }

  function renderKitobFolders() {
    var box = document.getElementById('kitobFolders');
    var gs = bookGroups();
    var html = '';
    var total = 0;
    for (var i = 0; i < gs.length; i++) {
      var g = gs[i];
      var list = groupWorks(g);
      total += list.length;
      html += '<button class="kb-folder kb-folder--' + esc(g.id) + '" data-open-group="' + esc(g.id) + '" type="button" aria-label="' + esc(g.title + ' — ' + list.length + ' ta kitob') + '">'
        + '<span class="kb-folder-icon" aria-hidden="true">' + esc(g.emoji) + '</span>'
        + '<span class="kb-folder-info">'
        + '<span class="kb-folder-title">' + esc(g.title) + '</span>'
        + '<span class="kb-folder-sub"><b>' + list.length + ' ta kitob</b> · ' + esc(g.example) + '</span>'
        + '</span>'
        + '<span class="kb-folder-chev" aria-hidden="true">›</span>'
        + '</button>';
    }
    if (box) box.innerHTML = html;
    var sub = document.getElementById('kitobFoldersSub');
    if (sub) sub.textContent = gs.length + ' ta bo\'lim · ' + total + ' ta kitob';
  }

  function renderCatalog(filter, title, groupId) {
    var list;
    var group = groupId ? bookGroupById(groupId) : null;
    if (group) list = groupWorks(group);
    else list = worksByFilter(filter);
    var titleEl = document.getElementById('catalogTitle');
    var subEl = document.getElementById('catalogSub');
    var metaEl = document.getElementById('catalogMeta');
    var grid = document.getElementById('catalogGrid');
    if (titleEl) titleEl.textContent = title || (group ? group.emoji + ' ' + group.title : 'Katalog');
    if (subEl) subEl.textContent = list.length + (group ? ' ta kitob' : ' ta asar');
    if (metaEl) metaEl.textContent = group ? 'Bu bo\'limda ' + list.length + ' ta kitob bor' : list.length + ' ta asar topildi';
    if (grid) grid.innerHTML = workCardsHtml(list);
  }

  function renderSearch(q) {
    var query = String(q || '').trim().toLowerCase();
    var grid = document.getElementById('searchGrid');
    var meta = document.getElementById('searchMeta');
    var empty = document.getElementById('searchEmpty');
    var list = [];
    for (var i = 0; i < WORKS.length; i++) {
      var w = WORKS[i];
      if (w.soon) continue;
      if (!query) { list.push(w); continue; }
      var hay = [w.title, w.genre, w.desc, w.meta, (w.tags || []).join(' ')].join(' ').toLowerCase();
      if (hay.indexOf(query) !== -1) list.push(w);
    }
    if (grid) grid.innerHTML = workCardsHtml(list);
    if (meta) meta.textContent = query ? (list.length ? list.length + ' ta natija topildi' : '') : 'Barcha asarlar · ' + list.length + ' ta';
    if (empty) empty.hidden = !(query && !list.length);
  }

  /* ============================================================
     SAQLANGAN (LAYKLAR)
     ============================================================ */
  function renderSaved() {
    var box = document.getElementById('savedContainer');
    if (!box) return;
    var html = '';
    for (var i = 0; i < WORKS.length; i++) {
      var w = WORKS[i];
      if (w.soon) continue;
      var eps = episodesOf(w);
      var liked = [];
      for (var j = 0; j < eps.length; j++) {
        if (WTStore.isLiked(likeKey(w, eps[j].num))) liked.push(eps[j]);
      }
      if (!liked.length) continue;

      html += '<div class="hub-saved-group">'
        + '<div class="hub-saved-head">'
        + '<span class="hub-saved-thumb"><img src="' + esc(w.thumb || w.cover) + '" alt="" loading="lazy"></span>'
        + '<span><b>' + esc(w.title) + '</b><small>' + (w.kind === 'kitob' ? '📚 Kitob' : '📖 Hikoya') + '</small></span>'
        + '</div><div class="hub-saved-list">';
      for (var k = 0; k < liked.length; k++) {
        var ep = liked[k];
        html += '<button class="hub-saved-row" data-saved-work="' + esc(w.id) + '" data-saved-num="' + ep.num + '" type="button">'
          + '<span class="hub-saved-thumb"><img src="' + esc(ep.rowThumb || w.cover) + '" alt="" loading="lazy"></span>'
          + '<span class="hub-saved-text">'
          + '<span class="hub-saved-num">' + esc(w.title) + ' · ' + ep.num + '-QISM</span>'
          + '<span class="hub-saved-title">' + (ep.rowTitle || ep.heading || '') + '</span>'
          + '<span class="hub-saved-sub">♥ Saqlangan</span>'
          + '</span>'
          + '<span class="hub-saved-like">♥ 1</span>'
          + '</button>';
      }
      html += '</div></div>';
    }

    if (window.WTMaktab && typeof window.WTMaktab.savedHtml === 'function') {
      html += window.WTMaktab.savedHtml();
    }

    if (!html) {
      box.innerHTML = '<div class="hub-empty"><span class="e-ico">❤️</span>Hali yoqqan qismlar yo\'q.<br>O\'qish paytida <b>♡ Yoqdi</b> tugmasini bossangiz, shu yerda saqlanadi!</div>';
      return;
    }
    box.innerHTML = html;
  }

  /* ============================================================
     QISMLAR RO'YXATI (detail / bookDetail uchun umumiy qator)
     ============================================================ */
  function rowHtml(work, ep) {
    var liked = WTStore.isLiked(likeKey(work, ep.num));
    var numStyle = ep.rowNumColor ? ' style="color:' + esc(ep.rowNumColor) + '"' : '';
    return '<button class="ep-row" data-open-ep="' + ep.num + '" data-work="' + esc(work.id) + '" type="button">'
      + '<img src="' + ep.rowThumb + '" alt="' + ep.num + '-qism" loading="lazy">'
      + '<div class="ep-row-text">'
      + '<div class="ep-row-num"' + numStyle + '>' + ep.rowNum + '</div>'
      + '<div class="ep-row-title">' + ep.rowTitle + '</div>'
      + '<div class="ep-row-sub">' + ep.rowSub + '</div>'
      + '</div>'
      + '<div class="ep-row-like' + (liked ? ' liked' : '') + '" data-row-like-work="' + esc(work.id) + '" data-row-like-num="' + ep.num + '">'
      + (liked ? '♥ 1' : '♡ 0') + '</div>'
      + '</button>';
  }

  /* HIKOYA DETALI (scroll-webtoonlar) */
  function detailCharsHtml(chars) {
    if (!chars || !chars.length) return '';
    var html = '<div class="detail-chars-title">Qahramonlar</div>';
    for (var i = 0; i < chars.length; i++) {
      var c = chars[i];
      html += '<div class="dc-card ' + esc(c.cls || '') + '">'
        + '<img src="' + esc(c.ava) + '" alt="' + esc(c.name) + '" loading="lazy">'
        + '<div class="dc-text">'
        + '<div class="dc-name">' + esc(c.name) + '</div>'
        + '<div class="dc-role">' + esc(c.role) + '</div>'
        + '<div class="dc-desc">' + esc(c.desc) + '</div>'
        + '</div></div>';
    }
    return html;
  }

  function renderDetail(work) {
    var detailSec = document.getElementById('viewDetail');
    if (detailSec) detailSec.setAttribute('data-theme', work.theme || '');
    var barTitle = document.getElementById('detailBarTitle');
    if (barTitle) barTitle.textContent = (work.detail && work.detail.barTitle) || 'Qismlar';

    var hero = document.getElementById('detailHero');
    var tags = '';
    for (var i = 0; i < (work.tags || []).length; i++) {
      tags += '<span class="dtag">' + esc(work.tags[i]) + '</span>';
    }
    hero.innerHTML = '<img class="detail-cover" src="' + work.cover + '" alt="' + esc(work.title) + '" loading="lazy">'
      + '<div class="detail-info">'
      + '<h2>' + esc(work.title) + '</h2>'
      + '<p>' + esc(work.desc) + '</p>'
      + '<div class="detail-tags">' + tags + '</div>'
      + '</div>';

    var charsEl = document.getElementById('detailChars');
    if (charsEl) charsEl.innerHTML = detailCharsHtml(work.characters);

    var eps = episodesOf(work);
    var listHtml = '';
    for (var j = 0; j < eps.length; j++) listHtml += rowHtml(work, eps[j]);
    document.getElementById('detailEpList').innerHTML = listHtml;
  }

  /* KITOB DETALI */
  function renderBookDetail(work) {
    var section = document.getElementById('viewBookDetail');
    section.setAttribute('data-theme', work.theme || 'gold');

    var cover = document.getElementById('bookDetailCover');
    cover.src = work.cover;
    cover.alt = work.title;
    document.getElementById('bookDetailTitle').textContent = work.title;

    var tags = '';
    for (var i = 0; i < (work.tags || []).length; i++) {
      var st = (i === 0 && work.accent) ? ' style="color:' + esc(work.accent) + '"' : '';
      tags += '<span class="dtag"' + st + '>' + esc(work.tags[i]) + '</span>';
    }
    document.getElementById('bookDetailTags').innerHTML = tags;
    document.getElementById('bookDetailDesc').textContent = work.desc || '';

    var listHtml = '';
    if (work.detail && work.detail.listTitle) {
      listHtml += '<div class="ep-list-title">' + esc(work.detail.listTitle) + '</div>';
    }
    var eps = episodesOf(work);
    for (var j = 0; j < eps.length; j++) listHtml += rowHtml(work, eps[j]);
    document.getElementById('bookDetailEpList').innerHTML = listHtml;
  }

  /* ============================================================
     O'QUVCHI: HIKOYA (scroll webtoon)
     ============================================================ */
  function renderEpisodeReader(work, num) {
    var eps = episodesOf(work);
    if (!eps.length) return;
    var ep = eps[0];
    for (var i = 0; i < eps.length; i++) {
      if (eps[i].num === num) { ep = eps[i]; break; }
    }
    state.epNum = ep.num;
    trackEvent('ep_open', { work: work.title, ep: ep.num });
    var readerSec = document.getElementById('viewReader');
    if (readerSec) readerSec.setAttribute('data-theme', work.theme || '');

    var tabs = document.getElementById('epTabs');
    var tabsHtml = '';
    for (var j = 0; j < eps.length; j++) {
      var e = eps[j];
      tabsHtml += '<button class="ep-tab' + (e.num === ep.num ? ' active' : '') + '" data-ep-tab="' + e.num + '" type="button">'
        + esc(e.tabLabel || e.num) + '</button>';
    }
    tabs.innerHTML = tabsHtml;

    var liked = WTStore.isLiked(likeKey(work, ep.num));
    var end = ep.end || {};
    var actions = '<button class="btn btn-like' + (liked ? ' liked' : '') + '" data-like-work="' + esc(work.id) + '" data-like-num="' + ep.num + '" type="button">'
      + (liked ? '♥ Yoqdi (1)' : '♡ Yoqdi (0)') + '</button>';
    if (end.nextNum !== undefined && end.nextNum !== null) {
      actions += '<button class="btn ' + (end.nextClass || 'btn-cyan') + '" data-goto-ep="' + end.nextNum + '" type="button">' + end.nextLabel + '</button>';
    } else if (end.nextAction === 'catalog') {
      actions += '<button class="btn ' + (end.nextClass || 'btn-gold') + '" data-action="home" type="button">' + end.nextLabel + '</button>';
    }

    document.getElementById('episodeBody').innerHTML =
      '<article class="episode active" id="ep' + ep.num + '">'
      + '<header class="' + (ep.headerClass || 'cover-head') + '">'
      + '<h1>' + ep.heading + '</h1>'
      + '<div class="ep-sub"' + (ep.subAttr || '') + '>' + ep.sub + '</div>'
      + '<div class="hint">' + ep.hint + '</div>'
      + '</header>'
      + ep.body
      + '<section class="cliff-end">'
      + '<h2>' + (end.title || '') + '</h2>'
      + '<p>' + (end.text || '') + '</p>'
      + '<div class="actions">' + actions + '</div>'
      + '</section>'
      + '</article>';
  }

  /* ============================================================
     O'QUVCHI: KITOB (scroll kitob + panel kartalar)
     ============================================================ */
  function bookEpisodeHtml(work, ep) {
    var liked = WTStore.isLiked(likeKey(work, ep.num));
    var end = ep.end || {};
    var actions = '<button class="b-like' + (liked ? ' liked' : '') + '" data-like-work="' + esc(work.id) + '" data-like-num="' + ep.num + '" type="button">'
      + (liked ? '♥ Yoqdi (1)' : '♡ Yoqdi (0)') + '</button>';
    if (end.nextNum !== undefined && end.nextNum !== null) {
      actions += '<button class="b-next" data-goto-ep="' + end.nextNum + '" type="button">' + end.nextLabel + '</button>';
    } else if (end.nextAction === 'bookDetail') {
      actions += '<button class="b-next" data-back type="button">' + end.nextLabel + '</button>';
    }

    return '<article class="book-ep active" id="bep' + ep.num + '">'
      + '<header class="book-cover">'
      + '<div class="book-kicker">' + ep.kicker + '</div>'
      + '<h1>' + ep.heading + '</h1>'
      + '<div class="bsub">' + ep.sub + '</div>'
      + '</header>'
      + ep.body
      + '<section class="book-end">'
      + '<h2>' + (end.title || '') + '</h2>'
      + '<p>' + (end.text || '') + '</p>'
      + '<div class="actions">' + actions + '</div>'
      + '</section>'
      + '</article>';
  }

  function mdxEpisodeHtml(work, ep) {
    var liked = WTStore.isLiked(likeKey(work, ep.num));
    var panels = ep.panels || [];
    var lessonLabel = work.lessonLabel || 'Saboq:';
    var panelsHtml = '';
    for (var i = 0; i < panels.length; i++) {
      var p = panels[i];
      panelsHtml += '<article class="mdx-panel">'
        + '<div class="mdx-img-wrap' + (p.wide ? ' wide' : '') + '">'
        + '<img src="' + p.img + '" alt="' + esc(p.alt || p.tag) + '" loading="lazy">'
        + '<span class="mdx-num">#' + p.n + '</span>'
        + '<span class="mdx-tag">' + esc(p.tag) + '</span>'
        + '</div>'
        + '<div class="mdx-body">'
        + (p.head ? '<h3 class="mdx-head">' + p.head + '</h3>' : '')
        + '<p class="mdx-text">' + p.text + '</p>'
        + (p.lesson ? '<div class="mdx-lesson"><b>' + esc(lessonLabel) + '</b> ' + p.lesson + '</div>' : '')
        + '</div></article>';
    }

    var saboqHtml = '';
    if (ep.saboq) {
      saboqHtml = '<section class="mdx-saboq">'
        + '<div class="mdx-saboq-label">' + esc(lessonLabel) + '</div>'
        + '<p class="mdx-saboq-text">' + ep.saboq + '</p>'
        + (ep.saboqStep ? '<div class="mdx-saboq-step">' + ep.saboqStep + '</div>' : '')
        + '</section>';
    }

    var end = ep.end || {};
    var actions = '<button class="b-like' + (liked ? ' liked' : '') + '" data-like-work="' + esc(work.id) + '" data-like-num="' + ep.num + '" type="button">'
      + (liked ? '♥ Yoqdi (1)' : '♡ Yoqdi (0)') + '</button>';
    if (end.nextNum !== undefined && end.nextNum !== null) {
      actions += '<button class="b-next" data-goto-ep="' + end.nextNum + '" type="button">' + end.nextLabel + '</button>';
    } else if (end.nextAction === 'bookDetail') {
      actions += '<button class="b-next" data-back type="button">' + end.nextLabel + '</button>';
    }

    return '<article class="book-ep mdx-ep active" id="bep' + ep.num + '">'
      + '<header class="book-cover">'
      + '<div class="book-kicker">' + ep.kicker + '</div>'
      + '<h1>' + ep.heading + '</h1>'
      + '<div class="bsub">' + ep.sub + '</div>'
      + '</header>'
      + '<div class="mdx-list">' + panelsHtml + '</div>'
      + saboqHtml
      + '<section class="book-end">'
      + '<h2>' + (end.title || '') + '</h2>'
      + '<p>' + (end.text || '') + '</p>'
      + (end.note ? '<p class="end-note">' + end.note + '</p>' : '')
      + '<div class="actions">' + actions + '</div>'
      + '</section>'
      + '</article>';
  }

  function renderBookReader(work, num) {
    var eps = episodesOf(work);
    if (!eps.length) return;
    var ep = eps[0];
    for (var i = 0; i < eps.length; i++) {
      if (eps[i].num === num) { ep = eps[i]; break; }
    }
    state.epNum = ep.num;
    trackEvent('ep_open', { work: work.title, ep: ep.num });

    var section = document.getElementById('viewBookReader');
    section.setAttribute('data-theme', work.theme || 'gold');

    var bar = document.getElementById('bookReaderBar');
    if (work.theme === 'mdx') {
      bar.style.background = 'rgba(11,17,32,0.96)';
      bar.style.borderBottomColor = 'rgba(245,158,11,0.25)';
    } else if (work.theme === 'atom') {
      bar.style.background = 'rgba(7,17,31,0.96)';
      bar.style.borderBottomColor = 'rgba(45,212,191,0.25)';
    } else if (work.theme === 'boyota') {
      bar.style.background = 'rgba(11,26,22,0.96)';
      bar.style.borderBottomColor = 'rgba(52,211,153,0.25)';
    } else if (work.theme === 'otkan') {
      bar.style.background = 'rgba(16,26,44,0.96)';
      bar.style.borderBottomColor = 'rgba(233,196,106,0.26)';
    } else if (work.theme === 'ikki') {
      bar.style.background = 'rgba(21,24,28,0.96)';
      bar.style.borderBottomColor = 'rgba(232,184,120,0.26)';
    } else if (work.theme === 'yetti') {
      bar.style.background = 'rgba(11,18,32,0.96)';
      bar.style.borderBottomColor = 'rgba(245,158,11,0.25)';
    } else if (work.theme === 'mehrob') {
      bar.style.background = 'rgba(16,23,37,0.96)';
      bar.style.borderBottomColor = 'rgba(232,192,105,0.26)';
    } else if (work.theme === 'buxoriy') {
      bar.style.background = 'rgba(7,16,13,0.96)';
      bar.style.borderBottomColor = 'rgba(216,169,74,0.28)';
    } else {
      bar.style.background = 'rgba(22,17,12,0.96)';
      bar.style.borderBottomColor = 'rgba(241,199,107,0.22)';
    }

    var tabsHtml = '';
    for (var j = 0; j < eps.length; j++) {
      var e = eps[j];
      tabsHtml += '<button class="b-tab' + (e.num === ep.num ? ' active' : '') + '" data-book-tab="' + e.num + '" type="button">'
        + esc(e.tabLabel || e.num) + '</button>';
    }
    document.getElementById('bookTabs').innerHTML = tabsHtml;

    var body = document.getElementById('bookReaderBody');
    if (work.reader === 'panel') {
      body.innerHTML = mdxEpisodeHtml(work, ep);
    } else {
      body.innerHTML = bookEpisodeHtml(work, ep);
    }
  }

  /* ============================================================
     ASAR / QISM OCHISH
     ============================================================ */
  function openWork(workId) {
    var w = workById(workId);
    if (!w || w.soon) return;
    state.workId = workId;
    if (w.reader === 'episode') {
      renderDetail(w);
      navigate('detail', { workId: workId });
    } else {
      renderBookDetail(w);
      navigate('bookDetail', { workId: workId });
    }
  }

  function openEp(workId, num) {
    var w = workById(workId);
    if (!w || w.soon) return;
    var target = w.reader === 'episode' ? 'reader' : 'bookReader';
    state.workId = w.id;
    state.epNum = num;
    if (target === 'reader') renderEpisodeReader(w, num);
    else renderBookReader(w, num);
    if (state.view === target) {
      try { window.scrollTo(0, 0); } catch (e) {}
      updateProgress();
      return;
    }
    navigate(target, { workId: w.id, ep: num });
  }

  function openFromSaved(workId, num) {
    var w = workById(workId);
    if (!w || w.soon) return;
    state.workId = w.id;
    state.epNum = num;
    var detailView = w.reader === 'episode' ? 'detail' : 'bookDetail';
    if (w.reader === 'episode') {
      renderDetail(w);
      renderEpisodeReader(w, num);
    } else {
      renderBookDetail(w);
      renderBookReader(w, num);
    }
    historyStack.push({ view: 'saved', args: {} });
    historyStack.push({ view: detailView, args: { workId: w.id } });
    activate(w.reader === 'episode' ? 'reader' : 'bookReader', { workId: w.id, ep: num });
  }

  /* ============================================================
     LAYK UI NI YANGILASH
     ============================================================ */
  function refreshLikeUI() {
    var likeBtns = document.querySelectorAll('[data-like-work]');
    for (var i = 0; i < likeBtns.length; i++) {
      var btn = likeBtns[i];
      var w = workById(btn.getAttribute('data-like-work'));
      if (!w) continue;
      var liked = WTStore.isLiked(likeKey(w, btn.getAttribute('data-like-num')));
      btn.textContent = liked ? '♥ Yoqdi (1)' : '♡ Yoqdi (0)';
      btn.classList.toggle('liked', liked);
    }
    var rowLikes = document.querySelectorAll('[data-row-like-work]');
    for (var j = 0; j < rowLikes.length; j++) {
      var el = rowLikes[j];
      var w2 = workById(el.getAttribute('data-row-like-work'));
      if (!w2) continue;
      var liked2 = WTStore.isLiked(likeKey(w2, el.getAttribute('data-row-like-num')));
      el.textContent = liked2 ? '♥ 1' : '♡ 0';
      el.classList.toggle('liked', liked2);
    }
  }

  /* ============================================================
     BOSISH HODISALARI (delegatsiya)
     ============================================================ */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || typeof t.closest !== 'function') return;
    var el;

    /* Kun/tun rejimi */
    el = t.closest('[data-theme-toggle]');
    if (el) { toggleTheme(); return; }

    /* "Tez kunda" oynasi */
    el = t.closest('[data-soon-close]');
    if (el) { hideSoon(); return; }

    el = t.closest('[data-soon]');
    if (el) {
      showSoon(el.getAttribute('data-soon'), el.getAttribute('data-soon-text'));
      return;
    }

    /* Layk tugmasi (asar qismi) */
    el = t.closest('[data-like-work]');
    if (el) {
      var lw = workById(el.getAttribute('data-like-work'));
      if (lw) {
        var likeNum = el.getAttribute('data-like-num');
        var likedNow = WTStore.toggle(likeKey(lw, likeNum));
        trackEvent(likedNow ? 'like' : 'unlike', { work: lw.title, ep: parseInt(likeNum, 10) });
      }
      return;
    }

    /* Qism qatori (detail / bookDetail) */
    el = t.closest('[data-open-ep]');
    if (el) {
      openEp(el.getAttribute('data-work'), parseInt(el.getAttribute('data-open-ep'), 10));
      return;
    }

    /* Keyingi qism tugmasi */
    el = t.closest('[data-goto-ep]');
    if (el) {
      openEp(state.workId, parseInt(el.getAttribute('data-goto-ep'), 10));
      return;
    }

    /* Asar kartasi / muqova */
    el = t.closest('[data-open-work]');
    if (el) {
      openWork(el.getAttribute('data-open-work'));
      return;
    }

    /* Hikoya o'quvchisi tablari */
    el = t.closest('[data-ep-tab]');
    if (el) {
      openEp(state.workId, parseInt(el.getAttribute('data-ep-tab'), 10));
      return;
    }

    /* Kitob o'quvchisi tablari */
    el = t.closest('[data-book-tab]');
    if (el) {
      openEp(state.workId, parseInt(el.getAttribute('data-book-tab'), 10));
      return;
    }

    /* Saqlangan: asar qismi */
    el = t.closest('[data-saved-work]');
    if (el) {
      openFromSaved(el.getAttribute('data-saved-work'), parseInt(el.getAttribute('data-saved-num'), 10));
      return;
    }

    /* Saqlangan: Matematika (1–4-sinf) qismi */
    el = t.closest('[data-saved-math]');
    if (el) {
      navigate('math', { grade: parseInt(el.getAttribute('data-saved-math-grade'), 10) || 1, ep: parseInt(el.getAttribute('data-saved-math'), 10) });
      return;
    }

    /* Til kitobi bo'limi (4-ekran va Saqlangan): Darslik yoki Amaliy daftar */
    el = t.closest('[data-lang-unit]');
    if (el) {
      var largs = { lang: el.getAttribute('data-lang-subject') || '', unit: parseInt(el.getAttribute('data-lang-unit'), 10) || 1 };
      if (el.getAttribute('data-lang-wb') === '1') largs.wb = 1;
      navigate('math', largs);
      return;
    }

    /* Ekranlar orasida o'tish */
    el = t.closest('[data-goto]');
    if (el) {
      navigate(el.getAttribute('data-goto'), {});
      return;
    }

    /* Kitoblar bo'limi kartasi (Moliya va biznes, Shaxsiy rivojlanish, Adabiyot va asarlar) */
    el = t.closest('[data-open-group]');
    if (el) {
      var gid = el.getAttribute('data-open-group');
      var grp = bookGroupById(gid);
      if (grp) {
        navigate('catalog', {
          filter: 'bolim-' + gid,
          title: grp.emoji + ' ' + grp.title,
          group: gid
        });
      }
      return;
    }

    /* Katalog (Kitoblar / Hikoyalar / janr) */
    el = t.closest('[data-open-catalog]');
    if (el) {
      navigate('catalog', {
        filter: el.getAttribute('data-open-catalog') || 'kind-kitob',
        title: el.getAttribute('data-catalog-title') || 'Katalog'
      });
      return;
    }

    /* Matematika o'quvchisi (bosh karta -> 1-sinf) */
    el = t.closest('[data-open-math]');
    if (el) {
      navigate('math', { grade: 1, ep: 1 });
      return;
    }

    /* Fan plitasi (3-ekran) */
    el = t.closest('[data-subject]');
    if (el) {
      navigate('subject', { subject: el.getAttribute('data-subject') || 'matematika' });
      return;
    }

    /* Sinf tugmasi (4-ekran) */
    el = t.closest('[data-grade]');
    if (el) {
      if (el.getAttribute('data-grade-ready') === '1') {
        navigate('math', { grade: parseInt(el.getAttribute('data-grade'), 10) || 1, ep: 1 });
      } else {
        var subjId = el.getAttribute('data-grade-subject') || '';
        var grade = el.getAttribute('data-grade') || '';
        var sname = '';
        try {
          var subs = (window.WT_MAKTAB && window.WT_MAKTAB.subjects) || [];
          for (var si = 0; si < subs.length; si++) {
            if (subs[si].id === subjId) sname = subs[si].name;
          }
        } catch (e2) {}
        if (!sname) sname = el.getAttribute('data-grade-name') || '';
        showSoon('⏳ ' + sname + ' · ' + grade + '-sinf',
          grade + '-sinf ' + sname + ' tez kunda qo\'shiladi — @Xushnudbeki ga taklif yuborishingiz mumkin.');
      }
      return;
    }

    /* Orqaga */
    el = t.closest('[data-back]');
    if (el) {
      handleBack();
      return;
    }

    /* Maxsus amallar */
    el = t.closest('[data-action]');
    if (el) {
      var act = el.getAttribute('data-action');
      if (act === 'home') {
        historyStack = [];
        activate('hub', {});
      } else if (act === 'saved') {
        navigate('saved', {});
      }
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc')) {
      var m = document.getElementById('soonModal');
      if (m && !m.hidden) hideSoon();
    }
  });

  /* ============================================================
     ISHGA TUSHIRISH
     ============================================================ */
  function refreshAll() {
    refreshLikeUI();
    if (window.WTMaktab && typeof window.WTMaktab.refreshLikes === 'function') {
      window.WTMaktab.refreshLikes();
    }
    if (state.view === 'saved') renderSaved();
  }

  function init() {
    applyTheme(getTheme());
    renderWebtoon();
    refreshLikeUI();
    activate('hub', {});

    WTStore.onChange(function () { refreshAll(); });

    var p = WTStore.init(allLikeKeys());
    if (p && typeof p.then === 'function') {
      p.then(function () { refreshAll(); }).catch(function () {});
    }

    /* Analitika: visit + bir martalik tanishuv oynachasi */
    try {
      if (window.WUZAnalytics && typeof window.WUZAnalytics.init === 'function') {
        window.WUZAnalytics.init();
      }
    } catch (e) {}

    var inp = document.getElementById('searchInput');
    if (inp) {
      inp.addEventListener('input', function () { renderSearch(inp.value); });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
