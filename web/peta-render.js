'use strict';
// Peta lokasi untuk sheet Gambar: ubin OpenStreetMap disusun di kanvas, lalu digambar garis A-B, penanda,
// arah utara, skala (mis. 100 m) dan atribusi. Dipakai di peramban (kanvas + Image); tanpa pustaka lain.
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const W = 1300,
  H = 780,
  MAXZ = 19,
  MINZ = 3;

// "-7.1650, 112.6500" -> {lat, lng}; null bila kosong atau tidak valid. Koma desimal diterima bila dipisah spasi/titik koma.
function parseKoord(t) {
  if (t == null) return null;
  let s = String(t).trim();
  if (!s) return null;
  let a;
  if (s.includes(';')) a = s.split(';');
  else if (s.split(/,\s+/).length === 2) a = s.split(/,\s+/);
  else if (s.split(',').length === 2) a = s.split(',');
  else a = s.split(/\s+/);
  a = a
    .map(x => x.trim())
    .filter(x => x !== '')
    .map(x => (/^-?\d+(,\d+)?$/.test(x) ? parseFloat(x.replace(',', '.')) : /^-?\d+(\.\d+)?$/.test(x) ? parseFloat(x) : NaN));
  if (a.length !== 2 || a.some(isNaN)) return null;
  const [lat, lng] = a;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}
const fmtK = p => p.lat.toFixed(6) + ', ' + p.lng.toFixed(6);
const px = (p, z) => {
  const n = 256 * Math.pow(2, z),
    r = (p.lat * Math.PI) / 180;
  return { x: ((p.lng + 180) / 360) * n, y: ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n };
};
const mpp = (lat, z) => (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, z);

function muatUbin(z, x, y) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    const t = setTimeout(() => rej(new Error('waktu habis')), 20000);
    im.onload = () => {
      clearTimeout(t);
      res(im);
    };
    im.onerror = () => {
      clearTimeout(t);
      rej(new Error('ubin peta tidak dapat dimuat'));
    };
    im.src = TILE.replace('{z}', z).replace('{x}', x).replace('{y}', y);
  });
}
function kotak(g, x, y, w, h, r = 8) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function penanda(g, x, y, huruf, warna) {
  g.beginPath();
  g.arc(x, y, 17, 0, 2 * Math.PI);
  g.fillStyle = warna;
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#fff';
  g.stroke();
  g.fillStyle = '#fff';
  g.font = 'bold 20px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(huruf, x, y + 1);
}

