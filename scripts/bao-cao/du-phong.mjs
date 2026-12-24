// NGUỒN DỰ PHÒNG 2: lấy số phiên hôm nay qua lượt "So lieu phien du phong" của GitHub (xem phien-vps.mjs). Khoảng 1 phút.
// Dùng: node scripts/bao-cao/du-phong.mjs <YYYY-MM-DD hôm nay> <thư mục ra>   → data.json, nen.json; in bản tóm tắt.
// Mã thoát: 0 xong, 3 chưa có số phiên, 4 số chưa chốt (chờ rồi chạy lại), 5 không gọi được GitHub.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
const [D, OUT] = process.argv.slice(2), R = 'minhtrichungkhoan/minhtrichungkhoan.github.io', W = 'phien-du-phong.yml';
if (!/^\d{4}-\d\d-\d\d$/.test(D || '') || !OUT) { console.error('Dùng: node du-phong.mjs YYYY-MM-DD thu_muc_ra'); process.exit(2); }
const gh = (...a) => execFileSync('gh', [...a, '-R', R], { encoding: 'utf8', maxBuffer: 64e6 }), cho = (s) => new Promise((r) => setTimeout(r, s * 1000));
let log = '';
try {
  const moi = () => JSON.parse(gh('run', 'list', '-w', W, '-L', '1', '--json', 'databaseId,status,conclusion'))[0], truoc = moi()?.databaseId;
  gh('workflow', 'run', W, '--ref', 'main');
  let x; for (let i = 0; i < 60; i++) { await cho(5); x = moi(); if (x && x.databaseId !== truoc && x.status === 'completed') break; }
  if (!x || x.databaseId === truoc || x.conclusion !== 'success') throw new Error('lượt chạy không xong: ' + JSON.stringify(x));
  log = gh('run', 'view', String(x.databaseId), '--log');
} catch (e) { console.error('DUNG: không gọi được GitHub:', String(e.stderr || e.message).slice(0, 300)); process.exit(5); }
const b = log.match(/PHIEN_B64 ([A-Za-z0-9+/=]+)/)?.[1];
if (!b) { console.error('DUNG:', log.match(/phien\.json: bỏ qua[^\n]*/)?.[0] || 'không thấy số liệu'); process.exit(3); }
const d = JSON.parse(zlib.gunzipSync(Buffer.from(b, 'base64')));
if (d.D !== D) { console.error(`DUNG: số của ngày ${d.D}, không phải ${D}`); process.exit(3); }
fs.mkdirSync(OUT, { recursive: true }); const { nen, ...con } = d;
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(con)); fs.writeFileSync(path.join(OUT, 'nen.json'), JSON.stringify(nen));
console.log(JSON.stringify(d.tom_tat)); if (d.tom_tat.chua_chot.length) process.exitCode = 4;
