# Almacenamiento del navegador lleno · diagnóstico (22/12/2026)

Pedido por Codex en #913 (comentario 7963382157) y #854 (7963400237). **Solo pruebas y documentación.** Datos ficticios, sin sesión en la nube.

## Respuesta corta

- **Se anuncia éxito sin haber guardado.** Si el navegador rechaza la escritura, `storageSet` guarda en memoria y no avisa. La pantalla dice «Cambios
  guardados en este equipo».
- **Al recargar, lo rechazado vuelve a su valor anterior.** Si eran los movimientos, desaparecen y el extracto consta como ya importado.
- **La causa probable de llenado son las copias para deshacer.** Cada lote guarda los movimientos anteriores completos.

## Comprobado con pruebas

| Situación | Resultado |
|---|---|
| Falla solo la escritura de los movimientos | Mensaje de éxito, indicador «Local». Tras recargar: 0 de 3 movimientos, el lote sigue y el extracto consta como importado |
| Lectura tras una escritura rechazada | Devuelve el valor antiguo del navegador. La copia en memoria solo se lee si el navegador también impide leer |
| Seis extractos de 100 movimientos | Las copias guardan 0, 100, 200, 300, 400 y 500 movimientos |

## Medido una vez (Chromium, no fijado en pruebas)

Extractos de 100 movimientos ficticios, uno tras otro, contando caracteres guardados:

| Importaciones | Total | De ello, lotes |
|---|---|---|
| 5 | 0,9 millones | 0,5 |
| 9 | 1,9 millones | 1,4 |
| 13 | 3,3 millones | 2,7 |
| 17 | 5,0 millones | 4,4 |
| **18** | **Primera escritura rechazada: la de los lotes** | |

Tras recargar seguían los 1.800 movimientos, pero faltaba el último lote: esa importación ya no se podía deshacer. El límite y el orden de los fallos cambian
con el navegador y con los datos. No es una previsión para ningún hogar.

**No ensayado:** Safari, la nube real y si, con sesión iniciada, la cola de envío (otro almacén del navegador) cubre el fallo.

## Propuesta (sin construir)

1. **No anunciar éxito si no se ha guardado.** `storageSet` debe devolver si pudo escribir. Mensaje propuesto: «No se ha podido guardar en este equipo. No
   cierres la app: descarga una copia o inicia sesión». Es un cambio visible: **requiere aprobación del propietario**.
2. **Todo o nada al importar.** Si no caben los movimientos, no dejar el lote ni la huella como aplicados.
3. **Leer lo último escrito en la sesión.** Tras un rechazo, la lectura debe dar el valor nuevo mientras la pestaña siga abierta.
4. **Copias para deshacer más pequeñas.** Guardar solo lo que cambia cada lote, o moverlas a un almacén con más espacio. Exige migración y conservar la
   posibilidad de deshacer. No borrar copias antiguas en silencio: si se propone un límite, decide el propietario.

Orden recomendado: 2 y 3, que no cambian la pantalla; 1 en cuanto haya aprobación; 4 con diseño propio.

## Pruebas

`tests/almacenamiento-lleno-diagnostico.spec.cjs`. Describen el comportamiento actual, no lo aprueban.
