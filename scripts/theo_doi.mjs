// Tạo data/theo-doi.json cho tab "Danh mục theo dõi" (trang Tra cứu). Chạy khi đăng trang, sau khi có số liệu trong data/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lap } from './theo_doi_loc.mjs';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const j = await lap(async (f) => { try { return JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch { return null; } });
if (j.xet < 30) { console.log('Quá ít số liệu, giữ bản cũ:', j.xet); process.exit(0); }
fs.writeFileSync(path.join(R, 'theo-doi.json'), JSON.stringify(j)); console.log(`danh mục theo dõi phiên ${j.phien}: xét ${j.xet} mã, đạt ${j.ma.length}, thiếu số liệu ${j.thieu.length}`);
