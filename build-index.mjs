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

const out = { built: new Date().toISOString().slice(0, 10), docs: [], pages: {} };
let totalChars = 0;

for (const doc of documents) {
  const pdf = path.join(PDF_DIR, doc.file || doc.id + '.pdf');
  if (!fs.existsSync(pdf)) continue;
  let raw;
  try { raw = pageTexts(pdf); } catch (e) { console.warn('  ! فشل استخراج', doc.id, e.message); continue; }
  const drop = dropRunningLines(raw);
  const pages = [];
  raw.forEach((text, i) => {
    if (!text.trim()) return;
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
  out.docs.push({
    id: doc.id, title: doc.title, subject: doc.subject,
    unit: doc.unit || '', pages: pages.length,
    url: BASE + '/doc/' + doc.id + '/', fileUrl: BASE + '/files/' + (doc.file || doc.id + '.pdf'),
  });
  out.pages[doc.id] = pages;
  console.log('  ✔', doc.id, pages.length, 'صفحة');
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('فهرس:', Object.keys(out.pages).length, 'ملف ·', Math.round(totalChars / 1024), 'KB نص ·',
  Math.round(fs.statSync(OUT).size / 1024), 'KB JSON');
