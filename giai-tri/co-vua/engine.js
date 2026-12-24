/* Máy cờ nhỏ: nhận FEN, trả về nước tốt nhất. Tìm kiếm alpha-beta trên bàn 10x12. */
const Engine = (() => {
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
  const DIR = { n: [-21, -19, -12, -8, 8, 12, 19, 21], b: [-11, -9, 9, 11], r: [-10, -1, 1, 10] };
  DIR.q = DIR.k = [...DIR.b, ...DIR.r];
  // Bảng điểm vị trí, nhìn từ phía Trắng, hàng 8 ở trên
  const T = {
    p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  };
  const CENTER = i => { const r = (i / 10 | 0) - 2, c = i % 10 - 1; return Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5)) + Math.abs(r - 3.5) / 2 + Math.abs(c - 3.5) / 2; };
  const name = i => "abcdefgh"[i % 10 - 1] + (10 - (i / 10 | 0));
  const index = s => (10 - s[1]) * 10 + "abcdefgh".indexOf(s[0]) + 1;
  let B, side, castle, ep, stopAt, nodes;

  function load(fen) {
    const [rows, t, c, e] = fen.split(" ");
    B = Array(120).fill("#");
    rows.split("/").forEach((row, r) => {
      let f = 1;
      for (const ch of row) if (ch > "0" && ch < "9") for (let k = 0; k < +ch; k++) B[20 + r * 10 + f++] = "";
      else B[20 + r * 10 + f++] = ch;
    });
    side = t; castle = c === "-" ? "" : c; ep = e === "-" || !e ? 0 : index(e);
  }
  const isW = p => p < "a";
  const own = (p, s) => p && p !== "#" && isW(p) === (s === "w");
  const foe = (p, s) => p && p !== "#" && isW(p) !== (s === "w");

  function attacked(sq, by) {
    const w = by === "w", P = w ? "P" : "p", up = w ? 10 : -10;
    if (B[sq + up - 1] === P || B[sq + up + 1] === P) return true;
    const up1 = c => w ? c.toUpperCase() : c;
    for (const d of DIR.n) if (B[sq + d] === up1("n")) return true;
    for (const d of DIR.k) if (B[sq + d] === up1("k")) return true;
    for (const [dirs, a] of [[DIR.b, "b"], [DIR.r, "r"]]) for (const d of dirs) {
      let t = sq + d; while (B[t] === "") t += d;
      if (B[t] === up1(a) || B[t] === up1("q")) return true;
    }
    return false;
  }
  const other = s => s === "w" ? "b" : "w";
  const king = s => B.indexOf(s === "w" ? "K" : "k");
  const inCheck = s => attacked(king(s), other(s));

  function gen(caps) {
    const out = [], s = side, w = s === "w";
    const add = (f, t, x) => out.push({ f, t, p: B[f], c: B[t], x });
    for (let i = 21; i < 99; i++) {
      if (!own(B[i], s)) continue;
      const k = B[i].toLowerCase();
      if (k === "p") {
        const up = w ? -10 : 10, last = w ? 2 : 9, start = w ? 8 : 3, row = i / 10 | 0;
        const pr = t => (t / 10 | 0) === last ? "q" : "";
        const push = (t) => { if (pr(t)) { add(i, t, "q"); if (!caps) for (const u of "nrb") add(i, t, u); } else add(i, t, ""); };
        if (B[i + up] === "" && (!caps || pr(i + up))) { push(i + up); if (!caps && row === start && B[i + 2 * up] === "") add(i, i + 2 * up, "2"); }
        for (const d of [up - 1, up + 1]) { if (foe(B[i + d], s)) push(i + d); else if (ep && i + d === ep) add(i, ep, "e"); }
      } else for (const d of DIR[k]) {
        let t = i + d;
        while (B[t] !== "#") {
          if (B[t] === "") { if (!caps) add(i, t, ""); } else { if (foe(B[t], s)) add(i, t, ""); break; }
          if (k === "n" || k === "k") break;
          t += d;
        }
      }
    }
    if (!caps && castle) {
      const k = w ? 95 : 25, o = other(s);
      const can = c => castle.includes(w ? c.toUpperCase() : c);
      if (B[k] === (w ? "K" : "k") && (can("k") || can("q")) && !attacked(k, o)) {
        if (can("k") && !B[k + 1] && !B[k + 2] && !attacked(k + 1, o)) add(k, k + 2, "K");
        if (can("q") && !B[k - 1] && !B[k - 2] && !B[k - 3] && !attacked(k - 1, o)) add(k, k - 2, "Q");
      }
    }
    return out;
  }
  const LOSE = { 95: "KQ", 91: "Q", 98: "K", 25: "kq", 21: "q", 28: "k" };
  function make(m) {
    const u = { castle, ep }, w = side === "w";
    B[m.t] = m.x && "qnrb".includes(m.x) ? (w ? m.x.toUpperCase() : m.x) : m.p; B[m.f] = "";
    if (m.x === "e") B[m.t + (w ? 10 : -10)] = "";
    if (m.x === "K") { B[m.f + 1] = B[m.f + 3]; B[m.f + 3] = ""; }
    if (m.x === "Q") { B[m.f - 1] = B[m.f - 4]; B[m.f - 4] = ""; }
    ep = m.x === "2" ? (m.f + m.t) / 2 : 0;
    if (castle) for (const q of [m.f, m.t]) if (LOSE[q]) for (const c of LOSE[q]) castle = castle.replace(c, "");
    side = other(side);
    return u;
  }
  function unmake(m, u) {
    side = other(side); castle = u.castle; ep = u.ep;
    const w = side === "w";
    B[m.f] = m.p; B[m.t] = m.c;
    if (m.x === "e") B[m.t + (w ? 10 : -10)] = w ? "p" : "P";
    if (m.x === "K") { B[m.f + 3] = B[m.f + 1]; B[m.f + 1] = ""; }
    if (m.x === "Q") { B[m.f - 4] = B[m.f - 1]; B[m.f - 1] = ""; }
  }
  function evaluate() {
    let s = 0, heavyW = 0, heavyB = 0, kw = 0, kb = 0, pawns = 0;
    for (let i = 21; i < 99; i++) {
      const p = B[i]; if (!p || p === "#") continue;
      const w = isW(p), k = w ? p.toLowerCase() : p, r = (i / 10 | 0) - 2, f = i % 10 - 1;
      if (k === "k") { if (w) kw = i; else kb = i; continue; }
      s += (w ? 1 : -1) * (VAL[k] + T[k][(w ? r : 7 - r) * 8 + f]);
      if (k === "p") pawns++; else if (w) heavyW += VAL[k]; else heavyB += VAL[k];
    }
    const pst = (i, w) => T.k[(w ? (i / 10 | 0) - 2 : 9 - (i / 10 | 0)) * 8 + i % 10 - 1];
    if (heavyW + heavyB > 2600) s += pst(kw, true) - pst(kb, false);
    else {
      const dist = Math.max(Math.abs((kw / 10 | 0) - (kb / 10 | 0)), Math.abs(kw % 10 - kb % 10));
      s += (CENTER(kb) - CENTER(kw)) * 8;
      if (!pawns && heavyW > heavyB + 400) s += CENTER(kb) * 20 - dist * 12;
      if (!pawns && heavyB > heavyW + 400) s -= CENTER(kw) * 20 - dist * 12;
    }
    return side === "w" ? s : -s;
  }
  const score = m => (m.c ? 10 * VAL[m.c.toLowerCase()] - VAL[m.p.toLowerCase()] / 10 : 0) + (m.x === "q" ? 8000 : 0);
  const order = (ms, first) => ms.map(m => ({ m, s: first && m.f === first.f && m.t === first.t && m.x === first.x ? 1e9 : score(m) })).sort((a, b) => b.s - a.s).map(o => o.m);
  const TIME = {};
  function tick() { if (!(++nodes & 1023) && Date.now() > stopAt) throw TIME; }

  function quiet(a, b) {
    tick();
    const e = evaluate(); if (e >= b) return b; if (e > a) a = e;
    for (const m of order(gen(true))) {
      if (m.c === "K" || m.c === "k") return 19000;
      const u = make(m);
      if (inCheck(other(side))) { unmake(m, u); continue; }
      const v = -quiet(-b, -a); unmake(m, u);
      if (v >= b) return b; if (v > a) a = v;
    }
    return a;
  }
  function search(d, a, b, ply) {
    tick();
    const chk = inCheck(side);
    if (d <= 0 && !chk) return quiet(a, b);
    let any = false;
    for (const m of order(gen(false))) {
      const u = make(m);
      if (inCheck(other(side))) { unmake(m, u); continue; }
      any = true;
      const v = -search(d - 1, -b, -a, ply + 1); unmake(m, u);
      if (v >= b) return b; if (v > a) a = v;
      if (ply > 12) break;
    }
    return any ? a : chk ? -15000 + ply : 0;
  }
  const uci = m => name(m.f) + name(m.t) + (m.x && "qnrb".includes(m.x) ? m.x : "");
  const legal = () => gen(false).filter(m => { const u = make(m), ok = !inCheck(other(side)); unmake(m, u); return ok; });

  /* Trả về {move, score, list}; score tính theo bên đang đi. noise: độ "ẩu" của máy (điểm). */
  function best(fen, { depth = 3, ms = 800, noise = 0 } = {}) {
    load(fen); nodes = 0; stopAt = Date.now() + ms;
    let list = legal().map(m => ({ m, s: 0 })); if (!list.length) return null;
    list.sort((a, b) => score(b.m) - score(a.m));
    const keep = [B.slice(), side, castle, ep];
    for (let d = 1; d <= depth; d++) {
      const now = [];
      try {
        let a = -30000;
        for (const { m } of list) {
          const u = make(m);
          const s = -search(d - 1, -30000, noise ? 30000 : -a, 1); unmake(m, u);
          now.push({ m, s }); if (s > a) a = s;
        }
      } catch (e) { if (e !== TIME) throw e;[B, side, castle, ep] = [keep[0].slice(), keep[1], keep[2], keep[3]]; if (now.length && !noise) { const top = now.reduce((x, y) => y.s > x.s ? y : x); if (now[0].s <= top.s) list = [top, ...list.filter(o => o.m !== top.m)]; } break; }
      list = now.sort((a, b) => b.s - a.s);
      if (list[0].s > 14000) break;
    }
    let pick = list[0];
    if (noise && pick.s < 14000) pick = list.map(o => ({ ...o, r: o.s + Math.random() * noise })).sort((a, b) => b.r - a.r)[0];
    return { move: uci(pick.m), score: list[0].s, nodes };
  }
  function perft(fen, d) { load(fen); const go = d => d ? legal().reduce((n, m) => { const u = make(m), r = go(d - 1); unmake(m, u); return n + r; }, 0) : 1; return go(d); }
  return { best, perft };
})();
if (typeof module !== "undefined") module.exports = Engine;
