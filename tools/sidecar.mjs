// ============================================================
//  tools/sidecar.mjs — يبني sidecar نص نضيف لمذكرة من مصدرها
//  الاستخدام:
//    node tools/sidecar.mjs --doc <docId> --in <source.txt|md> [--title "..."]
//  المصدر: نص عادي، صفحة لكل \f أو لكل سطر فيه «<!-- page: N -->»
//  الناتج: content/text/<docId>.json
//    { doc, title, built, pages: [ { p: N, sentences: [ "...", ... ] } ] }
//  النص بييجي من مصدر المذكرة نفسه (Markdown/JSON/HTML اللي اتبنى منه
//  الـPDF)، مش مستخرج من الـPDF — عشان يبقى نضيف بطبيعته.
// ============================================================
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const get = (k) => { const i = args.indexOf('--' + k); return i > -1 ? args[i + 1] : null; };
const docId = get('doc');
const inFile = get('in');
if (!docId || !inFile) {
  console.error('usage: node tools/sidecar.mjs --doc <docId> --in <source> [--title "..."]');
  process.exit(1);
}

const raw = fs.readFileSync(inFile, 'utf8');
const title = get('title') || docId;

// تقسيم لصفحات: علامة <!-- page: N --> أو \f
let chunks = [];
if (/<!--\s*page:\s*\d+\s*-->/i.test(raw)) {
  const parts = raw.split(/<!--\s*page:\s*(\d+)\s*-->/i);
  for (let i = 1; i < parts.length; i += 2) chunks.push({ p: Number(parts[i]), text: parts[i + 1] });
} else if (raw.includes('\f')) {
  chunks = raw.split('\f').map((t, i) => ({ p: i + 1, text: t }));
} else {
  chunks = [{ p: 1, text: raw }];
}

const clean = (s) => s
  .replace(/<[^>]+>/g, ' ')
  .replace(/[#*_`>|]/g, ' ')
  .replace(/[\u2022\u25AA\u00B7]/g, ' ')
  .replace(/[ \t]+/g, ' ')
  .trim();

const splitSentences = (t) => t
  .split(/(?<=[.!؟:;])\s+|\n+/)
  .map(clean)
   .filter((s) => s.length > 8 && /[\u0621-\u064A]|[A-Za-z]/.test(s));

const pages = chunks.map((c) => ({
  p: c.p,
  sentences: splitSentences(c.text),
})).filter((pg) => pg.sentences.length);

const out = { doc: docId, title, built: new Date().toISOString().slice(0, 10), pages };
fs.mkdirSync(path.join('content', 'text'), { recursive: true });
fs.writeFileSync(path.join('content', 'text', docId + '.json'), JSON.stringify(out));
console.log('✔ sidecar:', docId, pages.length, 'صفحة ·',
  pages.reduce((n, pg) => n + pg.sentences.length, 0), 'جملة');
