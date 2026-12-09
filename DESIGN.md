---
name: Finanzas Casa
description: Panel de finanzas del hogar. Sobrio, numérico, honesto con lo que no sabe.
colors:
  e19-canvas: "#f4f5f2"
  e19-surface: "#ffffff"
  e19-surface-soft: "#f7f8f6"
  e19-surface-sunken: "#eef1ee"
  e19-border: "#e1e5e1"
  e19-border-strong: "#d5dbd6"
  e19-ink: "#111814"
  e19-heading: "#111814"
  e19-muted: "#56615b"
  e19-faint: "#8c958f"
  e19-eyebrow: "#56615b"
  e19-accent: "#0e3b32"
  e19-accent-hover: "#0a2e27"
  e19-accent-hover-bg: "#0a2e27"
  e19-accent-ink: "#ffffff"
  e19-accent-soft: "#ddebe4"
  e19-accent-soft-border: "#c5dacf"
  e19-accent-strong: "#0e3b32"
  e19-forecast: "#2b59c3"
  e19-success: "#1b7a4b"
  e19-success-soft: "#e1f1e7"
  e19-success-soft-border: "#c3e1cd"
  e19-warning: "#8f5a00"
  e19-warning-soft: "#fbf1dc"
  e19-warning-soft-border: "#ebd7a8"
  e19-warning-badge-ink: "#6b4400"
  e19-debt: "#8a4b33"
  e19-debt-soft: "#f6ece3"
  e19-debt-soft-border: "#ead8c9"
  e19-danger: "#b3361f"
  e19-danger-soft: "#fdf3f1"
  e19-danger-soft-border: "#f3d3cc"
  sidebar: "#0e3b32"
  hero-strong: "#0e3b32"
  blue: "#2b59c3"
  teal: "#0e6b4f"
  green: "#1b7a4b"
  red: "#b3361f"
  amber: "#8f5a00"
  violet: "#5b4bb8"
  chart-muted-line: "#8c958f"
  focus-ring: "#2b59c3"
  v2-texto-positivo: "#1a7447"
  v2-texto-negativo: "#b3361f"
  v2-texto-kicker: "#0e6b4f"
  v2-texto-ok: "#1a7447"
  v2-texto-sobre-ink: "#ffffff"
  v2-texto-sobre-teal: "#ffffff"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: "clamp(48px, 13vw, 64px)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.035em"
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    fontFeature: "\"tnum\""
  body-compact:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "\"tnum\""
  meta:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"SF Pro Text\", \"Segoe UI\", system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
  label:
    fontFamily: "ui-monospace, \"SF Mono\", Menlo, Consolas, monospace"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.1em"
rounded:
  sm: "10px"
  md: "14px"
  lg: "16px"
  sheet: "24px"
  pill: "999px"
spacing:
  "4": "4px"
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "32": "32px"
components:
  button-primary:
    backgroundColor: "{colors.e19-accent}"
    textColor: "{colors.e19-accent-ink}"
    typography: "{typography.body-compact}"
    rounded: "{rounded.sm}"
    padding: "9px 14px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.e19-accent-hover-bg}"
    textColor: "{colors.e19-accent-ink}"
  button-secondary:
    backgroundColor: "{colors.e19-surface}"
    textColor: "{colors.e19-ink}"
    rounded: "{rounded.sm}"
    padding: "9px 14px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.e19-surface-sunken}"
  card:
    backgroundColor: "{colors.e19-surface}"
    textColor: "{colors.e19-ink}"
    rounded: "{rounded.lg}"
  card-conclusion:
    backgroundColor: "{colors.e19-accent-soft}"
    textColor: "{colors.e19-ink}"
    rounded: "{rounded.lg}"
  kpi:
    backgroundColor: "{colors.e19-surface}"
    textColor: "{colors.e19-ink}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  badge-neutral:
    backgroundColor: "{colors.e19-surface-sunken}"
    textColor: "{colors.e19-muted}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-success:
    backgroundColor: "{colors.e19-success}"
    textColor: "{colors.e19-accent-ink}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-warning:
    backgroundColor: "{colors.e19-warning-soft}"
    textColor: "{colors.e19-warning-badge-ink}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-danger:
    backgroundColor: "{colors.e19-danger-soft}"
    textColor: "{colors.e19-danger}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  pending-line:
    textColor: "{colors.e19-ink}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
  segmented:
    backgroundColor: "{colors.e19-surface-sunken}"
    padding: "4px"
  segmented-item:
    padding: "7px 16px"
    height: "36px"
  sheet:
    backgroundColor: "{colors.e19-surface}"
    textColor: "{colors.e19-ink}"
    rounded: "{rounded.sheet}"
  nav-bottom:
    backgroundColor: "{colors.e19-surface}"
    textColor: "{colors.e19-muted}"
    height: "58px"
  nav-bottom-active:
    backgroundColor: "{colors.e19-accent-soft}"
    textColor: "{colors.e19-ink}"