// a, b: {lat,lng}; b boleh null (satu titik). Mengembalikan {base64,width,height,zoom,meterPerPiksel}
async function renderPeta(a, b, mk) {
  const mkCanvas = mk || ((w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }));
  const pts = [a, b].filter(Boolean);
  if (!pts.length) throw new Error('koordinat kosong');
  const mid = {
    lat: (Math.min(...pts.map(p => p.lat)) + Math.max(...pts.map(p => p.lat))) / 2,
    lng: (Math.min(...pts.map(p => p.lng)) + Math.max(...pts.map(p => p.lng))) / 2,
  };
  let z = MAXZ;
  for (; z > MINZ; z--) {
    const c = pts.map(p => px(p, z));
    const dx = Math.max(...c.map(p => p.x)) - Math.min(...c.map(p => p.x));
    const dy = Math.max(...c.map(p => p.y)) - Math.min(...c.map(p => p.y));
    if (dx <= W * 0.6 && dy <= H * 0.6) break;
  }
  if (pts.length === 1 && z > 18) z = 18;
  const c0 = px(mid, z);
  const left = c0.x - W / 2,
    top = c0.y - H / 2;
  const n = Math.pow(2, z);
  const tx0 = Math.floor(left / 256),
    tx1 = Math.floor((left + W) / 256),
    ty0 = Math.floor(top / 256),
    ty1 = Math.floor((top + H) / 256);
  const jobs = [];
  for (let ty = Math.max(0, ty0); ty <= Math.min(n - 1, ty1); ty++)
    for (let tx = tx0; tx <= tx1; tx++) {
      const wx = ((tx % n) + n) % n;
      jobs.push(muatUbin(z, wx, ty).then(im => ({ im, x: tx * 256 - left, y: ty * 256 - top })));
    }
  const tiles = await Promise.all(jobs);
  const cv = mkCanvas(W, H);
  const g = cv.getContext('2d');
  g.fillStyle = '#e8e8e8';
  g.fillRect(0, 0, W, H);
  tiles.forEach(t => g.drawImage(t.im, Math.round(t.x), Math.round(t.y)));
  const at = p => {
    const q = px(p, z);
    return { x: q.x - left, y: q.y - top };
  };
  // garis jalur A-B
  if (b) {
    const pa = at(a),
      pb = at(b);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pa.x, pa.y);
    g.lineTo(pb.x, pb.y);
    g.strokeStyle = '#fff';
    g.lineWidth = 9;
    g.stroke();
    g.strokeStyle = '#e00000';
    g.lineWidth = 5;
    g.stroke();
  }
  const pa = at(a);
  penanda(g, pa.x, pa.y, 'A', '#1f4e78');
  if (b) {
    const pb = at(b);
    penanda(g, pb.x, pb.y, 'B', '#b30000');
  }
  // legenda koordinat (kiri atas)
  const baris = ['A  titik awal   : ' + fmtK(a)];
  if (b) baris.push('B  titik akhir : ' + fmtK(b), 'Garis merah = jalur pekerjaan');
  g.font = 'bold 20px monospace';
  const lw = Math.max(...baris.map(t => g.measureText(t).width)) + 24;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  kotak(g, 14, 14, lw, baris.length * 30 + 12);
  g.fill();
  g.strokeStyle = '#555';
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = '#000';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  baris.forEach((t, i) => {
    g.font = (i === 2 ? '' : 'bold ') + '20px monospace';
    g.fillText(t, 26, 14 + 22 + i * 30);
  });
  // arah utara (kanan atas)
  g.fillStyle = 'rgba(255,255,255,0.92)';
  kotak(g, W - 74, 14, 60, 80);
  g.fill();
  g.stroke();
  g.fillStyle = '#000';
  g.beginPath();
  g.moveTo(W - 44, 24);
  g.lineTo(W - 28, 64);
  g.lineTo(W - 44, 54);
  g.lineTo(W - 60, 64);
  g.closePath();
  g.fill();
  g.font = 'bold 20px sans-serif';
  g.textAlign = 'center';
  g.fillText('U', W - 44, 80);
  // skala (kanan bawah), mis. 0 - 50 - 100 m
  const m = mpp(mid.lat, z);
  const pilih = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000];
  let d = pilih[0];
  for (const x of pilih) if (x / m <= 280) d = x;
  const len = d / m;
  const bx = W - 70 - len,
    by = H - 40;
  g.fillStyle = 'rgba(255,255,255,0.92)';
  kotak(g, bx - 24, by - 36, len + 78, 62);
  g.fill();
  g.strokeStyle = '#555';
  g.stroke();
  g.fillStyle = '#000';
  g.fillRect(bx, by, len / 2, 8);
  g.fillStyle = '#fff';
  g.fillRect(bx + len / 2, by, len / 2, 8);
  g.strokeStyle = '#000';
  g.lineWidth = 2;
  g.strokeRect(bx, by, len, 8);
  g.fillStyle = '#000';
  g.font = 'bold 18px sans-serif';
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
  const lab = v => (v >= 1000 ? v / 1000 + ' km' : v + ' m');
  g.fillText('0', bx, by - 8);
  g.fillText(String(d / 2 >= 1000 ? d / 2000 : d / 2), bx + len / 2, by - 8);
  g.fillText(lab(d), bx + len, by - 8);
  // atribusi wajib OpenStreetMap (kiri bawah)
  const at1 = '© OpenStreetMap contributors';
  g.font = '15px sans-serif';
  const aw = g.measureText(at1).width + 16;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(0, H - 26, aw, 26);
  g.fillStyle = '#000';
  g.textAlign = 'left';
  g.fillText(at1, 8, H - 8);
  return { base64: cv.toDataURL('image/png').split(',')[1], width: W, height: H, zoom: z, meterPerPiksel: m };
}
module.exports = { parseKoord, fmtK, renderPeta, W, H };
