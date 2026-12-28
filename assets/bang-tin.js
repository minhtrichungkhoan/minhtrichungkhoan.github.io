/* Đọc tin và góc nhìn Minh Trí tự nhập trong Google Trang tính "Đăng tin web Minh Trí Chứng Khoán",
   ghép thêm vào tin-noi-bat.txt và nhan-dinh.txt (hai tệp này vẫn dùng như cũ).
   Google không trả lời thì dùng bản dự phòng data/bang-tinh.json (tạo mỗi lần đăng web bằng scripts/pages/bang_tinh.mjs).
   Tên hai trang tính và thứ tự cột phải giữ nguyên. */
(function (W) {
  'use strict';
  var ID = '1PAJ3PX20u3IfKRak8UNCNVykzzE0jqTGuAluhTbWWvg';
  var url = function (n) { return 'https://docs.google.com/spreadsheets/d/' + ID + '/gviz/tq?tqx=out:csv&headers=1&sheet=' + encodeURIComponent(n); };

  function csv(t) {
    var R = [], r = [], o = '', q = false;
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { o += '"'; i++; } else q = false; } else o += c; }
      else if (c === '"') q = true;
      else if (c === ',') { r.push(o); o = ''; }
      else if (c === '\n') { r.push(o); R.push(r); r = []; o = ''; }
      else if (c !== '\r') o += c;
    }
    if (o || r.length) { r.push(o); R.push(r); }
    return R;
  }
  var nay = function () { return new Date(Date.now() + 7 * 3600e3); };
  var so = function (d) { var m = String(d || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? +m[3] * 1e4 + +m[2] * 100 + +m[1] : 0; };
  var homNay = function () { var n = nay(); return n.getUTCFullYear() * 1e4 + (n.getUTCMonth() + 1) * 100 + n.getUTCDate(); };
  // 28/12/2026, 28-12-26, 28.12 đều hiểu được; trả về dd/mm/yyyy, sai thì rỗng
  function ngay(s) {
    var m = String(s || '').trim().match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}|\d{2}))?$/); if (!m) return '';
    var y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : nay().getUTCFullYear(), x = new Date(Date.UTC(y, m[2] - 1, +m[1]));
    if (x.getUTCDate() !== +m[1] || x.getUTCMonth() !== m[2] - 1) return '';
    return ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + y;
  }
  var gon = function (s) { return String(s || '').replace(/\s+/g, ' ').trim(); };
  var doan = function (s) { return String(s || '').split(/\r?\n/).map(function (l) { return l.trim().replace(/^#+\s*/, ''); }).filter(function (l) { return l && !/^-{3,}$/.test(l); }).join('\n'); };
  // k: số cột đứng trước các ý; e: cột mã
  function dong(t, cot, k, e) {
    var R = csv(t), H = (R.shift() || []).map(gon);
    if (H[0] !== 'Ngày' || H[e] !== cot) throw new Error('Bảng tính sai tiêu đề cột');
    return R.map(function (r) {
      return { d: ngay(r[0]), t: gon(r[1]), nd: k === 3 ? doan(r[2]) : '', li: r.slice(k, e).map(gon).filter(Boolean), ma: gon(r[e]).toUpperCase() };
    }).filter(function (x) { return x.d && (x.t || x.nd || x.li.length); });
  }
  function google(ms) {
    var C = W.AbortController ? new AbortController() : null, h = C && setTimeout(function () { C.abort(); }, ms);
    var lay = function (n) { return fetch(url(n), { credentials: 'omit', cache: 'no-store', signal: C ? C.signal : undefined }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }); };
    return Promise.all([lay('Tin nổi bật'), lay('Góc nhìn')]).then(function (a) {
      clearTimeout(h); return { tin: dong(a[0], 'Mã cổ phiếu', 3, 6), goc: dong(a[1], 'Mã chú ý', 2, 6) };
    });
  }
  var P, luc = 0;
  function doc() {
    if (Date.now() - luc > 45000) { P = null; luc = Date.now(); } // trang mở lâu thì đọc lại bảng
    return P || (P = google(3500).catch(function () { return fetch('/data/bang-tinh.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }); })
      .then(function (j) { return { tin: j.tin || [], goc: j.goc || [] }; }).catch(function () { return { tin: [], goc: [] }; }));
  }
  var chu = function (x, nhan) { return 'Ngày: ' + x.d + '\nTiêu đề: ' + x.t + (x.nd ? '\nNội dung: ' + x.nd : '') + x.li.map(function (l) { return '\n- ' + l; }).join('') + (x.ma ? '\n' + nhan + ': ' + x.ma : ''); };
  var goc = function (j) { var h = homNay(); return j.goc.filter(function (x) { return so(x.d) <= h; }).sort(function (a, b) { return so(b.d) - so(a.d); }); };
  W.BANG = {
    google: google,
    // tin tự nhập đứng trước tin cùng ngày trong tệp
    tin: function (t) { return doc().then(function (j) { var h = homNay(); return j.tin.filter(function (x) { return so(x.d) <= h; }).map(function (x) { return chu(x, 'Mã'); }).concat(t).join('\n---\n'); }); },
    // lấy góc nhìn mới hơn giữa bảng tính và tệp
    goc: function (t) {
      return doc().then(function (j) {
        var x = goc(j)[0]; if (!x) return t;
        var s = String(t).replace(/^\s*#.*$/gm, ''), m = s.match(/^\s*Ngày\s*:\s*(.+)$/mi), co = /^\s*Tiêu đề\s*:[ \t]*\S/mi.test(s) || /^\s*[-•*+]\s*\S/m.test(s);
        return co && m && so(m[1]) > so(x.d) ? t : chu(x, 'Mã chú ý');
      });
    },
    // ghép các góc nhìn cũ trong bảng vào danh sách đã lưu
    cu: function (k) {
      return doc().then(function (j) {
        var g = goc(j).map(function (x) { return { d: x.d, t: x.t, li: x.li, codes: x.ma.split(/[^A-Z0-9]+/).filter(function (c) { return c.length === 3; }) }; });
        var it = g.concat((k && k.items || []).filter(function (x) { return !g.some(function (y) { return y.d === x.d; }); }));
        return { items: it.sort(function (a, b) { return so(b.d) - so(a.d); }) };
      });
    }
  };
})(globalThis);
