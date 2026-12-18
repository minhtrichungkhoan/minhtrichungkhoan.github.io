"""Tạo fin.json cho trang "Bàn làm việc đầu tư" (mục Tra mã: Tình hình kinh doanh, Hiệu suất hoạt động, Sức khỏe tài chính).

Chạy: python3 tai_chinh.py <danh_sach.tsv> <fin.json>
danh_sach.tsv: mỗi dòng "MÃ<TAB>đường dẫn file" – file là kết quả lưu ra đĩa của
mcp__Ssi_MCP__marketdata_list_finance_indicator (symbol=MÃ, orderBy=YearReport, order=DESC, pageSize=20).
Nếu fin.json đã có, mã mới ghi đè mã cũ, mã khác giữ nguyên.
"""
import sys, json, os, datetime
lst, out = sys.argv[1], sys.argv[2]
F = ['revenue', 'profit', 'roe', 'roa', 'roic', 'gross_profit_margin', 'net_profit_margin', 'debt_to_equity', 'debt_to_asset', 'current_ratio', 'quick_ratio', 'eps', 'bv', 'pe', 'pb', 'asset']
def num(v):
    try: x = float(v)
    except (TypeError, ValueError): return None
    return x
old = json.load(open(out, encoding='utf-8')) if os.path.exists(out) else {'ma': {}}
ok = bad = 0
for line in open(lst, encoding='utf-8'):
    if not line.strip(): continue
    tk, path = line.rstrip('\n').split('\t')
    try: rows = json.load(open(path, encoding='utf-8'))['data']['indicators']
    except Exception: bad += 1; continue
    q, y = [], []
    for r in rows:
        yr, ln = r.get('year_report'), r.get('length_report')
        vals = []
        for k in F:
            v = num(r.get(k))
            if k in ('revenue', 'profit', 'asset') and v is not None: v = round(v / 1e9, 1)
            elif v is not None: v = round(v, 4)
            vals.append(v)
        if vals[0] is None and vals[1] is None: continue
        if ln in (1, 2, 3, 4): q.append([yr, ln] + vals)
        elif ln == 5: y.append([yr] + vals[:2])
    q.sort(key=lambda r: (r[0], r[1]), reverse=True); y.sort(reverse=True)
    if not q and not y: bad += 1; continue
    old['ma'][tk] = {'q': q[:8], 'y': y[:3]}; ok += 1
old['ngay'] = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).strftime('%d/%m/%Y')
old['nguon'] = 'SSI'
old['cot'] = ['nam', 'quy'] + F
json.dump(old, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('OK', ok, 'LOI', bad, 'TONG', len(old['ma']))
