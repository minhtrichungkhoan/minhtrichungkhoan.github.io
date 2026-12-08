// Báo cáo ngành cho Bảng tin livestream (/ung-dung/livestream/), được MÃ HOÁ bằng mật khẩu của trang.
// Bản rõ KHÔNG lưu trong repo. Trên web chỉ có tệp đã mã hoá: ung-dung/livestream/bao-cao.enc.json
//
// Mã hoá:   LS_PASS='<mật khẩu>' node scripts/livestream/bao_cao.mjs ma-hoa  <tệp báo cáo .txt>
// Giải mã:  LS_PASS='<mật khẩu>' node scripts/livestream/bao_cao.mjs giai-ma [tệp .txt để ghi ra]
//
// Mẫu tệp .txt (mỗi mục cách nhau bằng dòng ---):
//   Ngành: Thép            (tên ngành như trên bảng tin, hoặc "Vĩ mô, thị trường")
//   Ngày: 08/12/2026
//   Tiêu đề: Một câu ngắn
//   Nội dung: Đoạn văn.
//   - ý gạch đầu dòng
//   ---
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = path.join(ROOT, 'ung-dung', 'livestream', 'bao-cao.enc.json');
// muối cố định: trình duyệt lưu khoá đã tạo để không phải nhập lại mật khẩu
export const SALT = 'minhtri-livestream-v1', ITER = 210000;
const { subtle } = globalThis.crypto;
const b64 = (u) => Buffer.from(u).toString('base64'), ub64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));
async function key(pass) {
  const base = await subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode(SALT), iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const nk = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').trim();
export function parse(t) {
  const items = [];
  for (const blk of t.split(/^\s*---\s*$/m)) {
    const it = { li: [] }; let last = null;
    for (const line of blk.split(/\r?\n/)) {
      if (/^\s*#/.test(line)) continue;
      const m = line.match(/^\s*([^:]{2,12}):\s*(.*)$/); const k = m ? nk(m[1]) : '';
      if (k === 'nganh') { it.n = m[2].trim(); last = null; } else if (k === 'ngay') { it.d = m[2].trim(); last = null; }
      else if (k === 'tieu de') { it.t = m[2].trim(); last = null; } else if (k === 'noi dung') { it.p = m[2].trim(); last = 'p'; }
      else { const x = line.trim(); if (!x) continue; if (/^[-•*+]\s*/.test(x)) it.li.push(x.replace(/^[-•*+]\s*/, '')); else if (last === 'p') it.p += '\n' + x; }
    }
    if (it.n && (it.t || it.p || it.li.length)) items.push(it);
  }
  return items;
}
const toTxt = (items) => items.map((x) => [`Ngành: ${x.n}`, x.d && `Ngày: ${x.d}`, x.t && `Tiêu đề: ${x.t}`, x.p && `Nội dung: ${x.p}`, ...x.li.map((l) => `- ${l}`)].filter(Boolean).join('\n')).join('\n---\n') + '\n';

const [cmd, file] = process.argv.slice(2);
const pass = process.env.LS_PASS;
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (!pass) { console.error('Thiếu mật khẩu: đặt biến LS_PASS'); process.exit(1); }
  const k = await key(pass);
  if (cmd === 'ma-hoa') {
    const items = file ? parse(fs.readFileSync(file, 'utf8')) : [];
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const plain = JSON.stringify({ updated: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), items });
    const ct = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(plain)));
    fs.writeFileSync(OUT, JSON.stringify({ v: 1, iv: b64(iv), ct: b64(ct) }));
    console.log('đã mã hoá', items.length, 'mục →', path.relative(ROOT, OUT));
  } else if (cmd === 'giai-ma') {
    const e = JSON.parse(fs.readFileSync(OUT, 'utf8'));
    const j = JSON.parse(new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv: ub64(e.iv) }, k, ub64(e.ct))));
    const txt = toTxt(j.items); if (file) { fs.writeFileSync(file, txt); console.log('đã ghi', j.items.length, 'mục →', file); } else process.stdout.write(txt);
  } else { console.error('Lệnh: ma-hoa <tệp.txt> | giai-ma [tệp.txt]'); process.exit(1); }
}
