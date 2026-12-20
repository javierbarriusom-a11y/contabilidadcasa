# N75 · La tabla «Qué pasará con el suelo» se corta a 390 px (20/12/2026)

> Hallazgo de PV-6 (`docs/PV6_COLA_FECHAS.md` §8 f), documentado aparte a petición de Codex en la revisión de #883 («Documenta N75 aparte»).
> **No se arregla en #883**: allí solo se anula dentro de la cola de PV-6. Queda **pendiente de Codex** (presentación compartida de N75).
> Sin numeración N nueva: es un defecto de N75 (vista previa antes de aplicar, `previsionV2VistaPrevia`), no una función.

## 1. Problema

La vista previa de N75 («Qué pasará con el suelo»: punto más bajo antes/después/diferencia, cuenta corriente con mínimo y saldo a 12 meses) se pinta como
`<table class="prev-v2-vista-tabla">`. Esa clase no fija `min-width`, así que hereda la regla genérica de `styles.css`:

```css
table { width: 100%; border-collapse: collapse; min-width: 1120px; font-size: 13px; }
```

A 390 px la tabla mide 1.120 px. Ningún contenedor intermedio tiene `overflow-x` (ni `auto` ni `hidden`), así que la caja que la contiene se estira con
ella, y quien recorta es la página (`html { overflow-x: hidden }`, `body { overflow-x: clip }`). Resultado: **no hay barra de desplazamiento ni
desborde medible en `document.documentElement.scrollWidth`** (390), pero **las columnas «Ahora», «Después» y «Diferencia» quedan fuera de la pantalla y no
se pueden ver de ninguna forma**; solo se leen los títulos de fila («Punto más bajo», «Saldo a 12 meses»). Es justo la cifra que se pide mirar antes de
aplicar. Por eso las pruebas que miran `scrollWidth <= innerWidth` (p. ej. `tests/n170-fijar-dia.spec.cjs`) pasan en verde con el defecto.

## 2. Dónde ocurre (medido)

Medido el 20/12/2026 con Playwright (Chromium, 390 × 844 px), `dist` de la rama `claude/pv6-cola-fechas` en 38a876be + cambios de esta revisión, datos
ficticios (los mismos que siembran `tests/n170-fijar-dia.spec.cjs` y `tests/n162-ajustes-hechos.spec.cjs`):

| Recorrido | Cómo se llega | `min-width` calculado | Ancho de la tabla | Borde derecho | Contenedor | Recorte |
|---|---|---|---|---|---|---|
| Agenda, «Fijar el día de cargo» (N170) | `?v3=1&agenda=1#plan` › Previsión › Agenda 90 días › abrir una línea con día estimado › «Ver qué pasa» | 1120px | 1.120 px | 1.162 px | `.prev-v2-ajuste.prev-v2-dia-cambio`, estirado hasta 1.175 px (también corta su párrafo «Qué ocurrirá…») | ninguno hasta `html`/`body` |
| «Ajustar» (N75/N162) | `?v3=1#plan` › Previsión › «Ajustar» de una partida (+50 €; en la medición se pulsa con un botón `data-prevision-v2-ajustar` sembrado, como hace `tests/n162-ajustes-hechos.spec.cjs`) | 1120px | 1.120 px | 1.168 px | `.prev-v2-ajuste` (355 px; la tabla se sale de él) | ninguno hasta `html`/`body` |
| Cola de fechas (PV-6) | `?v3=1#plan` › Previsión › «Fechas por confirmar» | 0 (anulado) | cabe | dentro de la tarjeta | `.cola-fechas` | — (probado en `tests/pv6-cola-fechas.spec.cjs`: «nada se sale de la tarjeta») |

Capturas de la medición (no se suben: son de la sesión): en los dos casos se ve la caja verde/ámbar con «Punto más bajo» y «Saldo a 12 meses» y ninguna
cifra.

No medido (mismo componente, misma causa previsible): el resto de llamadas a `previsionV2VistaPrevia` —«Usar lo medido» del gasto variable,
«Usar el día N» (N55/N128, en «¿Me fío?»), el movimiento puntual nuevo (N96/N176) y Deuda › Contratos (`views/deuda.js`)— y los anchos de escritorio
(a 1280 px la tabla también pide 1.120 px, más que muchas tarjetas).

