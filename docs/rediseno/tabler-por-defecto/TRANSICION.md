# Tabler por defecto · transición de preferencias, vuelta atrás y evidencias (19/12/2026)

Encargo de Codex en #854 (19/12) con la autorización del propietario: Tabler pasa a ser el diseño de la entrada limpia, sin consulta visual nueva
si se cumple el alcance. Este documento recoge cómo se decide el tema, qué pasa con lo que cada dispositivo ya tenía guardado, cómo se vuelve atrás
y lo que se ha medido. Datos de la demo (ficticios); ninguna cifra del hogar.

## 1. Cómo se decide el tema (script en línea de `<head>` de `index.html`)

1. `?tema=tabler | v2 | clasico` en la URL manda.
2. Si no, la preferencia guardada en este dispositivo (`localStorage["tema-preferencia"]`): solo `v2` o `clasico`.
3. Si no hay nada (o el almacenamiento no está disponible): **Tabler**.

Tabler sigue siendo una capa sobre v2 (`data-tema="v2"` + `data-tabler="1"`). El clásico no lleva `data-tema`.

`tema-v2.js` es el único que escribe la preferencia: elegir Tabler **borra** la clave (es el defecto: si mañana cambia el defecto, quien no eligió
nada lo sigue); elegir v2 o clásico la **guarda**. Antes, elegir v2 borraba la clave (v2 era el defecto) y con Tabler por defecto eso habría
devuelto a Tabler a quien eligió v2: corregido.

La marca de sesión antigua del piloto (`sessionStorage["piloto-tabler"]`) se **borra** al cargar y ya no se lee: no puede anular una elección
posterior.

## 2. Transición de lo ya guardado

