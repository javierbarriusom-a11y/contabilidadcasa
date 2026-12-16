# Piloto de navegación y Hoy

## Punto de partida

Sobre `c2d78cbd`, con la demo pública en Chromium, sin preferencias y con el aviso de primeros pasos visible, la medición a 1280 × 900 da 232 px de ancho de barra lateral. Añadir llega a 258 px, 26 px fuera. La fila de personas necesita 191 px y dispone de 185 px. A 1440 × 900 los dos controles caben. A 390 × 844 el primer bloque con la cifra empieza a 477 px y la quinta pestaña requiere desplazamiento horizontal.

## Funciones que se conservan

| Acceso en V2 | Acceso previsto en el piloto | Comprobación |
|---|---|---|
| Buscar y Añadir | Mismos botones y atajos, espacio reservado en el lateral y menú móvil | Abrir, cerrar con Escape y recuperar el foco |
| Hogar y personas | Los tres botones originales con espacio para nombres largos | Probar cada ámbito y volver a Hogar |
| Hoy, Movimientos, Plan, Patrimonio y Decidir | Mismos destinos, enlaces y barra móvil | Comparar rutas y navegar |
| Más pantallas, cuenta, ajustes, ayuda, novedades y ocultar cifras | Mismos controles y áreas | Comparar controles y estados |
| Primeros pasos, saldos, detalle y gasto | Mismos botones encima de las áreas de Hoy | Comparar estados y destinos |
| Hoy, Mes, Caja, Patrimonio y deuda, Seguimiento | Mismas pestañas, todas a la vista | Abrir cada panel y volver a Hoy |
| Cifra, desglose, gráfico, compra, decisiones, repaso, mes y deuda | Mismos datos, acciones y orden de lectura | Comparar texto, nombres accesibles y controles con el mismo estado |

## Decisiones que requieren consulta

La denominación del margen hasta cobrar y las distintas bases de saldo de los gráficos de Hoy y Previsión se conservan mientras el propietario decide. La presentación del piloto no cambia el cálculo ni selecciona una proyección en lugar de la otra.

## Resultado del primer piloto · PR #833

En la rama `codex/tabler-hoy`, abrir `index.html?tema=tabler`. La capa añade estilos sobre V2 con `data-tabler="1"`. Conserva la preferencia del dispositivo al entrar y se puede abandonar con `?tema=v2`, `?tema=clasico` o cerrando la pestaña. Las selecciones explícitas de V2 y clásico siguen teniendo el comportamiento habitual. No se carga Bootstrap ni código de terceros.

- A 1280 px, la barra mide 256 px y Añadir termina en 241 px. Los tres botones de contexto familiar caben en 217 px. A 1440 px, la barra mide 280 px y Añadir termina en 265 px.
- A 390 px, las cinco áreas ocupan dos filas completas. El panel principal empieza a 465 px. Añadir sigue accesible junto a los cinco destinos, sin cubrir la reserva. Por debajo de 375 px se mantiene el botón flotante de V2.
- En la demo local, `npm run verify` pasó con 7.495 pruebas. Las tres pruebas de `tests/tema-tabler.spec.cjs` comparan controles y cifra de V2 y del piloto a 390, 1280 y 1440 px. También pasó N151, que mide el peso de carga.
- Comprobaciones adicionales en Chromium con la demo sintética. Se recorrieron los cinco destinos a 390 y 1280 px, se ocultaron y restauraron las cifras y se abrió la actualización de saldos. Axe no detectó infracciones en los elementos de navegación y Hoy examinados en claro y oscuro en ambos anchos. Se revisaron saldos estimados, declarados y antiguos, recarga sin conexión y aislamiento de otra pestaña con clásico guardado.
- En una copia temporal que combina el piloto y `60624272` de la PR #831 pasaron 35 pruebas específicas y cinco combinaciones de Tabler, V3 funcional, V3 visual y Agenda. Repetir si cambia la implementación de los interruptores.
- Pendientes de revisión por el propietario el aspecto y las dos decisiones sobre caja. Las comprobaciones de Chromium no sustituyen una prueba en iPhone real.
