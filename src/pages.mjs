// ============================================================
//  pages.mjs — قوالب الصفحات (بترجع HTML نصّي، مفيش dependencies)
// ============================================================

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function pagesLabel(n) {
  if (!n) return 'PDF';
  if (n === 1) return 'صفحة واحدة';
  if (n === 2) return 'صفحتان';
  if (n <= 10) return n + ' صفحات';
  return n + ' صفحة';
}

function lessonsLabel(n) {
  if (n === 1) return 'درس واحد';
  if (n === 2) return 'درسين';
  if (n <= 10) return n + ' دروس';
  return n + ' درس';
}

function dateLabel(iso) {
  if (!iso) return '—';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return iso;
  return d + ' ' + AR_MONTHS[m - 1] + ' ' + y;
}

const num = (v) => `<bdi class="num">${esc(v)}</bdi>`;

// "أ و ب" / "أ، ب، وج" — بتتبني من الداتا عشان الكوبي مايتعارضش مع المحتوى
function listOf(items, lastJoin = 'و') {
  const a = items.filter(Boolean);
  if (a.length === 0) return '';
  if (a.length === 1) return a[0];
  if (a.length === 2) return `${a[0]} ${lastJoin}${a[1]}`;
  return `${a.slice(0, -1).join('، ')}، ${lastJoin}${a[a.length - 1]}`;
}

const FONTS =
  '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
  '<link href="https://fonts.googleapis.com/css2?family=Anton&family=Changa:wght@600;700&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&display=swap" rel="stylesheet">';

const FAVICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%230b0b0b'/%3E%3Ctext x='16' y='23' font-family='Helvetica,Arial,sans-serif' font-size='19' font-weight='700' fill='%23fff' text-anchor='middle'%3EB%3C/text%3E%3C/svg%3E";

// سكربت بيشتغل قبل أول رسم — بيحدد الثيم من الاختيار المحفوظ أو من النظام،
// عشان الصفحة ماتفتحش أبيض وتنطّ للأسود.
const THEME_BOOT =
  '<script>(function(){var k="bogamal-theme",t=null;try{t=localStorage.getItem(k)}catch(e){}' +
  'if(t!=="light"&&t!=="dark"){t=(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches)?"dark":"light"}' +
  'var d=document.documentElement;d.setAttribute("data-theme",t);' +
  'var m=document.querySelector(\'meta[name="theme-color"]\');if(m){m.setAttribute("content",t==="dark"?"#0a0a0a":"#ffffff")}})();<' + '/script>';

// زرار الوضع الليلي — أيقونة شمس في النهاري وقمر في الليلي
const THEME_TOGGLE = `<button class="theme-toggle" id="theme-toggle" type="button" aria-pressed="false" aria-label="الوضع الليلي" title="الوضع الليلي">
      <svg class="tt-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>
      <svg class="tt-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.7 8.7 0 1 0 11 11Z"/></svg>
    </button>`;

function topbar(active) {
  const link = (href, key, label, extra = '') =>
    `<a href="${href}"${active === key ? ' class="is-active" aria-current="page"' : ''}${extra}>${label}</a>`;
  return `<header class="topbar">
  <div class="wrap topbar-in">
    <a class="brand" href="/" aria-label="BOGAMAL — مكتبة المذكرات">BOGAMAL<span class="brand-dot" aria-hidden="true"></span></a>
    <nav class="nav" aria-label="التنقل">
      ${link('/', 'home', 'المكتبة')}
      ${link('/assistant/', 'assistant', 'المساعد')}
      ${link('/all/', 'all', 'كل الملفات')}
      <a href="https://bogamal.vercel.app" class="nav-out" target="_blank" rel="noopener">الموقع الأساسي<span class="arrow" aria-hidden="true">↗</span></a>
    </nav>
    ${THEME_TOGGLE}
  </div>
</header>`;
}

function footer(site) {
  return `<footer class="foot">
  <div class="wrap foot-in">
    <div class="foot-brand">
      <span class="foot-wordmark">BOGAMAL</span>
      <p class="foot-note">مكتبة المذكرات — مشروع من مشاريع BOGAMAL.</p>
    </div>
    <nav class="foot-nav" aria-label="روابط">
      <a href="/">المكتبة</a>
      <a href="/assistant/">المساعد</a>
      <a href="/all/">كل الملفات</a>
      <a href="${site.mainSite}" target="_blank" rel="noopener">الموقع الأساسي ↗</a>
    </nav>
    <p class="foot-copy">© ${site.year} BOGAMAL — جميع الحقوق محفوظة.</p>
  </div>
</footer>`;
}