---

# Design System: Finanzas Casa

> **Qué capa manda.** La autoridad visual es el **tema v2** (`<html data-tema="v2">`, que fija `tema-v2.js` y es el de por
> defecto desde el 19/10/2026). Los tokens normativos son los de `design-tokens.css` **tal como los redefine `tema-v2.css`**
> bajo `:root[data-tema="v2"]` (claro) y sus dos bloques de oscuro. El orden de la cascada es `styles.css` (base clásica) →
> `design-tokens.css` (familia `--e19-*` y componentes `.e19-*`) → hojas de pantalla → `rediseno-v3.css` (solo con `?v3=1`) →
> `tema-v2.css` (la última, la de los tokens). Los valores de la cabecera YAML son los del v2 en **claro**; los de oscuro
> están en la tabla de Colores. El tema clásico (`?tema=clasico`, navy `#293e5e` y fuente Inter) es una **capa heredada**
> que se mantiene como red de seguridad: no es referencia para nada nuevo. Donde este documento discrepe de
> `docs/rediseno/HANDOFF.md`, del PDF de Claude Design o de `docs/E19_SISTEMA_DISENO.md`, mandan el CSS publicado y
> `docs/rediseno/ESTADO.md` (§3 decisiones, §4 desviaciones).

## Overview

**Creative North Star: "Sobrio, numérico, honesto con lo que no sabe"**

Es el titular de `docs/rediseno/referencias/png/Sistema.png`, la lámina que el hogar aprobó, y el CSS lo cumple. La app es
una herramienta de cocina, no un escaparate: un fondo gris verdoso casi blanco (`e19-canvas`), hojas blancas con un borde
fino, tinta casi negra con un punto de verde y un único verde bosque profundo (`e19-accent`) para la marca y para la acción.
Todo lo demás es semántica: azul para lo previsto, tinta para lo real, ámbar para lo estimado o por vigilar, terracota para la
deuda y rojo solo para lo que rompe una regla del hogar.

La protagonista de cada pantalla es una cifra. Va grande (48 a 64 px), en negrita, con interletraje cerrado y cifras
tabulares en toda la app, para que «8.310 €» se alinee sobre «12.000 €» sin tocar cada componente. Alrededor de ella, como
mucho tres decisiones y una acción primaria. Lo que no tiene datos no ocupa pantalla: se pliega a una línea discontinua que
dice qué falta y lleva al sitio donde se arregla.

La densidad es media en Hoy y alta en las tablas (Movimientos, Partidas, Contratos), donde rige el cuerpo compacto de
13,5 px. El sistema es casi plano: las tarjetas descansan sobre una sombra de un píxel y un borde; la sombra de verdad se
reserva a hojas, diálogos y menús.

**Key Characteristics:**
- Una cifra protagonista por pantalla, en tinta, con su estado (real, estimado o sin dato) dicho por forma y no solo por color.
- Verde sólido = acción; tinte verde claro = conclusión. Nunca al revés.
- Azul = previsto, tinta = real, rojo = solo lo que rompe una regla del hogar.
- Fuente del sistema (San Francisco en Apple), sin peticiones a terceros, cifras tabulares en todo.
- Plano por defecto; profundidad solo en lo que flota (hojas, diálogos, menús, avisos).
- Claro y oscuro con el mismo compromiso de contraste (texto ≥ 4,5:1), comprobado por pruebas.

## Colors

Paleta de tierra y bosque sobre papel gris verdoso: un acento de marca, cinco colores con significado fijo y neutros que
apenas se notan.

