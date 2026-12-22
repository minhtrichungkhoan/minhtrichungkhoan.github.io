// Đổi mã truy cập trang Tra cứu. Chỉ ghi bản băm vào assets/khoa.json, KHÔNG lưu mã thật (repo công khai).
//   node scripts/khoa/doi_ma.mjs MÃ_MỚI          thay toàn bộ mã cũ (khách đang mở khoá phải nhập lại)
//   node scripts/khoa/doi_ma.mjs MÃ_MỚI --them   thêm một mã, mã cũ vẫn dùng được
//   node scripts/khoa/doi_ma.mjs --phut=10       đổi số phút xem thử
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'khoa.json');
let C = { phut: 5, salt: '', iter: 300000, ma: [] }; try { C = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
const A = process.argv.slice(2), ma = (A.find((x) => !x.startsWith('--')) || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), ph = A.find((x) => x.startsWith('--phut='));
if (ph) C.phut = +ph.slice(7) || 5;
if (ma) { if (ma.length < 8) { console.error('Mã cần ít nhất 8 ký tự'); process.exit(1); } const them = A.includes('--them') && C.salt; if (!them) { C.salt = crypto.randomBytes(16).toString('hex'); C.ma = []; } C.ma.push(crypto.pbkdf2Sync(ma, C.salt, C.iter, 32, 'sha256').toString('hex')); }
fs.writeFileSync(F, JSON.stringify(C) + '\n'); console.log(`đã lưu: ${C.ma.length} mã, xem thử ${C.phut} phút`);
