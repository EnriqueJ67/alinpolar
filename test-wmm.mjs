import { readFileSync } from 'node:fs';
import { createWMM } from './wmm.js';

const cof = readFileSync('./WMM2025.COF', 'utf8');
const wmm = createWMM(cof);

// Valor de test oficial NOAA WMM2025: lat 43N, lon 93E, alt 65 km, 2025.0
// Esperado: X=24299.85 Y=210.52 Z=50037.92 F=55626.62 D=0.4964 I=64.0966
const r = wmm.field(43, 93, 65, 2025.0);
console.log('epoch:', wmm.epoch);
console.log('bx(N):', r.bx.toFixed(3), 'esperado 24299.853');
console.log('by(E):', r.by.toFixed(3), 'esperado 210.517');
console.log('bz(D):', r.bz.toFixed(3), 'esperado 50037.924');
console.log('F:    ', r.ti.toFixed(3), 'esperado 55626.621');
console.log('D:    ', r.dec.toFixed(4), 'esperado 0.4964');
console.log('I:    ', r.dip.toFixed(4), 'esperado 64.0966');

const ok = Math.abs(r.dec - 0.4963584605572848) < 1e-6
  && Math.abs(r.dip - 64.09661390135923) < 1e-6
  && Math.abs(r.bx - 24299.85307628114) < 1e-3
  && Math.abs(r.by - 210.51706617299905) < 1e-3
  && Math.abs(r.bz - 50037.923996804515) < 1e-3;
console.log(ok ? 'TEST OK' : 'TEST FALLIDO');

// Sanity: declinación en Madrid a mediados de 2026 (debería estar cerca de 0°)
const madrid = wmm.field(40.4168, -3.7038, 0.65, 2026.58);
console.log('Madrid 2026.58 D =', madrid.dec.toFixed(2), '°');
process.exit(ok ? 0 : 1);