Las dos familias de tokens conviven con los mismos valores en el v2: `--bg` = `e19-canvas`, `--surface` = `e19-surface`,
`--surface-soft` = `e19-surface-soft`, `--ink` = `e19-ink`, `--muted` = `e19-muted`, `--line` = `e19-border`. Las pantallas
`.e19-*` leen `--e19-*`; las heredadas leen la familia corta. Para código nuevo, la familia `--e19-*` primero.

### Primary
- **Verde bosque** (`e19-accent`): navegación, marca y la acción primaria. Fondo de `.e19-btn-primary`, barra lateral
  (`sidebar`) y tarjeta héroe siempre oscura (`hero-strong`). En hover baja a **Verde bosque profundo** (`e19-accent-hover-bg`).
- **Tinte de bosque** (`e19-accent-soft`, borde `e19-accent-soft-border`): fondo de las conclusiones (tarjetas que se leen,
  no se pulsan), del destino activo de la barra inferior y de la fila elegida.

### Secondary
- **Azul previsto** (`e19-forecast` = `blue`): todo lo que es previsión, en cifras y gráficos (marca de «lo esperado al día
  17», líneas de plan y escenarios). También es el anillo de foco en claro (`focus-ring`).

### Tertiary (semánticos)
- **Verde hoja** (`e19-success` = `green`): logrado, dentro de lo asignado. Su versión de texto es `v2-texto-positivo`.
- **Ocre** (`e19-warning` = `amber`): estimado, por vigilar. En insignias, el texto va en `e19-warning-badge-ink`.
- **Terracota** (`e19-debt`): deuda; solo en la sección de deuda y sus resúmenes.
- **Rojo ladrillo** (`e19-danger` = `red`): bajo el suelo, reserva rota, gasto por encima de lo asignado. Texto en
  `v2-texto-negativo`.
- **Verde petróleo** (`teal`): fondo de algunos botones heredados con texto blanco (`v2-texto-sobre-teal`) y color de los
  antetítulos heredados (`v2-texto-kicker`).
- **Violeta** (`violet`): solo series de gráficos heredados. No tiene significado propio; no extender.

Cada semántico tiene su pareja `-soft` (fondo pálido) y `-soft-border`, para avisos y chips donde el texto va en el color
pleno encima.

### Neutral
- **Papel** (`e19-canvas`): fondo de la app.
- **Hoja** (`e19-surface`): tarjetas, hojas, la barra inferior. **Hoja suave** (`e19-surface-soft`): cabeceras de tabla,
  filas pares. **Hoja hundida** (`e19-surface-sunken`): pista del control segmentado, insignia neutra, hover del botón
  secundario.
- **Filo** (`e19-border`) y **Filo marcado** (`e19-border-strong`): bordes de tarjeta, separadores, borde discontinuo de lo
  que falta, borde del botón secundario.
- **Tinta** (`e19-ink`, también `e19-heading`): texto y cifra real. **Tinta segunda** (`e19-muted`, también `e19-eyebrow`):
  secundario, unidades, metadatos (6,3:1 sobre la hoja). **Tinta tenue** (`e19-faint`, `chart-muted-line`): ejes y líneas de
  apoyo de gráficos, nunca texto que haya que leer.

### Oscuro

Dos bloques idénticos en `tema-v2.css`: `@media (prefers-color-scheme: dark)` sobre `:root[data-tema="v2"]:not([data-theme="light"])`
y el forzado `:root[data-tema="v2"][data-theme="dark"]`. Cualquier cambio de oscuro se hace en los dos.

