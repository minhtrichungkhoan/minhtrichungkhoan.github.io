// Tạo bộ ví dụ thật cho trang /ung-dung/luyen-nen-nhat/ từ data/px.
// Chạy: node scripts/mau-nen/tao-vi-du.js
// Chọn NGẪU NHIÊN (có hạt giống cố định), không lọc theo kết quả sau đó, để người học thấy cả lần mẫu nến sai.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '../..');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'nhan-dien.js'), 'utf8'));
const TRUOC = 60, SAU = 10, MOI_MAU = 10;
let hat = 20261224; const rnd = () => (hat = hat * 16807 % 2147483647) / 2147483647;
const nhom = {};
for (const f of fs.readdirSync(path.join(ROOT, 'data/px')).sort()) {
  const ma = f.replace('.json', ''); if (/INDEX|VN30/.test(ma)) continue;
  const b = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/px', f), 'utf8')).bars;
  for (let i = 80; i < b.length - SAU; i++) {
    const k = nhanDienMauNen(b, i); if (k.length !== 1) continue; // chỉ lấy phiên khớp đúng một mẫu
    if (b.slice(i - TRUOC, i + SAU + 1).some((x) => !(x[3] > 0) || x[2] < x[3])) continue;
    (nhom[k[0].ma] ||= []).push({ ma, i, k: k[0], b });
  }
}
const out = [];
for (const [mau, ds] of Object.entries(nhom)) {
  const da = new Set();
  while (da.size < Math.min(MOI_MAU, ds.length)) {
    const n = Math.floor(rnd() * ds.length); if (da.has(n)) continue; da.add(n);
    const { ma, i, k, b } = ds[n], bc = boiCanh(b, i, 0), vung = k.huong > 0 ? k.boiCanh.hoTro : k.boiCanh.khangCu;
    out.push({ m: ma, p: mau, n: k.soNen, d: b[i][0], v: vung, kl: +bc.klLan.toFixed(2),
      b: b.slice(i - TRUOC + 1, i + SAU + 1).map((x) => [...x.slice(1, 5).map((v) => +(v / 1000).toFixed(v >= 1e5 ? 1 : 2)), Math.round(x[5] / 1000)]) });
  }
}
fs.writeFileSync(path.join(ROOT, 'ung-dung/luyen-nen-nhat/vi-du.json'), '{"truoc":' + TRUOC + ',"sau":' + SAU + ',"ds":[\n' + out.map((x) => JSON.stringify(x)).join(',\n') + '\n]}\n');
console.log(out.length, 'ví dụ', Object.entries(nhom).map(([k, v]) => k + ':' + v.length).join(' '));
