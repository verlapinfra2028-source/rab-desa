'use strict';
// Uji semua jenis pekerjaan lewat halaman web (docs/). Jalankan "npm run build" dahulu.
const { execFileSync } = require('child_process');
const os = require('os'),
  path = require('path');
let gagal = 0;
for (const k of ['drainase', 'uditch', 'paving', 'cor', 'tpt', 'box', 'jembatan']) {
  try {
    const out = execFileSync(
      process.execPath,
      [path.join(__dirname, 'web_test.js'), k, path.join(os.tmpdir(), 'rab_' + k + '.xlsx'), 'harga'],
      { encoding: 'utf8' },
    );
    const ok = /status: Selesai/.test(out) && /Dibulatkan = Rp/.test(out);
    console.log((ok ? 'LULUS ' : 'GAGAL ') + k + '  ' + (out.match(/Dibulatkan = Rp [\d.]+/) || [''])[0]);
    if (!ok) {
      gagal++;
      console.log(out);
    }
  } catch (e) {
    gagal++;
    console.log('GAGAL ' + k + '\n' + e.stdout + e.stderr);
  }
}
process.exit(gagal ? 1 : 0);
