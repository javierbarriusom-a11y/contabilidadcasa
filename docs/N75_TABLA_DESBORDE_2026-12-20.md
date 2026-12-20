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

- **Pendiente de Codex.** No se toca fuera de la cola en #883.
- Mientras tanto, a 390 px, en la Agenda y en «Ajustar» el hogar no ve las cifras de la vista previa antes de aplicar (sí el veredicto en texto: «El punto más
  bajo no baja», «baja, sin llegar al suelo… Quedan X € sobre el suelo»).
