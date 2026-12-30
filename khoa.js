/* Trang Tra cứu: giá, đồ thị, P/E, khuyến nghị CTCK, hồ sơ doanh nghiệp xem tự do.
   Phần sau của tab Tài chính (#tcB), Phương pháp (#ptPP): xem thử 5 phút (chỉ đếm khi đang xem các phần này), sau đó cần mã truy cập.
   Bộ lọc, Tín hiệu cuối phiên: khoá thật, dữ liệu đầy đủ nằm trong /data/khach.json đã mã hoá (scripts/khoa/khoa_du_lieu.mjs); chưa có mã thì chỉ xem được các mã mẫu.
   Cấu hình ở /assets/khoa.json (chỉ chứa bản băm của mã, KHÔNG chứa mã). Đổi mã: node scripts/khoa/doi_ma.mjs
   Lưu ý: phần xem thử 5 phút chỉ là lớp chặn ở trình duyệt, không dùng để bảo vệ thông tin riêng tư. */
(function () {
  'use strict';
  if (window.PG !== 'tra-cuu') return;
  var D = document, W = D.querySelector('#thi-truong .wrap'); if (!W) return;
  var mem = {}, ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return mem[k]; } }, set: function (k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) {} } };
  var dem = function (p, t) { if (window.gc) window.gc(p, t); };
  var hex = function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); };
  var b64 = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }, unhex = function (s) { return new Uint8Array(s.match(/../g).map(function (x) { return parseInt(x, 16); })); };
  var CFG = fetch('/assets/khoa.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  var bam = function (C, m, muoi) { var E = new TextEncoder(); return crypto.subtle.importKey('raw', E.encode(m.toUpperCase().replace(/[^A-Z0-9]/g, '')), 'PBKDF2', false, ['deriveBits']).then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: E.encode(muoi), iterations: C.iter }, k, 256); }).then(hex); };
  /* dùng chung cho khoa.js và theo-doi.js: thu(mã) kiểm mã rồi báo khoa:mo; giai(gói) mở dữ liệu đã mã hoá, trả null nếu chưa có mã */
  window.KHOA = {
    thu: function (m) { return CFG.then(function (C) { if (!C || !C.ma) return false; return bam(C, m, C.salt).then(function (h) { if (C.ma.indexOf(h) < 0) return false; return bam(C, m, C.salt + '|td').then(function (k) { ls.set('tc-ma', h); ls.set('tc-key', k); var g = C.khoa.filter(function (x) { return x.h === h; })[0]; dem('khoa/mo-nhom-' + (g.n || '0'), 'Mở khoá: nhóm ' + (g.n || '0')); D.dispatchEvent(new Event('khoa:mo')); return true; }); }); }); },
    giai: function (P) { return CFG.then(function (C) {
      var h = ls.get('tc-ma'), key = ls.get('tc-key'), g = C && C.khoa && C.khoa.filter(function (x) { return x.h === h; })[0]; if (!g || !key) return null; var S = crypto.subtle;
      return S.importKey('raw', unhex(key), 'AES-GCM', false, ['decrypt']).then(function (k) { return S.decrypt({ name: 'AES-GCM', iv: b64(g.iv) }, k, b64(g.d)); }).then(function (r) { return S.importKey('pkcs8', r, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']); }).then(function (r) { return S.decrypt({ name: 'RSA-OAEP' }, r, b64(P.k)); }).then(function (a) { return S.importKey('raw', a, 'AES-GCM', false, ['decrypt']); }).then(function (k) { return S.decrypt({ name: 'AES-GCM', iv: b64(P.iv) }, k, b64(P.d)); }).then(function (x) { return JSON.parse(new TextDecoder().decode(x)); }).catch(function () { return null; }); }); }
  };
  /* goi(): gói đầy đủ cho khách {ta, loc, nen}, null khi chưa có mã đúng, lỗi mạng thì báo lỗi. bang(khối, tên): khung nhập mã phía trên khối, tự gỡ khi mở khoá */
  var GOI = null, BANG = [];
  window.KHOA.goi = function () {
    return GOI || (GOI = CFG.then(function (C) {
      if (!C) throw 0; if (!ls.get('tc-key') || C.ma.indexOf(ls.get('tc-ma')) < 0) return null;
      return fetch('/data/khach.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(window.KHOA.giai);
    }).catch(function (e) { GOI = null; throw e; }));
  };
  window.KHOA.bang = function (khoi, ten, loi, mau) {
    if (!khoi || khoi.querySelector('.kh-m')) return;
    var b = D.createElement('div'); b.className = 'kh-m'; BANG.push(b);
    if (loi) b.innerHTML = '<p>Chưa tải được danh sách đầy đủ, đang hiện các mã mẫu. Bạn tải lại trang để thử lần nữa.</p>';
    else {
      b.innerHTML = '<div><b>Đang xem ' + mau.length + ' mã mẫu</b><p>' + mau.join(', ') + '. ' + ten + ' toàn thị trường dành cho khách hàng của Minh Trí, cần mã truy cập.</p></div><form><input aria-label="Mã truy cập" placeholder="Mã truy cập" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24"><button type="submit">Mở khoá</button></form><p class="er" role="alert"></p><p class="kh-l"><a href="https://zalo.me/0833703936" target="_blank" rel="noopener">Nhận mã qua Zalo</a><a href="/mo-tai-khoan/">Mở tài khoản FPTS</a></p>';
      b.querySelector('.kh-l a').onclick = function () { dem('khoa/zalo', 'Khoá tra cứu: xin mã qua Zalo'); };
      b.querySelector('form').onsubmit = function (e) { e.preventDefault(); var i = b.querySelector('input'), er = b.querySelector('.er'), n = b.querySelector('button'); if (!i.value.trim()) { er.textContent = 'Bạn chưa nhập mã.'; i.focus(); return; } n.disabled = true; er.textContent = '';
        window.KHOA.thu(i.value).then(function (ok) { n.disabled = false; if (!ok) { er.textContent = 'Mã chưa đúng. Bạn kiểm tra lại, hoặc nhắn Zalo để nhận mã mới.'; i.select(); } }); };
    }
    var h = khoi.querySelector('.sc-h'); if (h) h.after(b); else khoi.prepend(b);
  };
  D.addEventListener('khoa:mo', function () { GOI = null; BANG.forEach(function (b) { b.remove(); }); BANG = []; D.dispatchEvent(new Event('khoa:goi')); });
  CFG.then(function (C) {
    if (!C || !C.ma || !C.ma.length || !crypto.subtle || C.ma.indexOf(ls.get('tc-ma')) >= 0) return; // lỗi cấu hình thì để mở, không chặn nhầm khách
    var HAN = C.phut * 60, da = Math.min(HAN, +ls.get('tc-giay') || 0), khoa = false;
    var s = D.createElement('style');
    s.textContent = '.kh-c{display:inline-flex;align-items:center;gap:var(--s-12);flex-wrap:wrap;margin:0 0 var(--s-16);padding:7px var(--s-16);border:1px solid var(--line);border-radius:var(--r-tron);background:#fff;color:#334155;font-size:var(--fs-14)}.kh-c b{font-variant-numeric:tabular-nums}.kh-c button{font:inherit;font-weight:700;color:#0E7490;background:none;border:0;cursor:pointer;padding:4px 0;min-height:32px}' +
      '.kh-b{position:relative;z-index:5;max-width:560px;margin:0 auto var(--s-24);background:#fff;border:1px solid #C7D2E2;border-radius:var(--r-24);padding:var(--s-24);box-shadow:var(--bong-3)}.kh-b h2{font-size:var(--fs-24);line-height:1.3;margin:0 0 8px;color:#0F172A}.kh-b p{margin:0 0 var(--s-16);color:#475569;font-size:var(--fs-16);line-height:1.55}.kh-b form{display:flex;gap:var(--s-8);flex-wrap:wrap}.kh-b label{flex-basis:100%;font-size:var(--fs-14);font-weight:600;color:#0F172A}.kh-b input{flex:1 1 180px;min-height:48px;border:1px solid #94A3B8;border-radius:var(--r-12);padding:0 var(--s-16);font:inherit;font-size:var(--fs-18);letter-spacing:.06em;text-transform:uppercase;color:#0F172A;background:#fff}.kh-b button[type=submit]{min-height:48px;border:0;border-radius:var(--r-12);background:#0E7490;color:#fff;font:inherit;font-weight:700;padding:0 var(--s-24);cursor:pointer}.kh-b .er{color:#C81E1E;font-size:var(--fs-14);min-height:21px;margin:8px 0 6px}.kh-b .z{display:flex;gap:var(--s-12);flex-wrap:wrap}.kh-b .z a{flex:1 1 200px;display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:var(--r-12);font-weight:700;text-decoration:none;font-size:var(--fs-16)}.kh-b .z .za{background:#0068FF;color:#fff}.kh-b .z .mo{border:1px solid #0E7490;color:#0E7490}.kh-b input:focus-visible,.kh-b button:focus-visible,.kh-b a:focus-visible{outline:3px solid #0E7490;outline-offset:2px}' +
      '[data-kh]{filter:blur(7px);opacity:.55;max-height:420px;overflow:hidden;pointer-events:none;user-select:none}';
    D.head.appendChild(s);
    var chip = D.createElement('div'), hop = null; chip.className = 'kh-c';
    var PTS = [D.getElementById('tcB'), D.getElementById('ptPP')].filter(Boolean), P = {}; P['tra-cuu'] = W.querySelector('.subpane[data-tab="tra-cuu"]');
    // phần xem thử đang mở: khối Phân tích tài chính ở tab Tra cứu; tab khác thì null
    var phan = function () { return P['tra-cuu'] && !P['tra-cuu'].hidden && PTS.filter(function (x) { return x.offsetHeight > 0; })[0] || null; };
    var dangXem = function (x) { if (!x) return false; var r = x.getBoundingClientRect(); return r.top < innerHeight * .75 && r.bottom > 80; };
    var dat = function () { var x = phan(); [chip, hop].forEach(function (e) { if (!e) return; if (!x) { if (e.isConnected) e.remove(); } else if (e.nextElementSibling !== x && !(e === chip && hop && e.nextElementSibling === hop)) x.before(e); }); };
    var moHop = function () {
      if (hop) { hop.querySelector('input').focus(); return; }
      hop = D.createElement('div'); hop.className = 'kh-b';
      hop.innerHTML = '<h2></h2><p>Phân tích tài chính chi tiết, bộ lọc và tín hiệu cuối phiên dành cho khách hàng của Minh Trí. Giá, đồ thị, P/E và nhận định nhanh vẫn xem tự do. Nếu đã là khách hàng, bạn nhắn Zalo để nhận mã. Nếu chưa, bạn có thể mở tài khoản FPTS để được cấp mã.</p><form><label for="khMa">Mã truy cập</label><input id="khMa" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24"><button type="submit">Mở khoá</button></form><p class="er" role="alert"></p><div class="z"><a class="za" href="https://zalo.me/0833703936" target="_blank" rel="noopener">Nhận mã qua Zalo</a><a class="mo" href="/mo-tai-khoan/">Mở tài khoản FPTS</a></div>';
      dat(); hop.querySelector('.za').onclick = function () { dem('khoa/zalo', 'Khoá tra cứu: xin mã qua Zalo'); };
      hop.querySelector('form').onsubmit = function (e) { e.preventDefault(); var i = hop.querySelector('input'), er = hop.querySelector('.er'), b = hop.querySelector('button'); if (!i.value.trim()) { er.textContent = 'Bạn chưa nhập mã.'; i.focus(); return; } b.disabled = true; er.textContent = '';
        window.KHOA.thu(i.value).then(function (ok) { b.disabled = false; if (!ok) { er.textContent = 'Mã chưa đúng. Bạn kiểm tra lại, hoặc nhắn Zalo để nhận mã mới.'; i.select(); } }); };
      ve();
    };
    /* bảng nổi Thử định giá, Giá trị thanh lý (pttc.js?v=2): còn giờ hoặc đã có mã thì trả true; hết giờ thì hỏi mã, đúng mã thì chạy xong() */
    window.KHOA.xin = function (sau) {
      if (!khoa || !window.BANG_NOI) return true;
      window.BANG_NOI('Cần mã truy cập', '<div class="kh-b" style="box-shadow:none;border:0;padding:var(--s-12) 0 0;margin:0;max-width:none"><p>Mục này dành cho khách hàng của Minh Trí. Nhắn Zalo để nhận mã.</p><form><label for="khM2">Mã truy cập</label><input id="khM2" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24"><button type="submit">Mở khoá</button></form><p class="er" role="alert"></p><div class="z"><a class="za" href="https://zalo.me/0833703936" target="_blank" rel="noopener">Nhận mã qua Zalo</a><a class="mo" href="/mo-tai-khoan/">Mở tài khoản FPTS</a></div></div>');
      var f = D.querySelector('.bn form'), i = f.querySelector('input'), er = D.querySelector('.bn .er');
      f.onsubmit = function (e) { e.preventDefault(); er.textContent = ''; window.KHOA.thu(i.value).then(function (ok) { if (ok) { D.querySelector('.bn').close(); sau(); } else { er.textContent = 'Mã chưa đúng. Bạn kiểm tra lại, hoặc nhắn Zalo để nhận mã mới.'; i.select(); } }); };
      return false;
    };
    var phu = function (on) { PTS.forEach(function (c) { if (!c) return; c.inert = on; if (on) c.setAttribute('data-kh', ''); else c.removeAttribute('data-kh'); }); };
    var ve = function () { var c = Math.max(0, HAN - da), t = Math.floor(c / 60) + ':' + String(Math.floor(c % 60)).padStart(2, '0'); if (hop) hop.querySelector('h2').textContent = khoa ? 'Bạn đã dùng hết ' + C.phut + ' phút xem thử' : 'Nhập mã để dùng không giới hạn'; chip.hidden = khoa; chip.style.display = khoa ? 'none' : ''; var b = chip.querySelector('b'); if (b) b.textContent = t; };
    chip.innerHTML = '<span>Xem thử miễn phí, còn <b></b></span><button type="button">Nhập mã truy cập</button>'; chip.querySelector('button').onclick = moHop;
    var xong = function () { clearInterval(T); khoa = false; phu(false); chip.remove(); if (hop) hop.remove(); };
    D.addEventListener('khoa:mo', xong);
    var nhip = function () {
      dat();
      if (!khoa && D.visibilityState === 'visible' && (dangXem(phan()) || D.querySelector('.bn[open] .kh-tt'))) { da = Math.min(HAN, Math.max(da, +ls.get('tc-giay') || 0) + 1); ls.set('tc-giay', da); }
      if (da >= HAN) { if (!khoa) { khoa = true; moHop(); dem('khoa/het-gio', 'Khoá tra cứu: hết giờ xem thử'); if (window.scrollY > 0 && dangXem(phan())) hop.scrollIntoView({ block: 'center' }); } phu(true); }
      ve();
    };
    var T = setInterval(nhip, 1000); nhip();
    W.addEventListener('click', function (e) { if (e.target.closest('.subtabs,.mt,.sg3')) setTimeout(function () { dat(); ve(); }, 0); });
  });
})();
