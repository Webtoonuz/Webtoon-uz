/* Webtoon Uz — layk (yoqtirish) holatini saqlash yordamchisi.
 *
 * Har bir yozuv: "1" (yoqqan) yoki "0".
 * - Telegram ichida ochilganda: Telegram.WebApp.CloudStorage (mavjud bo'lsa)
 *   orqali saqlanadi va boshqa qurilmalarda ham ko'rinadi.
 * - Oddiy brauzerda yoki eski Telegram'da: localStorage fallback ishlaydi.
 * - CloudStorage hech qachon xato bersa ham ilova ishlashdan to'xtamaydi.
 */
(function (global) {
  'use strict';

  var tg = null;
  try { tg = (global.Telegram && global.Telegram.WebApp) || null; } catch (e) {}

  var cloud = null;
  try {
    if (tg && tg.CloudStorage && typeof tg.CloudStorage.getItem === 'function' && typeof tg.CloudStorage.getItems === 'function') {
      cloud = tg.CloudStorage;
    }
  } catch (e) { cloud = null; }

  var cache = {};      // xotiradagi joriy holat (kalit -> "0"/"1")
  var listeners = [];
  var synced = false;  // CloudStorage bilan sinxronlash tugadimi
  var syncPromise = null;

  function lsGet(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return null; }
  }
  function lsSet(key, value) {
    try { global.localStorage.setItem(key, value); } catch (e) {}
  }

  function notify(key) {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](key); } catch (e) {}
    }
  }

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  /* Joriy qiymatni qaytaradi ("0"/"1"/null). Avval xotira, keyin localStorage. */
  function get(key) {
    if (has(cache, key)) return cache[key];
    var v = lsGet(key);
    if (v !== null && v !== undefined) cache[key] = v;
    return v;
  }

  function isLiked(key) {
    return get(key) === '1';
  }

  function setCloud(key, value) {
    if (!cloud) return;
    try {
      cloud.setItem(key, value, function (err) {
        if (err) console.warn('[WTStore] CloudStorage.setItem xato:', key, err);
      });
    } catch (e) {}
  }

  /* Holatni o'zgartiradi: xotira + localStorage + CloudStorage. */
  function set(key, liked) {
    var value = liked ? '1' : '0';
    if (get(key) === value) return value;
    cache[key] = value;
    lsSet(key, value);
    setCloud(key, value);
    notify(key);
    return value;
  }

  function toggle(key) {
    return set(key, !isLiked(key)) === '1';
  }

  /* CloudStorage.getItems — bir chaqiruvda ko'pi bilan 10 ta kalit oladi. */
  function readCloud(keys, done) {
    var out = {};
    var index = 0;

    function nextChunk() {
      if (index >= keys.length) { done(out); return; }
      var chunk = keys.slice(index, index + 10);
      index += 10;

      var finished = false;
      var timer = setTimeout(function () {
        if (finished) return;
        finished = true;
        nextChunk();
      }, 3000);

      try {
        cloud.getItems(chunk, function (err, values) {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          if (!err && values) {
            for (var i = 0; i < chunk.length; i++) {
              var k = chunk[i];
              var v = values[k];
              if (typeof v === 'string' && v !== '') out[k] = v;
            }
          }
          nextChunk();
        });
      } catch (e) {
        clearTimeout(timer);
        if (!finished) { finished = true; nextChunk(); }
      }
    }

    nextChunk();
  }

  /* Ilova boshlanishida chaqiriladi.
   * 1) localStorage'dagi qiymatlarni xotiraga oladi (darhol UI uchun).
   * 2) CloudStorage mavjud bo'lsa — masofadagi qiymatlarni o'qiydi:
   *    - masofada qiymat bo'lsa, u ustuvor (boshqa qurilmadagi layklar);
   *    - masofada yo'q, lekin localStorage'da "1" bo'lsa — bulutga ko'tariladi.
   * Promise qaytaradi (CloudStorage bo'lmasa darhol resolved). */
  function init(keys) {
    keys = keys || [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!has(cache, k)) {
        var lv = lsGet(k);
        if (lv !== null && lv !== undefined) cache[k] = lv;
      }
    }

    if (!cloud || !keys.length) {
      synced = true;
      return Promise.resolve(false);
    }
    if (syncPromise) return syncPromise;

    syncPromise = new Promise(function (resolve) {
      var resolved = false;
      function finish() {
        if (resolved) return;
        resolved = true;
        synced = true;
        resolve(true);
      }

      readCloud(keys, function (remote) {
        for (var j = 0; j < keys.length; j++) {
          var key = keys[j];
          if (has(remote, key)) {
            var rv = remote[key];
            if (cache[key] !== rv) {
              cache[key] = rv;
              lsSet(key, rv);
              notify(key);
            }
          } else if (cache[key] === '1') {
            setCloud(key, '1');
          }
        }
        finish();
      });
    });
    return syncPromise;
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function isCloud() { return !!cloud; }
  function isSynced() { return synced; }

  global.WTStore = {
    get: get,
    set: set,
    toggle: toggle,
    isLiked: isLiked,
    init: init,
    onChange: onChange,
    isCloud: isCloud,
    isSynced: isSynced
  };
})(window);
