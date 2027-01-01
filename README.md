# Webtoon & Maktab — Telegram Mini App

O'zbekcha rasmli webtoonlar, kitoblar va 1–11-sinf maktab darsliklari uchun statik sayt (Telegram Mini App).
Telegram ichida ham, oddiy brauzerda ham bir xil ishlaydi.

**Sayt manzili (GitHub Pages):** https://webtoonuz.github.io/Webtoon-uz/

## Nimalar bor?

| Asar | Bo'lim | Qism | Sahna |
|---|---|---|---|
| **OXIRGI BEKAT: 00:00** | Hikoyalar · Sirli / Triller | 8 qism (1–2-mavsum, to'liq) | 40 sahna |
| **OLCHA OSTIDAGI SIR** | 🌸 Romantika · Hikoyalar | 5 qism (1-mavsum, to'liq) | 25 sahna |
| **UYGA QAYTISH** | 💌 Oila / Drama · Hikoyalar | 5 qism (1-mavsum, to'liq) | 25 sahna |
| **SOYA QILICHI** | ✨ Fantastika · Hikoyalar | 5 qism (1-mavsum, to'liq) | 25 sahna |
| **СТЕКЛЯННЫЙ ЗАМОК** | ✨ Fantastika · Hikoyalar (rus tilida) | 5 qism (Глава 1–5, 1-mavsum, to'liq) | 25 sahna |
| **SAVDOGARLAR USTOZI** | Kitoblar | 9 qism | 46 sahna |
| **MILLION DOLLARLIK XATOLAR** | Kitoblar | 8 qism | 40 xato (`#1`–`#40`, har birida `Saboq:` qutisi) |
| **ATOM ODATLAR** | 📚 Kitoblar · Psixologiya | 6 qism | 30 sahna (har birida `⚛️ Saboq:` qutisi) |
| **BOY OTA, KAMBAG'AL OTA** | 📚 Kitoblar · Moliya | 6 qism | 30 sahna (har birida `💰 Saboq:` qutisi) |
| **O'TKAN KUNLAR** | 📚 Kitoblar · Klassika | 6 qism | 30 sahna (har birida `💛 Saboq:` qutisi va dialog satrlari) |
| **IKKI ESHIK ORASIDA** | 📚 Kitoblar · Badiiy sharh | 6 qism | 30 sahna (4 tasi keng kadr, har birida `🕊️ Saboq:` qutisi) |
| **7 KO'NIKMA** | 📚 Kitoblar · Shaxsiy o'sish | 7 qism | 35 sahna (har qismda dialoglar, alohida `🎯 Saboq:` bloki; 7-qismda `📖 Kitobga chaqiruv`) |
| **MEHROBDAN CHAYON** | 📚 Kitoblar · Klassika | 6 qism | 30 sahna (Abdulla Qodiriy, har sahnada `📖 Saboq:` qutisi va dialoglar; 6-qismda `📖 Kitobga chaqiruv`) |
| **IMOM AL-BUXORIY: HAQIQAT YO'LI** | 📚 Kitoblar · Tarixiy (Adabiyot va asarlar) | 6 qism | 24 komiks sahna (har qismda 4 ta birlashtirilgan Naver Webtoon uslubidagi komiks sahna, `🌙 Ibrat:` va `📖 Atamalar lug'ati`; 6-qismda yakuniy so'z) |
| **🧮 1–4-sinf Matematika** | Maktab Uz · Matematika | 4 sinf × 10 qism × 10 varaq (400 varaq) | Tayyor A4 PDF |
| **🇰🇷 Koreys tili 1A** | Maktab Uz · Koreys tili | 2 bo'lim × 10 sahifa (20 sahifa) | Tayyor A4 PDF |
| BULUTLI KOMPAS | Fantastika | — | tez kunda |

- **4 ekranli hub tuzilmasi:** `1-ekran` Asosiy Hub (Webtoon Uz + Maktab Uz) → `2-ekran` Webtoon Uz (Kitoblar, Hikoyalar, janrlar, Saqlangan, Qidiruv, ✨ Fantastika) → `2b-ekran` **Kitoblar bo'limlari** (💰 Moliya va biznes · 🧠 Shaxsiy rivojlanish · 📖 Adabiyot va asarlar — har bir karta bosilganda faqat o'sha bo'lim kitoblari ochiladi) → `3-ekran` Maktab Uz (11 fan; 🇷🇺 Rus tili, 🇰🇷 Koreys tili ham bor) → `4-ekran` fan ichi (Matematikada 1–11-sinf, 1–4-sinf tayyor; Koreys tilida 1A · 1–2-bo'lim) → `5-ekran` o'quvchi (Matematika: 1-, 2-, 3-, 4-sinf — har biri 10 qism / 100 varaq; Koreys tili 1A: 1-bo'lim «인사» va 2-bo'lim «교실과 방» — har biri 10 sahifa).
- **Kun/tun rejimi:** har bir ekran boshidagi `☀️/🌙` tugmasi (tanlov `localStorage`: `wmt_theme` da saqlanadi).
- **Shikoyat va takliflar:** [@Xushnudbeki](https://t.me/Xushnudbeki).
- **Saqlangan** — barcha asarlarning yoqtirilgan (`♥ Yoqdi`) qismlari bitta ro'yxatda.
- Layk soni faqat haqiqiy: `0` yoki `1` (soxta raqamlar yo'q).
- Layklar Telegram ichida `Telegram.WebApp.CloudStorage` da, brauzerda `localStorage` da saqlanadi.
- **Analitika:** Telegram foydalanuvchisi uchun `visit`, `profile`, `ep_open`, `like`/`unlike` hodisalari Google Apps Script orqali Google Sheets jadvaliga yuboriladi (oddiy brauzerda hech narsa yuborilmaydi).
- **Tanishuv oynachasi:** Mini App birinchi marta ochilganda `👋 Xush kelibsiz!` kartasi (jinsi + yosh guruhi) chiqadi; `Saqlash` yoki `O'tkazib yuborish` bosilgach `wuz_profile_done = '1'` saqlanadi va boshqa so'ralmaydi.

## Tuzilish

```
index.html            — 4 ekranli hub + eski o'quvchi ko'rinishlari
css/style.css         — eski o'quvchilar dizayni (kitob detallari, mdx temasi)
css/hub.css           — hub, Maktab Uz va Matematika (1–4-sinf) uslublari (yorug'/tun --h-* o'zgaruvchilari)
js/store.js           — layk saqlash yordamchisi (CloudStorage + localStorage)
js/analytics.js       — analitika (Google Sheets, no-cors POST) + bir martalik tanishuv oynachasi
js/app.js             — ilova mantig'i (hub, katalog, qidiruv, saqlangan, kitob/hikoya o'quvchilari, kun/tun)
js/maktab.js          — Maktab Uz: fanlar, 1–11-sinflar, 1–4-sinf Matematika va til kitoblari (Koreys 1A, Ingliz A1, Rus A1 — Darslik + Amaliy daftar) o'quvchisi, javoblar, PDF, lightbox
js/data/maktab-1sinf-matematika.js — 11 fan va 1-sinf Matematika (10 qism, javob kalitlari, like kalitlari)
js/data/maktab-2sinf-matematika.js — 2-sinf Matematika (10 qism, 100 varaq, javob kalitlari, `WT_MAKTAB.mathByGrade[2]`)
js/data/maktab-3sinf-matematika.js — 3-sinf Matematika (10 qism, 100 varaq, javob kalitlari, `WT_MAKTAB.mathByGrade[3]`)
js/data/maktab-4sinf-matematika.js — 4-sinf Matematika (10 qism, 100 varaq, javob kalitlari, `WT_MAKTAB.mathByGrade[4]`)
js/data/maktab-koreys-1a.js — Koreys tili 1A: 1-bo'lim «인사», 2-bo'lim «교실과 방» (10 sahifadan, like kalitlari `koreys_1a_u1_liked`, `koreys_1a_u2_liked`; Amaliy daftar `koreys_1a_wb1_liked`, `koreys_1a_wb2_liked`)
js/data/maktab-ingliz-a1.js — Ingliz tili A1: 1-bo'lim «Hello! Nice to meet you», 2-bo'lim «Things & Places» (Darslik 10 sahifa, Amaliy daftar 8 sahifa · 30 ball; like kalitlari `ingliz_a1_u1_liked`, `ingliz_a1_u2_liked`, `ingliz_a1_wb1_liked`, `ingliz_a1_wb2_liked`)
js/data/maktab-rus-a1.js — Rus tili A1: 1-bo'lim «Привет! Знакомство», 2-bo'lim «Моя комната и вещи» (Darslik 10 sahifa, Amaliy daftar 8 sahifa · 30 ball; like kalitlari `rus_a1_u1_liked`, `rus_a1_u2_liked`, `rus_a1_wb1_liked`, `rus_a1_wb2_liked`)
js/data/works.js      — asarlar katalogi (sarlavha, janr, muqova, filtrlar)
js/data/sections.js   — Bo'limlar katalogi
js/data/kitob-bolimlari.js — «Kitoblar» bo'limi: 3 ta rangli bo'lim kartasi (`WT_BOOK_GROUPS` — Moliya va biznes, Shaxsiy rivojlanish, Adabiyot va asarlar; har biri kitob `id` lari ro'yxati bilan)
js/data/oxirgi-bekat.js    — OXIRGI BEKAT qismlari va sahnalari
js/data/olcha-ostidagi-sir.js — OLCHA OSTIDAGI SIR (5 qism · 25 sahna, 1-mavsum)
js/data/uyga-qaytish.js  — UYGA QAYTISH (5 qism · 25 sahna, 1-mavsum, Oila / Drama)
js/data/soya-qilichi.js  — SOYA QILICHI (5 qism · 25 sahna, 1-mavsum, ✨ Fantastika / Murim)
js/data/steklyannyy-zamok.js — СТЕКЛЯННЫЙ ЗАМОК (5 qism · 25 sahna, 1-mavsum, ✨ Fantastika, rus tilida)
js/data/savdogarlar.js     — SAVDOGARLAR USTOZI qismlari va sahnalari
js/data/million-xatolar.js — MILLION DOLLARLIK XATOLAR (8 qism, 40 xato)
js/data/atom-odatlar.js   — ATOM ODATLAR (6 qism · 30 sahna, 4 qoida, `⚛️ Saboq:` qutilari)
js/data/boy-ota.js        — BOY OTA, KAMBAG'AL OTA (6 qism · 30 sahna, `💰 Saboq:` qutilari)
js/data/otkan-kunlar.js   — O'TKAN KUNLAR (6 qism · 30 sahna, `💛 Saboq:` qutilari va dialoglar)
js/data/ikki-eshik.js     — IKKI ESHIK ORASIDA (6 qism · 30 sahna, `🕊️ Saboq:` qutilari, 4 keng panel)
js/data/yetti-konikma.js  — 7 KO'NIKMA (7 qism · 35 sahna, `🎯 Saboq:` bloki, dialoglar, 7-qismda kitobga chaqiruv)
js/data/mehrobdan-chayon.js — MEHROBDAN CHAYON (6 qism · 30 sahna, Abdulla Qodiriy, `📖 Saboq:` qutilari, 48 dialog, 6-qismda kitobga chaqiruv)
js/data/imom-buxoriy.js — IMOM AL-BUXORIY: HAQIQAT YO'LI (6 qism · 24 komiks sahna, `comic-strip` rejimi, har qismda `🌙 Ibrat:` va `📖 Atamalar lug'ati`, 6-qismda yakuniy so'z; like kalitlari `buxoriy_ep1_liked` … `buxoriy_ep6_liked`)
images/oxirgi-bekat/  — 51 rasm
images/olcha-ostidagi-sir/ — 32 rasm (25 sahna + 5 qator + cover + thumb)
images/uyga-qaytish/ — 32 rasm (25 sahna + 5 qator + cover + thumb)
images/soya-qilichi/ — 36 rasm (25 sahna + 5 qator + cover + thumb + baekryon + 3 qahramon avatari)
images/steklyannyy-zamok/ — 35 rasm (25 sahna + 5 qator + cover + thumb + 3 qahramon avatari: mira, kassian, voron)
images/savdogarlar/   — 57 rasm
images/million-xatolar/ — 41 rasm
images/atom-odatlar/  — 31 rasm (30 sahna + cover)
images/boy-ota/       — 31 rasm (30 sahna + cover)
images/otkan-kunlar/  — 31 rasm (30 sahna + cover)
images/ikki-eshik/    — 31 rasm (30 sahna + cover; 4 tasi 960×540 keng kadr)
images/yetti-konikma/ — 36 rasm (35 sahna + cover, 756×1344)
images/mehrobdan-chayon/ — 31 rasm (30 sahna + cover, 756×1344)
images/imom-buxoriy/ — 25 rasm (24 komiks sahna `ep{1..6}_p{1..4}.jpg` + `cover.jpg`, 700×1298 / 720×1280)
images/maktab/1sinf-matematika/ — 100 varaq (ep1_p1.jpg … ep10_p10.jpg, 760×1014, Webtoon Uz suv belgili)
images/maktab/2sinf-matematika/ — 100 varaq (ep1_p1.jpg … ep10_p10.jpg, 760×1014, Webtoon Uz suv belgili)
images/maktab/3sinf-matematika/ — 100 varaq (ep1_p1.jpg … ep10_p10.jpg, 760×1014, Webtoon Uz suv belgili)
images/maktab/4sinf-matematika/ — 100 varaq (ep1_p1.jpg … ep10_p10.jpg, 760×1014, Webtoon Uz suv belgili)
images/maktab/koreys-1a/unit1/ — 10 sahifa (p1.jpg … p10.jpg, 760×1014) — 1-bo'lim «인사»
images/maktab/koreys-1a/unit2/ — 10 sahifa (p1.jpg … p10.jpg, 760×1014) — 2-bo'lim «교실과 방»
images/maktab/koreys-1a-wb/unit1/ — 8 sahifa (p1.jpg … p8.jpg, 760×1014) — 1-bo'lim Amaliy daftar
images/maktab/koreys-1a-wb/unit2/ — 8 sahifa (p1.jpg … p8.jpg, 760×1014) — 2-bo'lim Amaliy daftar
images/maktab/ingliz-a1/unit1|unit2/ — 10 sahifadan (p1.jpg … p10.jpg, 760×1014) — Ingliz tili A1 Darslik
images/maktab/ingliz-a1-wb/unit1|unit2/ — 8 sahifadan (p1.jpg … p8.jpg, 760×1014) — Ingliz tili A1 Amaliy daftar
images/maktab/rus-a1/unit1|unit2/ — 10 sahifadan (p1.jpg … p10.jpg, 760×1014) — Rus tili A1 Darslik
images/maktab/rus-a1-wb/unit1|unit2/ — 8 sahifadan (p1.jpg … p8.jpg, 760×1014) — Rus tili A1 Amaliy daftar
pdf/maktab/1sinf-matematika/    — 10 ta tayyor A4 PDF (1sinf_matematika_1_qism.pdf … _10_qism.pdf)
pdf/maktab/2sinf-matematika/    — 10 ta tayyor A4 PDF (2sinf_matematika_1_qism.pdf … _10_qism.pdf)
pdf/maktab/3sinf-matematika/    — 10 ta tayyor A4 PDF (3sinf_matematika_1_qism.pdf … _10_qism.pdf)
pdf/maktab/4sinf-matematika/    — 10 ta tayyor A4 PDF (4sinf_matematika_1_qism.pdf … _10_qism.pdf)
pdf/maktab/koreys-1a/          — 2 ta tayyor A4 PDF (koreys_1a_1_bolim.pdf, koreys_1a_2_bolim.pdf)
pdf/maktab/koreys-1a-wb/       — 2 ta tayyor A4 PDF (koreys_1a_wb_1_bolim.pdf, koreys_1a_wb_2_bolim.pdf)
pdf/maktab/ingliz-a1/          — 2 ta tayyor A4 PDF (ingliz_a1_1_bolim.pdf, ingliz_a1_2_bolim.pdf)
pdf/maktab/ingliz-a1-wb/       — 2 ta tayyor A4 PDF (ingliz_a1_wb_1_bolim.pdf, ingliz_a1_wb_2_bolim.pdf)
pdf/maktab/rus-a1/             — 2 ta tayyor A4 PDF (rus_a1_1_bolim.pdf, rus_a1_2_bolim.pdf)
pdf/maktab/rus-a1-wb/          — 2 ta tayyor A4 PDF (rus_a1_wb_1_bolim.pdf, rus_a1_wb_2_bolim.pdf)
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
3. `js/data/works.js` ga asar yozuvini qo'shing (`collection: "yangi-asar"`). Hikoya detalida «Qahramonlar» bloki kerak bo'lsa, asar yozuviga `characters` massivini qo'shing (`name`, `role`, `desc`, `ava`, `cls`). Kitob bo'lsa, `js/data/kitob-bolimlari.js` dagi tegishli bo'limning `ids` ro'yxatiga kitob `id` sini qo'shing.
4. `index.html` oxiridagi `<script>` ro'yxatiga yangi data faylini qo'shing.

## BotFather uchun havola

`@BotFather` → bot → **Bot Settings → Menu Button → Edit menu button URL**:
```
https://webtoonuz.github.io/Webtoon-uz/
```
