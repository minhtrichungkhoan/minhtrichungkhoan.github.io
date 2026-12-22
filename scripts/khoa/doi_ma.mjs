// Đổi mã truy cập trang Tra cứu. Chỉ ghi bản băm và khoá đã mã hoá vào assets/khoa.json, KHÔNG lưu mã thật (repo công khai).
//   node scripts/khoa/doi_ma.mjs MÃ_MỚI                      thay toàn bộ mã cũ (khách đang mở khoá phải nhập lại)
//   node scripts/khoa/doi_ma.mjs MÃ_MỚI --them --nhom=C --cu=MÃ    thêm mã cho nhóm C, mã khác vẫn dùng được (--cu là một mã đang dùng)
//   node scripts/khoa/doi_ma.mjs --xoa=C                     ngừng mã của nhóm C, nhóm khác không ảnh hưởng
// Chỉ ghi ký hiệu nhóm (A, B, C…), không ghi tên nhóm hay tên khách vì tệp này ai cũng xem được.
//   node scripts/khoa/doi_ma.mjs --phut=10                   đổi số phút xem thử
// Dữ liệu cần mã (Danh mục theo dõi) được máy chủ mã hoá bằng "cong" (khoá công khai); chỉ người có mã mới mở được khoá riêng để đọc.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const F = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'khoa.json');
let C = { phut: 5, iter: 300000 }; try { C = JSON.parse(fs.readFileSync(F, 'utf8')); } catch {}
const A = process.argv.slice(2), chuan = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), lay = (k) => A.find((x) => x.startsWith(k))?.slice(k.length);
const bam = (ma, muoi) => crypto.pbkdf2Sync(ma, muoi, C.iter, 32, 'sha256');
const goi = (ma, rieng) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', bam(ma, C.salt + '|td'), iv), d = Buffer.concat([c.update(rieng), c.final(), c.getAuthTag()]); return { h: bam(ma, C.salt).toString('hex'), iv: iv.toString('base64'), d: d.toString('base64') }; };
const mo = (ma) => { const g = C.khoa.find((x) => x.h === bam(ma, C.salt).toString('hex')); if (!g) throw new Error('Mã cũ không đúng'); const b = Buffer.from(g.d, 'base64'), c = crypto.createDecipheriv('aes-256-gcm', bam(ma, C.salt + '|td'), Buffer.from(g.iv, 'base64')); c.setAuthTag(b.subarray(-16)); return Buffer.concat([c.update(b.subarray(0, -16)), c.final()]); };
const ma = chuan(A.find((x) => !x.startsWith('--')));
if (lay('--phut=')) C.phut = +lay('--phut=') || 5;
const nhom = (lay('--nhom=') || 'A').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (lay('--xoa=')) { const n = C.khoa.length; C.khoa = C.khoa.filter((x) => x.n !== lay('--xoa=').toUpperCase()); if (C.khoa.length === n) throw new Error('Không có nhóm này'); if (!C.khoa.length) throw new Error('Không thể xoá mã cuối cùng: trang sẽ mở tự do'); }
if (lay('--dat-nhom=')) C.khoa[0].n = lay('--dat-nhom=').toUpperCase(); // đặt ký hiệu cho mã đầu tiên
if (ma) {
  if (ma.length < 10) { console.error('Mã cần ít nhất 10 ký tự, nên chọn ngẫu nhiên'); process.exit(1); }
  if (A.includes('--them')) { if (C.khoa.some((x) => x.n === nhom)) throw new Error('Nhóm đã có mã, xoá trước rồi thêm lại'); C.khoa.push({ n: nhom, ...goi(ma, mo(chuan(lay('--cu=')))) }); }
  else {
    C.salt = crypto.randomBytes(16).toString('hex');
    const k = crypto.generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'der' }, privateKeyEncoding: { type: 'pkcs8', format: 'der' } });
    C.cong = k.publicKey.toString('base64'); C.khoa = [{ n: nhom, ...goi(ma, k.privateKey) }];
  }
}
if (C.khoa) C.ma = C.khoa.map((x) => x.h);
fs.writeFileSync(F, JSON.stringify(C) + '\n'); console.log(`đã lưu: ${C.ma?.length || 0} mã (nhóm ${C.khoa?.map((x) => x.n).join(', ')}), xem thử ${C.phut} phút`);
