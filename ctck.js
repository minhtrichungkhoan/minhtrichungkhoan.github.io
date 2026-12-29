/* Khuyến nghị các CTCK cho trang Tra cứu cổ phiếu.
   Đọc /ctck/index.json và /ctck/ma/<MÃ>.json (tạo bằng scripts/ctck/tu_ban_lam_viec.py từ gói dữ liệu của Bàn làm việc đầu tư),
   /ctck/gia.json (giá đóng cửa DNSE, scripts/live_dnse.mjs).
   Tự cập nhật khi người xem đổi mã (theo dõi #askCode). */
(function () {
  'use strict';
  var D = document, box = D.getElementById('ctck');
  if (!box || (window.PG && window.PG !== 'tra-cuu')) return;
  var IDX = null, CODE = '', DATA = null, TAB = 'bc', OPEN = {}, ALL = false, N0 = 3;

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var nf = function (x, d) { return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); };
  var pc = function (x) { return x == null || !isFinite(x) ? '–' : (x > 0 ? '+' : '') + nf(x * 100, 1) + '%'; };
  var cl = function (x) { return x == null ? '' : x > 0 ? 'up' : x < 0 ? 'dn' : ''; };
  var dmy = function (s) { return s && s.length >= 10 ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : (s || ''); };
  // giá đóng cửa gần nhất: ưu tiên /ctck/gia.json (DNSE, cập nhật mỗi lượt chạy GitHub); thiếu thì lấy ô giá của bảng tra cứu (#qinfo)
  var GIA = null, PSRC = '';
  var price = function () {
    PSRC = '';
    if (GIA && GIA.gia && GIA.gia[CODE]) { PSRC = 'Giá đóng cửa ' + dmy(GIA.ngay); return GIA.gia[CODE]; }
    var q = D.getElementById('qinfo'), s = q && q.querySelector('.sym'), p = q && q.querySelector('.px'); if (!s || !p || s.textContent.trim().indexOf(CODE) !== 0) return null; var t = p.firstChild && p.firstChild.nodeType === 3 ? p.firstChild.nodeValue : ''; var v = parseFloat(t.replace(/\./g, '').replace(',', '.')); if (isFinite(v) && v > 0) { PSRC = 'Giá hiện tại'; return v; } return null; };

  var css = D.createElement('style');
  css.textContent = [
    '#ctck{margin-top:var(--s-24);border-radius:var(--r-24);padding:var(--s-24) var(--s-24);position:relative}',
    '.ck-h{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--s-16);flex-wrap:wrap;margin-bottom:var(--s-16)}',
    '.ck-h h3{font-size:var(--fs-18);font-weight:700}.ck-h h3 span{color:var(--gold2)}.ck-h p{color:var(--muted);font-size:var(--fs-14);margin-top:3px}',
    '.ck-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:var(--s-12);margin-bottom:var(--s-16)}',
    '.ck-sum div{padding:var(--s-12) var(--s-16);border-radius:var(--r-16);background:rgba(34,211,238,.07);border:1px solid rgba(34,211,238,.25)}',
    '.ck-sum small{display:block;color:var(--muted);font-size:var(--fs-12);margin-bottom:4px}.ck-sum b{font-size:var(--fs-20);font-weight:800;color:#B45309;font-variant-numeric:tabular-nums}.ck-sum b i{font-style:normal;font-size:var(--fs-14);margin-left:6px}',
    '.ck-tabs{display:flex;flex-wrap:wrap;gap:var(--s-8);margin-bottom:var(--s-12)}.ck-tabs button{background:rgba(15,23,42,0.04);border:1px solid var(--line);color:#334155;border-radius:var(--r-8);padding:6px var(--s-12);font:inherit;font-size:var(--fs-14);font-weight:600;cursor:pointer;min-height:34px}',
    '.ck-tabs button.on{background:var(--accbg);border-color:var(--gold);color:#0B1220}',
    '.ck-it{border-top:1px solid var(--line);padding:var(--s-12) 4px}',
    '.ck-m{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s-8) var(--s-12);margin-bottom:6px;font-size:var(--fs-14)}',
    '.ck-m time{color:var(--muted);font-variant-numeric:tabular-nums}.ck-m em{font-style:normal;font-weight:800;padding:2px 9px;border-radius:var(--r-tron);background:rgba(167,139,250,.16);border:1px solid rgba(167,139,250,.45);color:#6D28D9;font-size:var(--fs-12)}',
    '.ck-m strong{font-weight:700;color:#0F172A}.ck-m b{color:#B45309;font-variant-numeric:tabular-nums}',
    '.ck-t{white-space:pre-line;color:#334155;font-size:var(--fs-14);line-height:1.6;overflow:hidden}.ck-t.cut{max-height:6.4em;-webkit-mask-image:linear-gradient(#000 55%,transparent);mask-image:linear-gradient(#000 55%,transparent)}',
    '.ck-more{background:none;border:0;color:var(--gold);font:inherit;font-size:var(--fs-14);font-weight:700;cursor:pointer;padding:4px 0}',
    '.ck-all{display:block;width:100%;margin-top:6px;padding:11px;border-radius:var(--r-12);border:1px solid var(--line);background:#F1F5FB;color:#0E7490;font:inherit;font-size:var(--fs-14);font-weight:700;cursor:pointer}#ctck{scroll-margin-top:76px}',
    '.ck-tw{overflow-x:auto}.ck-tb{width:100%;border-collapse:collapse;font-size:var(--fs-14);min-width:640px}.ck-tb th{color:var(--muted);font-weight:600;text-align:left;padding:8px 8px;border-bottom:1px solid var(--line)}',
    '.ck-tb td{padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top}.ck-tb td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.ck-tb th.n{text-align:right}',
    '#ctck .up{color:var(--mt-tang)}#ctck .dn{color:var(--mt-giam)}',
    '.ck-f{color:var(--muted);font-size:var(--fs-12);line-height:1.55;margin-top:var(--s-16);border-top:1px solid var(--line);padding-top:10px}',
    '@media(max-width:600px){#ctck{padding:var(--s-16) var(--s-16)}.ck-sum b{font-size:var(--fs-18)}}'
  ].join('\n');
  D.head.appendChild(css);

  function summary(bc) {
    var g = bc.filter(function (r) { return r[2]; });
    if (!g.length) return '';
    // giá mục tiêu mới nhất của mỗi CTCK
    var by = {}; g.forEach(function (r) { if (!by[r[1]] || r[0] > by[r[1]][0]) by[r[1]] = r; });
    var L = Object.keys(by).map(function (k) { return by[k][2]; });
    var avg = L.reduce(function (s, x) { return s + x; }, 0) / L.length;
    var p = price(), mx = Math.max.apply(null, L), mn = Math.min.apply(null, L);
    var gap = function (x) { return p ? '<i class="' + cl(x / p - 1) + '">' + pc(x / p - 1) + '</i>' : ''; };
    return '<div class="ck-sum">' +
      '<div><small>Giá mục tiêu trung bình (' + L.length + ' CTCK)</small><b>' + nf(avg) + gap(avg) + '</b></div>' +
      (L.length > 1 ? '<div><small>Cao nhất – thấp nhất</small><b>' + nf(mx) + ' – ' + nf(mn) + '</b></div>' : '') +
      (p ? '<div><small>' + esc(PSRC) + '</small><b>' + nf(p) + '</b></div>' : '') +
      '</div>';
  }

  function item(key, meta, text) {
    if (!text) return '<div class="ck-it"><div class="ck-m">' + meta + '</div></div>';
    var long = text.length > 260 || (text.match(/\n/g) || []).length > 3, op = OPEN[key];
    return '<div class="ck-it"><div class="ck-m">' + meta + '</div><div class="ck-t' + (long && !op ? ' cut' : '') + '">' + esc(text) + '</div>' +
      (long ? '<button type="button" class="ck-more" data-k="' + esc(key) + '">' + (op ? 'Thu gọn ▴' : 'Xem thêm ▾') + '</button>' : '') + '</div>';
  }

  // một báo cáo đầy đủ chữ, dùng trong bảng nổi
  function dong(r) {
    var bc = TAB === 'bc', t = bc ? r[4] : r[3];
    return '<div class="ck-it"><div class="ck-m"><time>' + dmy(r[0]) + '</time><em>' + esc(r[1]) + '</em>' + (bc ? (r[2] ? '<strong>Giá mục tiêu <b>' + nf(r[2]) + '</b></strong>' : '') : '<strong>' + esc(r[2]) + '</strong>') + '</div><div class="ck-t">' + esc(t || '') + '</div></div>';
  }

  function render() {
    var d = DATA; if (!d) { box.hidden = true; return; }
    var tabs = [['bc', 'Báo cáo doanh nghiệp', d.bc.length], ['nganh', 'Báo cáo ngành, vĩ mô có nhắc ' + CODE, d.nganh.length], ['nb', 'Giao dịch nội bộ', d.nb.length]].filter(function (t) { return t[2]; });
    if (!tabs.length) { box.hidden = true; return; }
    if (!tabs.some(function (t) { return t[0] === TAB; })) TAB = tabs[0][0];
    var body = '', cut = function (L) { return ALL ? L : L.slice(0, N0); };
    if (TAB === 'bc') body = cut(d.bc).map(function (r, i) {
      var up = r[3] != null ? ' · <span class="' + cl(r[3]) + '">' + pc(r[3]) + '</span> <small style="color:var(--muted)">so với giá lúc ra báo cáo</small>' : '';
      return item('bc' + i, '<time>' + dmy(r[0]) + '</time><em>' + esc(r[1]) + '</em>' + (r[2] ? '<strong>Giá mục tiêu <b>' + nf(r[2]) + '</b></strong>' + up : ''), r[4]);
    }).join('');
    if (TAB === 'nganh') body = cut(d.nganh).map(function (r, i) {
      return item('ng' + i, '<time>' + dmy(r[0]) + '</time><em>' + esc(r[1]) + '</em><strong>' + esc(r[2]) + '</strong>', r[3]);
    }).join('');
    if (TAB === 'nb') body = '<div class="ck-tw"><table class="ck-tb"><thead><tr><th>Người đăng ký</th><th class="n">Đăng ký mua</th><th class="n">Đăng ký bán</th><th>Thời gian</th><th class="n">Đã thực hiện</th><th>Ghi chú</th></tr></thead><tbody>' +
      d.nb.map(function (r) {
        return '<tr><td>' + esc(r[0]) + '</td><td class="n up">' + (r[1] ? nf(r[1]) : '') + '</td><td class="n dn">' + (r[2] ? nf(r[2]) : '') + '</td><td>' + esc(r[3]) + '</td><td class="n">' + (r[4] ? nf(r[4]) : '') + '</td><td>' + esc(r[5]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var len = TAB === 'nb' ? 0 : d[TAB].length;
    if (len > N0) body += '<button type="button" class="ck-all">' + (ALL ? 'Thu gọn ▴' : 'Xem thêm ' + (len - N0) + ' báo cáo ▾') + '</button>';
    var ky = (IDX.ky || []).join(', ');
    box.innerHTML = '<div class="ck-h"><div><h3>Khuyến nghị từ các công ty chứng khoán <span>' + CODE + '</span></h3><p>' +
      [d.bc.length ? d.bc.length + ' báo cáo doanh nghiệp' : '', d.nganh.length ? d.nganh.length + ' báo cáo ngành, vĩ mô' : '', d.nb.length ? d.nb.length + ' giao dịch nội bộ' : ''].filter(Boolean).join(' · ') + (ky ? ' · ' + esc(ky) : '') + '</p></div></div>' +
      (TAB === 'bc' ? summary(d.bc) : '') +
      (tabs.length > 1 ? '<div class="ck-tabs">' + tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '" class="' + (t[0] === TAB ? 'on' : '') + '">' + esc(t[1]) + ' (' + t[2] + ')</button>'; }).join('') + '</div>' : '') +
      body +
      '<p class="ck-f">Giá mục tiêu trung bình lấy báo cáo mới nhất của mỗi CTCK; tỷ lệ cạnh giá là khoảng cách so với giá đóng cửa gần nhất. Đây là quan điểm của các CTCK, chỉ để tham khảo, không phải khuyến nghị mua/bán của Minh Trí.' +
      (d.nb.length ? ' Giao dịch nội bộ: chỉ ghi giao dịch từ 500.000 cổ phiếu.' : '') +
      '<br>Nguồn: tổng hợp báo cáo phân tích của các công ty chứng khoán' + (ky ? ' (' + esc(ky) + ')' : '') + ', cập nhật ' + dmy(IDX.cap_nhat) + (GIA && GIA.ngay ? '; giá đóng cửa ngày ' + dmy(GIA.ngay) : '') + '.</p>';
    box.hidden = false;
  }

  box.addEventListener('click', function (e) {
    var t = e.target.closest('.ck-tabs button'); if (t) { TAB = t.dataset.t; ALL = false; render(); return; }
    if (window.BANG_NOI && e.target.closest('.ck-all')) { window.BANG_NOI((TAB === 'bc' ? 'Báo cáo doanh nghiệp ' : 'Báo cáo ngành, vĩ mô có nhắc ') + CODE + ' (' + DATA[TAB].length + ')', DATA[TAB].map(function (r) { return dong(r); }).join('')); return; }
    if (e.target.closest('.ck-all')) { ALL = !ALL; render(); if (!ALL) box.scrollIntoView({ block: 'start' }); return; }
    var m = e.target.closest('.ck-more'); if (m && window.BANG_NOI) { var r = DATA[TAB][+m.dataset.k.slice(2)]; window.BANG_NOI(r[1] + ' · ' + dmy(r[0]) + ' · ' + CODE, dong(r)); return; } if (m) { OPEN[m.dataset.k] = !OPEN[m.dataset.k]; render(); }
  });

  function load(code) {
    if (!code || code === CODE) return;
    CODE = code; DATA = null; OPEN = {}; ALL = false; TAB = 'bc'; box.hidden = true;
    (IDX ? Promise.resolve(IDX) : Promise.all([fetch('/ctck/index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }), fetch('/ctck/gia.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })]).then(function (a) { GIA = a[1]; return (IDX = a[0]); }))
      .then(function (j) {
        if (!j || !j.ma || !j.ma[code]) return null;
        return fetch('/ctck/ma/' + code + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; });
      })
      .then(function (d) { if (code !== CODE) return; DATA = d; render(); })
      .catch(function () { box.hidden = true; });
  }

  var ask = D.getElementById('askCode'), qi = D.getElementById('qinfo');
  var cur = function () { return (window.curCode || (ask && ask.textContent) || '').trim().toUpperCase(); };
  if (ask) new MutationObserver(function () { load(cur()); }).observe(ask, { childList: true, characterData: true, subtree: true });
  // giá hiện tại có sau khi tải đồ thị: vẽ lại phần tóm tắt
  if (qi) new MutationObserver(function () { if (DATA && TAB === 'bc') render(); }).observe(qi, { childList: true });
  load(cur());
})();
