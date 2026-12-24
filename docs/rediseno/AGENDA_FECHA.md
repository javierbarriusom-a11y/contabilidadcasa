# Agenda · cambiar la fecha una sola vez

Inventario sobre 1e36e74f. Conservar periodo, filtros, búsqueda, cierres, salto al gráfico, detalle, fiabilidad e historia, acceso a Partidas y ajuste de toda la serie con vista previa. «Ajustes hechos» sigue dedicado al gasto variable. El nuevo acceso usa la clave de la partida y el mes, nunca una coincidencia por nombre. Los movimientos antiguos sin clave permanecen consultables.

El motor de PV-1 y PV-3 valida los cambios de fecha dentro del mes. El piloto pide confirmar antes de escribir, avisa al adelantar un ingreso y usa el deshacer de la app. Comprobar cancelación, fecha inválida, recarga y vuelta al plan en móvil y escritorio.

## Hoja de acciones (PV-1, 24/12/2026)

Autorizada por el propietario («sí, construye la hoja de acciones en la Agenda»). Cada movimiento reúne bajo «Solo esta vez · mes» las tres acciones, una abierta a la vez:

- **Mover fecha.** Dentro del mes desde hoy, o hasta el día 10 del mes siguiente con la misma regla que «Llegará tarde». Sigue contando en su mes. Antes de confirmar dice cómo queda el punto más bajo.
- **Cambiar importe.** `views/agenda-hoja.js`, que se descarga con la Agenda. Escribe el mismo previsto que «Ajustar» con «Solo este mes» y su entrada en «Ajustes hechos» (`ocurrencia: "serie|mes"`). No hay otro almacén. Un segundo cambio sustituye al primero y siempre se vuelve al importe original, desde la línea o desde «Cambios de importe activos». Con las cifras ocultas, en un mes cerrado o si la partida tiene varios movimientos ese mes, no escribe y dice por qué.
- **Registrar.** Sin cambios.

Fuera de la hoja siguen el día de cargo de todos los meses, el enlace a Partidas, el gráfico, la historia y la fiabilidad. Si no se descarga el fichero, las otras dos acciones funcionan igual.

Tras la revisión independiente: deshacer «Ajustar» y «Cambiar importe» sobre el mismo mes devuelve el original en cualquier orden; «Ajustes hechos» ya no pierde ajustes vigentes al pasar de 30; un importe que no cambiaría la previsión (por debajo de lo ya anotado con tarjeta) se dice y no se aplica; volver a una fecha del plan ya pasada pide confirmarlo, porque el movimiento puede salir de la previsión; y mover o registrar no escribe en solo lectura desde Laboratorio.
