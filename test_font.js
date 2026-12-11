'use strict';
// Mendaftarkan font untuk gambar saat uji di Node (browser memakai font sistem).
// Atur FONT_PATH bila font tidak ditemukan otomatis.
const fs = require('fs');
const { GlobalFonts } = require('@napi-rs/canvas');
const candidates = [
  process.env.FONT_PATH,
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
  '/usr/share/fonts/TTF/DejaVuSans.ttf',
  '/Library/Fonts/Arial.ttf',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  'C:\\Windows\\Fonts\\arial.ttf',
].filter(Boolean);
const found = candidates.find(p => { try { return fs.existsSync(p); } catch (e) { return false; } });
if (found) GlobalFonts.registerFromPath(found, 'sans-serif');
module.exports = { font: found || null };
