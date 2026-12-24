# Mẫu bản tin cuối phiên (bao-cao)

Bộ mẫu chuyển từ thư mục bao-cao cũ ngày 18/12/2026, dùng cho tác vụ "[4] 15:05 Bản tin cuối phiên + TikTok".

- `lay-so-lieu.mjs`: CÁCH CHÍNH từ 22/12/2026, chạy trên đám mây, không cần máy tính. `NODE_USE_ENV_PROXY=1 NODE_NO_WARNINGS=1 node lay-so-lieu.mjs YYYY-MM-DD <thư mục>` → data.json (cho charts.py, kèm "sectors", "chart", "tom_tat") và nen.json (giá 260 phiên các mã có mẫu nến). Mã thoát: 0 xong, 3 chưa có phiên, 4 số chưa chốt (chờ rồi chạy lại). Rổ VN100 lấy từ danh sách trong scripts/mau-nen/quet-trinh-duyet.js.
- Thứ tự nguồn (từ 24/12/2026): (1) `lay-so-lieu.mjs`; (2) `du-phong.mjs <ngày> <thư mục>` → GitHub chạy `phien-vps.mjs`, cùng khoá data.json, thiếu: thoả thuận, P/E, thanh khoản phiên trước, KL so TB20, cao/thấp HNX, UPCoM (để null, bản tin bỏ các ý đó); (3) SSI rút gọn: `ssi_so_lieu.py`, chỉ chỉ số + 40 mã vốn hoá lớn (`so-cp-hose.json`).
- `vnd-fetch.js` (dự phòng): chạy trong trình duyệt trên trang VNDirect, thay `__DATE__` bằng ngày giao dịch → JSON chỉ số, thanh khoản, khối ngoại, P/E.
- `charts.py data.json <thư mục>`: vẽ liq.svg, fr.svg, sec.svg (data.json = kết quả vnd-fetch.js + khoá "sectors").
- `cuoi-phien-2026-12-17.html`: mẫu ảnh "Tổng hợp diễn biến thị trường" gần nhất (ảnh biểu đồ ở `ch-2026-12-17/`). Chép thành `<ngày>-cuoi-phien.html`, thay số liệu, trỏ ảnh tới thư mục biểu đồ mới, rồi `node shot.js <html tuyệt đối> <png>`.
- `zalo.py du-lieu.json out.png`: ảnh Zalo 1 trang; ví dụ JSON ở `vi-du/zalo-cuoi-phien-2026-12-17.json`.
- `truoc-gio/`: mẫu ảnh Zalo trước giờ giao dịch; `phien-sang*.html`: mẫu phiên sáng.
- `vi-du/`: JSON mẫu nến cho scripts/tiktok/mau-nen.py và bản .md cuối phiên 17/12.
- HNX: cổ phiếu niêm yết chuyển sang HOSE (phiên cuối trên HNX 23/12/2026, phiên đầu trên HOSE 28/12/2026). Từ 24/12/2026 lay-so-lieu.mjs không bắt buộc có số HNX; thiếu thì ghi trong canh_bao và bỏ dòng HNX-Index khỏi ảnh, bản tin.
- Ảnh TikTok (điểm tin, bộ 3 trang, mẫu nến): lưu vào thư mục làm việc rồi gửi người dùng và chèn nhật ký; KHÔNG `git add` ảnh vào repo (thư mục /tiktok/ đã bị .gitignore bỏ qua). Trong repo chỉ commit ban-tin/<ngày>.json, ban-tin/<ngày>.png, ban-tin/danh-sach.txt và scripts/tiktok/du-lieu/<ngày>.json.
