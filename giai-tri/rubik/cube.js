/* Mô hình Rubik 3x3 và bộ giải theo phương pháp từng tầng.
   54 ô xếp theo mặt U R F D L B, mỗi mặt 9 ô đọc từ trái sang phải, trên xuống dưới.
   Trạng thái: s[vị trí] = số hiệu ô màu đang nằm ở đó. Trục: x sang phải, y lên trên, z ra trước. */
const Cube = (() => {
  const FACES = "URFDLB", at = [];
  const G = { U: (r, c) => [c, 1, r], D: (r, c) => [c, -1, -r], F: (r, c) => [c, -r, 1], B: (r, c) => [-c, -r, -1], R: (r, c) => [1, -r, -c], L: (r, c) => [-1, -r, c] };
  const N = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
  for (const f of FACES) for (let i = 0; i < 9; i++) at.push({ p: G[f]((i / 3 | 0) - 1, i % 3 - 1), n: N[f] });
  const key = (p, n) => p.join() + "|" + n.join(), find = {};
  at.forEach((a, i) => find[key(a.p, a.n)] = i);
  // [trục, các lớp, chiều quay dương theo quy tắc bàn tay phải]
  const T = { r: [0, [0, 1], -1], l: [0, [-1, 0], 1], u: [1, [0, 1], -1], d: [1, [-1, 0], 1], f: [2, [0, 1], -1], b: [2, [-1, 0], 1], U: [1, [1], -1], D: [1, [-1], 1], R: [0, [1], -1], L: [0, [-1], 1], F: [2, [1], -1], B: [2, [-1], 1], M: [0, [0], 1], E: [1, [0], 1], S: [2, [0], -1], x: [0, [-1, 0, 1], -1], y: [1, [-1, 0, 1], -1], z: [2, [-1, 0, 1], -1] };
  const rot = (v, a, s) => { const r = [...v], b = (a + 1) % 3, c = (a + 2) % 3; r[b] = -s * v[c] || 0; r[c] = s * v[b] || 0; return r; };
  const P = {};
  for (const m in T) {
    const [a, L, s] = T[m], one = at.map((o, i) => L.includes(o.p[a]) ? find[key(rot(o.p, a, s), rot(o.n, a, s))] : i);
    P[m] = one; P[m + "2"] = one.map(i => one[i]); P[m + "'"] = one.map((_, i) => one.indexOf(i));
  }
  const parse = t => typeof t === "string" ? t.trim().split(/\s+/).filter(Boolean) : t;
  const solved = () => at.map((_, i) => i);
  const turn = (s, m) => { const r = []; P[m].forEach((to, i) => r[to] = s[i]); return r; };
  const run = (s, seq) => parse(seq).reduce(turn, s);
  const inv = m => m.endsWith("2") ? m : m.endsWith("'") ? m[0] : m + "'";
  const invert = seq => parse(seq).map(inv).reverse();
  const color = id => FACES[id / 9 | 0];
  const isSolved = s => [0, 1, 2, 3, 4, 5].every(f => s.slice(f * 9, f * 9 + 9).every(i => color(i) === color(s[f * 9])));
  function merge(seq) {
    const out = [], q = m => m.endsWith("2") ? 2 : m.endsWith("'") ? 3 : 1;
    for (const m of seq) { const l = out[out.length - 1]; if (l && l[0] === m[0]) { out.pop(); const n = (q(l) + q(m)) % 4; if (n) out.push(m[0] + ["", "", "2", "'"][n]); } else out.push(m); }
    return out.length < seq.length ? merge(out) : out;
  }
  const opp = { U: "D", D: "U", R: "L", L: "R", F: "B", B: "F" };
  function scramble(n = 20) {
    const o = []; while (o.length < n) { const f = FACES[Math.random() * 6 | 0], a = o[o.length - 1]?.[0], b = o[o.length - 2]?.[0]; if (f === a || (a === opp[f] && b === f)) continue; o.push(f + ["", "'", "2"][Math.random() * 3 | 0]); }
    return o;
  }
  // Các quân: nhóm ô có cùng tọa độ
  const groups = {}; at.forEach((a, i) => (groups[a.p.join()] ||= []).push(i));
  const edges = Object.values(groups).filter(g => g.length === 2), corners = Object.values(groups).filter(g => g.length === 3);
  // Xếp ba ô của góc theo cùng một chiều quay
  corners.forEach(g => { const [a, b, c] = g.map(i => at[i].n), d = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); if (d < 0) [g[1], g[2]] = [g[2], g[1]]; });

  /* Đổi 54 màu (chữ cái mặt) thành trạng thái; ném lỗi tiếng Việt nếu không hợp lệ */
  function fromColors(c, CN) {
    if (c.some(v => !v)) throw Error(`Còn ${c.filter(v => !v).length} ô chưa tô màu`);
    for (const f of FACES) { const n = c.filter(v => v === f).length; if (n !== 9) throw Error(`Màu ${CN[f]} đang có ${n} ô, đúng ra phải là 9`); }
    const s = []; for (let f = 0; f < 6; f++) s[f * 9 + 4] = f * 9 + 4;
    for (const set of [edges, corners]) {
      const used = new Set();
      for (const g of set) {
        const have = g.map(i => c[i]), home = set.find(h => h.every(i => have.includes(color(i))) && new Set(have).size === g.length);
        const nm = have.map(v => CN[v]).join(", ");
        if (!home) throw Error(`Không có quân nào mang màu ${nm}. Kiểm tra lại các ô đó`);
        if (used.has(home)) throw Error(`Quân màu ${nm} bị lặp lại. Kiểm tra lại các ô đó`);
        used.add(home);
        const k = home.findIndex(i => color(i) === have[0]);
        if (g.length === 3 && color(home[(k + 1) % 3]) !== have[1]) throw Error(`Góc ${nm} bị ngược thứ tự màu. Kiểm tra lại ba ô đó`);
        g.forEach((pos, j) => s[pos] = home.find(i => color(i) === have[j]));
      }
    }
    return s;
  }

  /* ---- Bộ giải: trắng (D) ở dưới, vàng (U) ở trên ---- */
  const RELS = ["RFLB", "BRFL", "LBRF", "FLBR"];                       // tay cầm R F L B ứng với mặt gốc nào
  const abs = (m, k) => { const i = "RFLB".indexOf(m[0]); return i < 0 ? m : RELS[k][i] + m.slice(1); };
  const perm = seq => { let p = solved(); for (const m of seq) p = p.map(i => P[m][i]); return p; };
  const gen = (alg, k = null) => ({ alg: parse(alg), k, p: perm(parse(alg).map(m => k === null ? m : abs(m, k))) });
  const AUF = ["U", "U'", "U2"].map(m => gen(m));
  const around = alg => [0, 1, 2, 3].map(k => gen(alg, k));
  const GEN = {
    cross: FACES.split("").flatMap(f => ["", "'", "2"].map(x => gen(f + x))),
    corner: [...AUF, ...around("R U R' U'")],
    middle: [...AUF, ...around("U R U' R' U' F' U F"), ...around("U' L' U L U F U' F'")],
    ycross: [...AUF, ...around("F R U R' U' F'")],
    yedge: [...AUF, ...around("R U R' U R U2 R'")],
    ycorner: around("U R U' L' U R' U' L")
  };
  function bfs(start, gens, goal, cap = 400000) {
    if (goal(start)) return [];
    const num = l => l.reduce((a, b) => a * 54 + b, 0), seen = new Set([num(start)]); let q = [{ l: start, g: null, up: null }];
    while (q.length && seen.size < cap) {
      const nx = [];
      for (const n of q) for (const g of gens) {
        const l = n.l.map(i => g.p[i]), k = num(l); if (seen.has(k)) continue; seen.add(k);
        const o = { l, g, up: n }; if (goal(l)) { const out = []; for (let e = o; e.g; e = e.up) out.unshift(e.g); return out; }
        nx.push(o);
      }
      q = nx;
    }
    return null;
  }
  const facelet = (f, i) => FACES.indexOf(f) * 9 + i;
  /* Chữ thập ngắn nhất: loang trên vị trí của bốn cạnh trắng */
  const slots = edges.flat(), slotNo = {}; slots.forEach((p, i) => slotNo[p] = i);
  const F18 = FACES.split("").flatMap(f => [f, f + "2", f + "'"]);
  let CT = null;
  function crossShort(s) {
    CT ||= F18.map(m => Uint8Array.from(slots, p => slotNo[P[m][p]]));
    const ids = [1, 3, 5, 7].map(i => 27 + i), code = l => l[0] + 24 * (l[1] + 24 * (l[2] + 24 * l[3]));
    const a = code(ids.map(i => slotNo[s.indexOf(i)])), goal = code(ids.map(i => slotNo[i])), N = 331776, from = new Int32Array(N).fill(-1), by = new Uint8Array(N), Q = new Int32Array(N);
    let h = 0, t = 0; Q[t++] = a; from[a] = a;
    while (h < t && from[goal] < 0) { const c = Q[h++], w = c % 24, x = (c / 24 | 0) % 24, y = (c / 576 | 0) % 24, z = c / 13824 | 0; for (let m = 0; m < 18; m++) { const T = CT[m], n = T[w] + 24 * (T[x] + 24 * (T[y] + 24 * T[z])); if (from[n] < 0) { from[n] = c; by[n] = m; Q[t++] = n; } } }
    const out = []; for (let c = goal; c !== a; c = from[c]) out.unshift(F18[by[c]]); return out;
  }
  const TRIG = ["R U R'", "R U' R'", "R U2 R'", "F' U F", "F' U' F", "F' U2 F", "R' F R F'", "F R' F' R"];
  let PAIR = null;
  /* Đường rẻ nhất đưa một cặp góc và cạnh vào khe */
  function pair(start, goal, gens) {
    const key = l => l[0] * 54 + l[1], best = { [key(start)]: 0 }, B = [[{ l: start, up: null, g: null }]];
    for (let d = 0; d < B.length; d++) for (const n of B[d] || []) {
      if (best[key(n.l)] < d) continue;
      if (n.l[0] === goal[0] && n.l[1] === goal[1]) { const o = []; for (let e = n; e.g; e = e.up) o.unshift(e.g); return { o, d }; }
      for (const g of gens) { const l = n.l.map(i => g.p[i]), c = d + g.alg.length, k = key(l); if (best[k] === undefined || c < best[k]) { best[k] = c; (B[c] ||= []).push({ l, up: n, g }); } }
    }
  }
  function solve(s0, CN, short) {
    let s = s0, yaw = 0; const stages = [];
    const pieceName = id => Object.values(groups).find(g => g.includes(id)).map(i => CN[color(i)]).join("–");
    const locs = ids => ids.map(i => s.indexOf(i));
    const cost = gs => gs.reduce((a, g) => a + g.alg.length, 0);
    function emit(stage, note, gs) {
      const mv = [];
      for (const g of gs) { if (g.k !== null && g.k !== yaw) { mv.push(["", "y", "y2", "y'"][(g.k - yaw + 4) % 4]); yaw = g.k; } mv.push(...(g.k === null ? g.alg.map(m => rel(m, yaw)) : g.alg)); s = apply(s, g.p); }
      const m = merge(mv); if (m.length) stage.steps.push({ note, moves: m });
    }
    const rel = (m, k) => { const i = RELS[k].indexOf(m[0]); return i < 0 ? m : "RFLB"[i] + m.slice(1); };
    const apply = (st, p) => { const r = []; p.forEach((to, i) => r[to] = st[i]); return r; };
    const stage = (id, t) => { const o = { id, t, steps: [] }; stages.push(o); return o; };
    function each(id, t, ids, gens) {
      const st = stage(id, t), done = ids.filter(i => s[i] === i); let left = ids.filter(i => !done.includes(i));
      while (left.length) {
        let best = null;
        for (const c of left) { const all = [...done, c], r = bfs(locs(all), gens, l => l.every((v, j) => v === all[j])); if (r && (!best || cost(r) < cost(best.r))) best = { c, r }; }
        if (!best) throw Error("Không giải được, kiểm tra lại màu");
        emit(st, "Đưa quân " + pieceName(best.c) + " vào chỗ", best.r); done.push(best.c); left = left.filter(i => i !== best.c);
        left = left.filter(i => s[i] === i ? (done.push(i), false) : true);
      }
    }
    if (short) {
      const m = crossShort(s); emit(stage("cross", "Chữ thập trắng"), "Cách làm chữ thập ngắn nhất, ở mặt đáy", m.map(x => gen(x)));
      PAIR ||= [0, 1, 2, 3].map(k => TRIG.map(t => gen(t, k)));
      const st = stage("f2l", "F2L"), DFR = 29, FR = 23;
      const pos = [0, 1, 2, 3].map(k => { const y = run(solved(), Array(k).fill("y")); return [y[DFR], y[FR]]; });
      let left = [0, 1, 2, 3].filter(k => pos[k].some(i => s[i] !== i));
      while (left.length) {
        const gens = [...AUF, ...left.flatMap(k => PAIR[k])]; let b = null;
        for (const k of left) { const r = pair(locs(pos[k]), pos[k], gens); if (r && (!b || r.d < b.r.d)) b = { k, r }; }
        if (!b) throw Error("Không giải được, kiểm tra lại màu");
        emit(st, "Ghép và đưa cặp " + corners.find(g => g.includes(pos[b.k][0])).map(i => CN[color(i)]).join("–") + " vào khe", b.r.o); left = left.filter(k => k !== b.k && pos[k].some(i => s[i] !== i));
      }
      return stages;
    }
    each("cross", "Chữ thập trắng", [1, 3, 5, 7].map(i => facelet("D", i)), GEN.cross);
    each("corner", "Góc trắng", [0, 2, 6, 8].map(i => facelet("D", i)), GEN.corner);
    each("middle", "Tầng giữa", [facelet("F", 3), facelet("F", 5), facelet("B", 3), facelet("B", 5)], GEN.middle);
    const ue = [1, 3, 5, 7], uc = [0, 2, 6, 8];
    let r = bfs(locs(ue), GEN.ycross, l => l.every(v => v < 9));
    if (!r) throw Error("Có một cạnh bị lật ngược. Kiểm tra lại màu các ô cạnh, hoặc khối đã bị tháo lắp sai");
    emit(stage("ycross", "Chữ thập vàng"), "Tạo chữ thập vàng ở mặt trên", r);
    r = bfs(locs(ue), GEN.yedge, l => l.every((v, i) => v === ue[i])); emit(stage("yedge", "Khớp cạnh vàng"), "Đưa bốn cạnh vàng khớp với tâm bên", r);
    const spot = uc.map(id => corners.find(g => g.includes(id)));
    r = bfs(locs(uc), GEN.ycorner, l => l.every((v, i) => spot[i].includes(v)));
    if (!r) throw Error("Có hai quân bị đổi chỗ. Kiểm tra lại màu, hoặc khối đã bị tháo lắp sai");
    emit(stage("ycorner", "Đúng chỗ góc vàng"), "Đưa bốn góc vàng về đúng chỗ", r);
    return stages;
  }
  function cfopEnd(s0, st, adv) {
    let s = run(s0, st.flatMap(g => g.steps.flatMap(x => x.moves)));
    const pick = (set, ok) => {
      for (const a of ["", "U", "U'", "U2"]) { const t = run(s, a); if (ok(t)) return null; }
      for (const a of ["", "U", "U'", "U2"]) for (const L of adv) if (L.set === set) for (const c of L.cases) { const seq = parse(a + " " + c.a), t = run(s, seq); if (ok(t)) return { c, seq }; }
      return undefined;
    };
    const top = [0, 1, 2, 3, 5, 6, 7, 8], isO = t => top.every(i => color(t[i]) === "U");
    const isP = t => ["", "U", "U'", "U2"].some(a => isSolved(run(t, a)));
    const o = pick("OLL", isO); if (o === undefined) throw Error([1, 3, 5, 7].filter(i => color(s[i]) === "U").length % 2 ? "Có một cạnh bị lật ngược. Kiểm tra lại màu các ô cạnh, hoặc khối đã bị tháo lắp sai" : "Có một góc bị xoay tại chỗ. Kiểm tra lại màu các góc, hoặc khối đã bị vặn góc");
    if (o) { const m = merge(o.seq); st.push({ id: "oll", t: "OLL", steps: [{ note: `${o.c.t}: làm vàng cả mặt trên`, moves: m }] }); s = run(s, m); }
    const p = pick("PLL", isP); if (p === undefined) throw Error("Có hai quân bị đổi chỗ. Kiểm tra lại màu, hoặc khối đã bị tháo lắp sai");
    let m = p ? p.seq : []; s = run(s, m); const f = ["", "U", "U'", "U2"].find(a => isSolved(run(s, a))); m = merge([...m, ...parse(f)]);
    if (m.length) st.push({ id: "pll", t: p ? "PLL" : "Xoay tầng trên", steps: [{ note: p ? `${p.c.t}: đưa các quân về đúng chỗ` : "Khớp tầng trên", moves: m }] });
    return st.filter(g => g.steps.length);
  }
  /* Bước cuối cần tay cầm cố định, nên làm trên khối đã xoay theo tay cầm */
  function solution(s0, CN, adv) {
    const st = solve(s0, CN, adv);
    if (adv) return cfopEnd(s0, st, adv);
    let s = run(s0, st.flatMap(g => g.steps.flatMap(x => x.moves)));
    const yellow = i => color(s[i]) === "U", mv = [], tw = parse("R' D' R D R' D' R D");
    if (![0, 2, 6, 8].every(yellow)) for (let i = 0; i < 4; i++) { let n = 0; while (!yellow(8) && n++ < 3) { mv.push(...tw); s = run(s, tw); } mv.push("U"); s = run(s, "U"); }
    if (!isSolved(s)) throw Error("Có một góc bị xoay tại chỗ. Kiểm tra lại màu các góc, hoặc khối đã bị vặn góc");
    const m = merge(mv); st.push({ id: "ytwist", t: "Xoay góc vàng", steps: m.length ? [{ note: "Xoay từng góc cho vàng hướng lên. Giữa chừng khối trông rối là bình thường", moves: m }] : [] });
    return st.filter(g => g.steps.length);
  }
  return { FACES, at, T, P, groups, edges, corners, parse, solved, turn, run, inv, invert, color, isSolved, merge, scramble, fromColors, solution };
})();
if (typeof module !== "undefined") module.exports = Cube;
