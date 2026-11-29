import { sunPosition } from './sun.js';

// Referencia: astronomy-engine (VSOP87, sin refracción). [fecha UTC, lat, lon, az, alt]
const cases = [
  ['2026-11-29T11:30:00Z', 40.4168, -3.7038, 171.314, 27.585],  // Madrid, mediodía de invierno
  ['2026-06-21T15:00:00Z', 41.39, 2.17, 260.016, 47.303],       // Barcelona, tarde de verano
  ['2026-03-20T09:00:00Z', 28.12, -15.43, 103.988, 24.153],     // Gran Canaria, mañana de equinoccio
  ['2026-12-21T02:00:00Z', -33.87, 151.21, 351.217, 79.453],    // Sídney, Sol casi cenital
];
let ok = true;
for (const [t, lat, lon, az, alt] of cases) {
  const s = sunPosition(new Date(t), lat, lon);
  const dAz = Math.abs(((s.az - az + 540) % 360) - 180) * Math.cos(alt * Math.PI / 180);
  const dAlt = Math.abs(s.alt - alt);
  const pass = dAz < 0.03 && dAlt < 0.03;
  ok &&= pass;
  console.log(t, `az ${s.az.toFixed(3)} (ref ${az})`, `alt ${s.alt.toFixed(3)} (ref ${alt})`, pass ? 'ok' : 'FALLO');
}
console.log(ok ? 'TEST OK' : 'TEST FALLIDO');
process.exit(ok ? 0 : 1);
