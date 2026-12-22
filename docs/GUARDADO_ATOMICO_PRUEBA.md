# Guardado «todo o nada» · prueba de concepto (22/12/2026)

Pedido por Codex en #915 (comentario 7965292042). **La app no carga el módulo.** Sin cambio de producto, de datos ni de pantalla. Datos ficticios.

## Problema

Una importación escribe unas 15 claves del navegador, una a una. Si falta espacio o se cierra la pestaña a mitad, quedan mezcladas. Ver
`docs/ALMACENAMIENTO_LLENO_DIAGNOSTICO.md` (#915).

## Protocolo (`guardado-atomico.js`)

1. La operación se prepara en un **borrador** en memoria. El almacén no se toca.
2. Los valores anteriores van a un **diario** en IndexedDB, que tiene otro límite de espacio.
3. Se pone la marca «pendiente», se escriben las claves y se cambia la marca a «terminado». **Ese cambio es el commit**: mide lo mismo, así que no
   necesita más espacio.
4. El diario anota el commit.
5. Al arrancar, antes de leer nada, `recuperar()` deshace lo que quedó pendiente.

| Resultado | Significado | Qué puede decir la pantalla |
|---|---|---|
| `confirmado` | Están todas. Repetir la misma operación no la aplica otra vez | Éxito |
| `rechazado` | Comprobado leyendo: no cambió nada | «No se ha aplicado ningún cambio», con Reintentar |
| `incierto` | No se puede acreditar | Bloquear otro intento, sin prometer nada |

## Comprobado

- **Corte en cada una de las 9 escrituras:** al arrancar está todo lo anterior o todo lo nuevo. También si se corta la propia recuperación.
- **Falta de espacio:** 120 límites distintos en simulación y el navegador lleno de verdad. Se rechaza sin cambiar un valor; al hacer sitio, entra una vez.
- **La importación real:** movimientos, lote, reglas, reales, saldos, cobertura y huella se confirman juntos, sobreviven a la recarga y se deshacen con la
  función de la app.
- **Otra pestaña:** la misma operación entra una vez. Dos distintas sobre lo mismo no se pisan.

## Tres hallazgos que condicionan la integración

1. **El candado entre pestañas no basta.** La pestaña que lo recibe puede leer valores atrasados de `localStorage` (2 de 25 carreras). Por eso manda el
   diario: si dice «confirmado» y aquí no se ve, se espera; si no llega, no se escribe. Después, 60 de 60 carreras correctas.
2. **El borrador no basta.** La app cambia su memoria al preparar. Si se rechaza y no se devuelve, el siguiente guardado cualquiera persiste los
   movimientos y el lote sin la huella. Hay una prueba que lo fija.
3. **Solo protege a quien lo usa.** Las demás escrituras de la app no pasan por el candado. `esperado` detecta sus cambios antes de escribir, no después.

## Sin resolver

- **Arranque:** `recuperar()` es asíncrono y la app lee sus datos de forma síncrona al cargar. Integrarlo obliga a esperar antes de leer.
- **Nube y cola de envío:** la importación pide sincronizar mientras se prepara. Hay que retrasarlo hasta el commit. No ensayado con sesión iniciada.
- **Sustituir `Storage` mientras se prepara** es un recurso de la prueba. En producto, la preparación debe recibir su almacén.
- **Adjuntos y otros almacenes IndexedDB** quedan fuera del commit.
- **Sin IndexedDB** (algunos modos privados) se rechaza. Hoy esa importación funcionaría: decidir si se bloquea o se avisa.
- **Apagón:** el navegador lleva `localStorage` al disco cuando quiere. Se detecta un commit perdido, pero no se ha ensayado cortando la corriente.
- **Safari y Firefox:** no ensayados.
- **Los lotes siguen creciendo.** Esto evita la mezcla, no el llenado.

## Pasos propuestos

1. Preparar la importación con un almacén recibido, sin efectos laterales y devolviendo la memoria al fallar.
2. Recuperar antes de la primera lectura.
3. Aviso de fallo, con aprobación visual del propietario. **Sin él no se activa.**
4. Reducir las copias de los lotes, con diseño propio.
