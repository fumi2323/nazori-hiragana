// ---- なぞり判定のしくみ（ページとテストで共通） ----
const Core = (() => {
  const N = 32;
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += d2(p[i - 1], p[i]); return s; };
  function resample(p, n = N) {
    const total = len(p);
    if (p.length < 2 || total === 0) return Array.from({ length: n }, () => p[0].slice());
    const step = total / (n - 1), out = [p[0].slice()];
    let acc = 0, prev = p[0].slice(), i = 1;
    while (i < p.length && out.length < n) {
      const seg = d2(prev, p[i]);
      if (acc + seg >= step) {
        const t = (step - acc) / seg;
        const q = [prev[0] + t * (p[i][0] - prev[0]), prev[1] + t * (p[i][1] - prev[1])];
        out.push(q); prev = q; acc = 0;
      } else { acc += seg; prev = p[i]; i++; }
    }
    while (out.length < n) out.push(p[p.length - 1].slice());
    return out;
  }
  // 指のふるえをならす
  function smooth(p) {
    if (p.length < 5) return p;
    return p.map((q, i) => { const a = p[Math.max(0, i - 2)], b = p[Math.min(p.length - 1, i + 2)], c = p[Math.max(0, i - 1)], d = p[Math.min(p.length - 1, i + 1)];
      return i === 0 || i === p.length - 1 ? q : [(a[0] + b[0] + c[0] + d[0] + q[0]) / 5, (a[1] + b[1] + c[1] + d[1] + q[1]) / 5]; });
  }
  // 形の近さ（DTW の平均距離）。順番は保つので、逆向きは大きな値になる
  function dtw(a, b) {
    const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
    const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    D[0][0] = 0;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      const c = d2(a[i - 1], b[j - 1]);
      let best = D[i - 1][j - 1], bl = L[i - 1][j - 1];
      if (D[i - 1][j] < best) { best = D[i - 1][j]; bl = L[i - 1][j]; }
      if (D[i][j - 1] < best) { best = D[i][j - 1]; bl = L[i][j - 1]; }
      D[i][j] = best + c; L[i][j] = bl + 1;
    }
    return D[n][m] / L[n][m];
  }
  const LEVELS = {
    easy:   { avg: 15, start: 22, end: 26, minR: 0.4, maxR: 2.2 },
    normal: { avg: 10.5, start: 15, end: 18, minR: 0.55, maxR: 1.7 },
  };
  // 1画と、お手本の1画をくらべる
  function compare(user, ref, tol) {
    const u = resample(smooth(user)), r = resample(ref), rr = r.slice().reverse();
    const ratio = len(resample(user)) / Math.max(len(r), 1);
    const fwd = dtw(u, r), bwd = dtw(u, rr);
    const s = d2(u[0], r[0]), e = d2(u[N - 1], r[N - 1]);
    const lenOk = ratio >= tol.minR && ratio <= tol.maxR;
    // 短い画（濁点など）は、書きはじめのずれの許しを小さくする
    const rl = len(r), st = Math.min(tol.start, 6 + rl * 0.7), en = Math.min(tol.end, 6 + rl * 0.8);
    // 小さな まる（半濁点）は、どこから・どちら回りに書いてもよい
    if (d2(r[0], r[N - 1]) < rl * 0.15 && rl < 40) {
      const near = (a, b) => a.reduce((t, p) => t + Math.min(...b.map(q => d2(p, q))), 0) / a.length;
      const c = (a) => [a.reduce((t, p) => t + p[0], 0) / a.length, a.reduce((t, p) => t + p[1], 0) / a.length];
      const gap = Math.max(near(u, r), near(r, u)), cd = d2(c(u), c(r));
      const ok = lenOk && gap <= Math.min(tol.avg, 8) && cd <= Math.min(tol.start, 9);
      return { ok, reversed: false, fwd: gap, bwd: gap, s: cd, e: cd, ratio, st, en };
    }
    // 向き: 書きはじめが「お手本の終わり」より「お手本の始まり」に近いこと
    const dot = (u[N - 1][0] - u[0][0]) * (r[N - 1][0] - r[0][0]) + (u[N - 1][1] - u[0][1]) * (r[N - 1][1] - r[0][1]);
    const closed = d2(r[0], r[N - 1]) < len(r) * 0.25; // 始まりと終わりが近い画は向きをDTWだけで見る
    const dirOk = fwd < bwd && (closed || dot > 0);
    const ok = lenOk && dirOk && fwd <= tol.avg && s <= st && e <= en;
    const reversed = !ok && lenOk && bwd <= tol.avg && d2(u[0], rr[0]) <= st && d2(u[N - 1], rr[N - 1]) <= en;
    return { ok, reversed, fwd, bwd, s, e, ratio, st, en };
  }
  // 子どもが書いた1画を判定する。strokes はその字のお手本（点の配列の配列）、k はいま書くべき画
  function judge(user, strokes, k, level = 'easy') {
    const tol = LEVELS[level] || LEVELS.easy;
    if (user.length < 2 || len(user) < 3) return { result: 'tap' };
    const m = compare(user, strokes[k], tol);
    if (m.ok) return { result: 'ok', detail: m };
    for (let j = 0; j < strokes.length; j++) {
      if (j === k) continue;
      if (compare(user, strokes[j], tol).ok) return { result: 'order', other: j, detail: m };
    }
    if (m.reversed) return { result: 'direction', detail: m };
    if (m.s > m.st) return { result: 'start', detail: m };
    return { result: 'shape', detail: m };
  }
  return { judge, compare, resample, len, LEVELS };
})();
if (typeof module !== 'undefined') module.exports = Core;