| Token | Oscuro | Token | Oscuro |
|---|---|---|---|
| `e19-canvas` / `bg` | `#111614` | `e19-accent` | `#7fd3b0` |
| `e19-surface` / `surface` | `#1a201d` | `e19-accent-hover(-bg)` | `#9fe0c4` |
| `e19-surface-soft` | `#202724` | `e19-accent-ink` | `#0b1f1a` |
| `e19-surface-sunken` | `#161c19` | `e19-accent-soft` | `#1d332b` |
| `e19-border` / `line` | `#2c3531` | `e19-accent-soft-border` | `#2c4a3f` |
| `e19-border-strong` | `#3a4540` | `e19-accent-strong` / `hero-strong` | `#123d33` |
| `e19-ink` / `e19-heading` | `#e8edea` | `sidebar` | `#0b1f1a` |
| `e19-muted` / `e19-eyebrow` | `#9ca8a1` | `blue` | `#5a84e0` |
| `e19-faint` | `#7d8983` | `focus-ring` | `#f2bf4f` |
| `e19-success` | `#5fc08a` | `teal` / `green` / `red` | `#2e9c78` / `#3f9467` / `#d0645a` |
| `e19-warning` (y su badge-ink) | `#e2b14f` | `amber` / `violet` | `#b98328` / `#8475dd` |
| `e19-debt` | `#d79a80` | `e19-danger` | `#f08a7a` |
| `v2-texto-positivo` | `#48a976` | `v2-texto-negativo` | `#d88078` |
| `v2-texto-kicker` | `#32aa83` | `v2-texto-ok` | `#5fc08a` |
| `v2-texto-sobre-teal` | = `e19-accent-ink` | `v2-texto-sobre-ink` | = `surface` (se resuelve solo) |

Los `-soft` semánticos se invierten en oscuro (fondo oscuro teñido: `#18291f`, `#2e2512`, `#2e221c`, `#2f1d1a`; bordes
`#284534`, `#4a3c1d`, `#4a362c`, `#4d2c27`) para que el texto en su color siga leyéndose encima. En oscuro el acento es
claro, así que lo que lleve fondo `e19-accent` pone el texto en `e19-accent-ink`, nunca en blanco fijo.

### Named Rules

**The Solid Means Act Rule.** El verde sólido (`e19-accent`) es solo para lo que se pulsa. Lo que se lee (cifras clave,
«Qué se recalcula al guardar», «Hasta el siguiente ingreso») va en tarjeta `e19-accent-soft` con la cifra en tinta.

**The Blue Is Tomorrow Rule.** Azul para lo previsto y tinta para lo real, para que un gráfico se lea sin leyenda. El azul no
se usa como color de enlace genérico ni de decoración.

**The Red Is a Broken Rule Rule.** El rojo nunca marca un simple gasto: solo lo que rompe una regla del hogar (suelo,
reserva, gasto por encima de lo asignado).

**The Text Token Rule.** Un color que hace de texto sale de los tokens de texto (`v2-texto-positivo`, `-negativo`, `-kicker`,
`-ok`, `-sobre-ink`, `-sobre-teal`), no del token de fondo del mismo tono. En oscuro el texto es deliberadamente más claro
que la muestra de la paleta (`#d88078` frente a `#d0645a`): los de la paleta siguen como fondo porque llevan blanco encima.

## Typography

**Display Font:** fuente del sistema (`-apple-system`, `SF Pro Text`, con `Segoe UI` y `system-ui` de respaldo)
**Body Font:** la misma
**Label/Mono Font:** `ui-monospace`, `SF Mono`, Menlo, Consolas

**Character:** San Francisco en el iPhone y el Mac: neutra, con cifras tabulares nativas y sin una sola petición a terceros
(la lámina dibuja Geist; se cambió por privacidad, `ESTADO.md` §4). La monoespaciada solo aparece en las etiquetas que nombran
una cifra.

`font-variant-numeric: tabular-nums` se aplica a `body`, `input`, `button` y `select` en todo el v2.

### Hierarchy
- **Display** (700, `clamp(48px, 13vw, 64px)`, interlínea 1, −0,035em): la cifra protagonista de la pantalla (Hoy). En
  negativo pasa a `e19-danger`. Si no cabe, parte (`overflow-wrap: anywhere`) antes que pisar a sus vecinas.
- **Headline** (700, 32 px, 1,05, −0,03em): el título de pantalla («Movimientos», «Hoy»). Plan lo lleva a 34 px.
- **Title** (700, 19 px): cabecera de sección o de tarjeta («Decidir esta semana»). La lámina pide 650; el CSS usa 700.
- **Cifra de apoyo** (700, 20–22 px): las cifras secundarias junto a la protagonista y en filas de resumen. Sin token propio.
- **Body** (400, 15 px, `--e19-text-md`): frases y explicaciones. La frase bajo la cifra de Hoy va a 16 px con `max-width: 34em`.
- **Body compacto** (400, 13,5 px, interlínea 1,4, `--e19-text-base`): **solo** tablas y listas densas (desviación D-N56 f).
  También es el tamaño de los botones `.e19-btn`.