## 3. Causa

`tema-v2.css` (bloque N75, `:root[data-tema="v2"] .prev-v2-vista-tabla`) pone `width: 100%` pero no `min-width: 0`, a diferencia de las demás tablas del
tema v2, que anulan la regla genérica (`tema-v2.css` y `styles.css` lo dicen en sus comentarios: «anula el `table { min-width: 1120px }` genérico, E20-1»).

## 4. Propuesta de arreglo (para Codex)

1. En el bloque N75 de `tema-v2.css`, `:root[data-tema="v2"] .prev-v2-vista-tabla { min-width: 0; }` y celdas con `white-space: normal;
   overflow-wrap: anywhere;` (lo que PV-6 ya hace solo dentro de `.cola-fechas`). Después, el bloque de PV-6 sobra y se puede quitar.
2. Con el tema clásico, comprobar si la vista previa se pinta (hoy solo existe con el tema v2 y `?v3=1`).
3. Prueba: no basta `scrollWidth`; medir que el borde derecho de cada `th`/`td` de `.prev-v2-vista-tabla` queda dentro de su contenedor a 390 px, en la Agenda
   y en «Ajustar» (como hace `tests/pv6-cola-fechas.spec.cjs` con la tarjeta de la cola), y añadir la vista previa a `npm run test:mobile-overflow` si se
   puede abrir desde una ruta.
4. Riesgo: bajo (solo CSS de una tabla de 3 columnas y 2-4 filas); cambia la presentación de una vista compartida y por eso es de Codex.

## 5. Estado

**Arreglado el 20/12/2026 en la rama `claude/n75-tabla-vista-previa` (PR separada, aprobada por Codex en #854: «min-width 0 y ajuste de celdas limitado a
la tabla compartida»). Pendiente de su revisión.** Lo anterior (§1-§4) queda como el hallazgo.

### 5.1 Qué se ha hecho

- `tema-v2.css`, bloque N75 (`:root[data-tema="v2"] .prev-v2-vista-tabla`): `min-width: 0` y celdas con `white-space: normal`. Los títulos (`th`) con
  `overflow-wrap: anywhere`; las cifras (`td`) con `overflow-wrap: break-word`. No se toca la regla genérica `table` ni ninguna otra tabla.
- **Desviación de §4, medida:** con `overflow-wrap: anywhere` también en las cifras, a 390 px la cola de PV-6 partía «−2.333.467 €» en dos líneas, y con
  solo `min-width: 0` los títulos de fila acababan letra a letra («P/u/n/t/o…») y una cifra de 8 dígitos salía de la caja en «Ajustar». Por eso, solo en
  esta tabla:
  - `break-word` en las cifras (no rebaja su ancho mínimo: no se parten mientras quepan);
  - **hasta 600 px, cada fila en dos líneas**: su título arriba, a todo lo ancho, y debajo Ahora | Después | Diferencia bajo sus títulos de columna
    (`tr` en rejilla de 3 columnas iguales). Mismas celdas, mismo orden, `caption` y `scope`; la cabecera vacía «Medida» queda solo para el lector de
    pantalla. La prueba comprueba con roles ARIA que sigue siendo una tabla (tabla con nombre, «Punto más bajo» como título de fila, Ahora/Después/
    Diferencia como títulos de columna, celdas);
  - **hasta 420 px, las cifras a 0,8rem** (12,8 px; mínimo N115 de 11 px): así cabe entera «−1.234.567 €» con su «€» en ~95 px por columna. Una cifra de
    8 dígitos («−14.798.996 €») cabe con sus dígitos enteros y el «€» en la línea de abajo.
  Es presentación de una vista compartida: **Codex decide en la revisión si la acepta así** (alternativa: quedarse con §4 literal y aceptar títulos letra
  a letra o cifras partidas a 390 px).
