const Core = require('./core.js');
const S = require('./strokes.json');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const noise = (p, amt) => p.map(([x, y]) => [x + (rnd() - .5) * amt, y + (rnd() - .5) * amt]);
// 子どもらしい書き方: ゆれ＋少しずれ＋少し大きさ違い＋速さのむら（点の間引き）
function kid(p, {jit = 3, shift = 4, scale = 1.08, wobble = 3} = {}) {
  const cx = 54.5, cy = 54.5, dx = (rnd() - .5) * 2 * shift, dy = (rnd() - .5) * 2 * shift, ph = rnd() * 6;
  let q = Core.resample(p, Math.max(6, Math.round(Core.len(p) / (1.2 + rnd() * 2)))).filter(() => rnd() > 0.15).map(([x, y], i) => [cx + (x - cx) * scale + dx + Math.sin(i / 9 + ph) * wobble, cy + (y - cy) * scale + dy + Math.cos(i / 11 + ph) * wobble]);
  if (q.length < 2) q = p.slice();
  return noise(q, jit);
}
let pass = 0, fail = 0; const bad = [];
function expect(name, got, want) { if (got === want) pass++; else { fail++; bad.push(`${name}: want ${want} got ${got}`); } }
for (const level of ['easy', 'normal']) {
  for (const [ch, st] of Object.entries(S)) {
    const strokes = st.map(s => s.p);
    for (let t = 0; t < 40; t++) {
      // 正しい順番で全部書く
      strokes.forEach((p, k) => expect(`${level} ${ch} ok k${k}`, Core.judge(kid(p, level === 'normal' ? {jit: 2, shift: 3, scale: 1.05, wobble: 2} : {}), strokes, k, level).result, 'ok'));
      // 逆向き
      strokes.forEach((p, k) => { const closed = Math.hypot(p[0][0]-p[p.length-1][0], p[0][1]-p[p.length-1][1]) < Core.len(p) * 0.15 && Core.len(p) < 40; expect(`${level} ${ch} rev k${k}`, Core.judge(kid(p.slice().reverse(), {jit:2, shift:2, scale:1, wobble:1}), strokes, k, level).result, closed ? 'ok' : 'direction'); });
      // 順番ちがい（先の画を書く）
      const tick = (p) => Core.len(p) < 16;
      const pair = (a, b) => tick(strokes[a]) && tick(strokes[b]) && Math.abs(a - b) === 1; // 濁点の2本どうしの入れかわりは見ない
      for (let k = 0; k < strokes.length; k++) for (let j = 0; j < strokes.length; j++) if (j !== k && !pair(j, k)) {
        const r = Core.judge(kid(strokes[j], {jit:2, shift:2, scale:1, wobble:1}), strokes, k, level);
        expect(`${level} ${ch} order k${k} wrote${j}`, r.result === 'ok' ? 'ok' : r.result, 'order');
      }
      // でたらめな線
      const scrib = Array.from({ length: 30 }, (_, i) => [20 + rnd() * 70, 20 + rnd() * 70]);
      strokes.forEach((p, k) => { const r = Core.judge(scrib, strokes, k, level).result; expect(`${level} ${ch} scribble k${k}`, r === 'ok' ? 'ok' : 'rejected', 'rejected'); });
      // まっすぐな横線を画面のはしに
      strokes.forEach((p, k) => { const r = Core.judge([[5, 100], [100, 100]], strokes, k, level).result; expect(`${level} ${ch} edge k${k}`, r === 'ok' ? 'ok' : 'rejected', 'rejected'); });
    }
    expect(`${ch} tap`, Core.judge([[50, 50], [50.5, 50.5]], strokes, 0).result, 'tap');
  }
}
const counts = {}; bad.forEach(b => { const k = b.split(':')[0].replace(/ k\d.*/, ''); counts[k] = (counts[k] || 0) + 1; });
console.log('pass', pass, 'fail', fail); console.log(counts); console.log(bad.slice(0, 15).join('\n'));
