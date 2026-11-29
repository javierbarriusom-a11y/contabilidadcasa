# Traspaso · 29/11/2026 · tanda N1-N14 cerrada y publicada (D-N65: N5, previsión con lo que os deben y N3)

Sustituye, como punto de arranque, a la §10 de `2026-11-28_traspaso_cierre_y_propuestas.md`.

## 1. Objetivo y contexto

Desarrollar y publicar la app de finanzas del hogar en `javierbarriusom-a11y/contabilidadcasa`. Es el único repositorio vivo; `finanzas-casa-def` está congelado.

Esta sesión cierra la tanda N1-N14, aprobada por el hogar. El usuario es consultor de estrategia y CEO: quiere respuestas razonadas, detalladas y críticas, nunca complacientes.

## 2. Decisiones tomadas (por el usuario)

- **D-N61:**
  - (a) N1-N4, en el orden N4, N1, N2, N3;
  - (b) diez propuestas por sesión (se levanta la regla 8).
- **D-N62:**
  - N5-N14, en el orden N7, N9, N10, N11, N14, N13, N8, N6, N12, N5;
  - regla de reposición: de cada 10 propuestas, al menos 3 cierran, pliegan o retiran algo.
- **D-N63 (crédito):** «no quiero decidir aún, quiero poder comparar en la app».
- **D-N64 (N8):** «También en reales y Cierre».
- **D-N65, «haz las 3»:**
  - (a) N5 ya, sin esperar al dato del medidor del 4/12;
  - (b) la previsión cuenta lo que os deben; Claude recomendaba no hacerlo;
  - (c) N3 sin esperar a #702.
- **Publicación (CLAUDE.md), sin preguntar:**
  1. validar;
  2. actualizar `PROJECT_STATE` y `ESTADO`;
  3. push a la rama de trabajo;
  4. abrir el PR en borrador;
  5. squash con el CI en verde;
  6. lanzar «Published availability».
  - Nunca push a `main`, nunca fusionar en rojo.
  - Se consulta antes de borrar datos o retirar una pantalla.

## 3. Datos y cifras clave

- **Publicado en esta sesión:** #710 (N4), #711 (N7 + N9), #712 (N1), #713 (N2 + N10), #714 (N11 + N14), #715 (N13), #716 (N8), #717 (N6 + N12 + la nota de N8), y además:

| PR | Contenido | Squash | Despliegue | «Published availability» |
|---|---|---|---|---|
| #718 | D-N65 b + N5 | `c69fa8a` | 1672, en verde a las 12:26 UTC | 454, en verde |
| #719 | N3 | `732da10` | 1675, en verde en el segundo intento (13:10 UTC) | 455, en verde |

- **Incidencia del despliegue 1675.** En el primer intento falló solo `actions/configure-pages`: «Get Pages site failed. Error: Server Error», seguido de «Create Pages site failed… Resource not accessible by integration». Fue un fallo del servicio de Pages de GitHub; todas las pruebas estaban en verde. Se relanzó una vez y pasó.
- **Validación:** `npm test` 7.165/7.165; `lint` y `typecheck` en verde.
- **Límites y recuentos:**
  - `app.js`: 32.153 líneas, techo 32.155 (ARQ-4);
  - `canonical-*.js`: 147 (ARQ-3);
  - NAV-1: 27 enlaces en el grupo «analysis»; el menú avanzado, 45.
- **N5:** 533 nombres en 24 tipos; confianza media como mucho; se retira si en dos cierres menos del 30 % de sus propuestas se aceptan tal cual.
- **D-N65 (b):**
  - cuenta los adelantos pendientes con fecha desde `state.balanceDate`;
  - no cuenta los que no tienen fecha, los vencidos ni los ya llegados;
  - entra en un solo punto: `canonicalEngineInput` → `adelantosEnPrevision`.
- **N3:**
  - nueva ruta `#patrimonio-resumen`, que es la entrada del destino Patrimonio;
  - su «Más» es Deuda · Inversión · Contratos (con cuatro entradas el menú pasaba de 900 px);
  - Hoy enseña la misma cifra de patrimonio neto (WP-46).
- **Siguiente decisión libre: D-N66.** Entrada de `PROJECT_STATE`: 559 (con anexos); la 560 está reservada por #702.

## 4. Supuestos y restricciones