- El bloque de PV-6 (`.cola-fechas .prev-v2-vista-tabla`) sobraba y se ha quitado; `tests/pv6-cola-fechas.spec.cjs` sigue en verde (6/6, incluida «nada
  se sale de la tarjeta» y axe en la cola).
- `index.html`: `tema-v2.css?v=20261214n145c869-f2hoy-f4-pv6b-ventana-pv5-n75`.
- **Tema clásico (comprobado):** la vista previa no se pinta. `previsionV2VistaPrevia` devuelve `html: ""` si no hay `data-tema="v2"` y `?v3=1`
  (`previsionV2V3()`); con `?tema=clasico&v3=1` no hay ninguna `.prev-v2-vista-tabla`. La prueba lo fija.
- No se ha añadido la vista previa a `npm run test:mobile-overflow`: esa herramienta visita pantallas por ruta y la vista previa solo se abre pulsando
  (Agenda, «Ajustar», cola). La cubre la prueba nueva.

### 5.2 Prueba

`tests/n75-tabla-vista-previa.spec.cjs` (proyecto e2e, 7 pruebas; datos ficticios con importes de 7 cifras y decimales: 1.234.567,89 €, 2.345.678,91 € y un
ajuste de +1.234.567,89 €/mes). A 390 y 1440 px, en Agenda «Fijar el día de cargo», «Ajustar» y la cola de PV-6: el borde de **cada** `th`/`td` dentro de la
vista previa, de su contenedor, de cada antepasado hasta `#planPrevisionV2` y de la ventana; ninguna celda recorta su contenido; los dígitos de cada cifra en
una sola línea (y, hasta 7 dígitos, con su «€»); con el teclado (Intro para abrir, Tab) se llega a «Aplicar»/«Confirmar» sin que el foco caiga en `<body>`;
con las cifras ocultas, ningún importe; abrir la vista previa y tabular no escribe en el almacenamiento (las mismas claves excluidas que PV-6). Más el
tema clásico.

Con el CSS de `main` falla: **5 de 7** (Agenda 390 y 1440, Ajustar 390 y 1440, cola 390 por cifra partida); pasan la cola a 1440 y el clásico. Con el
arreglo: **7 de 7**.

### 5.3 Mediciones (Chromium de Playwright, tema por defecto, `?v3=1`)

| Recorrido | Ancho | `main`: min-width · tabla · borde derecho · contenedor | Arreglo: min-width · tabla · borde derecho · contenedor |
|---|---|---|---|
| Agenda «Fijar el día de cargo» | 390 | 1120px · 1.120 · 1.171 · 1.146 (estirado) | 0 · 297 · 348 · 323 |
| Agenda «Fijar el día de cargo» | 1440 | 1120px · 1.120 · 1.552 (> 1.440) · 1.146 | 0 · 945 · 1.377 · 971 |
| «Ajustar» | 390 | 1120px · 1.120 · 1.168 · 320 | 0 · 294 · 342 · 320 |
| «Ajustar» | 1440 | 1120px · 1.120 · 1.463 (> 1.440) · 1.060 | 0 · 1.034 · 1.377 · 1.060 |
| Cola de PV-6 | 390 | 0 (anulado en la cola) · 334 · 362 · 362, cifra de 7 dígitos partida | 0 · 334 · 362 · 362, enteras |
| Cola de PV-6 | 1440 | 0 · 1.074 · 1.397 · 1.102 | igual |

A 1440 px también se salía de la ventana en Agenda y «Ajustar» (el «no medido» de §2).

### 5.4 Observado de paso, sin tocar

- En la Agenda sembrada de la prueba, alternar el ojo (cifras ocultas) guarda el estado completo (`canonicalDecisionsV1`, `canonicalLedgerV1`,
  `scenarioSettings`). No lo provoca la vista previa (abrirla y tabular no escribe); la prueba comprueba la escritura antes de pulsar el ojo.
- No medido: «Usar lo medido» del gasto variable, «Usar el día N» (¿Me fío?), el movimiento puntual (N96/N176) y Deuda › Contratos. Usan la misma tabla y la
  misma regla, así que heredan el arreglo; no tienen prueba propia de N75.
