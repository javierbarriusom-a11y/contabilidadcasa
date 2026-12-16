# Cuándo algo deja de estar tras `?v3=1` (N137, 11/12/2026)

Lo nuevo va tras la bandera (D-N87). Sin un criterio de salida, la app que se enseña, la que se prueba en CI y la que usa la segunda persona se separan sin
que nadie lo decida. **La lista es `docs/gobierno/v3-funciones.json`**; un guardián (`tests/n137-v3-funciones.test.cjs`) falla si un archivo se declara «solo con
`?v3=1`» y no está en ella, o si una entrada ya no es de la bandera (se graduó: se quita de la lista).

## Se gradúa una función si…

1. **Se usa**: al menos 3 usos en 14 días (informe de uso N26/N114). Sin datos de uso no se gradúa: «sin datos» no es «me sirve».
2. **No tiene incidencias abiertas** en `PROJECT_STATE.md` / backlog.
3. **Su prueba corre también sin bandera** (la función graduada se prueba como parte de la app, no como un extra).
4. **La ve la segunda persona sin explicación** (primera vez, sin guía).
5. **El hogar dice «me sirve»** (la ficha de Ajustes › Funciones en prueba, cuando exista: N114).

## Se retira si…

Pasados 30 días sin ningún uso, o si el hogar dice «no lo uso» o «no lo entiendo» dos veces. Retirar es tan válido como graduar; lo que no vale es dejarla
indefinidamente a medias.

## Cómo se gradúa

Se quita la comprobación de la bandera en el código, se mueve su prueba fuera de «con `?v3=1`», se borra su entrada de la lista y se anota en `PROJECT_STATE.md`.
Cuando la lista quede vacía, el guardián se retira.

## 16/12/2026: banderas separadas (funcional y visual)

El hogar pidió ver las funciones en la dirección base **pero no activar el rediseño visual sin su aprobación expresa**. Hay dos banderas independientes:

- **`v3` (funciones):** `index.html` la activa de serie con el tema v2; `?v3=0` la apaga en esa pestaña. `?agenda=0` devuelve «Lo que viene en 90 días».
- **`v3visual` (aspecto: D2 Inversión, R5 Ajustes con submenú, R1c Movimientos):** **apagada de serie**; `?v3visual=1` la enciende en esa pestaña (`sessionStorage "rediseno-v3-visual"`), `?v3visual=0` la apaga. Ninguna activa a la otra.

Las 24 funciones de la lista siguen con su comprobación en el código: se quitan una a una cuando cumplan lo de arriba. El criterio de uso (≥ 3 en 14 días) es el de **retirada de la comprobación**, no el de verlas.
La graduación de `v3visual` no la decide el uso medido: **solo la aprobación expresa del hogar**.