- **Meta** (400, 12,5 px, `--e19-text-sm`): «estimado · calendario · hoy», fuente y edad del dato.
- **Label** (600, 11 px, +0,1em, mayúsculas): cabeceras de tabla y la etiqueta que nombra una cifra («SALDO CAIXABANK»). En
  Hoy va en monoespaciada a 12 px. Es el suelo del sistema.

La escala `--e19-text-*` de `design-tokens.css` (11 / 11,5 / 12,5 / 13,5 / 15 / 17 / 22 / 28) **no la redefine** el v2: sigue
vigente bajo el tema nuevo. Display, headline y title son literales en las reglas de pantalla de `tema-v2.css`.

### Named Rules

**The Eleven Pixel Floor Rule.** Nada que se lea o se toque baja de 11 px. `small` va a `max(11px, 0.8em)` y las insignias,
que en el PDF iban a 10,5, a 11. Lo vigila `tests/n115-contraste-v2.spec.cjs`.

**The Label Names a Figure Rule.** La etiqueta en mayúsculas existe para nombrar la cifra que tiene debajo o la columna que
encabeza. No se pone como antetítulo decorativo encima de un título: el propio v2 oculta los antetítulos heredados en las
cabeceras que rediseña (Plan).

## Layout

Columna única en el móvil (referencia 390 × 844) y dos zonas en escritorio (referencia 1440 × 900): barra lateral verde a la
izquierda y contenido; en las pantallas con resumen, columna principal y columna de apoyo a la derecha.

- **Cortes observados:** 860 px (por debajo: barra inferior de cinco destinos, menú lateral plegado; por encima: barra
  lateral), 640 px (ajustes de móvil en componentes E19), 1024 px y 1500 px (la cabecera de Hoy pone cifra y cifras de apoyo
  lado a lado solo desde 1500 px; entre 1024 y 1499 apila, como en el móvil), 359 px (pantallas muy estrechas).
- **Márgenes de página:** la lámina dice 16 px en el móvil y 32 en escritorio; en la práctica los da `main` de `styles.css`,
  `clamp(16px, 1.65vw, 28px)` arriba y `clamp(18px, 2vw, 38px)` a los lados, con 42 px abajo, y el v2 no lo redefine.
- **Ritmo:** escala de 4 en 4 (4 · 8 · 12 · 16 · 20 · 24 · 32). En el CSS mandan 8 y 12; 6, 10 y 14 también aparecen a menudo
  (padding de tarjeta 14 × 16, de botón 9 × 14). No hay tokens de espaciado: los valores son literales.
- **Barra inferior:** en el móvil, la última línea de cada pantalla deja `66px + safe-area` libres y los avisos suben por encima.
- **Una pantalla, una pregunta:** una cifra, como mucho tres decisiones visibles y un botón primario.

## Elevation & Depth

Plano por defecto, con capas tonales: papel → hoja → hoja hundida. Las tarjetas se separan del fondo por un borde de 1 px y
una sombra de un píxel casi invisible. La sombra de verdad es para lo que flota sobre el contenido.

### Shadow Vocabulary
- **Reposo de tarjeta** (`--e19-shadow-card`: `0 1px 2px rgba(17, 24, 20, 0.05)`; oscuro `rgba(0,0,0,0.4)`): toda `.e19-card`.
- **Emergente** (`--e19-shadow-pop`: `0 6px 18px rgba(17, 24, 20, 0.1)`; oscuro `0.5`): menús, popovers, avisos.
- **Sombra suave heredada** (`--shadow-soft`: `0 6px 18px rgba(17, 24, 20, 0.05)`) y **sombra heredada** (`--shadow`:
  `0 12px 32px rgba(17, 24, 20, 0.08)`): paneles de la familia clásica bajo el v2.
- **Hoja inferior** (`0 -8px 30px rgba(17, 24, 20, 0.18)`, fondo de velo `rgba(17, 24, 20, 0.42)`): diálogos que suben desde
  abajo (Clasificar). Literal, sin token.

### Named Rules

**The Flat Until It Floats Rule.** Sin sombras salvo hojas y menús (lámina de sistema). Una tarjeta nueva usa
`--e19-shadow-card` o nada; nunca una sombra más fuerte para destacar: para destacar está el tinte de conclusión.

