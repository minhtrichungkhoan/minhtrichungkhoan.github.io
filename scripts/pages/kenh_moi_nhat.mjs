// Làm mới "moi_nhat" (ngày đăng video mới nhất, giờ VN) của từng danh sách phát trong kien-thuc/kenh.json.
// Cách làm: video mới nhất của danh sách = video đứng đầu trong "tất cả video tải lên" của kênh mà danh sách có chứa.
// Lấy không được thì giữ ngày cũ; ngày chỉ tăng, không bao giờ lùi.
import fs from 'node:fs';
const F = 'kien-thuc/kenh.json', k = JSON.parse(fs.readFileSync(F, 'utf8'));
const lay = async u => {
  const r = await fetch('https://www.youtube.com' + u, { headers: { 'accept-language': 'en', cookie: 'SOCS=CAI', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
};
const ma = u => (String(u || '').match(/[?&]list=([\w-]+)/) || [])[1];
const video = async id => [...new Set([...(await lay('/playlist?list=' + id + '&hl=en')).matchAll(/"videoId":"([\w-]{11})"/g)].map(m => m[1]))];
const tai = await video(ma(k.video_moi_nhat)), nho = {};
console.log('video tai len:', tai.length);
let doi = 0;
for (const p of k.danh_sach_phat) {
  try {
    const co = new Set(await video(ma(p.url))), v = tai.find(x => co.has(x));
    if (!v) { console.log(p.ten, '- khong co video gan day'); continue; }
    nho[v] ??= ((await lay('/watch?v=' + v + '&hl=en')).match(/"publishDate":"([^"]+)"/) || [])[1] || '';
    if (!nho[v]) { console.log(p.ten, '- khong doc duoc ngay'); continue; }
    const d = new Date(Date.parse(nho[v]) + 7 * 36e5).toISOString().slice(0, 10);
    console.log(p.ten, d);
    if (d > (p.moi_nhat || '')) { p.moi_nhat = d; doi++; }
  } catch (e) { console.log(p.ten, 'loi', e.message); }
}
if (doi) fs.writeFileSync(F, JSON.stringify(k, null, 1));
console.log('da doi:', doi);
