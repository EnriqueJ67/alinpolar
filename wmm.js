// Implementación del World Magnetic Model (WMM2025) en JavaScript puro.
// Port del algoritmo clásico GEOMAG de la NOAA (mismo algoritmo que geomag.py / GeomagnetismLibrary.c).
// Devuelve la declinación magnética (grados, Este positivo) para lat/lon/alt/fecha.

export function createWMM(cofText) {
  const MAXORD = 12;
  const N = MAXORD + 1;
  const mk = () => Array.from({ length: N }, () => new Float64Array(N));

  const c = mk(), cd = mk(), k = mk(), snorm = mk();
  const fn = new Float64Array(N), fm = new Float64Array(N);

  let epoch = 0;
  // --- Parseo del fichero .COF ---
  const lines = cofText.split(/\r?\n/);
  let first = true;
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('9999')) continue;
    const parts = t.split(/\s+/);
    if (first) {
      epoch = parseFloat(parts[0]);
      first = false;
      continue;
    }
    if (parts.length < 6) continue;
    const n = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
    const gnm = parseFloat(parts[2]), hnm = parseFloat(parts[3]);
    const dgnm = parseFloat(parts[4]), dhnm = parseFloat(parts[5]);
    if (m <= n && n <= MAXORD) {
      c[m][n] = gnm;
      cd[m][n] = dgnm;
      if (m !== 0) {
        c[n][m - 1] = hnm;
        cd[n][m - 1] = dhnm;
      }
    }
  }

  // --- Normalización de Schmidt (se hace una sola vez) ---
  snorm[0][0] = 1;
  for (let n = 1; n <= MAXORD; n++) {
    snorm[0][n] = snorm[0][n - 1] * (2 * n - 1) / n;
    let j = 2;
    for (let m = 0; m <= n; m++) {
      k[m][n] = ((n - 1) * (n - 1) - m * m) / ((2 * n - 1) * (2 * n - 3));
      if (m > 0) {
        const flnmj = ((n - m + 1) * j) / (n + m);
        snorm[m][n] = snorm[m - 1][n] * Math.sqrt(flnmj);
        j = 1;
        c[n][m - 1] = snorm[m][n] * c[n][m - 1];
        cd[n][m - 1] = snorm[m][n] * cd[n][m - 1];
      }
      c[m][n] = snorm[m][n] * c[m][n];
      cd[m][n] = snorm[m][n] * cd[m][n];
    }
    fn[n] = n + 1;
    fm[n] = n;
  }
  k[1][1] = 0;
  fm[0] = 0;

  // Constantes WGS84
  const A = 6378.137, B = 6356.7523142, RE = 6371.2;
  const A2 = A * A, B2 = B * B, C2 = A2 - B2, A4 = A2 * A2, B4 = B2 * B2, C4 = A4 - B4;

  /**
   * @param glat latitud geodésica en grados
   * @param glon longitud en grados (Este positivo)
   * @param altKm altitud sobre el elipsoide WGS84 en km
   * @param yearDec año decimal (p.ej. 2026.58)
   * @returns {dec, dip, ti, bh, bx, by, bz} dec = declinación en grados (Este +)
   */
  function field(glat, glon, altKm, yearDec) {
    const D2R = Math.PI / 180;
    const dt = yearDec - epoch;
    const rlat = glat * D2R, rlon = glon * D2R;
    const srlon = Math.sin(rlon), srlat = Math.sin(rlat);
    const crlon = Math.cos(rlon), crlat = Math.cos(rlat);
    const srlat2 = srlat * srlat, crlat2 = crlat * crlat;
    const alt = altKm;

    const sp = new Float64Array(N), cp = new Float64Array(N), pp = new Float64Array(N);
    const p = mk(), dp = mk(), tc = mk();
    sp[1] = srlon; cp[1] = crlon; sp[0] = 0; cp[0] = 1; pp[0] = 1;
    p[0][0] = 1; dp[0][0] = 0;

    // Geodésicas -> esféricas geocéntricas
    const q = Math.sqrt(A2 - C2 * srlat2);
    const q1 = alt * q;
    const q2 = ((q1 + A2) / (q1 + B2)) * ((q1 + A2) / (q1 + B2));
    const ct = srlat / Math.sqrt(q2 * crlat2 + srlat2);
    const st = Math.sqrt(1 - ct * ct);
    const r2 = alt * alt + 2 * q1 + (A4 - C4 * srlat2) / (q * q);
    const r = Math.sqrt(r2);
    const d = Math.sqrt(A2 * crlat2 + B2 * srlat2);
    const ca = (alt + d) / r;
    const sa = C2 * crlat * srlat / (r * d);

    for (let m = 2; m <= MAXORD; m++) {
      sp[m] = sp[1] * cp[m - 1] + cp[1] * sp[m - 1];
      cp[m] = cp[1] * cp[m - 1] - sp[1] * sp[m - 1];
    }

    const aor = RE / r;
    let ar = aor * aor;
    let br = 0, bt = 0, bp = 0, bpp = 0;

    for (let n = 1; n <= MAXORD; n++) {
      ar *= aor;
      for (let m = 0; m <= n; m++) {
        // Funciones de Legendre asociadas (cuasi-normalizadas Schmidt) por recursión
        if (n === m) {
          p[m][n] = st * p[m - 1][n - 1];
          dp[m][n] = st * dp[m - 1][n - 1] + ct * p[m - 1][n - 1];
        } else if (n === 1 && m === 0) {
          p[m][n] = ct * p[m][n - 1];
          dp[m][n] = ct * dp[m][n - 1] - st * p[m][n - 1];
        } else if (n > 1 && n !== m) {
          if (m > n - 2) { p[m][n - 2] = 0; dp[m][n - 2] = 0; }
          p[m][n] = ct * p[m][n - 1] - k[m][n] * p[m][n - 2];
          dp[m][n] = ct * dp[m][n - 1] - st * p[m][n - 1] - k[m][n] * dp[m][n - 2];
        }

        // Variación secular
        tc[m][n] = c[m][n] + dt * cd[m][n];
        if (m !== 0) tc[n][m - 1] = c[n][m - 1] + dt * cd[n][m - 1];

        const par = ar * p[m][n];
        let temp1, temp2;
        if (m === 0) {
          temp1 = tc[m][n] * cp[m];
          temp2 = tc[m][n] * sp[m];
        } else {
          temp1 = tc[m][n] * cp[m] + tc[n][m - 1] * sp[m];
          temp2 = tc[m][n] * sp[m] - tc[n][m - 1] * cp[m];
        }
        bt -= ar * temp1 * dp[m][n];
        bp += fm[m] * temp2 * par;
        br += fn[n] * temp1 * par;

        // Caso especial: polos geográficos
        if (st === 0 && m === 1) {
          if (n === 1) pp[n] = pp[n - 1];
          else pp[n] = ct * pp[n - 1] - k[m][n] * pp[n - 2];
          const parp = ar * pp[n];
          bpp += fm[m] * temp2 * parp;
        }
      }
    }
    bp = (st === 0) ? bpp : bp / st;

    // Rotación a componentes geodésicas (X norte, Y este, Z abajo)
    const bx = -bt * ca - br * sa;
    const by = bp;
    const bz = bt * sa - br * ca;
    const bh = Math.sqrt(bx * bx + by * by);
    const ti = Math.sqrt(bh * bh + bz * bz);
    const R2D = 180 / Math.PI;
    return {
      dec: Math.atan2(by, bx) * R2D,
      dip: Math.atan2(bz, bh) * R2D,
      ti, bh, bx, by, bz,
    };
  }

  return { field, epoch };
}

export function decimalYear(date) {
  const y = date.getUTCFullYear();
  const start = Date.UTC(y, 0, 1);
  const end = Date.UTC(y + 1, 0, 1);
  return y + (date.getTime() - start) / (end - start);
}
