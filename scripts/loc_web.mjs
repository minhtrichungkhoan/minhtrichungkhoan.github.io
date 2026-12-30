// Tạo data/loc.json cho Bộ lọc cổ phiếu (trang Tra cứu): kết quả từng phương pháp đầu tư và vài chỉ số bổ sung của mỗi mã.
// Dùng đúng công thức của trang mã: goc(), gia() lấy từ pttc.js, tiêu chí lấy từ assets/phuong-phap.js, nên hai nơi không lệch nhau.
// Tự chạy khi đăng trang (build_pages.mjs --toi-uu).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function taoTinh(pttc, pp) {
  const cat = (a, b) => { const i = pttc.indexOf(a), j = pttc.indexOf(b, i); if (i < 0 || j < 0) throw new Error('pttc.js đã đổi cấu trúc, không thấy: ' + a); return pttc.slice(i, j); };
  const tro = cat('  var ok = function', "  var css = D.createElement"), ham = cat('  function goc()', '    return o;\n  }\n') + '    return o;\n  }\n';
  return new Function('H', 'P', 'V', `'use strict'; var window = {}, NAY = {}, CODE = ''; ${tro}\n${ham}\n${pp}\nvar d = goc(), g = gia(); return { d: d, g: g, m: window.PHUONG_PHAP(d, g, P, H, V) };`);
}
const PP = ['graham', 'buffett', 'lynch', 'piotroski', 'canslim', 'minervini'];
const so = (x, n = 1) => (typeof x === 'number' && Number.isFinite(x) ? +x.toFixed(n) : null);
/* Trả { ten: {phương pháp: [tên tiêu chí]}, rows: {mã: [...]} }. lay(s) -> [P, H]; H có thể null (mã chưa có báo cáo năm) */
export function tinhMot(tinh, P, H, V) {
  const { d, g, m } = tinh(H?.y?.is?.y?.length ? H : { ...(H || {}), k: '-', y: {} }, P, V), F = P.fin || {}, k = F.np ? F.np.length - 1 : -1, L = d.L;
  const gr = (a, b) => (typeof a === 'number' && typeof b === 'number' && b > 0 ? (a / b - 1) * 100 : null);
  const cagr = (n) => { const a = d.me[L - n], b = d.me[L]; return a > 0 && b > 0 ? ((b / a) ** (1 / n) - 1) * 100 : null; };
  const cap = g.sh && g.px ? g.sh * g.px / 1e9 : null, div = d.C?.div?.[L], c5 = cagr(5), ma = {}, ten = {};
  for (const x of m) { ma[x[0]] = x[3].map((t) => (t[1] == null ? 'x' : t[1] ? '1' : '0')).join(''); ten[x[0]] = x[3].map((t) => t[0]); }
  return { ten, row: [...PP.map((p) => ma[p] || null), k >= 4 ? so(gr(F.np[k], F.np[k - 4])) : null, k >= 4 && F.rev ? so(gr(F.rev[k], F.rev[k - 4])) : null, so(cagr(3)), g.pe && c5 > 0 ? so(g.pe / c5, 2) : null, so(d.r[L]?.de, 2), cap && div < 0 ? so(-div / cap * 100) : (cap && div === 0 ? 0 : null), d.Y[L] || null] };
}
export const COT = [...PP, 'lnq', 'dtq', 'cagr3', 'peg', 'de', 'ct', 'nam'];

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]) || globalThis.__LOC_WEB) {
  const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), doc = (...p) => { try { return JSON.parse(fs.readFileSync(path.join(R, 'data', ...p), 'utf8')); } catch { return null; } };
  const tinh = taoTinh(fs.readFileSync(path.join(R, 'pttc.js'), 'utf8'), fs.readFileSync(path.join(R, 'assets', 'phuong-phap.js'), 'utf8'));
  const V = doc('px', 'VNINDEX.json')?.bars || null, KN = doc('kn-ma.json')?.rows || {}, moi = V?.at(-1)?.[0], ten = {}, rows = {}; let loi = 0;
  for (const f of fs.readdirSync(path.join(R, 'data', 'px'))) {
    if (!/^[A-Z0-9]{3}\.json$/.test(f)) continue; const s = f.slice(0, 3), P = doc('px', f); if (!P?.bars?.length || P.bars.length < 60) continue;
    try { const x = tinhMot(tinh, P, doc('hs', f), V); for (const k in x.ten) if (x.ten[k].length) ten[k] ||= x.ten[k]; if (moi && new Date(moi) - new Date(P.bars.at(-1)[0]) > 7 * 864e5) x.row[5] = x.row[4] = null; /* giá cũ quá 7 ngày: không chấm nhóm theo giá */ rows[s] = [...x.row, KN[s]?.[2] ?? null, so(P.bars.slice(-20).reduce((a, b) => a + (b[4] || 0) * (b[5] || 0), 0) / Math.min(20, P.bars.length) / 1e9, 2)]; if (moi && new Date(moi) - new Date(P.bars.at(-1)[0]) > 14 * 864e5) rows[s][rows[s].length - 1] = 0; /* gd20: giá trị giao dịch bình quân 20 phiên, tỷ đồng; nghỉ giao dịch quá 14 ngày coi như 0 */ } catch (e) { if (!loi++) console.log('bộ lọc:', s, e.message); }
  }
  fs.writeFileSync(path.join(R, 'data', 'loc.json'), JSON.stringify({ d: moi || null, cols: [...COT, 'kn20', 'gd20'], ten, rows }));
  console.log(`bộ lọc: ${Object.keys(rows).length} mã, lỗi ${loi}`);
}
