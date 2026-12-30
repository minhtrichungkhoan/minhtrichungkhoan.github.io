// Giá trị khớp lệnh lũy kế toàn thị trường theo từng 5 phút của tối đa 10 phiên gần nhất -> data/nhip-gia-tri.json
// Trang Dòng tiền và trang chủ dùng để so GIÁ TRỊ hôm nay với GIÁ TRỊ phiên trước, TB 10 phiên ở cùng thời điểm (assets/dong-tien.js).
// Cách tính: cộng giá × khối lượng nến 5 phút của từng mã (nguồn: API DNSE). Chỉ phần khớp liên tục 9h15–14h30.
//   ma: các mã đã cộng (trang cộng đúng các mã này của hôm nay để cùng phạm vi) · moc: phút kết thúc nến · ngay: {ngày: [tỷ đồng lũy kế]}
// Phiên đối chiếu với nến ngày data/px: khối lượng 5 phút phải đạt 75–102% cả ngày, sai thì bỏ phiên đó, không ước đoán. Lỗi thì giữ tệp cũ.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data'), RA = path.join(DATA, 'nhip-gia-tri.json');
const rj = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const vn = (s) => new Date((s + 7 * 3600) * 1000).toISOString(), now = Math.floor(Date.now() / 1000), homNay = vn(now).slice(0, 10), daDong = vn(now).slice(11, 16) >= '15:00';
const thoi = (m) => { console.log('nhịp giá trị:', m); process.exit(0); };

// 600 mã giao dịch nhiều nhất (gần như toàn bộ giá trị thị trường)
const px = {}, xep = [];
for (const f of fs.existsSync(path.join(DATA, 'px')) ? fs.readdirSync(path.join(DATA, 'px')) : []) {
  if (!/^[A-Z0-9]{3}\.json$/.test(f)) continue; const b = (rj(path.join(DATA, 'px', f))?.bars || []).slice(-25); if (!b.length) continue;
  const s = f.slice(0, 3); px[s] = new Map(b.map((x) => [x[0], x])); xep.push([s, b.slice(-20).reduce((a, x) => a + x[4] * x[5], 0)]);
}
if (xep.length < 200) thoi('chưa có lịch sử giá, giữ tệp cũ');
xep.sort((a, b) => b[1] - a[1]); const chon = xep.filter((x) => x[1] > 0).slice(0, 600), phu = chon.reduce((a, x) => a + x[1], 0) / xep.reduce((a, x) => a + x[1], 0);

const moc = []; for (const [a, b] of [[555, 690], [780, 870]]) for (let m = a + 5; m <= b; m += 5) moc.push(m);
const viTri = new Map(moc.map((m, i) => [m - 5, i]));
const P = {}, tot = []; let loi = 0, k = 0;
async function lay(s) {
  const u = `https://services.entrade.com.vn/chart-api/v2/ohlcs/stock?from=${now - 18 * 86400}&to=${now}&symbol=${s}&resolution=5`;
  for (let i = 0; i < 3; i++) try {
    const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } catch (e) { if (i === 2) { loi++; return null; } await new Promise((r) => setTimeout(r, 900 * (i + 1))); }
}
await Promise.all(Array.from({ length: 8 }, async () => {
  while (k < chon.length) {
    const s = chon[k++][0], j = await lay(s); if (!j || !Array.isArray(j.t) || !j.t.length) continue; tot.push(s);
    j.t.forEach((t, i) => {
      const h = vn(t), d = h.slice(0, 10), x = viTri.get(+h.slice(11, 13) * 60 + +h.slice(14, 16)); if (x == null || (d === homNay && !daDong)) return;
      const v = +j.v?.[i] || 0, p = (+j.h[i] + +j.l[i] + +j.c[i]) / 3 * 1000, o = P[d] ||= { g: Array(moc.length).fill(0), v: 0, n: {} };
      o.g[x] += p * v; o.v += v; o.n[s] = 1;
    });
  }
}));
if (loi > chon.length * 0.03) thoi(`lỗi ${loi}/${chon.length} mã, giữ tệp cũ`);
const ngay = {}, cu = rj(RA);
for (const d of Object.keys(P).sort()) {
  const o = P[d], ca = tot.reduce((a, s) => a + (px[s].get(d)?.[5] || 0), 0), tyLe = ca ? o.v / ca : null, nen = o.g.filter((x) => x > 0).length;
  let a = 0; const L = o.g.map((x) => Math.round((a += x) / 1e8) / 10);
  // phiên vừa xong mà data/px chưa kịp có thì chưa đối chiếu được: để lượt sau
  const dat = tyLe != null && tyLe >= 0.75 && tyLe <= 1.02 && nen >= moc.length - 1;
  console.log(d, dat ? 'nhận' : 'BỎ', `| ${nen}/${moc.length} nến | KL 5 phút / cả ngày: ${tyLe == null ? 'chưa có' : (tyLe * 100).toFixed(1) + '%'} | 10h30 ${L[14]} | 11h30 ${L[26]} | 14h30 ${L.at(-1)} tỷ`);
  if (dat) ngay[d] = L;
}
const D = Object.keys(ngay).sort().slice(-10); if (!D.length) thoi('không có phiên nào đạt, giữ tệp cũ');
if (cu?.den > D.at(-1)) thoi('tệp cũ mới hơn, giữ nguyên');
fs.writeFileSync(RA, JSON.stringify({ updated: vn(now).slice(0, 16).replace('T', ' '), den: D.at(-1), ma: tot.sort(), moc, ngay: Object.fromEntries(D.map((d) => [d, ngay[d]])) }));
console.log(`nhịp giá trị: ${tot.length} mã (${(phu * 100).toFixed(1)}% giá trị thị trường), ${D.length} phiên ${D[0]} → ${D.at(-1)}, lỗi ${loi}`);
