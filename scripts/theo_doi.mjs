// Tạo data/theo-doi.json (đã MÃ HOÁ, cần mã truy cập mới đọc được) cho tab "Danh mục theo dõi" (trang Tra cứu). Chạy khi đăng trang, sau khi có số liệu trong data/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { lap } from './theo_doi_loc.mjs';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const j = await lap(async (f) => { try { return JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch { return null; } });
if (j.xet < 30) { console.log('Quá ít số liệu, giữ bản cũ:', j.xet); process.exit(0); }
// không có khoá công khai thì dừng, tuyệt đối không ghi bản đọc được
const K = JSON.parse(fs.readFileSync(path.join(R, '..', 'assets', 'khoa.json'), 'utf8')).cong; if (!K) throw new Error('thiếu khoá công khai trong assets/khoa.json');
const aes = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', aes, iv), d = Buffer.concat([c.update(JSON.stringify(j), 'utf8'), c.final(), c.getAuthTag()]);
const k = crypto.publicEncrypt({ key: crypto.createPublicKey({ key: Buffer.from(K, 'base64'), type: 'spki', format: 'der' }), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, aes);
fs.writeFileSync(path.join(R, 'theo-doi.json'), JSON.stringify({ k: k.toString('base64'), iv: iv.toString('base64'), d: d.toString('base64') }));
console.log(`danh mục theo dõi phiên ${j.phien}: xét ${j.xet} mã, thiếu số liệu ${j.thieu.length}, đã mã hoá`);