## Shapes

Esquinas amables y consistentes, sin geometría de autor: controles algo redondeados, tarjetas un poco más, hojas inferiores
claramente curvas y píldoras para insignias e iconos de navegación.

- **Controles** (`rounded.sm`, 10 px): botones `.e19-btn`. La pista del control segmentado y algunos controles de Plan usan
  12 px literales (lo que pide la lámina para «control»); sus pestañas, 9 px.
- **Tarjetas KPI y líneas de lo que falta** (`rounded.md`, 14 px).
- **Tarjetas** (`rounded.lg`, 16 px).
- **Hoja inferior** (`rounded.sheet`, 24 px arriba).
- **Píldora** (`rounded.pill`): insignias, fondo del icono del destino activo, chips.
- **Bordes:** 1 px sólido en `e19-border` para todo; **1,5 px discontinuo** en `e19-border-strong` para lo que no tiene dato.
  Las KPI llevan un filo izquierdo de 4 px que se colorea en aviso o peligro.

## Components

### Buttons
Sobrios y seguros: uno solo con peso por pantalla.
- **Shape:** esquina de control (10 px), `font: 600 13,5px/1`, padding 9 × 14, separación 6 px entre icono y texto.
- **Primary:** fondo verde bosque, texto `e19-accent-ink`. Un primario por pantalla como máximo.
- **Hover / Focus:** hover a `e19-accent-hover-bg` (en oscuro el acento se aclara, el hover también; el texto sigue en
  `e19-accent-ink`). Foco: contorno de 2 px en `e19-accent`, separado 2 px. Transición de fondo, borde y color a 0,15 s.
- **Secondary:** hoja blanca, tinta y borde `e19-border-strong`; hover a hoja hundida.
- **Icono:** cuadrado de 44 × 44 con el icono SVG centrado (la lupa de Movimientos).
- **Objetivo táctil:** 44 px de alto mínimo en todo lo que se toca en las pantallas v2.

### Chips / Insignias
- **Style:** píldora, 700, 11 px, mayúsculas, +0,05em, padding 4 × 10. Variantes: éxito (fondo verde pleno, texto
  `e19-accent-ink`), acento (tinte de bosque), neutra (hoja hundida y tinta segunda), aviso (`-soft` con
  `e19-warning-badge-ink`), peligro (`-soft` con `e19-danger`).
- **State:** el estado se dice también con forma: punto lleno = real, aro = estimado o previsto, aro discontinuo = sin dato.

### Cards / Containers
- **Corner Style:** 16 px (`rounded.lg`); KPI 14 px.
- **Background:** hoja; las conclusiones, tinte de bosque con borde `e19-accent-soft-border`, cifra y títulos en tinta, el
  resto en tinta segunda.
- **Shadow Strategy:** reposo de tarjeta (ver Elevation & Depth).
- **Border:** 1 px `e19-border`.
- **Internal Padding:** 14 × 16 en KPI; las tarjetas de pantalla usan 16–20.

### KPI (`.e19-kpi`)
Etiqueta arriba (11,5 px), cifra, nota y, si toca, una insignia. Filo izquierdo de 4 px, transparente en reposo, ocre con
`.is-warn` y rojo con `.is-danger`. Alto mínimo 148 px en la rejilla de KPI.

### Inputs / Fields
No hay un componente de campo propio del v2: los campos heredan de `styles.css` con los tokens del v2 y cifras tabulares. Los
mensajes de error van debajo del campo (`errores-campo.js`). Un campo nuevo reutiliza ese patrón; no inventa otro.

### Navigation
- **Escritorio:** barra lateral en `sidebar` (verde bosque), enlaces con texto claro y destino actual con velo blanco al 10 %
  y esquina de 10 px.
- **Móvil (≤ 860 px):** barra inferior fija de cinco destinos sobre hoja con borde superior, 58 px de alto, etiqueta de 11 px
  y 600 en tinta segunda; el destino actual en tinta y 700, con el icono sobre una píldora de tinte de bosque. Se esconde al
  bajar, al escribir y con el menú abierto (transición de 0,2 s), y vuelve al subir.

### Control segmentado
Pista en hoja hundida con 4 px de padding y esquina de 12 px; pestañas de 36 px de alto, 7 × 16, esquina de 9 px; la elegida
sobre hoja. Máximo cuatro opciones: con más, es otra pantalla.

