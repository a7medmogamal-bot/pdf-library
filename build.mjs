// ============================================================
//  build.mjs — بيبني الموقع الاستاتيك من data/library.mjs
//  استخدام: node build.mjs
//  مفيش أي dependencies.
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { site, stages, subjects, types, units, documents } from './data/library.mjs';
import { renderHome, renderStage, renderSubject, renderDoc, renderAll, renderAssistant, render404 } from './src/pages.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PDF_DIR = path.join(ROOT, 'content', 'pdf');
const COVER_DIR = path.join(ROOT, 'content', 'covers');
const META_FILE = path.join(ROOT, 'content', 'meta.json');

// كاش صغير بعدد صفحات كل ملف — عشان البناء يشتغل على أي هوست
// من غير poppler (pdfinfo/pdftoppm) لو الأغلفة والعدد متسجلين قبل كده
let metaCache = {};
try {
  metaCache = JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
} catch {}

const subjectById = Object.fromEntries(subjects.map((s) => [s.id, s]));
const typeById = Object.fromEntries(types.map((t) => [t.id, t]));
const stageById = Object.fromEntries(stages.map((s) => [s.id, s]));

function sh(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function pageCount(pdfPath) {
  try {
    const out = sh('pdfinfo', [pdfPath]);
    const m = out.match(/^Pages:\s+(\d+)/m);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

function humanSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
  return (bytes / 1024 / 1024).toFixed(2) + ' MB';
}

// غلاف من أول صفحة — بيتعمل مرة واحدة، وبيتعاد لو الـ PDF اتغيّر
function ensureCover(doc, pdfPath) {
  fs.mkdirSync(COVER_DIR, { recursive: true });
  const out = path.join(COVER_DIR, doc.id + '.png');
  const fresh =
    fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(pdfPath).mtimeMs;
  if (fresh) return true;
  try {
    sh('pdftoppm', ['-f', '1', '-l', '1', '-r', '72', '-png', '-singlefile', pdfPath, out.replace(/\.png$/, '')]);
    return fs.existsSync(out);
  } catch (err) {
    console.warn(`  ! ماقدرتش أعمل غلاف لـ ${doc.id}: ${err.message}`);
    return fs.existsSync(out);
  }
}

function write(rel, html) {
  const full = path.join(PUBLIC, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html);
}

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

// ---------- بناء قائمة الملفات بالبيانات المحسوبة ----------
// public/ بيتولّد من الأول كل مرة، عشان صفحة ملف اتشال ماتفضلش موجودة
fs.rmSync(PUBLIC, { recursive: true, force: true });
fs.mkdirSync(PUBLIC, { recursive: true });

const built = [];
for (const doc of documents) {
  const pdfPath = path.join(PDF_DIR, doc.file);
  if (!fs.existsSync(pdfPath)) {
    console.warn(`  ! الملف مش موجود: content/pdf/${doc.file} — سبت المذكرة "${doc.title}" برّه البناء.`);
    continue;
  }
  const pages = doc.pages || pageCount(pdfPath) || metaCache[doc.id]?.pages || null;
  const bytes = fs.statSync(pdfPath).size;
  const hasCover = ensureCover(doc, pdfPath);
  if (pages) metaCache[doc.id] = { pages };
  built.push({
    ...doc,
    pages,
    size: humanSize(bytes),
    cover: hasCover ? `/covers/${doc.id}.png` : null,
    url: `/doc/${doc.id}/`,
    fileUrl: `/files/${doc.file}`,
    subjectName: subjectById[doc.subject]?.name || doc.subject,
    typeName: typeById[doc.type]?.name || doc.type,
    stageShort: stageById[doc.stage]?.short || '',
  });
}

built.sort(
  (a, b) =>
    subjects.findIndex((s) => s.id === a.subject) - subjects.findIndex((s) => s.id === b.subject) ||
    types.findIndex((t) => t.id === a.type) - types.findIndex((t) => t.id === b.type) ||
    (a.order || 0) - (b.order || 0) ||
    a.title.localeCompare(b.title, 'ar')
);

const counts = {
  total: built.length,
  byStage: {},
  byStageSubject: {},
  byStageSubjectType: {},
};
for (const d of built) {
  counts.byStage[d.stage] = (counts.byStage[d.stage] || 0) + 1;
  const sk = d.stage + '/' + d.subject;
  counts.byStageSubject[sk] = (counts.byStageSubject[sk] || 0) + 1;
  const skt = sk + '/' + d.type;
  counts.byStageSubjectType[skt] = (counts.byStageSubjectType[skt] || 0) + 1;
}

// ---------- المواد: كل مادة ومعاها وحداتها وملفاتها ----------
// مادة من غير ملفات مابتظهرش، فأول ملف بينزل بيعرضها لوحده.
const unitsBySubject = {};
for (const u of units) {
  if (!unitsBySubject[u.subject]) unitsBySubject[u.subject] = [];
  unitsBySubject[u.subject].push(u);
}
const subjectCards = subjects
  .map((s) => {
    const docs = built.filter((d) => d.subject === s.id);
    const sus = (unitsBySubject[s.id] || []).filter((u) => docs.some((d) => d.id === u.doc));
    return { ...s, docs, units: sus, count: docs.length };
  })
  .filter((s) => s.count > 0);

const ctx = { site, stages, subjects: subjectCards, types, units, documents: built, counts };

// ---------- الصفحات ----------
write('index.html', renderHome(ctx));

for (const stage of stages) {
  const stageDocs = built.filter((d) => d.stage === stage.id);
  if (!stage.ready && stageDocs.length === 0) continue;
  write(path.join('stage', stage.id, 'index.html'), renderStage(ctx, stage, stageDocs));
}

for (const doc of built) {
  write(path.join('doc', doc.id, 'index.html'), renderDoc(ctx, doc));
}

write('all/index.html', renderAll(ctx));

for (const subject of ctx.subjects) {
  write(path.join('subject', subject.id, 'index.html'), renderSubject(ctx, subject));
}
// مذكرات نصها جاي من sidecar (زي المفردات) مفيهاش أرقام صفحات في الفهرس،
// فالمساعد لازم يقول قسم مش «صفحة».
for (const d of ctx.documents) {
  d.sectionsOnly = fs.existsSync(path.join(ROOT, 'content', 'text', d.id + '.json'));
}
write('assistant/index.html', renderAssistant(ctx));
write('404.html', render404(ctx));

// ---------- الأصول ----------
copy(path.join(ROOT, 'src', 'styles.css'), path.join(PUBLIC, 'assets', 'styles.css'));
copy(path.join(ROOT, 'src', 'navigator.js'), path.join(PUBLIC, 'assets', 'navigator.js'));
copy(path.join(ROOT, 'src', 'theme.js'), path.join(PUBLIC, 'assets', 'theme.js'));

for (const doc of built) {
  copy(path.join(PDF_DIR, doc.file), path.join(PUBLIC, 'files', doc.file));
  if (doc.cover) {
    copy(path.join(COVER_DIR, doc.id + '.png'), path.join(PUBLIC, 'covers', doc.id + '.png'));
  }
}

write('robots.txt', `User-agent: *\nAllow: /\n`);

// سجّل الأعداد عشان البناء على الهوست يبقى مستقل عن poppler
fs.writeFileSync(META_FILE, JSON.stringify(metaCache, null, 2) + '\n');

// ---------- فهرس نص المذكرات (للمساعد) ----------
try {
  execFileSync(process.execPath, [path.join(ROOT, 'build-index.mjs')], { stdio: 'inherit' });
} catch (e) {
  console.warn('  ! فهرس النص ما اتبناش:', e.message);
}

// ---------- بادئة المسار (GitHub Pages project site) ----------
// الموقع بيتبني بمسارات من الجذر (/assets، /doc ...). لو هيتنشر تحت مسار
// زي https://user.github.io/repo/ لازم البادئة دي تتضاف. BASE=/repo node build.mjs
const BASE = (process.env.BASE || '').replace(/\/+$/, '');
if (BASE) {
  const rewrite = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { rewrite(p); continue; }
      const isHtml = e.name.endsWith('.html');
      const isJs = e.name.endsWith('.js');
      if (!isHtml && !isJs) continue;
      const src = fs.readFileSync(p, 'utf8');
      // في الـ HTML أي مسار بيبدأ بـ / ، وفي الـ JS بس اللي بين علامتي تنصيص
      const re = isHtml ? /(["'(])\/(?!\/)/g : /(["'])\/(?=[A-Za-z])/g;
      const out = src.replace(re, `$1${BASE}/`);
      if (out !== src) fs.writeFileSync(p, out);
    }
  };
  rewrite(PUBLIC);
  console.log(`  BASE=${BASE}`);
}

console.log(`\n✔ اتبنى: ${built.length} ملف · ${stages.filter((s) => s.ready).length} مرحلة`);
console.log(`  الصفحات: ${1 + stages.filter((s) => s.ready).length + built.length + ctx.subjects.length + 3} صفحة HTML في public/`);
