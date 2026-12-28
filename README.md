# Webtoon Uz — Telegram Mini App

O'zbekcha rasmli webtoonlar va kitoblar uchun statik sayt (Telegram Mini App).
Telegram ichida ham, oddiy brauzerda ham bir xil ishlaydi.

**Sayt manzili (GitHub Pages):** https://webtoonuz.github.io/Webtoon-uz/

## Nimalar bor?

| Asar | Bo'lim | Qism | Sahna |
|---|---|---|---|
| **OXIRGI BEKAT: 00:00** | Hikoyalar · Sirli / Triller | 8 qism (1–2-mavsum, to'liq) | 40 sahna |
| **OLCHA OSTIDAGI SIR** | 🌸 Romantika · Hikoyalar | 5 qism (1-mavsum, to'liq) | 25 sahna |
| **UYGA QAYTISH** | 💌 Oila / Drama · Hikoyalar | 5 qism (1-mavsum, to'liq) | 25 sahna |
| **SAVDOGARLAR USTOZI** | Kitoblar | 9 qism | 46 sahna |
| **MILLION DOLLARLIK XATOLAR** | Kitoblar | 8 qism | 40 xato (`#1`–`#40`, har birida `Saboq:` qutisi) |
| **ATOM ODATLAR** | 📚 Kitoblar · Psixologiya | 6 qism | 30 sahna (har birida `⚛️ Saboq:` qutisi) |
| **BOY OTA, KAMBAG'AL OTA** | 📚 Kitoblar · Moliya | 6 qism | 30 sahna (har birida `💰 Saboq:` qutisi) |
| **O'TKAN KUNLAR** | 📚 Kitoblar · Klassika | 6 qism | 30 sahna (har birida `💛 Saboq:` qutisi va dialog satrlari) |
| **IKKI ESHIK ORASIDA** | 📚 Kitoblar · Badiiy sharh | 6 qism | 30 sahna (4 tasi keng kadr, har birida `🕊️ Saboq:` qutisi) |
| BULUTLI KOMPAS | Fantaziya | — | tez kunda |

- Pastki navigatsiya: **Bosh**, **Bo'limlar**, **Saqlangan**.
- `Bosh` sahifada filtrlar: 🔥 Hammasi, 📚 Kitoblar, 📖 Hikoyalar, 🕵️ Sirli / Triller, 🌸 Romantika, 💌 Oila / Drama, ✨ Fantaziya.
- **Saqlangan** — barcha asarlarning yoqtirilgan (`♥ Yoqdi`) qismlari bitta ro'yxatda.
- Layk soni faqat haqiqiy: `0` yoki `1` (soxta raqamlar yo'q).
- Layklar Telegram ichida `Telegram.WebApp.CloudStorage` da, brauzerda `localStorage` da saqlanadi.
- **Analitika:** Telegram foydalanuvchisi uchun `visit`, `profile`, `ep_open`, `like`/`unlike` hodisalari Google Apps Script orqali Google Sheets jadvaliga yuboriladi (oddiy brauzerda hech narsa yuborilmaydi).
- **Tanishuv oynachasi:** Mini App birinchi marta ochilganda `👋 Xush kelibsiz!` kartasi (jinsi + yosh guruhi) chiqadi; `Saqlash` yoki `O'tkazib yuborish` bosilgach `wuz_profile_done = '1'` saqlanadi va boshqa so'ralmaydi.

## Tuzilish

```
index.html            — sahifa skeleti (barcha ko'rinishlar)
css/style.css         — dizayn (v6 uslubi + kitob detallari va mdx temasi)
js/store.js           — layk saqlash yordamchisi (CloudStorage + localStorage)
js/analytics.js       — analitika (Google Sheets, no-cors POST) + bir martalik tanishuv oynachasi
js/app.js             — ilova mantig'i (ko'rinishlar, o'qish, layk UI)
js/data/works.js      — asarlar katalogi (sarlavha, janr, muqova, filtrlar)
js/data/sections.js   — Bo'limlar katalogi
js/data/oxirgi-bekat.js    — OXIRGI BEKAT qismlari va sahnalari
js/data/olcha-ostidagi-sir.js — OLCHA OSTIDAGI SIR (5 qism · 25 sahna, 1-mavsum)
js/data/uyga-qaytish.js  — UYGA QAYTISH (5 qism · 25 sahna, 1-mavsum, Oila / Drama)
js/data/savdogarlar.js     — SAVDOGARLAR USTOZI qismlari va sahnalari
js/data/million-xatolar.js — MILLION DOLLARLIK XATOLAR (8 qism, 40 xato)
js/data/atom-odatlar.js   — ATOM ODATLAR (6 qism · 30 sahna, 4 qoida, `⚛️ Saboq:` qutilari)
js/data/boy-ota.js        — BOY OTA, KAMBAG'AL OTA (6 qism · 30 sahna, `💰 Saboq:` qutilari)
js/data/otkan-kunlar.js   — O'TKAN KUNLAR (6 qism · 30 sahna, `💛 Saboq:` qutilari va dialoglar)
js/data/ikki-eshik.js     — IKKI ESHIK ORASIDA (6 qism · 30 sahna, `🕊️ Saboq:` qutilari, 4 keng panel)
images/oxirgi-bekat/  — 51 rasm
images/olcha-ostidagi-sir/ — 32 rasm (25 sahna + 5 qator + cover + thumb)
images/uyga-qaytish/ — 32 rasm (25 sahna + 5 qator + cover + thumb)
images/savdogarlar/   — 57 rasm
images/million-xatolar/ — 41 rasm
images/atom-odatlar/  — 31 rasm (30 sahna + cover)
images/boy-ota/       — 31 rasm (30 sahna + cover)
images/otkan-kunlar/  — 31 rasm (30 sahna + cover)
images/ikki-eshik/    — 31 rasm (30 sahna + cover; 4 tasi 960×540 keng kadr)
.nojekyll             — GitHub Pages Jekyll'siz, to'g'ridan-to'g'ri xizmat qiladi
```

## Yangi asar qo'shish

1. Rasmlarni `images/<yangi-asar>/` papkasiga joylang.
2. `js/data/<yangi-asar>.js` faylini yarating:
   ```js
   (window.WT_COLLECTIONS = window.WT_COLLECTIONS || {})["yangi-asar"] = {
     "likesPrefix": "yangi_ep", "likeKeySuffix": "_liked",
     "episodes": [ /* num, rowNum, rowTitle, rowSub, rowThumb, ... */ ]
   };
   ```
   `reader` turi: `"episode"` (scroll webtoon, `body` HTML), `"book"` (kitob uslubi, `body` HTML)
   yoki `"panel"` (rasm + matn kartalari, `panels` massivi).
3. `js/data/works.js` ga asar yozuvini qo'shing (`collection: "yangi-asar"`).
4. `index.html` oxiridagi `<script>` ro'yxatiga yangi data faylini qo'shing.

## BotFather uchun havola

`@BotFather` → bot → **Bot Settings → Menu Button → Edit menu button URL**:
```
https://webtoonuz.github.io/Webtoon-uz/
```
