# مكتبة BOGAMAL — موقع المذكرات

موقع استاتيك لمكتبة PDF، فيه مساعد بيوصّل الزائر للملف الصح بـ ٣ اختيارات (المرحلة ← المادة ← نوع الملف).
أسود وأبيض + أحمر واحد، Anton للوردمارك، Changa للعناوين، IBM Plex Sans Arabic للنص، mobile-first.

## إزاي تشغّله

```bash
node build.mjs                              # بيبني الموقع في public/
python3 -m http.server 8080 -d public       # معاينة على http://127.0.0.1:8080
node tools/test-site.mjs                    # بيجرّب كل الصفحات وكل مسارات المساعد
```

مفيش dependencies. محتاج `node`، و`pdfinfo` + `pdftoppm` (من poppler) عشان عدد الصفحات وأغلفة الملفات الجديدة.
لو poppler مش متاح (زي بيئة البناء على الهوست)، البناء بيستخدم `content/meta.json` و`content/covers/` الموجودين،
فالنتيجة بتطلع زي ما هي.

## شجرة الملفات

```
pdf-library/
├── data/
│   └── library.mjs            ← الملف الوحيد اللي بتعدّل فيه
├── build.mjs                  ← بيقرأ library.mjs ويبني public/
├── vercel.json                ← إعداد النشر (بيبني public/ أوتوماتيك)
├── content/
│   ├── pdf/                   ← ملفات الـ PDF الأصلية (3 ملفات دلوقتي)
│   ├── covers/                ← أغلفة بتتعمل أوتوماتيك من أول صفحة
│   └── meta.json              ← كاش عدد الصفحات (بيتكتب وقت البناء)
├── src/
│   ├── pages.mjs              ← قوالب الصفحات
│   ├── styles.css             ← نفس توكنز الموقع الأساسي
│   └── navigator.js           ← منطق المساعد
├── tools/
│   ├── make-placeholder-pdfs.mjs ← بيولّد النموذجين المؤقتين (امتحان + تقييم)
│   └── test-site.mjs          ← الفحص الكامل + السكرين شوتس
├── screenshots/               ← صور 390 و 1280 من آخر تشغيل
└── public/                    ← الموقع الجاهز للنشر (متولّد، متعدّلوش بإيدك)
    ├── index.html
    ├── 404.html
    ├── assistant/index.html
    ├── all/index.html
    ├── stage/sec2/index.html
    ├── doc/<id>/index.html    ← صفحة لكل PDF
    ├── assets/{styles.css,navigator.js}
    ├── covers/<id>.png
    ├── files/<name>.pdf
    └── robots.txt
```

## إزاي تضيف PDF جديد

1. حطّ الملف في `content/pdf/` (مثلًا `progai-exam-u2.pdf`).
2. زوّد سطر واحد في `data/library.mjs` جوه `documents`:

```js
{
  id: 'progai-exam-u2',         // unique، بيمشي في الرابط /doc/progai-exam-u2/
  stage: 'sec2',                // id من stages
  subject: 'progai',            // id من subjects
  type: 'exam',                 // id من types
  unit: 'الوحدة الثانية',        // اختياري — بيظهر على صفحة الملف تحت "بيغطي"
  title: 'امتحان الوحدة الثانية — الأمن السيبراني',
  desc: 'سطر واحد بيوصف الملف.',
  file: 'progai-exam-u2.pdf',
  updated: '2026-12-16',
},
```

3. `node build.mjs`

وبس. الغلاف وعدد الصفحات والحجم بيتحسبوا أوتوماتيك، وصفحة الملف بتظهر في المرحلة وفي "كل الملفات"،
والمساعد بيلاقيها على طول من غير أي تعديل في الـ HTML.

**مرحلة جديدة** (١ث / ٣ث): غيّر `ready: true` في `stages` وبعدها ضيف ملفاتها. لو مرحلة لسه فاضية بتظهر "قريبًا" ومابتفتحش.
**مادة جديدة**: سطر في `subjects` (فيه `hint` بيظهر تحت الاسم في المساعد).
**نوع جديد**: سطر في `types`.

## النشر

الموقع بيتبني لملفات استاتيك بحتة. `vercel.json` جوه المشروع بيظبط كل حاجة:

- Framework: Other · Build Command: `node build.mjs` · Output Directory: `public`
- `trailingSlash: true` عشان `/doc/x` تروح لـ `/doc/x/`، و`cleanUrls`.
- كاش ساعة لملفات الـ PDF ويوم للأغلفة.

يعني: ترفع الريبو على GitHub وتربطه بـ Vercel، وخلاص. أو ترفع فولدر `public/` لوحده (Vercel / Netlify / GitHub Pages)
من غير أي بناء، لأنه متولّد وجاهز. الروابط جوه الموقع absolute (`/assets/...`) فالنشر على الدومين root، مش في subfolder.

## ملاحظات

- الملف الحقيقي الوحيد دلوقتي: `progai-note-full.pdf` — «مذكرة الحفظ — البرمجة والذكاء الاصطناعي»،
  ٦٢ صفحة، ١٤ درس على الوحدات الأربع. ده ملف Bo نفسه، ممنوع يتولّد بالسكربتات.
- الملفين التانيين (`progai-exam-u1.pdf` و`progai-quiz-u1.pdf`) **نموذجين مؤقتين** للوحدة الأولى،
  اتولّدوا بـ `tools/make-placeholder-pdfs.mjs` وفيهم سطر "نسخة مبدئية" جوه الـ PDF.
  لما ملفاتهم الحقيقية تيجي: حطّها في `content/pdf/` بنفس الاسم (أو غيّر `file` في السطر)، وامسح سطر النموذج لو مش محتاجه.
- الخطوط بتتحمّل من Google Fonts زي الموقع الأساسي.
- الأغلفة بتتعمل من أول صفحة في الـ PDF وقت البناء، وبتتعاد لو الملف اتغيّر.
- `public/` بيتبني من الأول كل مرة، فصفحة أي ملف اتشال من `library.mjs` بتختفي معاه.

## Publishing to GitHub Pages

The built site is published on the `main` branch (repository root). Because a GitHub Pages
project site is served under `/<repo>/`, the build must be run with the base path:

    BASE=/pdf-library node build.mjs

That prefixes every internal link and asset path. `main` holds the built output only;
this `source` branch holds the project that generates it.
