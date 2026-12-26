// Tạo data/mau-nen.json: mẫu nến kết thúc ở phiên gần nhất của từng mã, cho tab "Tín hiệu cuối phiên" (trang Tra cứu).
// Quy tắc nhận diện dùng chung với video và bản tin: scripts/mau-nen/nhan-dien.js. Tự chạy khi đăng trang (build_pages.mjs --toi-uu).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PX = path.join(R, 'data', 'px');
vm.runInThisContext(fs.readFileSync(path.join(R, 'scripts', 'mau-nen', 'nhan-dien.js'), 'utf8'));
const A = [];
for (const f of fs.readdirSync(PX)) { if (!/^[A-Z0-9]{3}\.json$/.test(f)) continue; try { const d = JSON.parse(fs.readFileSync(path.join(PX, f), 'utf8')); if (d.bars?.length >= 80) A.push([f.slice(0, 3), d.bars]); } catch {} }
const dem = {}; for (const [, b] of A) { const t = b.at(-1)[0]; dem[t] = (dem[t] || 0) + 1; }
const ngay = Object.keys(dem).sort().reverse().find((t) => dem[t] >= A.length * 0.3); // phiên mới nhất có đủ nhiều mã
const o = [];
for (const [s, b] of A) {
  const i = b.length - 1; if (b[i][0] !== ngay) continue;
  const gt = b.slice(-20).reduce((x, y) => x + y[4] * y[5], 0) / 20 / 1e9; if (gt < 1) continue;
  for (const m of globalThis.nhanDienMauNen(b, i)) { const c = globalThis.dangChuY(m, b, i); o.push([s, m.ma, b[i][4], c.chuY ? 1 : 0, c.vung.join(', '), Math.round(c.klLan * 10) / 10, Math.round(gt * 10) / 10]); }
}
fs.writeFileSync(path.join(R, 'data', 'mau-nen.json'), JSON.stringify({ d: ngay || null, cols: ['s', 'mau', 'gia', 'chu_y', 'vung', 'kl_lan', 'gtgd20'], rows: o }));
console.log(`mẫu nến phiên ${ngay}: ${o.length} lần ở ${A.length} mã`);
