# Guardado «todo o nada» · prueba de concepto (22/12/2026)

Pedido por Codex en #915 (comentario 7965292042). **La app no carga el módulo.** Sin cambio de producto, de datos ni de pantalla. Datos ficticios.

## Problema

Una importación escribe unas 15 claves del navegador, una a una. Si falta espacio o se cierra la pestaña a mitad, quedan mezcladas. Ver
`docs/ALMACENAMIENTO_LLENO_DIAGNOSTICO.md` (#915).

## Protocolo (`guardado-atomico.js`)

1. La operación se prepara en un **borrador** en memoria. El almacén no se toca. Lleva su `id` y la **versión** de la que parte (`desde`).
2. El **diario** (IndexedDB) la anota como preparada, con los valores anteriores y los nuevos. Conserva a la vez la última confirmada y un historial.
3. Se comprueba otra vez todo lo leído, también lo que no se va a escribir.
4. Marca «pendiente», claves y marca «terminado».
5. El diario la anota como confirmada. **Solo entonces se responde «confirmado».**
6. Al arrancar, antes de leer nada, `recuperar()` **completa** lo que quedó anotado y da la versión vigente. No deshace.

| Resultado | Significado | Qué puede decir la pantalla |
|---|---|---|
| `confirmado` | Están todas. Repetir la misma operación no la aplica otra vez | Éxito |
| `rechazado` | Comprobado leyendo: no cambió nada | «No se ha aplicado ningún cambio» |
| `incierto` | No se puede acreditar | Bloquear otro intento, sin prometer nada |

**Reintentos.** Una operación confirmada se reconoce por `id` y huella SHA-256 del contenido, aunque haya otras después. El mismo `id` con otro contenido se
rechaza. El historial guarda 50; una más antigua se rechaza por obsoleta, nunca se reaplica.

**Por qué completar y no deshacer.** Una pestaña con la vista atrasada no puede saber si la otra no empezó, se quedó a medias o terminó, y esperar no lo
demuestra. Deshacer podía borrar algo ya terminado (caso de Codex en #916). Completar deja lo mismo en los tres casos. Consecuencia: una importación cortada
justo tras anotarse aparece hecha al volver a abrir. El usuario ya la había confirmado y se puede deshacer como cualquier otra.

**Evidencia.** Si los dos almacenes no cuadran, no se escribe ni se borra nada. Si una clave tiene un valor que no es ni el anterior ni el nuevo, también si
está vacía o borrada, no se pisa: queda `incierto` y se conserva lo anotado. Si al completar no cabe, lo mismo, y se completa cuando haya sitio.

## Comprobado

- **Corte en cada una de las 9 escrituras:** antes de anotarse, queda todo lo anterior; después, al arrancar queda todo lo nuevo. También si se corta la
  recuperación en cualquier punto.
- **Falta de espacio:** 120 límites, con y sin operación previa, y el navegador lleno de verdad. Se rechaza sin cambiar un valor; al hacer sitio, entra una vez.
- **La importación real:** movimientos, lote, reglas, reales, saldos, cobertura y huella se confirman juntos, sobreviven a la recarga y se deshacen con la
  función de la app.
- **Otra pestaña:** la misma operación entra una vez; dos distintas desde la misma versión, solo una. 80 de 80 carreras en Chromium.
- **Vistas desfasadas, fallo de la última anotación, diario que no se puede restaurar y lecturas denegadas:** nunca se responde «confirmado» sin constancia.
- **Sin IndexedDB o sin Web Locks:** se rechaza antes de leer o escribir.

## Hallazgos que condicionan la integración

1. **El candado entre pestañas no basta.** La que lo recibe puede leer valores atrasados de `localStorage` (2 de 25 carreras con la primera versión).
2. **El borrador no basta.** La app cambia su memoria al preparar. Si se rechaza y no se devuelve, el siguiente guardado cualquiera persiste los
   movimientos y el lote sin la huella. Hay una prueba que lo fija.
3. **Solo protege a quien lo usa.** Las demás escrituras de la app no pasan por el candado ni cambian la versión. `esperado` detecta sus cambios antes de
   escribir, no después.

## Límites entre dos almacenes

`localStorage` e IndexedDB no comparten transacción. Esto no se puede garantizar:

- **Apagón o cierre forzado del sistema.** El navegador lleva `localStorage` al disco cuando quiere, y `durability: "strict"` es una petición. Puede quedar
  confirmado en el diario y perdido en `localStorage`: se detecta y queda `incierto`, pero no se repara solo.
- **Orden de llegada tras morir una pestaña.** El navegador puede soltar su candado antes de entregar sus últimas escrituras. Se espera hasta unos 2 segundos;
  es un margen, no una garantía.
- **Borrar solo uno de los dos almacenes** deja la situación `incierta`. Vaciar los datos desde la app tendrá que vaciar ambos.

## Sin resolver

- **Arranque:** `recuperar()` es asíncrono y la app lee sus datos de forma síncrona al cargar. Integrarlo obliga a esperar antes de leer.
- **Nube y cola de envío:** la importación pide sincronizar mientras se prepara. Hay que retrasarlo hasta confirmar. No ensayado con sesión iniciada.
- **Sustituir `Storage` mientras se prepara** es un recurso de la prueba. En producto, la preparación debe recibir su almacén.
- **Adjuntos y otros almacenes IndexedDB** quedan fuera.
- **Un cambio ajeno que esta pestaña aún no ve** durante la recuperación puede quedar pisado: las demás escrituras de la app no dejan constancia. Se evita
  recuperando antes de que la app pueda escribir y pasando esas escrituras por el mismo protocolo.
- **Salir de `incierto`** cuando `recuperar()` no puede: falta diseñarlo. Sin salida, el usuario quedaría sin poder importar.
- **Safari y Firefox:** no ensayados.
- **Los lotes siguen creciendo.** Esto evita la mezcla, no el llenado. El diario guarda además una copia temporal de lo que cambia.

## Decidido por el propietario (22/12/2026)

- **Navegador sin IndexedDB o sin exclusión entre pestañas:** se puede revisar el extracto, no incorporarlo, con una explicación clara.
- **Aviso de fallo comprobado:** texto y botones aprobados. La pantalla necesita su aprobación antes de publicarse. `incierto` necesita otro texto.

## Pasos propuestos

1. Preparar la importación con un almacén recibido, sin efectos laterales y devolviendo la memoria al fallar.
2. Recuperar antes de la primera lectura.
3. Aviso de fallo, con aprobación visual del propietario. **Sin él no se activa.**
4. Reducir las copias de los lotes, con diseño propio.
