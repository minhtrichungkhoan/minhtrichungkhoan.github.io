/* Tiếng đàn tổng hợp kiểu Karplus–Strong, mỗi nốt tính một lần rồi dùng lại */
const Sound = (() => {
  let ac = null, out = null; const cache = {}, live = {};
  function render(midi, sr) {
    const f = 440 * 2 ** ((midi - 69) / 12), N = Math.round(sr / f - .5), len = Math.round(sr * 2.8), y = new Float32Array(len), ex = new Float32Array(N);
    let seed = midi * 7919 + 13; const rnd = () => ((seed = seed * 16807 % 2147483647) / 1073741823.5) - 1;
    let lp = 0; for (let i = 0; i < N; i++) { lp += .55 * (rnd() - lp); ex[i] = lp; }
    const pick = Math.max(1, Math.round(N * .18)); let mean = 0;
    for (let i = 0; i < N; i++) { y[i] = ex[i] - ex[(i + pick) % N] * .8; mean += y[i] / N; }
    for (let i = 0; i < N; i++) y[i] -= mean;
    const g = Math.pow(.001, 1 / (f * (midi < 52 ? 4.2 : midi < 62 ? 3.4 : 2.5)));
    for (let i = N; i < len; i++) y[i] = g * .5 * (y[i - N] + (i - N - 1 >= 0 ? y[i - N - 1] : 0));
    let mx = 0; for (let i = 0; i < len; i++) mx = Math.max(mx, Math.abs(y[i])); const fade = sr * .3;
    for (let i = 0; i < len; i++) y[i] *= .8 / mx * Math.min(1, (len - i) / fade);
    return { y, rate: f * (N + .5) / sr };
  }
  function on() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5;
      const low = ac.createBiquadFilter(); low.type = "peaking"; low.frequency.value = 190; low.Q.value = .9; low.gain.value = 5;
      const hi = ac.createBiquadFilter(); hi.type = "highshelf"; hi.frequency.value = 3800; hi.gain.value = -7;
      const cp = ac.createDynamicsCompressor(); out.connect(low).connect(hi).connect(cp).connect(ac.destination);
    }
    if (ac.state !== "running") ac.resume(); return ac;
  }
  const buf = m => { if (!cache[m]) { const r = render(m, ac.sampleRate), b = ac.createBuffer(1, r.y.length, ac.sampleRate); b.copyToChannel(r.y, 0); cache[m] = { b, rate: r.rate }; } return cache[m]; };
  const cut = (s, t) => { const l = live[s]; if (l) { l.g.gain.setTargetAtTime(0, t, .012); try { l.n.stop(t + .12); } catch {} delete live[s]; } };
  /* Gảy một nốt trên dây s; bend: số nửa cung nhấn lên */
  function pluck(s, midi, t, v = 1, bend = 0) {
    on(); t = Math.max(t || 0, ac.currentTime + .005); const { b, rate } = buf(midi), n = ac.createBufferSource(), g = ac.createGain();
    cut(s, t); n.buffer = b; n.playbackRate.setValueAtTime(rate, t); if (bend) n.playbackRate.linearRampToValueAtTime(rate * 2 ** (bend / 12), t + .22);
    g.gain.value = v * .55; n.connect(g).connect(out); n.start(t); live[s] = { n, g };
  }
  function click(t, hi) { on(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hi ? 1650 : 1100; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(hi ? .4 : .24, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .05); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .06); }
  const mute = () => { if (ac) for (const s of Object.keys(live)) cut(s, ac.currentTime); };
  return { on, pluck, click, mute, render, warm: ms => { on(); ms.forEach(buf); }, get now() { return ac ? ac.currentTime : 0; } };
})();
if (typeof module !== "undefined") module.exports = Sound;
