// Báo cáo ngành cho Bảng tin thị trường (/ung-dung/livestream/): ung-dung/livestream/bao-cao.json
// Chạy:  node scripts/livestream/bao_cao.mjs <tệp báo cáo .txt>     (ghi đè toàn bộ bằng nội dung tệp)
//        node scripts/livestream/bao_cao.mjs --xuat [tệp .txt]      (xuất nội dung hiện có ra dạng chữ để sửa)
//
// Mẫu tệp .txt (mỗi mục cách nhau bằng dòng ---):
//   Ngành: Thép            (tên ngành như trên bảng tin, hoặc "Vĩ mô, thị trường")
//   Ngày: 08/12/2026
//   Tiêu đề: Một câu ngắn
//   Nội dung: Đoạn văn.
//   - ý gạch đầu dòng
//   ---
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'ung-dung', 'livestream', 'bao-cao.json');
const nk = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').trim();
export function parse(t) {
  const items = [];
  for (const blk of t.split(/^\s*---\s*$/m)) {
    const it = { li: [] }; let last = null;
    for (const line of blk.split(/\r?\n/)) {
      if (/^\s*#/.test(line)) continue;
      const m = line.match(/^\s*([^:]{2,12}):\s*(.*)$/); const k = m ? nk(m[1]) : '';
      if (k === 'nganh') { it.n = m[2].trim(); last = null; } else if (k === 'ngay') { it.d = m[2].trim(); last = null; }
      else if (k === 'tieu de') { it.t = m[2].trim(); last = null; } else if (k === 'noi dung') { it.p = m[2].trim(); last = 'p'; }
      else { const x = line.trim(); if (!x) continue; if (/^[-•*+]\s*/.test(x)) it.li.push(x.replace(/^[-•*+]\s*/, '')); else if (last === 'p') it.p += '\n' + x; }
    }
    if (it.n && (it.t || it.p || it.li.length)) items.push(it);
  }
  return items;
}
const toTxt = (items) => items.map((x) => [`Ngành: ${x.n}`, x.d && `Ngày: ${x.d}`, x.t && `Tiêu đề: ${x.t}`, x.p && `Nội dung: ${x.p}`, ...x.li.map((l) => `- ${l}`)].filter(Boolean).join('\n')).join('\n---\n') + '\n';

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [a, b] = process.argv.slice(2);
  if (a === '--xuat') {
    const j = JSON.parse(fs.readFileSync(OUT, 'utf8')); const txt = toTxt(j.items || []);
    if (b) fs.writeFileSync(b, txt); else process.stdout.write(txt);
  } else {
    const items = a ? parse(fs.readFileSync(a, 'utf8')) : [];
    fs.writeFileSync(OUT, JSON.stringify({ updated: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), items }, null, 1));
    console.log('đã ghi', items.length, 'mục →', path.relative(ROOT, OUT));
  }
}
