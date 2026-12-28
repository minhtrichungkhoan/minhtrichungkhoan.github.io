// Làm mới "moi_nhat" (ngày đăng video mới nhất, giờ VN) của từng danh sách phát trong kien-thuc/kenh.json.
// Cách làm: video mới nhất của danh sách = video đứng đầu trong "tất cả video tải lên" của kênh mà danh sách có chứa.
// Ngày suy từ chữ "3 days ago" (trang từng video hay chặn máy của GitHub) nên có thể lệch 1 ngày; web chỉ hiện tháng.
// Lấy không được thì giữ ngày cũ; ngày chỉ tăng, không bao giờ lùi.
import fs from 'node:fs';
const F = 'kien-thuc/kenh.json', k = JSON.parse(fs.readFileSync(F, 'utf8'));
const lay = async u => {
  const r = await fetch('https://www.youtube.com' + u, { headers: { 'accept-language': 'en', cookie: 'SOCS=CAI', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
};
const ma = u => (String(u || '').match(/[?&]list=([\w-]+)/) || [])[1];
const doc = id => lay('/playlist?list=' + id + '&hl=en');
const video = h => [...new Set([...h.matchAll(/"videoId":"([\w-]{11})"/g)].map(m => m[1]))];
const trang = await doc(ma(k.video_moi_nhat)), tai = video(trang), ngay = {};
const GIO = { second: 0, minute: 0, hour: 1, day: 24, week: 168, month: 730, year: 8760 };
for (const x of trang.split('"lockupViewModel":{').slice(1)) {
  const v = (x.match(/"contentId":"([\w-]{11})"/) || [])[1], t = x.match(/"(?:Streamed )?(\d+) (second|minute|hour|day|week|month|year)s? ago"/);
  // tuần, tháng, năm: YouTube làm tròn xuống nên lấy điểm giữa
  if (v && t) ngay[v] = new Date(Date.now() - (+t[1] + (/week|month|year/.test(t[2]) ? 0.5 : 0)) * GIO[t[2]] * 36e5 + 7 * 36e5).toISOString().slice(0, 10);
}
console.log('video tai len:', tai.length, '| co ngay:', Object.keys(ngay).length);
let doi = 0;
for (const p of k.danh_sach_phat) {
  try {
    const co = new Set(video(await doc(ma(p.url)))), v = tai.find(x => co.has(x));
    if (!v) { console.log(p.ten, '- khong co video gan day'); continue; }
    const d = ngay[v];
    if (!d) { console.log(p.ten, '- khong doc duoc ngay'); continue; }
    console.log(p.ten, d);
    if (d > (p.moi_nhat || '')) { p.moi_nhat = d; doi++; }
  } catch (e) { console.log(p.ten, 'loi', e.message); }
}
if (doi) fs.writeFileSync(F, JSON.stringify(k, null, 1));
console.log('da doi:', doi);
