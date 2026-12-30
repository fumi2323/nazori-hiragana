const fs = require('fs'), Core = require('./core.js'), S = require('./strokes.json');
const data = {};
for (const [c, st] of Object.entries(S)) data[c] = st.map(s => ({ d: s.d, p: Core.resample(s.p, 48).map(q => q.map(v => Math.round(v * 10) / 10)) }));
let h = fs.readFileSync('template.html', 'utf8');
h = h.replace('/*CORE*/', fs.readFileSync('core.js', 'utf8').replace("if (typeof module !== 'undefined') module.exports = Core;", ''));
h = h.replace('/*DATA*/', JSON.stringify(data));
fs.writeFileSync('index.html', h); console.log('bytes', h.length);
