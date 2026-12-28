/* Webtoon Uz — asosiy ilova mantig'i (vanilla JS, kutubxonasiz).
 *
 * Tuzilishi:
 *  - js/data/works.js       — asarlar katalogi (WT_WORKS)
 *  - js/data/sections.js    — Bo'limlar katalogi (WT_SECTIONS)
 *  - js/data/<asar>.js      — qismlar va sahnalar (WT_COLLECTIONS[<collection>])
 *  - js/store.js            — layklar (CloudStorage + localStorage)
 *  - js/app.js              — shu fayl: ko'rinishlar, o'qish, layk UI
 */
(function () {
  'use strict';

  var WORKS = window.WT_WORKS || [];
  var SECTIONS = window.WT_SECTIONS || [];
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
    return keys;
  }

  /* ---------- Ko'rinishlar ---------- */
  var VIEW_IDS = {
    home: 'viewHome',
    sections: 'viewSections',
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

  var state = { view: 'home', workId: null, epNum: null, homeFilter: 'all' };
  var viewHistory = [];
  var FALLBACK_BACK = { detail: 'home', reader: 'detail', bookDetail: 'home', bookReader: 'bookDetail' };

  function syncTgBack() {
    if (!tg || !tg.BackButton || typeof tg.BackButton.show !== 'function') return;
    try {
      var deep = (state.view === 'detail' || state.view === 'reader' || state.view === 'bookDetail' || state.view === 'bookReader');
      if (deep) tg.BackButton.show();
      else tg.BackButton.hide();
    } catch (e) {}
  }

  if (tg && tg.BackButton && typeof tg.BackButton.onClick === 'function') {
    try {
      tg.BackButton.onClick(function () { handleBack(); });
    } catch (e) {}
  }

  function showView(name) {
    if (!views[name]) name = 'home';
    state.view = name;
    Object.keys(views).forEach(function (k) {
      if (views[k]) views[k].classList.toggle('active', k === name);
    });
    var hideNav = (name === 'detail' || name === 'reader' || name === 'bookDetail' || name === 'bookReader');
    var nav = document.getElementById('bottomNav');
    if (nav) nav.classList.toggle('hidden', hideNav);
    var navBtns = document.querySelectorAll('.nav-btn');
    for (var i = 0; i < navBtns.length; i++) {
      navBtns[i].classList.toggle('active', navBtns[i].getAttribute('data-nav') === name);
    }
    if (name === 'saved') renderSaved();
    window.scrollTo({ top: 0, behavior: 'auto' });
    updateProgress();
    syncTgBack();
  }

  function handleBack() {
    var prev = viewHistory.pop();
    if (!prev || prev === state.view) prev = FALLBACK_BACK[state.view] || 'home';
    showView(prev);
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
     BOSH SAHIFA
     ============================================================ */
  function renderHome() {
    /* Hero (featured) */
    var heroWork = null;
    for (var i = 0; i < WORKS.length; i++) {
      if (WORKS[i].featured) { heroWork = WORKS[i]; break; }
    }
    var heroEl = document.getElementById('openFeatured');
    if (heroEl && heroWork) {
      var f = heroWork.featured;
      heroEl.setAttribute('data-open-work', heroWork.id);
      heroEl.innerHTML = '<img src="' + f.img + '" alt="' + esc(f.title) + '">'
        + '<div class="hero-shade">'
        + '<span class="hero-tag">' + esc(f.tag) + '</span>'
        + '<div class="hero-title">' + esc(f.title) + '</div>'
        + '<div class="hero-sub">' + esc(f.sub) + '</div>'
        + '</div>';
    }

    /* Asarlar grid */
    var grid = document.getElementById('storyGrid');
    var filter = state.homeFilter;
    var html = '';
    for (var j = 0; j < WORKS.length; j++) {
      var w = WORKS[j];
      var cats = (w.filters || []).join(' ');
      if (filter !== 'all' && cats.indexOf(filter) === -1) continue;
      if (w.soon) {
        html += '<div class="story-card soon" data-cat="' + esc(cats) + '">'
          + '<div class="story-thumb-placeholder">' + (w.emoji || '✨') + '</div>'
          + '<div class="story-body">'
          + '<div class="story-genre">' + esc(w.genre) + '</div>'
          + '<div class="story-name">' + esc(w.title) + '</div>'
          + '<div class="story-meta">' + esc(w.meta) + '</div>'
          + '</div></div>';
      } else {
        html += '<div class="story-card" data-open-work="' + esc(w.id) + '" data-cat="' + esc(cats) + '">'
          + '<img class="story-thumb" src="' + w.thumb + '" alt="' + esc(w.title) + '" loading="lazy">'
          + '<div class="story-body">'
          + '<div class="story-genre"' + (w.genreColor ? ' style="color:' + esc(w.genreColor) + '"' : '') + '>' + esc(w.genre) + '</div>'
          + '<div class="story-name">' + esc(w.title) + '</div>'
          + '<div class="story-meta">' + esc(w.meta) + '</div>'
          + '</div></div>';
      }
    }
    grid.innerHTML = html;

    /* Filtr chiplari */
    var chips = document.querySelectorAll('#homeChips .chip');
    for (var k = 0; k < chips.length; k++) {
      chips[k].classList.toggle('active', chips[k].getAttribute('data-filter') === filter);
    }
  }

  /* ============================================================
     BO'LIMLAR
     ============================================================ */
  function renderSections() {
    var list = document.getElementById('sectionList');
    if (!list) return;
    var html = '';
    for (var i = 0; i < SECTIONS.length; i++) {
      var s = SECTIONS[i];
      if (s.soon) {
        html += '<div class="sec-card" style="opacity:0.7;cursor:default">'
          + '<div class="sec-emoji">' + s.emoji + '</div>'
          + '<div><div class="sec-card-title">' + esc(s.title) + '</div>'
          + '<div class="sec-card-sub">' + esc(s.sub) + '</div></div>'
          + '<div class="sec-card-count" style="color:var(--muted)">Tez kunda</div></div>';
      } else {
        var count = 0;
        for (var j = 0; j < WORKS.length; j++) {
          var w = WORKS[j];
          if (w.soon) continue;
          if ((w.filters || []).indexOf(s.filter) !== -1) count++;
        }
        html += '<button class="sec-card" data-section="' + esc(s.filter) + '" type="button">'
          + '<div class="sec-emoji">' + s.emoji + '</div>'
          + '<div><div class="sec-card-title">' + esc(s.title) + '</div>'
          + '<div class="sec-card-sub">' + esc(s.sub) + '</div></div>'
          + '<div class="sec-card-count">' + count + ' ta</div></button>';
      }
    }
    list.innerHTML = html;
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

  /* HIKOYA DETALI (OXIRGI BEKAT kabi scroll-webtoonlar) */
  function renderDetail(work) {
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

    var eps = episodesOf(work);
    var listHtml = '';
    for (var j = 0; j < eps.length; j++) listHtml += rowHtml(work, eps[j]);
    document.getElementById('detailEpList').innerHTML = listHtml;
  }

  /* KITOB DETALI (SAVDOGARLAR USTOZI, MILLION DOLLARLIK XATOLAR) */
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
     O'QUVCHI: HIKOYA (OXIRGI BEKAT — scroll webtoon)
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
        + '<div class="mdx-lesson"><b>' + esc(lessonLabel) + '</b> ' + p.lesson + '</div>'
        + '</div></article>';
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
     NAVIGATSIYA
     ============================================================ */
  function openWork(workId) {
    var w = workById(workId);
    if (!w || w.soon) return;
    state.workId = workId;
    if (state.view === 'saved') viewHistory = ['saved'];
    else if (state.view === 'sections') viewHistory = ['sections'];
    else viewHistory = [];

    if (w.reader === 'episode') {
      renderDetail(w);
      showView('detail');
    } else {
      renderBookDetail(w);
      showView('bookDetail');
    }
  }

  /* Har qanday qismni ochish: hikoya -> reader, kitob -> bookReader */
  function openEp(workId, num, keepHistory) {
    var w = workById(workId);
    if (!w || w.soon) return;
    var target = w.reader === 'episode' ? 'reader' : 'bookReader';
    state.workId = w.id;
    if (!keepHistory && state.view !== target) viewHistory.push(state.view);

    if (target === 'reader') {
      renderEpisodeReader(w, num);
      showView('reader');
    } else {
      renderBookReader(w, num);
      showView('bookReader');
    }
  }

  function openFromSaved(workId, num) {
    var w = workById(workId);
    if (!w) return;
    state.workId = w.id;
    if (w.reader === 'episode') {
      renderDetail(w);
      viewHistory = ['saved', 'detail'];
      renderEpisodeReader(w, num);
      showView('reader');
    } else {
      renderBookDetail(w);
      viewHistory = ['saved', 'bookDetail'];
      renderBookReader(w, num);
      showView('bookReader');
    }
  }

  /* ============================================================
     SAQLANGAN (barcha asarlar bo'yicha)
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

      html += '<div class="saved-group">'
        + '<div class="saved-group-head">' + esc(w.title) + '</div>'
        + '<div class="saved-list">';
      for (var k = 0; k < liked.length; k++) {
        var ep = liked[k];
        html += '<button class="ep-row" data-saved-work="' + esc(w.id) + '" data-saved-num="' + ep.num + '" type="button">'
          + '<img src="' + ep.rowThumb + '" alt="" loading="lazy">'
          + '<div class="ep-row-text">'
          + '<div class="ep-row-num"' + (w.accent ? ' style="color:' + esc(w.accent) + '"' : '') + '>'
          + esc(w.title) + ' · ' + ep.num + '-QISM</div>'
          + '<div class="ep-row-title">' + (ep.rowTitle || ep.heading || '') + '</div>'
          + '<div class="ep-row-sub">Saqlangan</div>'
          + '</div>'
          + '<div class="ep-row-like liked">♥ 1</div>'
          + '</button>';
      }
      html += '</div></div>';
    }

    if (!html) {
      box.innerHTML = '<div class="empty"><div class="e-icon">🔖</div><p>Hali yoqgan qismlar yo&#39;q.<br>O&#39;qish paytida <strong>♡ Yoqdi</strong> tugmasini bossangiz, shu yerda saqlanadi!</p></div>';
      return;
    }
    box.innerHTML = html;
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

    /* Layk tugmasi */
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

    /* Asar kartasi / hero */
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

    /* Saqlangan bo'limidagi qator */
    el = t.closest('[data-saved-work]');
    if (el) {
      openFromSaved(el.getAttribute('data-saved-work'), parseInt(el.getAttribute('data-saved-num'), 10));
      return;
    }

    /* Pastki navigatsiya */
    el = t.closest('[data-nav]');
    if (el) {
      var nav = el.getAttribute('data-nav');
      viewHistory = [];
      if (nav === 'home' && state.homeFilter !== 'all') {
        state.homeFilter = 'all';
        renderHome();
      }
      showView(nav);
      return;
    }

    /* Bosh sahifadagi filtr chiplari */
    el = t.closest('#homeChips .chip');
    if (el) {
      state.homeFilter = el.getAttribute('data-filter') || 'all';
      renderHome();
      return;
    }

    /* Bo'limlar kartasi -> Bosh sahifani filtrlab ochadi */
    el = t.closest('[data-section]');
    if (el) {
      state.homeFilter = el.getAttribute('data-section') || 'all';
      viewHistory = [];
      renderHome();
      showView('home');
      return;
    }

    /* Ko'rinishga o'tish tugmasi (Bo'limlar →) */
    el = t.closest('[data-goto-view]');
    if (el) {
      viewHistory = [];
      showView(el.getAttribute('data-goto-view'));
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
        viewHistory = [];
        state.homeFilter = 'all';
        renderHome();
        showView('home');
      } else if (act === 'saved') {
        viewHistory = [];
        showView('saved');
      }
    }
  });

  /* ============================================================
     ISHGA TUSHIRISH
     ============================================================ */
  function refreshAll() {
    refreshLikeUI();
    if (state.view === 'saved') renderSaved();
  }

  function init() {
    renderHome();
    renderSections();
    refreshLikeUI();
    showView('home');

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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
