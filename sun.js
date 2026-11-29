// Posición aparente del Sol (algoritmo NOAA / Meeus, precisión ~0,01°).
// La misma implementación va inline en index.html.
// Devuelve { az, alt } en grados: azimut desde el norte verdadero, hacia el
// este (sentido horario); altura geométrica (sin refracción).
export function sunPosition(date, lat, lon) {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const T = n / 36525;
  const L0 = 280.46646 + T * (36000.76983 + 0.0003032 * T);
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * D2R;
  const C = Math.sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T))
          + Math.sin(2 * M) * (0.019993 - 0.000101 * T)
          + Math.sin(3 * M) * 0.000289;
  const omega = (125.04 - 1934.136 * T) * D2R;
  const lambda = (L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) * D2R; // longitud aparente
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = (eps0 + 0.00256 * Math.cos(omega)) * D2R;               // oblicuidad corregida
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const gmst = 280.46061837 + 360.98564736629 * n + 0.000387933 * T * T - T * T * T / 38710000;
  const H = (gmst + lon) * D2R - ra;                                   // ángulo horario local
  const phi = lat * D2R;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(H));
  return { az: ((az * R2D) % 360 + 360) % 360, alt: alt * R2D };
}
