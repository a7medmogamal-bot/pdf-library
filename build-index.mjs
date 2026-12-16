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
    body = fixLigatures(body);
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
