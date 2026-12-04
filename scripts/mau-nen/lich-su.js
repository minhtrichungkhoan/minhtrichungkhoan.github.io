// Quét lịch sử giá trong data/px/*.json, tìm mọi mẫu nến đã xuất hiện và diễn biến 5/10 phiên sau đó.
// Cách dùng: node scripts/mau-nen/lich-su.js [thư-mục-px] [file-kết-quả.json]
const fs = require('fs'), path = require('path'), vm = require('vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname, 'nhan-dien.js'), 'utf8'));

const dir = process.argv[2] || path.join(__dirname, '../../data/px');
const out = process.argv[3] || '/tmp/mau-nen-lich-su.json';
const tuNgay = process.argv[4] || '2022-01-01';
const ketQua = [];
for (const f of fs.readdirSync(dir)) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (!d.bars || d.s === 'VNINDEX' || /INDEX|VN30/.test(d.s)) continue;
  const bars = d.bars;
  for (let i = 200; i < bars.length; i++) {
    if (bars[i][0] < tuNgay) continue;
    for (const mau of nhanDienMauNen(bars, i)) {
      const cy = dangChuY(mau, bars, i);
      const sau = (n) => (i + n < bars.length ? +(((bars[i + n][4] / bars[i][4]) - 1) * 100).toFixed(4) : null);
      ketQua.push({ s: d.s, ngay: bars[i][0], ma: mau.ma, ten: mau.ten, huong: mau.huong, soNen: mau.soNen,
        vung: cy.vung, klLan: +cy.klLan.toFixed(4), chuY: cy.chuY, sau5: sau(5), sau10: sau(10), dong: bars[i][4] });
    }
  }
}
fs.writeFileSync(out, JSON.stringify(ketQua));
// Thống kê: tỷ lệ giá đi đúng hướng mẫu sau 5 và 10 phiên
const tk = {};
for (const k of ketQua) {
  for (const nhom of ['tatCa', k.chuY ? 'chuY' : null]) {
    if (!nhom) continue;
    const key = k.ma + '|' + nhom; tk[key] = tk[key] || { ma: k.ma, ten: k.ten, nhom, n: 0, dung5: 0, n5: 0, dung10: 0, n10: 0 };
    const t = tk[key]; t.n++;
    if (k.sau5 != null) { t.n5++; if (k.sau5 * k.huong > 0) t.dung5++; }
    if (k.sau10 != null) { t.n10++; if (k.sau10 * k.huong > 0) t.dung10++; }
  }
}
const bang = Object.values(tk).map(t => ({ ...t, tyLe5: t.n5 ? +(t.dung5 / t.n5 * 100).toFixed(1) : null, tyLe10: t.n10 ? +(t.dung10 / t.n10 * 100).toFixed(1) : null }));
bang.sort((a, b) => a.ma.localeCompare(b.ma) || a.nhom.localeCompare(b.nhom));
console.log('Tổng số mẫu:', ketQua.length);
for (const t of bang) console.log(t.ma.padEnd(14), t.nhom.padEnd(6), 'n=' + String(t.n).padEnd(5), '5p:', t.tyLe5 + '%', '10p:', t.tyLe10 + '%');
