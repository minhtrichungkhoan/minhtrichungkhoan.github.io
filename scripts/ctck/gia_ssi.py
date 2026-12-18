"""Ghi ctck/gia.json: giá đóng cửa từ SSI MCP cho các mã có báo cáo CTCK (dùng tính khoảng cách tới giá mục tiêu).

Chạy:  python3 scripts/ctck/gia_ssi.py <file_ssi_1.json> [<file_ssi_2.json> ...]
Mỗi file là kết quả lưu ra đĩa của công cụ SSI mcp__Ssi_MCP__marketdata_list_daily_stock_infor
(exchange=HOSE/HNX/UPCOM, range=1d, pageSize=200, đủ các trang). Lấy phiên mới nhất có trong dữ liệu.
"""
import os, sys, json

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'ctck')


def main():
    idx = json.load(open(os.path.join(OUT, 'index.json'), encoding='utf-8'))['ma']
    rows = []
    for f in sys.argv[1:]:
        j = json.load(open(f, encoding='utf-8'))
        rows += ((j.get('data') or {}).get('stocks') or [])
    def iso(d): dd, mm, yy = d.split('/'); return '%s-%s-%s' % (yy, mm, dd)
    best = {}
    for r in rows:
        s, d, c = r.get('symbol'), r.get('trading_date'), r.get('close')
        if s not in idx or not d or not c: continue
        try: c = float(c)
        except ValueError: continue
        if c <= 0: continue
        d = iso(d)
        if s not in best or d > best[s][0]: best[s] = (d, c)
    if not best: raise SystemExit('LOI: không có giá nào khớp mã trong ctck/index.json')
    ngay = max(d for d, _ in best.values())
    gia = {s: int(c) for s, (d, c) in sorted(best.items()) if d == ngay}
    json.dump({'ngay': ngay, 'nguon': 'SSI', 'gia': gia}, open(os.path.join(OUT, 'gia.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    thieu = sorted(set(idx) - set(gia))
    print('NGAY', ngay, 'SO_MA_CO_GIA', len(gia), 'THIEU', len(thieu), ' '.join(thieu[:40]))


if __name__ == '__main__':
    main()
