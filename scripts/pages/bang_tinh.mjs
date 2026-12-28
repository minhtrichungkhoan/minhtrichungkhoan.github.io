// Lưu bản dự phòng của Google Trang tính "Đăng tin web" -> data/bang-tinh.json, dùng khi Google không trả lời.
// Google lỗi thì giữ bản dự phòng đang có trên web, không ghi đè bằng bản trống.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import '../../assets/bang-tin.js';
const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data', 'bang-tinh.json');
let j;
try { j = await globalThis.BANG.google(20000); } catch (e) {
  console.log('Không đọc được bảng tính:', e.message);
  const r = await fetch('https://minhtrichungkhoan.com.vn/data/bang-tinh.json'); if (!r.ok) process.exit(0); j = await r.json();
}
fs.writeFileSync(F, JSON.stringify(j)); console.log('bảng tính:', j.tin.length, 'tin,', j.goc.length, 'góc nhìn');