function layout({ site, title, description, active, body, bodyClass = '' }) {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff">
${THEME_BOOT}
<link rel="icon" href="${FAVICON}">
${FONTS}
<link rel="stylesheet" href="/assets/styles.css">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">روح للمحتوى</a>
${topbar(active)}
<main id="main">
${body}
</main>
${footer(site)}
<script src="/assets/theme.js" defer></script>
</body>
</html>
`;
}

// بديل الغلاف: بلاطة طباعية بالأبيض والأسود والأحمر لو الملف ملوش صفحة غلاف
function coverTile(doc, small) {
  const title = small ? '' : `<span class="cb-title">${esc(doc.title)}</span>`;
  return `<span class="cover-blank" aria-hidden="true"><span class="cb-brand">BOGAMAL<i class="cb-dot"></i></span><span class="cb-rule"></span>${title}</span>`;
}

function docCard(doc) {
  const cover = doc.cover
    ? `<img src="${doc.cover}" alt="غلاف ${esc(doc.title)}" loading="lazy" decoding="async" width="248" height="351">`
    : coverTile(doc);
  return `<a class="doc-card" href="${doc.url}">
    <span class="doc-cover">${cover}</span>
    <span class="doc-body">
      <span class="chip chip-${doc.type}">${esc(doc.typeName)}</span>
      <span class="doc-title">${esc(doc.title)}</span>
      <span class="doc-desc">${esc(doc.desc)}</span>
      <span class="doc-meta">${pagesLabel(doc.pages)} · ${num(doc.size)}${(doc.facts || []).map((f) => ' · ' + esc(f)).join('')}</span>
    </span>
  </a>`;
}

// ============================================================
//  الرئيسية
// ============================================================
export function renderHome(ctx) {
  const { site, subjects, documents, counts } = ctx;
  const firstSubject = subjects[0];

  // المواد اللي ليها ملفات بس هي اللي بتظهر — مادة جديدة بتظهر لوحدها
  const subjectCards = subjects
    .map(
      (s) => `<a class="stage-card" href="/subject/${s.id}/">
        <span class="stage-short">${esc(s.short || s.name)}</span>
        <span class="stage-name">${esc(s.name)}</span>
        <span class="stage-blurb">${esc(s.blurb || s.hint || '')}</span>
        <span class="stage-foot">${s.count} ملف${s.units.length ? ' · ' + s.units.length + ' وحدات' : ''} <span class="arrow" aria-hidden="true">←</span></span>
      </a>`
    )
    .join('\n');

  const latest = documents.slice(0, 3).map(docCard).join('\n');

  const stack = ['note', 'exam', 'quiz']
    .map((t) => documents.find((d) => d.type === t && d.cover))
    .filter(Boolean)
    .map((d, i) => `<span class="hero-cover hc-${i + 1}"><img src="${d.cover}" alt="" width="595" height="842" decoding="async"></span>`)
    .join('');

  return layout({
    site,
    title: `${site.name} | ${site.wordmark}`,
    description: 'مكتبة مذكرات مرتبة بالمادة والوحدة. مساعد بيوصلك للملف اللي محتاجه في سؤالين.',
    active: 'home',
    body: `
<section class="hero">
  <div class="wrap hero-grid">
    <div class="hero-copy">
    <p class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span class="mono">BOGAMAL LIBRARY — ${site.year}</span><span class="kicker-sep" aria-hidden="true"></span><span>${counts.total} ملف</span></p>
    <h1 class="hero-title">مذكراتك كلها<br>في مكان واحد.</h1>
    <p class="lede">مذكرات ومراجعات، مرتبة بالمادة والوحدة. مش محتاج تدور على حاجة — المساعد بيسألك سؤالين ويفتحلك الملف الصح.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/assistant/">افتح المساعد <span class="arrow" aria-hidden="true">←</span></a>
      <a class="btn btn-ghost" href="/subject/${firstSubject.id}/">اتفرج على ${esc(firstSubject.short || firstSubject.name)}</a>
    </div>
    </div>
    <div class="hero-visual" aria-hidden="true">${stack}</div>
  </div>
</section>

<section class="band" aria-labelledby="subjects-h">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="subjects-h">المواد</h2>
      <p class="sec-sub">اختار المادة، وبعدها الوحدة.</p>
    </div>
    <div class="stage-grid">
      ${subjectCards}
    </div>
  </div>
</section>

<section class="band band-soft" aria-labelledby="how-h">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="how-h">المساعد بيمشي إزاي</h2>
      <p class="sec-sub">سؤالين بالكتير وانت واقف على الملف.</p>
    </div>
    <ol class="steps">
      <li class="step"><span class="step-n mono">01</span><span class="step-title">اختار المادة</span><span class="step-body">${esc(listOf(subjects.map((s) => s.name)))}.</span></li>
      <li class="step"><span class="step-n mono">02</span><span class="step-title">اختار الوحدة</span><span class="step-body">وحدات المادة، أو المذكرة الكاملة.</span></li>
      <li class="step"><span class="step-n mono">03</span><span class="step-title">الملف بيتفتح</span><span class="step-body">غلاف وعدد صفحات وتحويل مباشر.</span></li>
    </ol>
  </div>
</section>

<section class="band" aria-labelledby="latest-h">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="latest-h">أحدث الملفات</h2>
      <a class="sec-link" href="/all/">كل الملفات <span class="arrow" aria-hidden="true">←</span></a>
    </div>
    <div class="doc-grid">
      ${latest}
    </div>
  </div>
</section>

<section class="band">
  <div class="wrap">
    <div class="cta">
      <div>
        <h2>مش عارف تبدأ منين؟</h2>
        <p>سيبها على المساعد. بيوصلك للملف اللي محتاجه من غير ما تدور.</p>
      </div>
      <a class="btn btn-primary" href="/assistant/">يلا نبدأ <span class="arrow" aria-hidden="true">←</span></a>
    </div>
  </div>
</section>
`,
  });
}

// ============================================================
//  صفحة المرحلة
// ============================================================
export function renderStage(ctx, stage, stageDocs) {
  const { site, subjects, counts } = ctx;
  const subjectBlocks = subjects
    .map((sub) => {
      const list = stageDocs.filter((d) => d.subject === sub.id);
      if (!list.length) return '';
      return `<section class="subject-block" id="s-${sub.id}" aria-labelledby="s-${sub.id}-h">
        <div class="subject-head">
          <h2 id="s-${sub.id}-h">${esc(sub.name)}</h2>
          ${sub.hint ? `<span class="subject-hint">${esc(sub.hint)}</span>` : ''}
          <span class="count mono">${list.length}</span>
        </div>
        <div class="doc-grid">
          ${list.map(docCard).join('\n')}
        </div>
      </section>`;
    })
    .join('\n');

  const jump = subjects
    .filter((sub) => stageDocs.some((d) => d.subject === sub.id))
    .map((sub) => `<a class="jump" href="#s-${sub.id}">${esc(sub.name)}</a>`)
    .join('');

  return layout({
    site,
    title: `${stage.name} — ${stage.short} | ${site.wordmark}`,
    description: `كل مذكرات وامتحانات وتقييمات ${stage.name} في مكان واحد.`,
    active: 'stage',
    body: `
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار"><a href="/">المكتبة</a><span aria-hidden="true">/</span><span>${esc(stage.short)}</span></nav>
    <p class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span class="mono">${esc(stage.id.toUpperCase())}</span><span class="kicker-sep" aria-hidden="true"></span><span>${stageDocs.length} ملف</span></p>
    <h1 class="page-title">مذكرات <span class="stage-big">${esc(stage.short)}</span></h1>
    <p class="lede">${esc(stage.name)} — ${esc(stage.blurb)} كل ملف هنا ليه صفحة فيها الغلاف وعدد الصفحات وزر تحميل.</p>
    <div class="jumps">${jump}</div>
  </div>
</section>

<div class="wrap">
  ${subjectBlocks}
</div>

<section class="band">
  <div class="wrap">
    <div class="cta">
      <div>
        <h2>عايز حاجة معينة؟</h2>
        <p>قول للمساعد انت في أنهي مادة وعايز إيه، وهاتوصلك على طول.</p>
      </div>
      <a class="btn btn-primary" href="/assistant/">افتح المساعد <span class="arrow" aria-hidden="true">←</span></a>
    </div>
  </div>
</section>
`,
  });
}

// ============================================================
//  صفحة المادة
// ============================================================
export function renderSubject(ctx, subject) {
  const { site } = ctx;
  const docs = subject.docs || [];
  const booklets = docs.filter((d) => !d.unitId).sort((a, b) => (a.order || 0) - (b.order || 0));
  const booklet = booklets[0];
  const unitDocs = subject.units.filter((u) => docs.some((d) => d.id === u.doc));

  const block = (id, title, hint, doc) => `<section class="subject-block" id="s-${id}" aria-labelledby="s-${id}-h">
        <div class="subject-head">
          <h2 id="s-${id}-h">${title}</h2>
          ${hint ? `<span class="subject-hint">${esc(hint)}</span>` : ''}
          <span class="count mono">${esc(doc.typeName)}</span>
        </div>
        <div class="doc-grid">${docCard(doc)}</div>
      </section>`;

  // وحدة ليها ملف لوحدها؟ كارت كامل. وحدة جوه مذكرة واحدة؟ سطر مختصر
  // من غير أي أرقام صفحات أو أسئلة، عشان مايتقراش إن الوحدة هي الملف.
  // عنوان الوحدة: العربي في العنوان، والاسم الإنجليزي في سطر صغير تحته
  const unitHead = (u) => {
    if (u.titleAr) return { h: u.name, sub: u.title + ' · ترجمة: ' + u.titleAr };
    const parts = String(u.title || '').split(' — ');
    const latin = parts.filter((x) => /[A-Za-z]/.test(x)).join(' — ');
    const arabic = parts.filter((x) => !/[A-Za-z]/.test(x)).join(' — ');
    return {
      h: arabic ? u.name + ' — ' + arabic : u.name,
      sub: latin,
    };
  };

  const unitRow = (u) => {
    const lessons = (u.lessons || []).map((l) => l.title);
    const meta = lessons.length ? lessonsLabel(lessons.length) + ': ' + lessons.join('، ') : u.title;
    const head = unitHead(u);
    return `<section class="subject-block" id="s-${u.id}" aria-labelledby="s-${u.id}-h">
        <div class="subject-head">
          <h2 id="s-${u.id}-h">${esc(head.h)}</h2>
          <span class="subject-hint">${esc(head.sub || 'داخل مذكرة الحفظ')}</span>
        </div>
        <ul class="rows">
          <li class="row">
            <a class="row-main" href="${booklet.url}">
              <span class="row-text">
                <span class="row-title">${esc(u.name)} في مذكرة الحفظ</span>
                <span class="row-meta">${esc(meta)}</span>
              </span>
              <span class="row-arrow" aria-hidden="true">←</span>
            </a>
          </li>
        </ul>
      </section>`;
  };

  const blocks = [
    booklets.length ? `<section class="subject-block" id="s-all" aria-labelledby="s-all-h">
        <div class="subject-head">
          <h2 id="s-all-h">${esc(booklets.length > 1 ? 'المذكرات الكاملة' : 'المذكرة الكاملة')}</h2>
          <span class="subject-hint">${esc(booklets.map((d) => pagesLabel(d.pages)).join(' · '))}</span>
        </div>
        <div class="doc-grid">${booklets.map(docCard).join('')}</div>
      </section>` : '',
    ...unitDocs.map((u) => {
      const d = docs.find((x) => x.id === u.doc);
      if (!d || !d.unitId) return unitRow(u);
      const hint = pagesLabel(d.pages) + (u.questions ? ' · ' + u.questions + ' سؤال' : '');
      const head = unitHead(u);
      return block(u.id, esc(head.h) + (head.sub ? ' <span class="subject-hint">' + esc(head.sub) + '</span>' : ''), hint, d);
    }),
  ].filter(Boolean).join('\n');

  const jump = [
    booklets.length ? `<a class="jump" href="#s-all">${booklets.length > 1 ? 'المذكرات الكاملة' : 'المذكرة الكاملة'}</a>` : '',
    ...unitDocs.map((u) => `<a class="jump" href="#s-${u.id}">${esc(u.name)}</a>`),
  ].filter(Boolean).join('');

  return layout({
    site,
    title: `${subject.name} — ${site.wordmark}`,
    description: `مذكرات ${subject.name} للترم الأول في مكان واحد.`,
    active: 'subject',
    body: `
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار"><a href="/">المكتبة</a><span aria-hidden="true">/</span><span>${esc(subject.name)}</span></nav>
    <p class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span class="mono">SUBJECT</span><span class="kicker-sep" aria-hidden="true"></span><span>${docs.length} ملف</span></p>
    <h1 class="page-title">${esc(subject.name)}</h1>
    <p class="lede">${esc(subject.blurb || subject.hint || '')} كل ملف هنا ليه صفحة فيها الغلاف وعدد الصفحات وزر تحميل.</p>
    <div class="jumps">${jump}</div>
  </div>
</section>

<div class="wrap">
  ${blocks}
</div>

<section class="band">
  <div class="wrap">
    <div class="cta">
      <div>
        <h2>عايز حاجة معينة؟</h2>
        <p>قول للمساعد المادة والوحدة، وهاتوصلك على طول.</p>
      </div>
      <a class="btn btn-primary" href="/assistant/">افتح المساعد <span class="arrow" aria-hidden="true">←</span></a>
    </div>
  </div>
</section>
`,
  });
}

// ============================================================
//  صفحة الملف
// ============================================================
export function renderDoc(ctx, doc) {
  const { site, documents } = ctx;
  const related = documents.filter((d) => d.subject === doc.subject && d.id !== doc.id).slice(0, 3);
  const cover = doc.cover
    ? `<img src="${doc.cover}" alt="غلاف ${esc(doc.title)}" width="595" height="842" decoding="async">`
    : coverTile(doc);

  return layout({
    site,
    title: `${doc.title} | ${site.wordmark}`,
    description: doc.desc,
    active: 'doc',
    body: `
<section class="doc-page">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار"><a href="/">المكتبة</a><span aria-hidden="true">/</span><a href="/subject/${doc.subject}/">${esc(doc.subjectName)}</a><span aria-hidden="true">/</span><span>${esc(doc.unit || doc.typeName)}</span></nav>

    <div class="doc-layout">
      <div class="doc-figure">${cover}</div>
      <div class="doc-info">
        <div class="chips">
          <span class="chip chip-${doc.type}">${esc(doc.typeName)}</span>
          <span class="chip chip-plain">${esc(doc.subjectName)}</span>
          <span class="chip chip-plain">${esc(doc.stageShort)}</span>
        </div>
        <h1 class="doc-h1">${esc(doc.title)}</h1>
        <p class="doc-lede">${esc(doc.desc)}</p>

        <dl class="doc-facts">
          ${doc.unit ? `<div><dt>بيغطي</dt><dd>${esc(doc.unit)}</dd></div>` : ''}
          <div><dt>عدد الصفحات</dt><dd>${pagesLabel(doc.pages)}</dd></div>
          <div><dt>حجم الملف</dt><dd>${num(doc.size)}</dd></div>
          ${(doc.facts || []).map((f, i) => `<div><dt>${i === 0 ? 'بيغطي' : 'فيه'}</dt><dd>${esc(f)}</dd></div>`).join('')}
          <div><dt>آخر تحديث</dt><dd>${dateLabel(doc.updated)}</dd></div>
        </dl>

        <div class="doc-actions">
          <a class="btn btn-primary" href="${doc.fileUrl}" download>حمّل الـ PDF <span class="arrow" aria-hidden="true">↓</span></a>
          <a class="btn btn-ghost" href="${doc.fileUrl}" target="_blank" rel="noopener">افتح في تاب جديد ↗</a>
        </div>
        <p class="doc-hint">لو الملف مش بيفتح معاك في المتصفح، حمّله الأول وبعدها افتحه.</p>
      </div>
    </div>
  </div>
</section>

${
  related.length
    ? `<section class="band band-soft">
  <div class="wrap">
    <div class="sec-head">
      <h2>كمان في ${esc(doc.subjectName)}</h2>
      <a class="sec-link" href="/stage/${doc.stage}/#s-${doc.subject}">كل ${esc(doc.subjectName)} <span class="arrow" aria-hidden="true">←</span></a>
    </div>
    <div class="doc-grid">${related.map(docCard).join('\n')}</div>
  </div>
</section>`
    : ''
}

<section class="band">
  <div class="wrap">
    <div class="cta">
      <div>
        <h2>دورت على حاجة تانية؟</h2>
        <p>المساعد بيوصل لأي ملف في المكتبة في ٣ خطوات.</p>
      </div>
      <a class="btn btn-primary" href="/assistant/">افتح المساعد <span class="arrow" aria-hidden="true">←</span></a>
    </div>
  </div>
</section>
`,
  });
}

// ============================================================
//  كل الملفات
// ============================================================
export function renderAll(ctx) {
  const { site, subjects, documents } = ctx;
  const rows = subjects
    .map((sub) => {
      const list = documents.filter((d) => d.subject === sub.id);
      if (!list.length) return '';
      return `<section class="subject-block" aria-labelledby="a-${sub.id}">
        <div class="subject-head">
          <h2 id="a-${sub.id}">${esc(sub.name)}</h2>
          <span class="count mono">${list.length}</span>
        </div>
        <ul class="rows">
          ${list
            .map(
              (d) => `<li class="row">
            <a class="row-main" href="${d.url}">
              <span class="row-cover">${d.cover ? `<img src="${d.cover}" alt="" loading="lazy" width="60" height="85">` : coverTile(d, true)}</span>
              <span class="row-text">
                <span class="row-title">${esc(d.title)}</span>
                <span class="row-meta">${esc(d.stageShort)} · ${esc(d.typeName)} · ${pagesLabel(d.pages)} · ${num(d.size)}</span>
              </span>
              <span class="row-arrow" aria-hidden="true">←</span>
            </a>
            <a class="row-dl" href="${d.fileUrl}" download aria-label="تحميل ${esc(d.title)}">تحميل</a>
          </li>`
            )
            .join('\n')}
        </ul>
      </section>`;
    })
    .join('\n');

  return layout({
    site,
    title: `كل الملفات | ${site.wordmark}`,
    description: `كل ملفات المكتبة في صفحة واحدة، بالمادة — ${documents.length} ملف.`,
    active: 'all',
    body: `
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="مسار"><a href="/">المكتبة</a><span aria-hidden="true">/</span><span>كل الملفات</span></nav>
    <p class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span class="mono">ALL FILES</span><span class="kicker-sep" aria-hidden="true"></span><span>${documents.length} ملف</span></p>
    <h1 class="page-title">كل الملفات</h1>
    <p class="lede">لو عارف انت عايز إيه بالظبط، دي القايمة كاملة. ولو مش عارف، المساعد أسرع.</p>
  </div>
</section>
<div class="wrap">
  ${rows}
</div>
`,
  });
}

// ============================================================
//  404
// ============================================================
export function render404(ctx) {
  const { site, stages, documents } = ctx;
  const readyStage = stages.find((s) => s.ready) || stages[0];
  return layout({
    site,
    title: `الصفحة مش موجودة | ${site.wordmark}`,
    description: 'الصفحة اللي بتدور عليها مش موجودة.',
    active: '',
    body: `
<section class="page-head">
  <div class="wrap">
    <p class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span class="mono">404</span></p>
    <h1 class="page-title">الصفحة مش موجودة</h1>
    <p class="lede">يمكن الرابط قديم أو فيه غلطة. المكتبة فيها ${documents.length} ملف، وده أسرع طريق لأي واحد فيهم.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/assistant/">افتح المساعد <span class="arrow" aria-hidden="true">←</span></a>
      <a class="btn btn-ghost" href="/stage/${readyStage.id}/">مذكرات ${esc(readyStage.short)}</a>
      <a class="btn btn-ghost" href="/all/">كل الملفات</a>
    </div>
  </div>
</section>
`,
  });
}

// ============================================================
//  المساعد
// ============================================================
// كتالوج المساعد بس: وحدات الإنجليزي بتتحوّل لقوائم الكلمات في مذكرة المفردات،
// والمذكرة القديمة (122 صفحة) مش بتتعدّد جوه كتالوج المساعد لأن نصها مش في الفهرس.
// صفحة المذكرة دي صفحة مطبوعة جوّاها (كلمات الوحدة كلها).
const ASSISTANT_UNIT_DOC = {
  e1: { doc: 'english-vocabulary-term1', page: 13 },
  e2: { doc: 'english-vocabulary-term1', page: 29 },
  e3: { doc: 'english-vocabulary-term1', page: 45 },
  e4: { doc: 'english-vocabulary-term1', page: 60 },
  e5: { doc: 'english-vocabulary-term1', page: 73 },
};
const ASSISTANT_HIDDEN_DOCS = ['english-term1'];

export function renderAssistant(ctx) {
  const { site, subjects, documents } = ctx;
  const subjById = {};
  subjects.forEach((s) => { subjById[s.id] = s; });
  const payload = {
    subjects: subjects.map((s) => ({
      id: s.id,
      name: s.name,
      short: s.short || s.name,
      blurb: s.blurb || '',
      hint: s.hint || '',
      aliases: s.aliases || [],
      count: s.count,
      units: (s.units || []).map((u) => {
        const ov = ASSISTANT_UNIT_DOC[u.id];
        return {
          id: u.id,
          name: u.name,
          title: u.title,
          doc: ov ? ov.doc : u.doc,
          page: ov ? ov.page : null,
          questions: u.questions || null,
          aliases: u.aliases || [],
          lessons: u.lessons || [],
        };
      }),
    })),
    cardOnly: documents.filter((d) => ASSISTANT_HIDDEN_DOCS.indexOf(d.id) !== -1).map((d) => ({
      id: d.id,
      title: d.title,
      desc: d.desc,
      pages: d.pages,
      size: d.size,
      typeName: d.typeName,
      updated: d.updated || '',
      facts: d.facts || [],
      url: d.url,
      fileUrl: d.fileUrl,
    })),
    documents: documents.filter((d) => ASSISTANT_HIDDEN_DOCS.indexOf(d.id) === -1).map((d) => ({
      id: d.id,
      title: d.title,
      desc: d.desc,
      subject: d.subject,
      subjectName: d.subjectName,
      unitId: d.unitId || '',
      unit: d.unit || '',
      type: d.type,
      typeName: d.typeName,
      pages: d.pages,
      size: d.size,
      questions: d.questions || null,
      updated: d.updated || '',
      facts: d.facts || [],
      lessonCount: (subjById[d.subject] && (subjById[d.subject].units || [])
        .filter((u) => u.doc === d.id).reduce((n, u) => n + (u.lessons || []).length, 0)) || 0,
      unitCount: (subjById[d.subject] && (subjById[d.subject].units || [])
        .filter((u) => u.doc === d.id).length) || 0,
      cover: d.cover,
      sectionsOnly: !!d.sectionsOnly,
      url: d.url,
      fileUrl: d.fileUrl,
    })),
  };
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');

  return layout({
    site,
    title: `المساعد | ${site.wordmark}`,
    description: 'مساعد المكتبة: جاوب على سؤالين تلاتة وهاتوصلك للمذكرة أو الامتحان اللي محتاجه.',
    active: 'assistant',
    bodyClass: 'is-assistant',
    body: `
<section class="assistant">
  <div class="wrap assistant-in">
    <header class="assistant-head">
      <p class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span class="mono">ASSISTANT</span></p>
      <h1 class="assistant-title">قولي انت عايز إيه</h1>
      <p class="assistant-sub">جاوب على اللي بيظهرلك، وأنا أفتحلك الملف الصح.</p>
    </header>

    <div class="chat">
      <div class="prog" id="prog" aria-label="خطوات المساعد"></div>
      <div class="chat-log" id="log" role="log" aria-live="polite" aria-atomic="false"></div>
      <form class="composer" id="composer" autocomplete="off">
        <label class="sr-only" for="say">اكتب سؤالك</label>
        <input class="composer-in" id="say" name="say" type="text" enterkeyhint="send" placeholder="اكتب هنا… عايز الوحدة التانية">
        <button class="composer-send" type="submit" aria-label="ابعت">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>
        </button>
      </form>
      <div class="chat-foot">
        <button class="btn btn-ghost btn-sm" id="restart" type="button">ابدأ من جديد</button>
        <button class="btn btn-ghost btn-sm" id="back" type="button" hidden>رجوع خطوة</button>
        <a class="btn btn-ghost btn-sm" href="/all/">شوف كل الملفات</a>
      </div>
    </div>
  </div>
</section>
<script type="application/json" id="library-data">${json}</script>
<script src="/assets/navigator.js" defer></script>
`,
  });
}
