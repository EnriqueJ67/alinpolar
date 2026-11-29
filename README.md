# AlinPolar — Alineación polar diurna

Web app (PWA) para poner en estación una montura ecuatorial a pleno día usando el
GPS y los sensores de orientación del móvil. Pensada para la Sky-Watcher Star
Adventurer GTi, pero sirve para cualquier montura ecuatorial.

**App publicada:** https://enriquej67.github.io/alinpolar/
(abrir en Chrome del móvil y «Añadir a pantalla de inicio» para instalarla como app;
los sensores y el GPS requieren HTTPS de primer nivel — no funciona incrustada en iframes).

## Ficheros

| Fichero | Descripción |
|---|---|
| `index.html` | La app completa, autocontenida (UI + WMM2025 + lógica de sensores). |
| `WMM2025.COF` | Coeficientes oficiales del World Magnetic Model 2025 (NOAA, válido hasta finales de 2029). |
| `wmm.js` | Implementación del WMM como módulo ES (la misma que va inline en `index.html`). |
| `test-wmm.mjs` | Test contra los valores oficiales NOAA: `node test-wmm.mjs` → `TEST OK`. |
| `sun.js` | Posición del Sol (algoritmo NOAA/Meeus, ~0,01°), la misma que va inline en `index.html`. |
| `test-sun.mjs` | Test contra efemérides de referencia: `node test-sun.mjs` → `TEST OK`. |

## Cómo funciona

- **Objetivo del eje AR:** azimut = norte verdadero (sur en hemisferio sur),
  altura = latitud + refracción atmosférica (fórmula de Bennett).
- **Norte verdadero:** la brújula del móvil da norte magnético; la app calcula la
  declinación magnética con el modelo WMM2025 a partir de la posición GPS y la fecha.
- **Dos modos de colocación del móvil:**
  - *Tumbado en la zapata* — pantalla arriba, canto superior hacia el polo (eje +Y
    del dispositivo, compensando la rotación de pantalla).
  - *Vertical en el buscador* — cámara trasera hacia el polo (eje −Z).
- **Calibración solar (recomendada):** apartado de la montura, se alinea el móvil
  tumbado con la sombra de un objeto vertical; con el GPS y la hora la app sabe el
  azimut del Sol y ancla a él el marco del **giroscopio** (`RelativeOrientationSensor`,
  o el `alpha` relativo en iOS). Desde ahí apunta sin magnetómetro, así que los
  motores y el acero de la montura no le afectan, y muestra cuánto se desvía la
  brújula en la montura. El giroscopio deriva: recalibrar cada ~10 min. Si el
  navegador no da giroscopio, se aplica una corrección fija a la brújula.
- **Dos fuentes que no se mezclan:** orientación absoluta (brújula) y relativa
  (giroscopio). La relativa nunca se usa como brújula: en Chrome Android el evento
  `deviceorientation` es relativo y su «norte» es arbitrario.
- **Offset de calibración:** tras una alineación nocturna perfecta, «Guardar offset»
  memoriza el error sistemático del móvil (por modo) y lo descuenta en adelante.
- Suavizado EMA sobre el vector de puntería, escala de diana adaptativa
  (30° → 10° → 3°), tema día/noche (rojo), wake lock y posición manual de respaldo.

## Regenerar `index.html` tras editar

El bloque `<script type="text/plain" id="wmm-cof">` contiene el COF inyectado. Si se
edita partiendo de una plantilla con el marcador `__WMM_COF__`, inyectar con:

```
node -e "const fs=require('fs');fs.writeFileSync('index.html',fs.readFileSync('index.html','utf8').replace('__WMM_COF__',fs.readFileSync('WMM2025.COF','utf8').trim()))"
```

## Notas de precisión

- La brújula de un móvil tiene un error típico de 1–3°; el truco del offset la
  convierte en repetible. Mantener el móvil lejos de motores e imanes de la montura.
- Actualizar `WMM2025.COF` cuando la NOAA publique el WMM2030.
