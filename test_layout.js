'use strict';
// Memastikan tata letak formulir mencakup semua isian: tiap isian spesifikasi muncul di tepat satu kelompok,
// tidak ada kelompok "Lainnya", dan semua aturan tampil merujuk isian yang ada.
const fs = require('fs'),
  path = require('path');
const { groupsFor, LAYOUT } = require('./src/layout.js');
const AH = JSON.parse(fs.readFileSync(path.join(__dirname, 'docs/data.json'), 'utf8')).ahsp;
let salah = 0;
const gagal = (k, m) => {
  salah++;
  console.log('GAGAL layout ' + k + ': ' + m);
};
for (const k of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) {
  const S = require('./src/specs/' + k + '.js');
  const spec = typeof S === 'function' ? S(AH) : S;
  const keys = spec.inputs.map(i => i.k);
  const L = groupsFor(k, spec.inputs);
  const seen = {};
  for (const g of L.groups) for (const x of g.keys) seen[x] = (seen[x] || 0) + 1;
  for (const x of keys) if (seen[x] !== 1) gagal(k, 'isian ' + x + ' muncul ' + (seen[x] || 0) + ' kali');
  if (L.groups.some(g => g.t === 'Lainnya')) gagal(k, 'ada isian di kelompok Lainnya');
  for (const x of Object.keys(L.vis)) if (!keys.includes(x)) gagal(k, 'aturan tampil untuk isian tak dikenal: ' + x);
  for (const g of (LAYOUT[k] || { groups: [] }).groups)
    for (const x of g.keys) if (!keys.includes(x)) gagal(k, 'kelompok "' + g.t + '" memuat isian tak dikenal: ' + x);
  // sakelar: tiap isian bersyarat harus tergantung pada isian lain dalam jenis yang sama
  const g = x => (spec.inputs.find(i => i.k === x) || {}).v;
  for (const [x, rule] of Object.entries(L.vis)) {
    try {
      rule(g);
    } catch (e) {
      gagal(k, 'aturan ' + x + ' error: ' + e.message);
    }
  }
  console.log((salah ? 'CEK ' : 'LULUS ') + 'layout ' + k + ': ' + L.groups.length + ' kelompok, ' + keys.length + ' isian');
}
process.exit(salah ? 1 : 0);
