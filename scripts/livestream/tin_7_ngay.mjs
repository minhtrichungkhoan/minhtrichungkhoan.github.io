// Gom "Thông tin nổi bật" của 7 ngày gần nhất cho trang Tổng quan thị trường -> data/tin-7-ngay.txt
// tin-noi-bat.txt chỉ giữ tối đa 4 ngày (theo quy tắc của trang chủ), nên tin cũ hơn được đọc lại từ lịch sử git.
// Mỗi ngày lấy bản MỚI NHẤT còn chứa ngày đó, vì vậy tin đã sửa hoặc gỡ trong ngày không hiện lại.
// GitHub Actions chạy khi đăng trang. Chạy thử: node scripts/livestream/tin_7_ngay.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_NGAY = 7, TEP = 'tin-noi-bat.txt';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6 });
const vn = new Date(Date.now() + 7 * 3600e3), nay = Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate());
const tach = (t) => { const o = new Map(); // ngày -> các tin
  for (const blk of t.split(/^\s*---\s*$/m)) {
    const s = blk.split(/\r?\n/).filter((l) => !/^\s*#/.test(l)).join('\n').trim(); const m = s.match(/^\s*Ngày:\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/mi); if (!m) continue;
    const d = Date.UTC(+m[3], m[2] - 1, +m[1]), tuoi = (nay - d) / 864e5; if (tuoi < 0 || tuoi >= SO_NGAY) continue;
    o.set(d, [...(o.get(d) || []), s]);
  } return o; };
const gom = tach(fs.readFileSync(path.join(ROOT, TEP), 'utf8'));
let n = 0;
try {
  for (const c of git('log', '--since=12 days ago', '--format=%H', '--', TEP).split('\n').filter(Boolean)) { // mới -> cũ
    try { for (const [d, ds] of tach(git('show', `${c}:${TEP}`))) if (!gom.has(d)) gom.set(d, ds); n++; } catch { console.log('Bỏ qua bản', c.slice(0, 7)); }
  }
} catch (x) { console.log('Không đọc được lịch sử, chỉ dùng tin hiện có:', x.message); }
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'data', 'tin-7-ngay.txt'), [...gom].sort((a, b) => b[0] - a[0]).flatMap((x) => x[1]).join('\n---\n') + '\n');
console.log(`tin 7 ngày (đọc ${n} bản lưu):`, [...gom].sort((a, b) => b[0] - a[0]).map(([d, x]) => `${new Date(d).toISOString().slice(0, 10)}: ${x.length}`).join(', '));
