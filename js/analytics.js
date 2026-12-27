/* Webtoon Uz — analitika (Google Apps Script → Google Sheets) va
 * bir martalik tanishuv oynachasi (jinsi + yosh guruhi).
 *
 * - Yuborish: fetch(..., { method: 'POST', mode: 'no-cors', text/plain }) —
 *   Apps Script doPost(e) JSON'ni e.postData.contents dan o'qiydi,
 *   "no-cors" bilan preflight/CORS xatosi chiqmaydi.
 * - Faqat Telegram foydalanuvchisi bo'lganda yuboriladi (id bo'lmasa — jim).
 * - Har qanday xatolik ilovaga ta'sir qilmaydi.
 */
(function (global) {
  'use strict';

  var ANALYTICS_URL = 'https://script.google.com/macros/s/AKfycbz7s-6BW2mYXkBVBACpV4mlSpoSh05GwaTo_EigPADhycOiFnmmiXzTUlCntQDrE-iz/exec';
  var PROFILE_KEY = 'wuz_profile_done';
  var VISIT_KEY = 'wuz_visit_sent';
  var SHEET_DELAY = 600; /* ms — oynacha ilova yuklangandan keyin shu vaqtdan so'ng chiqadi */

  /* ---------- Telegram ---------- */
  function getTelegram() {
    try { return (global.Telegram && global.Telegram.WebApp) || null; } catch (e) { return null; }
  }

  function getTelegramUser() {
    try {
      var tg = getTelegram();
      var u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
      if (u && u.id !== undefined && u.id !== null && String(u.id) !== '') return u;
    } catch (e) {}
    return null;
  }

  /* ---------- Saqlash yordamchilari ---------- */
  function lsGet(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, value) {
    try { global.localStorage.setItem(key, value); } catch (e) {}
  }
  function ssGet(key) {
    try { return global.sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function ssSet(key, value) {
    try { global.sessionStorage.setItem(key, value); } catch (e) {}
  }
  function hasCloud() {
    try {
      var tg = getTelegram();
      return !!(tg && tg.CloudStorage &&
        typeof tg.CloudStorage.getItem === 'function' &&
        typeof tg.CloudStorage.setItem === 'function');
    } catch (e) { return false; }
  }
  function cloudSet(key, value) {
    if (!hasCloud()) return;
    try {
      getTelegram().CloudStorage.setItem(key, value, function () {});
    } catch (e) {}
  }

  /* ---------- Yuborish ---------- */
  function basePayload() {
    var u = getTelegramUser();
    if (!u) return null;
    return {
      id: u.id,
      first_name: u.first_name || '',
      last_name: u.last_name || '',
      username: u.username || '',
      language_code: u.language_code || ''
    };
  }

  function send(payload) {
    try {
      if (!payload || payload.id === undefined || payload.id === null || String(payload.id) === '') return false;
      fetch(ANALYTICS_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () {});
      return true;
    } catch (e) {
      return false;
    }
  }

  /* track(type, { work, ep, gender, age }) */
  function track(type, extra) {
    try {
      var payload = basePayload();
      if (!payload) return false;
      payload.type = String(type || 'visit');
      if (extra) {
        for (var k in extra) {
          if (Object.prototype.hasOwnProperty.call(extra, k) && extra[k] !== undefined && extra[k] !== null) {
            payload[k] = extra[k];
          }
        }
      }
      return send(payload);
    } catch (e) {
      return false;
    }
  }

  /* ---------- visit: sessiyada 1 marta ---------- */
  var visitSent = false;
  function sendVisitOnce() {
    if (visitSent) return;
    visitSent = true;
    if (ssGet(VISIT_KEY) === '1') return;
    if (track('visit')) ssSet(VISIT_KEY, '1');
  }

  /* ---------- Bir martalik tanishuv oynachasi ---------- */
  var profileDone = false;
  var sheetEl = null;
  var sheetOpen = false;
  var closeTimer = null;
  var selection = { gender: '', age: '' };

  function markProfileDone() {
    profileDone = true;
    lsSet(PROFILE_KEY, '1');
    cloudSet(PROFILE_KEY, '1');
  }

  function sheetHtml() {
    return ''
      + '<div class="wuz-sheet-backdrop" data-wuz-skip></div>'
      + '<div class="wuz-sheet-card" role="dialog" aria-modal="true" aria-labelledby="wuzSheetTitle">'
      + '<div class="wuz-sheet-grip" aria-hidden="true"></div>'
      + '<h2 class="wuz-sheet-title" id="wuzSheetTitle">👋 Xush kelibsiz!</h2>'
      + '<p class="wuz-sheet-desc">Sizga mos hikoyalar tavsiya qilishimiz uchun 2 soniya:</p>'
      + '<div class="wuz-sheet-field">'
      + '<div class="wuz-sheet-label">Jinsi</div>'
      + '<div class="wuz-sheet-opts">'
      + '<button type="button" class="wuz-opt" data-wuz-gender="Yigit" aria-pressed="false">👦 Yigit</button>'
      + '<button type="button" class="wuz-opt" data-wuz-gender="Qiz" aria-pressed="false">👧 Qiz</button>'
      + '</div>'
      + '</div>'
      + '<div class="wuz-sheet-field">'
      + '<div class="wuz-sheet-label">Yoshi</div>'
      + '<div class="wuz-sheet-opts wuz-sheet-opts-4">'
      + '<button type="button" class="wuz-opt" data-wuz-age="13-17" aria-pressed="false">13–17</button>'
      + '<button type="button" class="wuz-opt" data-wuz-age="18-24" aria-pressed="false">18–24</button>'
      + '<button type="button" class="wuz-opt" data-wuz-age="25-34" aria-pressed="false">25–34</button>'
      + '<button type="button" class="wuz-opt" data-wuz-age="35+" aria-pressed="false">35+</button>'
      + '</div>'
      + '</div>'
      + '<div class="wuz-sheet-actions">'
      + '<button type="button" class="wuz-sheet-btn wuz-sheet-skip" data-wuz-skip>O\'tkazib yuborish</button>'
      + '<button type="button" class="wuz-sheet-btn wuz-sheet-save" data-wuz-save>Saqlash</button>'
      + '</div>'
      + '</div>';
  }

  function markOpts(attr, activeBtn) {
    if (!sheetEl) return;
    var btns = sheetEl.querySelectorAll('[' + attr + ']');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i] === activeBtn;
      btns[i].classList.toggle('selected', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function onSheetClick(e) {
    var t = e.target;
    if (!t || typeof t.closest !== 'function') return;

    var gBtn = t.closest('[data-wuz-gender]');
    if (gBtn) {
      selection.gender = gBtn.getAttribute('data-wuz-gender') || '';
      markOpts('data-wuz-gender', gBtn);
      return;
    }

    var aBtn = t.closest('[data-wuz-age]');
    if (aBtn) {
      selection.age = aBtn.getAttribute('data-wuz-age') || '';
      markOpts('data-wuz-age', aBtn);
      return;
    }

    if (t.closest('[data-wuz-save]')) {
      var extra = {};
      if (selection.gender) extra.gender = selection.gender;
      if (selection.age) extra.age = selection.age;
      markProfileDone();
      closeSheet();
      if (extra.gender || extra.age) track('profile', extra);
      return;
    }

    if (t.closest('[data-wuz-skip]')) {
      markProfileDone();
      closeSheet();
    }
  }

  function closeSheet() {
    if (!sheetEl || !sheetOpen) return;
    sheetOpen = false;
    sheetEl.classList.remove('wuz-open');
    try { sheetEl.removeEventListener('click', onSheetClick); } catch (e) {}
    var el = sheetEl;
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      try { el.classList.remove('wuz-mounted'); } catch (e) {}
    }, 360);
  }

  function showSheet() {
    if (sheetOpen || profileDone) return;
    if (lsGet(PROFILE_KEY) === '1') return;

    if (!sheetEl) {
      sheetEl = document.createElement('div');
      sheetEl.className = 'wuz-sheet';
      sheetEl.id = 'wuzWelcome';
      sheetEl.innerHTML = sheetHtml();
      document.body.appendChild(sheetEl);
    }
    sheetEl.classList.add('wuz-mounted');
    sheetEl.addEventListener('click', onSheetClick);
    sheetOpen = true;
    /* animatsiya uchun: avval mounted (display:block), keyin keyingi kadrda wuz-open */
    var el = sheetEl;
    if (typeof global.requestAnimationFrame === 'function') {
      global.requestAnimationFrame(function () {
        global.requestAnimationFrame(function () { el.classList.add('wuz-open'); });
      });
    } else {
      setTimeout(function () { el.classList.add('wuz-open'); }, 20);
    }
  }

  function maybeShowWelcome() {
    if (lsGet(PROFILE_KEY) === '1') return;

    var decided = false;
    var timer = setTimeout(function () { decide(false); }, SHEET_DELAY);

    function decide(cloudDone) {
      if (decided) return;
      decided = true;
      clearTimeout(timer);
      if (cloudDone || profileDone) return;
      if (lsGet(PROFILE_KEY) === '1') return;
      showSheet();
    }

    if (hasCloud()) {
      try {
        getTelegram().CloudStorage.getItem(PROFILE_KEY, function (err, value) {
          if (!err && value === '1') {
            lsSet(PROFILE_KEY, '1');
            profileDone = true;
            decide(true);
          }
          /* aks holda 600 ms taymer o'zi qaror qiladi */
        });
      } catch (e) {}
    }
  }

  /* ---------- Tashqi API ---------- */
  function init() {
    try { sendVisitOnce(); } catch (e) {}
    try { maybeShowWelcome(); } catch (e) {}
  }

  global.WUZAnalytics = {
    init: init,
    track: track,
    isProfileDone: function () { return profileDone || lsGet(PROFILE_KEY) === '1'; }
  };
})(window);
