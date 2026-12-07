// Chạy riêng phần khối ngoại (lượt 15h05 sau phiên, hoặc chạy tay): node scripts/khoi_ngoai_run.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vn } from 'vnstock-js';
import { khoiNgoai } from './khoi_ngoai.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
fs.mkdirSync(root, { recursive: true });
const errors = {}, debug = {};
const updated = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
await khoiNgoai(vn, root, errors, debug, updated);
console.log(JSON.stringify(debug.khoiNgoai), JSON.stringify(errors));