- Antes de tocar una pantalla, leer `docs/rediseno/ESTADO.md`. Las dos versiones (la v2 y `?tema=clasico`) conservan las mismas funciones.
- **Trampas conocidas:**
  - todo `svg` hereda `min-height: 350px`;
  - las versiones `?v=` están fijadas en las pruebas;
  - tras cambiar `app.js`, ejecutar `node tools/huella-app.mjs`;
  - para leer `app.js` desde una prueba, usar `codigoApp()`;
  - cada novedad lleva su capacidad;
  - `test:mobile-overflow` mira 260 y 320 px;
  - el menú del escritorio no puede pasar de 900 px de alto.
- **Playwright en local:**
  - el navegador está en `/opt/pw-browsers/chromium`;
  - la configuración temporal va en el scratchpad, no en el repositorio;
  - antes, `npm run build:site`, porque se sirve `dist`.
- **CI:** dura unos 20 minutos. Si se fusiona mientras despliega `main`, ese despliegue se cancela (`cancel-in-progress`).

## 5. Pendientes y próximos pasos

1. **#702** (DS-0/DS-1, de otra sesión, en borrador). Lo decide el usuario. Al traer `main`:
   - chocará en la línea del destino Patrimonio de `views/navegacion-v2.js`;
   - tendrá que volver a medir su base con `node tools/ds-medida.mjs --escribir`;
   - tendrá que renumerar su entrada de `PROJECT_STATE`.
2. **Siguiente sesión:** análisis crítico de la app y **10 propuestas nuevas** (D-N61 b), con la regla de reposición de D-N62 c.
3. **Tras dos cierres:** mirar en «Uso de la app» el porcentaje tal cual de las propuestas del diccionario de N5, para mantenerlo o retirarlo.

## 6. Riesgos y preguntas abiertas

- **D-N65 b:** si un adelanto no llega, la previsión se equivoca exactamente en su importe. La nota bajo el gráfico lo dice con la cifra.
- **N5 sin el dato del 4/12:** se pierde la prueba limpia de qué señal faltaba en Clasificar. Desde ahora se mide aparte.
- **N3:** la cifra de patrimonio neto de Hoy ha podido cambiar, porque ahora incluye los saldos reales.
  - Desviaciones del diseño: Inversión y Deuda conservan sus pestañas propias.
  - «0 de 3 cierres» cuenta fotos completas del patrimonio, no firmas.
- **Crédito (D-N63), sin decidir:** queda la lectura de Claude, «B sin seguro solo si es opcional por escrito; si no, A».

## 7. Preferencias de trabajo

- Escribir en español, razonado y crítico. Decir el coste de cada decisión sin volver a discutirla.
- Publicar sin preguntar con el CI en verde.
- Dar siempre cifras reales de validación.
- Mientras se espera al CI, estados breves.

## 8. Prompt de arranque

```
Continúas el trabajo en javierbarriusom-a11y/contabilidadcasa (único repo vivo; rama claude/zealous-dirac-79m7qw;
publica sin pedir permiso según CLAUDE.md: validar → PROJECT_STATE/ESTADO → push → PR borrador → squash con CI
verde → «Published availability»; nunca push a main ni fusionar en rojo; no fusiones mientras despliega main).
El usuario es consultor y CEO: respuestas razonadas, detalladas y críticas, nunca complacientes.
Estado: la tanda N1-N14 está CERRADA Y PUBLICADA. Lo último, por D-N65 («haz las 3»):
  · #718 (c69fa8a): la previsión cuenta lo que os deben con fecha y N5, el diccionario de comercios en Clasificar
    (533 nombres; se retira si < 30 % tal cual en dos cierres). Despliegue 1672 y availability 454, en verde.
  · #719 (732da10): N3, Patrimonio › Resumen (#patrimonio-resumen, entrada del destino; Hoy usa la misma cifra
    WP-46; su «Más»: Deuda · Inversión · Contratos). Despliegue 1675 en verde al segundo intento (falló
    configure-pages por la API de Pages de GitHub) y availability 455, en verde.
Validación: npm test 7.165/7.165, lint y typecheck en verde. app.js 32.153/32.155; ARQ-3: 147.
Siguiente decisión: D-N66. Pendiente del usuario: #702 (otra sesión), que chocará en views/navegacion-v2.js.
Siguiente paso concreto: lee PROJECT_STATE.md (entrada 559), docs/rediseno/ESTADO.md y este traspaso; haz el
análisis crítico de la app y presenta 10 propuestas nuevas (al menos 3 que cierren, plieguen o retiren algo,
D-N62 c), con su porqué, coste y orden recomendado, y pide la decisión D-N66.
```