### Línea de lo que falta (`.hoy-v2-pending`)
Firma del sistema. Botón a lo ancho, 14 × 16, borde de 1,5 px discontinuo en `e19-border-strong`, fondo transparente, texto
de 14 px en tinta y una flecha de 22 px en tinta segunda al final. Dice qué falta, cuánto cuesta y lleva al sitio. Sustituye a
cualquier tarjeta con «Sin datos» de titular.

### Hoja inferior (`dialog.clas-v2`)
Sube desde abajo a todo el ancho, hasta `min(88vh, 720px)`, con esquinas de 24 px arriba y la sombra de hoja. Los cambios que
modifican el plan conservan su paso de revisión («Qué ocurrirá») antes de ejecutar.

### Aviso con deshacer
Píldora oscura centrada abajo (en el móvil, por encima de la barra inferior) con «Deshacer» durante unos segundos: se deshace
en lugar de preguntar antes. Su color sale de `styles.css` como literal (`rgba(19, 31, 38, 0.94)`, texto blanco) y no cambia
con el tema: es de la deuda de literales, no un valor que copiar.

## Do's and Don'ts

### Do:
- **Do** escribir toda regla nueva de `tema-v2.css` con el prefijo `:root[data-tema="v2"] ` en la **misma línea** del
  selector (también dentro de `@media`). La prueba de A1 analiza el fichero línea a línea y falla si no.
- **Do** usar tokens en todo código nuevo: `--e19-*` primero, la familia corta (`--ink`, `--surface`…) si la pantalla es
  heredada, y los `--v2-texto-*` para texto semántico. El valor del v2 se resuelve solo en claro y en los dos oscuros.
- **Do** reutilizar un componente `.e19-*` (tarjeta, botón, insignia, tabla, KPI) antes de crear una clase nueva (OPT-19, lo
  pregunta la plantilla de PR).
- **Do** comprobar texto ≥ 4,5:1 en claro **y** en oscuro, sobre `surface`, `surface-soft` y `e19-accent-soft`. En oscuro,
  texto en los tokens de texto, más claros que la muestra de la paleta.
- **Do** poner el texto de cualquier fondo `e19-accent` en `e19-accent-ink`, y el de fondo `teal` en `v2-texto-sobre-teal`.
- **Do** respetar el suelo de 11 px y los 44 px de objetivo táctil.
- **Do** plegar lo que no tiene datos a la línea discontinua que dice qué falta y lleva al sitio.
- **Do** formatear cifras con `money()` de `app.js`: «8.310 €», «-412,30 €» con guion normal (decisión P15), sin decimales salvo
  en movimientos y cuadres.
- **Do** cambiar los dos bloques de oscuro a la vez cuando un token de oscuro cambie.
- **Do** fijar `min-height: 0` en cualquier `svg` nuevo (`styles.css` pone 350 px a todos).

### Don't:
- **Don't** documentar ni copiar el tema clásico como referencia: navy `#293e5e`, Inter y sus sombras son la capa heredada.
- **Don't** añadir colores literales. Siguen unos 900 en el CSS (924 literales hexadecimales entre `styles.css`,
  `design-tokens.css` y `tema-v2.css`, contando las propias definiciones de tokens): es deuda, no un permiso.
- **Don't** usar `@container` en `tema-v2.css`: el analizador de reglas no lo admite. Para cambios por ancho, `@media`.
- **Don't** pintar con verde sólido una tarjeta que solo se lee, ni usar azul para algo que no sea previsto, ni rojo para un
  gasto normal.
- **Don't** poner blanco fijo encima de `e19-accent`, `teal` o la tinta: en oscuro esos fondos son claros (1,2 a 3,4:1).
- **Don't** usar el color de fondo semántico (`red`, `green`, `teal`) como color de texto en oscuro: no llega a 4,5:1.
- **Don't** usar `e19-faint` ni `chart-muted-line` para texto que haya que leer.
- **Don't** pedir fuentes ni recursos a terceros (`test:privacy`, NTC-06).
- **Don't** poner más de un botón primario por pantalla ni un control segmentado de más de cuatro opciones.
- **Don't** poner antetítulos decorativos en mayúsculas encima de los títulos de pantalla o de tarjeta.