| Lo que tenía el dispositivo | Antes (hasta #866) | Ahora |
|---|---|---|
| Nada | v2 | **Tabler** |
| `tema-preferencia = "clasico"` | clásico | clásico (se respeta) |
| `tema-preferencia = "v2"` (no se escribía antes: v2 era el defecto) | v2 | v2 |
| Marca de sesión `piloto-tabler` | Tabler en esa pestaña | se borra; manda lo guardado o el defecto |
| Enlace `?tema=tabler&v3=1&agenda=1` | Tabler + V3 + Agenda | igual (V3 sigue en la sesión; Agenda, solo con `?agenda=1`) |

Quien usaba v2 sin haberlo elegido (era el defecto) pasa a ver Tabler y puede volver a v2 desde Ajustes una vez; queda recordado.

## 3. Elegir el diseño desde Ajustes

**Decisión de UX de Codex (19/12, #872):** en los ajustes generales, fuera de Laboratorio. Va arriba de Ajustes, junto al «Modo sesión con asesor o
pareja», antes de las áreas: no depende del área elegida en el móvil, y se ve igual en Tabler, v2 y el clásico. **Plegado**, con el diseño actual en
la línea («Diseño de la app: Tabler»): visible entero, Ajustes pasaba de 1.080 a 1.239 caracteres y rompía su techo de N38 (+5 %); la línea plegada
dice lo que hay y se abre con un toque o con el teclado, y vuelve abierta tras elegir (capturas `ajustes-diseno-plegado-v2-{390,1280}.jpg`). Tres
opciones: «Tabler (el de por defecto)», «Diseño v2», «El de siempre (clásico)», cada una con 44 px de alto, como la línea plegada. Cambiar recarga con `?tema=…#ajustes` y lo recuerda en el dispositivo. El interruptor «Diseño nuevo» de Funciones en prueba
sigue en Laboratorio y enciende ahora Tabler.

## 4. Vuelta atrás

- **Un dispositivo:** Ajustes (arriba) › Diseño de la app › «Diseño v2» o «El de siempre», o un enlace con `?tema=v2` / `?tema=clasico` (queda guardado).
- **Toda la casa (revertir el defecto):** en el script de `<head>`, cambiar el último `"tabler"` por `"v2"` y, en `tema-v2.js`, que `guardar("v2")`
  vuelva a borrar la clave y `guardar("tabler")` la guarde. Lo guardado como `v2`/`clasico` sigue valiendo en los dos sentidos. Alternativa
  inmediata: revertir la PR (no hay migración de datos: solo una clave de preferencia).

## 5. Lo que no cambia

V3 (`?v3=1`, en la sesión) y Agenda (`?agenda=1`, en la URL) siguen siendo interruptores aparte: elegir tema no los enciende ni los apaga, y
ningún otro interruptor se habilita globalmente. No se tocan motores, anclajes ni cálculos.

## 6. Evidencias (Chromium, datos de la demo, reloj fijo 19/12/2026 10:00)

Capturas en esta carpeta: `hoy-{v2,tabler}-{390,1280}-{claro,oscuro}.jpg` y `hoy-{v2,tabler}-{390,1280}-cifras-ocultas.jpg`.

| Tema | Ancho | Cifra de Hoy | Posición vertical de la cifra | Desborda en horizontal | Errores de página |
|---|---|---|---|---|---|
| v2 | 390 | 8.850 € («Disponible hasta cobrar» = saldo de hoy − suelo) | 434 px | no | 0 |
| Tabler | 390 | 7.723 € (mínimo previsto hasta el cobro) | 419 px | no | 0 |
| v2 | 1280 | 8.850 € | 356 px | no | 0 |
| Tabler | 1280 | 7.723 € | 318 px | no | 0 |

Igual en claro y en oscuro. Con «Ocultar las cifras», las dos muestran «••• €».

**Titular de Tabler (cambia respecto a v2, aprobado el 16/12), contrastado con un cálculo independiente:** mínimo del motor diario desde hoy hasta
justo antes del cobro del 8/1 = 12.621 € (el 7/1); ajuste al saldo estimado de hoy (10.350 € frente a 13.748 € de apertura del motor) = −3.398 €;
menos el suelo de 1.500 € = **7.723 €**, la cifra que se ve. La frase dice el día del mínimo, el suelo y los días hasta cobrar. Si falta el cobro
o los saldos no tienen fecha, Tabler dice «Faltan datos para estimar el mínimo hasta cobrar» y no inventa la cifra. El cálculo anterior (disponible
de hoy) sigue a un toque: Ajustes › Diseño de la app › «Diseño v2». Reserva protegida y fin de mes: mismas cifras en los dos temas.

**Recorrido:** Movimientos, Plan, Patrimonio (`#patrimonio-resumen`), Decidir (`#escenario-simular`), Ajustes y Control (`#control-cuentas`) se
abren y no desbordan en los dos temas, a 390 y 1280 px. Teclado: el orden de tabulación de la navegación es el mismo en v2 y en Tabler.

**Preferencias (comprobado en navegador):** entrada limpia → Tabler; elegir v2 en Ajustes → v2 al recargar y en una pestaña nueva; marca
`piloto-tabler` puesta a mano → se borra y manda v2 guardado; clásico guardado → clásico en la entrada limpia; enlace combinado → Tabler + V3;
volver a Tabler desde Ajustes → borra la clave; **sin conexión** (service worker) → recarga en Tabler; **sin almacenamiento** (privada estricta,
`localStorage` que lanza) → Tabler, sin errores de página. *En ese último caso Hoy no pinta la cifra, igual que en v2: no es de este cambio.*

**Control desde la entrada limpia:** con este cambio solo, `#control-cuentas` aún pide «Activa el piloto de Agenda y Tabler» porque sigue atado a
V3; lo desata #870 (#869). Con las dos fusionadas, la entrada limpia llega a Control sin parámetros.

**Arreglos de Tabler que salieron al hacerlo el defecto** (antes no los medía ninguna prueba porque corrían en v2):
- Pestañas de Hoy a 390 px: además del hover (abajo), el fondo de la elegida tardaba 0,16 s en llegar con el texto ya blanco; sin transición.
- Menú del escritorio con «Más» abierto: 912 px en una ventana de 900 (barra de desplazamiento); cada destino pasa de 54 a 46 px de alto (como v2,
  ≥ 44 px) y la cabecera, de 20 a 14 px de margen. Ahora 900 en todas las rutas.
- Pestañas de Hoy: con el puntero encima (o pegado tras un toque) la elegida tomaba el fondo gris del hover con el texto blanco (1,13:1; lo cazó
  axe en el CI); el hover ya no toca la elegida.
- Plan › Previsión a 195 px (390 px con zoom al 200 %, WCAG 1.4.4): título y confianza no se partían y la cabecera salía cortada
  (lo cazó `test:mobile-overflow` en el CI); por debajo de 300 px ahora se parten.

**Junto a #870 (seis destinos), validado en una combinación local de las dos ramas** (sin subir): a 1440 × 900, el menú mide 900 px en Hoy,
Control, Cierre (con «Más» abierto), Presupuesto, Contratos y Guardados, en Tabler y en v2, con los seis destinos a la vista (capturas
`menu-con-870-{tabler,v2}-1440-cierre.jpg`); a 390 px, la barra lleva «Hoy, Control, Movimientos, Plan, Patrimonio, Decidir» («Control
financiero» como nombre accesible), sin cortes ni desbordamiento, y Control se abre desde la entrada limpia. `npm test` 7.553/7.553 y 42/42 pruebas de
navegador (c869, Tabler, enlace conjunto, coherencia de Agenda, R2, XGO-01 y axe de Hoy y navegación).

## 7. Sin probar aquí

- **Safari / WebKit:** no hay WebKit en este contenedor; lo cubre el trabajo «safari» del CI (pruebas `@safari` a 390 px).
- **iPhone real:** pendiente del hogar (barra inferior con el teclado abierto, zona segura, modo privado real de Safari, que sí da almacenamiento
  en memoria y se comporta como la entrada limpia).
