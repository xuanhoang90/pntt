// Tách data/*.txt thành từng chương + sinh index.json cho site tĩnh (docs/)
// Dùng: node build.js
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, 'data');
const OUT = path.join(__dirname, 'docs');
const CH_DIR = path.join(OUT, 'c');
const re = /^\uFEFF?\s*Chương\s+(\d+)\s*[:：.-]?\s*(.*)$/i;

fs.rmSync(CH_DIR, { recursive: true, force: true });
fs.mkdirSync(CH_DIR, { recursive: true });

const files = fs.readdirSync(SRC).filter(f => f.endsWith('.txt')).sort((a, b) => a.localeCompare(b));
const chapters = [];
const seen = new Map();

function flush(cur) {
  if (!cur) return;
  // bỏ dòng trống + dòng kẻ ====== ở cuối chương
  let lines = cur.lines;
  while (lines.length && (lines[lines.length - 1].trim() === '' || /^[=\-_*~\s]{5,}$/.test(lines[lines.length - 1]))) lines.pop();
  const body = lines.join('\n');
  if (seen.has(cur.num)) {
    // trùng số chương: giữ bản dài hơn
    const prev = seen.get(cur.num);
    if (body.length <= prev.len) { console.warn('Bỏ chương trùng', cur.num); return; }
    console.warn('Thay chương trùng', cur.num);
    chapters.splice(chapters.indexOf(prev.ref), 1);
  }
  fs.writeFileSync(path.join(CH_DIR, cur.num + '.txt'), body, 'utf8');
  const ref = { n: cur.num, t: cur.title };
  chapters.push(ref);
  seen.set(cur.num, { len: body.length, ref });
}

for (const f of files) {
  const lines = fs.readFileSync(path.join(SRC, f), 'utf8').split(/\r?\n/);
  let cur = null;
  for (const line of lines) {
    const m = line.match(re);
    if (m) {
      flush(cur);
      cur = { num: parseInt(m[1], 10), title: line.replace(/^\uFEFF/, '').trim(), lines: [line.replace(/^\uFEFF/, '')] };
    } else if (cur) {
      cur.lines.push(line);
    }
  }
  flush(cur);
}

chapters.sort((a, b) => a.n - b.n);
const missing = [];
for (let i = 1; i < chapters.length; i++) {
  for (let k = chapters[i - 1].n + 1; k < chapters[i].n; k++) missing.push(k);
}
const version = Date.now().toString(36);
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ v: version, chapters }), 'utf8');
console.log(`OK: ${chapters.length} chương, version ${version}`);
if (missing.length) console.warn('Thiếu số chương:', missing.slice(0, 30).join(','), missing.length > 30 ? `... (${missing.length})` : '');
