// Khoá thật Bộ lọc cổ phiếu và Tín hiệu cuối phiên. Chạy trong lượt đăng web, SAU scripts/theo_doi.mjs (bước đó cần số liệu đầy đủ).
//   data/khach.json                       toàn bộ ta + loc + mau-nen, đã MÃ HOÁ, cần mã truy cập mới đọc được
//   data/ta.json, loc.json, mau-nen.json  bản công khai: chỉ các mã mẫu có đủ số; mã khác bị ẩn tên (chỉ còn để đếm số mã)
// Bước này lỗi thì lượt đăng phải xoá cả 4 tệp (xem update-data.yml), không để lọt bản đầy đủ lên web.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MAU = ['ACB', 'FPT', 'GMD', 'HPG', 'MBB', 'MWG', 'PNJ', 'REE', 'VCB', 'VNM'];

/** Mã hoá đối tượng j bằng khoá công khai trong assets/khoa.json; chỉ người có mã truy cập mới giải được (KHOA.giai trong khoa.js) */
export function maHoa(j) {
  const K = JSON.parse(fs.readFileSync(path.join(R, 'assets', 'khoa.json'), 'utf8')).cong; if (!K) throw new Error('thiếu khoá công khai trong assets/khoa.json');
  const aes = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', aes, iv), d = Buffer.concat([c.update(JSON.stringify(j), 'utf8'), c.final(), c.getAuthTag()]);
  const k = crypto.publicEncrypt({ key: crypto.createPublicKey({ key: Buffer.from(K, 'base64'), type: 'spki', format: 'der' }), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, aes);
  return JSON.stringify({ k: k.toString('base64'), iv: iv.toString('base64'), d: d.toString('base64') });
}
const san = (v) => [50, 10, 3, 1].find((x) => v >= x) || 0; // chỉ giữ mức thanh khoản theo các nấc chọn trên trang
const xao = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Bản công khai. Hàng ẩn danh chỉ giữ cờ tín hiệu, xáo thứ tự để không dò ngược theo vị trí. */
export function banCongKhai({ ta, loc, nen }) {
  const mau = new Set(MAU), o = {};
  if (ta?.rows) {
    const rows = {}, an = []; // cột: c ma20 ma50 ma200 rsi macd mx vr hi52 bo20 r20 val20 d x50 x200
    for (const [s, a] of Object.entries(ta.rows)) if (mau.has(s)) rows[s] = a; else an.push([null, null, null, null, a[4] == null ? null : a[4] < 30 ? 29 : a[4] > 70 ? 71 : 50, null, a[6], a[7] >= 1.5 ? 1.5 : 0, null, a[9], null, san(a[11]), a[12], a[13], a[14]]);
    xao(an).forEach((a, i) => { rows['#' + i] = a; }); o.ta = { ...ta, mau: 1, rows };
  }
  if (loc?.rows) { // lnq, gd20 dùng cho bảng cùng ngành và xếp hạng ngành ở tab Tài chính, là số liệu công khai
    const giu = new Set(['lnq', 'gd20']), rows = {};
    for (const [s, r] of Object.entries(loc.rows)) rows[s] = mau.has(s) ? r : r.map((v, i) => (giu.has(loc.cols[i]) ? v : null));
    o.loc = { ...loc, mau: 1, rows };
  }
  if (nen?.rows) o.nen = { ...nen, mau: 1, rows: xao(nen.rows.map((r) => (mau.has(r[0]) ? r : ['', r[1], null, 0, '', null, san(r[6])]))) };
  return o;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const P = process.env.DATA || path.join(R, 'data'), T = { ta: 'ta.json', loc: 'loc.json', nen: 'mau-nen.json' }, G = {};
  for (const [k, f] of Object.entries(T)) { try { G[k] = JSON.parse(fs.readFileSync(path.join(P, f), 'utf8')); } catch { G[k] = null; } }
  if (Object.values(G).some((x) => x?.mau)) throw new Error('số liệu đã qua bước khoá, không chạy lần hai');
  const goi = maHoa(G), ck = banCongKhai(G);
  for (const [k, f] of Object.entries(T)) if (ck[k]) fs.writeFileSync(path.join(P, f), JSON.stringify(ck[k])); else fs.rmSync(path.join(P, f), { force: true });
  fs.writeFileSync(path.join(P, 'khach.json'), goi);
  console.log(`đã khoá: ${Object.keys(G.ta?.rows || {}).length} mã tín hiệu, ${Object.keys(G.loc?.rows || {}).length} mã bộ lọc, ${G.nen?.rows?.length || 0} mẫu nến; mở tự do ${MAU.length} mã mẫu; gói ${(goi.length / 1024).toFixed(0)} KB`);
}
