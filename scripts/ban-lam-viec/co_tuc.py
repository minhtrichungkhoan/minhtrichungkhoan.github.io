"""Tạo cotuc.json: sự kiện cổ tức công bố trong 20 ngày gần nhất (toàn thị trường), cho trang "Bàn làm việc đầu tư".

Chạy: python3 co_tuc.py <cotuc.json> <file1> [file2 ...]
Mỗi file là kết quả lưu ra đĩa của mcp__Ssi_MCP__marketdata_list_corporate_actions
(exchange=HOSE/HNX/UPCOM, eventCode=DIV hoặc ISS, range=3m, dateType=Publicdate, pageSize=100, đủ các trang).
Với ISS chỉ giữ dòng có chữ "cổ tức" hoặc "thưởng" trong tiêu đề.
"""
import sys, json, datetime
out, files = sys.argv[1], sys.argv[2:]
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).date()
tu = now - datetime.timedelta(days=20)
def d(s):
    try: return datetime.datetime.strptime(s, '%d/%m/%Y').date()
    except Exception: return None
ds, seen = [], set()
for f in files:
    try: rows = (json.load(open(f, encoding='utf-8')).get('data') or {}).get('corporate_actions') or []
    except Exception: continue
    for r in rows:
        cb = d(r.get('public_date') or '')
        if not cb or cb < tu: continue
        t = (r.get('event_title') or '').strip()
        code = (r.get('event_list_code') or '').upper()
        tien = 'tiền' in (r.get('event_name') or '').lower() or code == 'DIV'
        if not tien and not any(w in t.lower() for w in ('cổ tức', 'thưởng')): continue
        k = (r.get('symbol'), r.get('exright_date'), t)
        if k in seen: continue
        seen.add(k)
        g = d(r.get('exright_date') or '')
        ds.append({'ma': r.get('symbol'), 'san': r.get('exchange'), 'cb': cb.isoformat(), 'gdkhq': g.isoformat() if g else None,
                   'tt': (d(r.get('issue_date') or '') or '') and d(r.get('issue_date')).isoformat(), 'loai': 'tien' if tien else 'cp', 'gt': r.get('value'), 'tl': r.get('ratio'), 't': t})
ds.sort(key=lambda x: (x['gdkhq'] or x['cb']), reverse=True)
json.dump({'ngay': now.strftime('%d/%m/%Y'), 'tu': tu.strftime('%d/%m/%Y'), 'nguon': 'SSI', 'ds': ds}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('SO_SU_KIEN', len(ds))
