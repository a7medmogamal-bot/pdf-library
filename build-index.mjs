// ============================================================
//  build-index.mjs — فهرس نص المذكرات للمساعد
//  بيستخرج نص كل صفحة من الـ PDF، بينضّفه، وبيحفظه في
//  public/assets/index.json عشان المساعد يجاوب من النص نفسه
//  مع اسم المذكرة ورقم الصفحة المطبوعة.
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { documents } from './data/library.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const PDF_DIR = path.join(ROOT, 'content', 'pdf');
const OUT = path.join(ROOT, 'public', 'assets', 'index.json');
const TEXT_DIR = path.join(ROOT, 'content', 'text');   // sidecar لكل مذكرة
const BASE = (process.env.BASE || '').replace(/\/+$/, '');

const AR_DIAC = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;

// إصلاح ترتيب اللام-ألف اللي بيطلع من pdftotext: «األول» → «الأول»
function fixLigatures(s) {
  return s
    .replace(/\u0627([\u0623\u0625\u0622])\u0644/g, '\u0627\u0644$1')
    .replace(/\u0644([\u0623\u0625\u0622])\u0644/g, '\u0644$1\u0644');
}

// تطبيع للبحث: نفس اللي في المساعد
export function normAr(s) {
  return fixLigatures(String(s || ''))
    .replace(AR_DIAC, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/\u0627{2,}/g, '\u0627')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u060C\u061B\u061F!.,:;"'()\[\]«»\-\u2013\u2014_\/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------- تنضيف نص الاستخراج وقت البناء ----------
// pdftotext بيطلّع حاجات ثابتة في المذكرات دي: «رت» مكان «تر»، «أل» مكان «لأ»،
// «يف» مكان «في»، أرقام عربية، نقط وحروف سايبة. بنصلّحها هنا مرة واحدة.
const WORD_FIX = {
  'يف': 'في',
  'أل': 'لا',
  'ال': '',
};
function cleanWord(w) {
  if (WORD_FIX[w] != null) return WORD_FIX[w];
  var x = w;
  x = x.replace(/الرت/g, 'التر');                      // الرتم/بالرتتيب → الترم/بالترتيب
  x = x.replace(/(^|[وبلكف])أل(?=.)/g, '$1لأ');         // ألن/وألن → لأن/ولأن
  if (/^رت/.test(x) && x.length > 4) x = 'تر' + x.slice(2);
  return x;
}
function cleanText(t) {
  return String(t || '')
    .replace(/[\u2022\u25AA\u00B7\u25A0\u25A1\u2023\u2043]/g, ' ')
    .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
    .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
    .split(/\s+/)
    .map(function (w) {
      if (!w) return '';
      var m = w.match(/^([^\u0621-\u064A]*)([\u0621-\u064A]+)([^\u0621-\u064A]*)$/);
      if (!m) return w;
      var fixed = cleanWord(m[2]);
      if (fixed === '') return m[1].trim() + m[3].trim();
      if (fixed.length === 1 && 'أبجدملهو'.indexOf(fixed) !== -1) return m[1].trim() + m[3].trim();
      return m[1] + fixed + m[3];
    })
    .filter(Boolean)
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function pageTexts(pdf) {
  const raw = execFileSync('pdftotext', ['-layout', pdf, '-'], { maxBuffer: 1 << 28 }).toString('utf8');
  return raw.split('\f').map((p) => p.replace(/[\u202a-\u202e\u2066-\u2069]/g, ''));
}

// سطور الهيدر والفوتر بتتكرر على معظم الصفحات — بنشيلها من الفهرس
function dropRunningLines(pages) {
  const count = new Map();
  pages.forEach((p) => {
    new Set(p.split('\n').map((l) => l.trim()).filter(Boolean)).forEach((l) => {
      count.set(l, (count.get(l) || 0) + 1);
    });
  });
  const cut = Math.max(3, Math.floor(pages.length * 0.35));
  return new Set([...count.entries()].filter(([, n]) => n >= cut).map(([l]) => l));
}

// ---------- سؤال وجواب ----------
// بنستخرج بلوكات السؤال من نص الصفحة المرتّب (مش من الفهرس المسطّح)،
// عشان الطالب يسأل عن سؤال بعينه ويوصله هو وإجابته.
const QA_OUT = path.join(ROOT, 'public', 'assets', 'qa.json');
function qaBlocks(rawPages) {
  const out = [];
  rawPages.forEach((t, pi) => {
    if (/داخل المذكرة|قبل ما تبدأ/.test(String(t).slice(0, 400))) return;  // صفحات الفهرس
    const cl = String(t).replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
    if (cl.split('\n').filter((l) => l.trim()).filter((l) => /^\s*\d{1,3}\s{6,}\S.*·/.test(l)).length >= 6) return;
    let cur = null, mode = null;
    const flush = () => { if (cur && cur.q) out.push(cur); cur = null; mode = null; };
    String(t).split('\n').forEach((line) => {
      const s = line.replace(/\s+$/, '');
      if (/bogamal\./i.test(s)) return;
      const m = s.match(/^\s{0,6}(\d{1,3})\s{2,}(.+)$/);
      const latin = m && /^[A-Za-z]/.test(m[2].trim());
      if (m && latin && (mode === 'a' || !cur)) {
        flush();
        cur = { n: Number(m[1]), p: pi + 1, q: m[2].trim(), a: '' };
        mode = 'q';
        return;
      }
      if (!cur) return;
      if (/^\s*(اإلجابة|الإجابة)\s*$/.test(s)) { mode = 'a'; return; }
      if (mode === 'q') { if (s.trim()) cur.q += ' ' + s.trim(); }
      else if (mode === 'a' && cur.a.length < 520 && s.trim()) { cur.a += (cur.a ? ' ' : '') + s.trim(); }
    });
    flush();
  });
  return out.map((b) => ({ n: b.n, p: b.p, q: b.q.slice(0, 260), a: b.a.slice(0, 520) }));
}

const PAGE_GARBLE_MAX = 0.03;   // صفحة أكتر من كده مغلوطة متتفهرسش
const DOC_MIN_CLEAN = 0.5;      // ولازم نص صفحات المذكرة تعدّي على الأقل

const out = { built: new Date().toISOString().slice(0, 10), docs: [], pages: {}, qa: {} };
let totalChars = 0;

// جودة نص الاستخراج: لو الصفحة مليانة حروف سايبة أو آثار خط، المذكرة دي
// متتفهرشش — الإجابة من نص مغلوط أسوأ من مفيش إجابة.
function garbleRate(text) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  let bad = 0;
  for (const w of words) {
    if (/^[A-Za-z]$/.test(w)) bad += 1;                    // حروف لاتينية سايبة
    else if (/الرت|^أل.|^األ|^يف$/.test(w)) bad += 1;       // آثار الخط المعروفة
  }
  return bad / words.length;
}

for (const doc of documents) {
  const pdf = path.join(PDF_DIR, doc.file || doc.id + '.pdf');
  if (!fs.existsSync(pdf)) continue;
  const sidecar = path.join(TEXT_DIR, doc.id + '.json');
  if (fs.existsSync(sidecar)) {
    try {
      const j = JSON.parse(fs.readFileSync(sidecar, 'utf8'));
      let pages;
      if (Array.isArray(j.sections)) {
        pages = j.sections.map((sec, i) => {
          const sent = (sec.sentences || []).join(' ');
          const words = (sec.words || []).map((w) =>
            [w.word, w.pos ? '(' + w.pos + ')' : '', w.ar ? '— ' + w.ar : ''].filter(Boolean).join(' ')).join(' · ');
          const t = (sent + ' ' + words).trim().slice(0, 1400);
          return { p: i + 1, h: sec.heading || '', sid: sec.id || '', t };
        }).filter((pg) => pg.t);
      } else {
        pages = (j.pages || []).map((pg) => ({
          p: pg.p, h: pg.heading || '', t: (pg.sentences || []).join(' ').slice(0, 1400),
        })).filter((pg) => pg.t);
      }
      if (pages.length) {
        out.docs.push({
          id: doc.id, title: doc.title, subject: doc.subject,
          unit: doc.unit || '', pages: pages.length, source: 'sidecar',
          url: BASE + '/doc/' + doc.id + '/', fileUrl: BASE + '/files/' + (doc.file || doc.id + '.pdf'),
        });
        out.pages[doc.id] = pages;
        console.log('  ✔ sidecar', doc.id, pages.length, 'صفحة');
        continue;
      }
    } catch (e) { console.warn('  ! sidecar مكسور', doc.id, e.message); }
  }
  let raw;
  try { raw = pageTexts(pdf); } catch (e) { console.warn('  ! فشل استخراج', doc.id, e.message); continue; }
  const drop = dropRunningLines(raw);
  const pages = [];
  // صفحات الفهرس (رقم صفحة + عنوان + ·) بتلوّث البحث: بتطابق كل حاجة.
  // بنشيلها من الفهرس نهائي.
  const tocPage = (t) => {
    const clean = String(t).replace(/[\u202a-\u202e\u2066-\u2069]/g, '');
    const lines = clean.split('\n').filter((l) => l.trim());
    return lines.filter((l) => /^\s*\d{1,3}\s{6,}\S.*·/.test(l)).length >= 6;
  };
  raw.forEach((text, i) => {
    if (!text.trim()) return;
    if (tocPage(text)) return;
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
      .filter((l) => !drop.has(l))
      .filter((l) => !/^bogamal\.(vercel\.app|com)$/i.test(l));
    let body = lines.join(' ').replace(/\s+/g, ' ').trim();
    body = cleanText(fixLigatures(body))
      .replace(/([0-9])([\u0621-\u064A])/g, '$1 $2')
      .replace(/([\u0621-\u064A])([0-9])/g, '$1 $2')
      .replace(/\s{2,}/g, ' ');
    if (!body) return;
    if (body.length > 1100) body = body.slice(0, 1100);
    totalChars += body.length;
    pages.push({ p: i, t: body });  // p = رقم صفحة الـ PDF (1-based من غير الغلاف)
  });
  // العتبة على مستوى الصفحة: صفحة مغلوطة تتشال لوحدها، والباقي يتفهرس.
  // (قبل كده صفحة وحشة كانت بتمنع مذكرة 235 صفحة كلها من الفهرس.)
  const good = pages.filter((pg) => garbleRate(pg.t) <= PAGE_GARBLE_MAX);
  const gAll = garbleRate(pages.map((pg) => pg.t).join(' '));
  if (good.length < Math.ceil(pages.length * DOC_MIN_CLEAN)) {
    console.warn('  ⚠ ' + doc.id + ': نص الـPDF مغلوط (' + Math.round(gAll * 100) + '%)، ' +
      good.length + '/' + pages.length + ' صفحة عدّت — مش هيتفهرس');
    continue;
  }
  if (good.length < pages.length) {
    console.log('  · ' + doc.id + ': ' + (pages.length - good.length) + ' صفحة مغلوطة اتشالت، ' + good.length + ' فضلت');
    pages.length = 0;
    good.forEach((pg) => pages.push(pg));
  }
  const kept = {};
  pages.forEach((pg) => { kept[pg.p] = true; });
  const blocks = qaBlocks(raw.filter((_, i) => kept[i] || kept[i] === undefined)).filter((b) => kept[b.p - 1]);
  if (blocks.length) { out.qa[doc.id] = blocks; }
  out.docs.push({
    id: doc.id, title: doc.title, subject: doc.subject,
    unit: doc.unit || '', pages: pages.length, source: 'pdf',
    url: BASE + '/doc/' + doc.id + '/', fileUrl: BASE + '/files/' + (doc.file || doc.id + '.pdf'),
  });
  out.pages[doc.id] = pages;
  console.log('  ✔', doc.id, pages.length, 'صفحة');
}

// sidecars لمذكرات لسه مش في المكتبة (زي المفردات) — تتفهرس للنص بس
if (fs.existsSync(TEXT_DIR)) {
  for (const f of fs.readdirSync(TEXT_DIR)) {
    if (!f.endsWith('.json')) continue;
    const id = f.replace(/\.json$/, '');
    if (out.pages[id]) continue;
    if (documents.some((d) => d.id === id)) continue;
    try {
      const j = JSON.parse(fs.readFileSync(path.join(TEXT_DIR, f), 'utf8'));
      const pages = (j.sections || []).map((sec, i) => {
        const sent = (sec.sentences || []).join(' ');
        const words = (sec.words || []).map((w) =>
          [w.word, w.pos ? '(' + w.pos + ')' : '', w.ar ? '— ' + w.ar : ''].filter(Boolean).join(' ')).join(' · ');
        return { p: i + 1, h: sec.heading || '', sid: sec.id || '', t: (sent + ' ' + words).trim().slice(0, 1400) };
      }).filter((pg) => pg.t);
      if (!pages.length) continue;
      out.docs.push({ id, title: j.title || id, subject: 'english', unit: '', pages: pages.length,
        source: 'sidecar', url: null, fileUrl: null });
      out.pages[id] = pages;
      console.log('  ✔ sidecar (من غير ملف منشور)', id, pages.length, 'قسم');
    } catch (e) { console.warn('  ! sidecar مكسور', id, e.message); }
  }
}

// ---------- مسرد الكلمات: كلمة إنجليزي → معناها والقسم بتاعها ----------
const gloss = {};
if (fs.existsSync(TEXT_DIR)) {
  for (const f of fs.readdirSync(TEXT_DIR)) {
    if (!f.endsWith('.json')) continue;
    try {
      const j = JSON.parse(fs.readFileSync(path.join(TEXT_DIR, f), 'utf8'));
      (j.sections || []).forEach((sec) => {
        (sec.words || []).forEach((w) => {
          const k = String(w.word || '').toLowerCase().trim();
          if (!k) return;
          (gloss[k] = gloss[k] || []).push({
            ar: w.ar || '', pos: w.pos || '', src: w.src || '',
            heading: sec.heading || '', doc: j.title || '',
          });
        });
      });
    } catch (e) { /* sidecar مكسور — اتسجل فوق */ }
  }
}
fs.writeFileSync(path.join(ROOT, 'public', 'assets', 'glossary.json'), JSON.stringify(gloss));
console.log('مسرد:', Object.keys(gloss).length, 'كلمة');

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
const qaDocs = out.qa || {};
const qaCount = Object.keys(qaDocs).reduce((n, id) => n + qaDocs[id].length, 0);
fs.writeFileSync(QA_OUT, JSON.stringify({ built: out.built, docs: qaDocs }));
console.log('سؤال وجواب: ' + qaCount + ' سؤال في ' + Object.keys(qaDocs).length + ' مذكرة');
console.log('فهرس:', Object.keys(out.pages).length, 'ملف ·', Math.round(totalChars / 1024), 'KB نص ·',
  Math.round(fs.statSync(OUT).size / 1024), 'KB JSON');
