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
| Cifra, desglose, gráfico, compra, decisiones, repaso, mes y deuda | Mismos accesos y orden de lectura. El titular usa el criterio aprobado abajo | Comparar el desglose, las curvas, los nombres accesibles y los controles |

## Decisiones del propietario · 16/12/2026

- **Disponible hasta cobrar.** Usar el menor margen diario sobre el suelo de liquidez desde hoy hasta justo antes del próximo cobro, también si se cambia de mes o de año. El titular indica el día del mínimo. Tocar el título explica el cálculo. La reserva protegida y el suelo siguen siendo conceptos separados.
- **Cierre mensual.** «Fin de [mes]» sigue mostrando el saldo previsto y su margen sobre el suelo. El cálculo anterior, la menor de las cifras de hoy y de fin de mes, sigue en «Ver todo el detalle» → «Disponible para gastar». Sin calendario suficiente se mantiene el cálculo anterior y se avisa de que falta la estimación hasta cobrar.
- **Conservar las dos curvas.** Hoy explica el saldo estimado o declarado al que ajusta el calendario. En Plan → Previsión se identifica el saldo de apertura del plan, desglosado en corriente y ahorro en «Por cuenta». El primer punto de cada día representa el cierre, por lo que puede diferir de la apertura. Se conservan el selector, la guía del gráfico, los intervalos y las tablas.

La [propuesta funcional #836](https://github.com/javierbarriusom-a11y/contabilidadcasa/pull/836) aporta la lectura de la métrica ya definida en el contrato de previsión. Claude Code puede revisarla por separado. El piloto [#833](https://github.com/javierbarriusom-a11y/contabilidadcasa/pull/833) la consume solo en Tabler. La fecha del cobro la determina la cobertura existente. El día del ingreso se usa el orden de los apuntes del calendario. Si se fija un día sin ingreso registrado, se cuentan también los cargos de ese día. El plazo completo se calcula aunque el gráfico de Hoy solo muestre 45 días.

Con la demo del 16 de diciembre, el saldo de Hoy parte de 10.350 € y el del plan de 13.916 €. Antes de cobrar el 8 de enero, el mínimo de Hoy es de 9.055 € el día 7. Sobre el suelo de 1.500 € quedan 7.555 €. El cierre de diciembre conserva los 13.020 € previstos y los 11.520 € sobre el suelo. El cálculo anterior sigue dando 8.850 € en el detalle.

## Resultado del primer piloto · PR #833

En la rama `codex/tabler-hoy`, abrir `index.html?tema=tabler`. La capa añade estilos sobre V2 con `data-tabler="1"`. Conserva la preferencia del dispositivo al entrar y se puede abandonar con `?tema=v2`, `?tema=clasico` o cerrando la pestaña. Las selecciones explícitas de V2 y clásico siguen teniendo el comportamiento habitual. No se carga Bootstrap ni código de terceros.

- A 1280 px, la barra mide 256 px y Añadir termina en 241 px. Los tres botones de contexto familiar caben en 217 px. A 1440 px, la barra mide 280 px y Añadir termina en 265 px.
- A 390 px, las cinco áreas ocupan dos filas completas. El panel principal empieza a 465 px. Añadir sigue accesible junto a los cinco destinos, sin cubrir la reserva. Por debajo de 375 px se mantiene el botón flotante de V2.
- En la demo local, `npm run verify` pasó con 7.495 pruebas. Las tres pruebas iniciales de `tests/tema-tabler.spec.cjs` compararon controles y cifra de V2 y del piloto a 390, 1280 y 1440 px. También pasó N151, que mide el peso de carga.
- Comprobaciones adicionales en Chromium con la demo sintética. Se recorrieron los cinco destinos a 390 y 1280 px, se ocultaron y restauraron las cifras y se abrió la actualización de saldos. Axe no detectó infracciones en los elementos de navegación y Hoy examinados en claro y oscuro en ambos anchos. Se revisaron saldos estimados, declarados y antiguos, recarga sin conexión y aislamiento de otra pestaña con clásico guardado.
- En una copia temporal que combina el piloto y `60624272` de la PR #831 pasaron 35 pruebas específicas y cinco combinaciones de Tabler, V3 funcional, V3 visual y Agenda. Repetir si cambia la implementación de los interruptores.
- El propietario aprobó publicar el piloto opcional el 16/12/2026. Las comprobaciones de Chromium no sustituyen una prueba en iPhone real.

## Comprobación tras las decisiones de caja

Con #836 como base, `npm run verify` pasó con 7.501 pruebas en Node 22. En Chromium se comprobaron los tres anchos para la navegación, el desglose de cierre y el acceso al cálculo anterior. Cuatro pruebas adicionales a 390 y 1280 px cubren el cambio de año, la ayuda, el calendario vacío, la apertura de cada curva, la vista por cuentas y ocultar y restaurar cifras. También se verificó la carga sin conexión del piloto con el nuevo titular y la preferencia clásica en otra pestaña. Las capturas de la demo se entregan en la conversación del propietario.

El propietario autorizó la publicación de #836 y #833 como piloto opcional. Se integran en ese orden, con las comprobaciones de GitHub en verde. Para entrar se usa `?tema=tabler`. Se mantiene el tema habitual al entrar sin parámetros en una pestaña nueva. La aprobación no incluye activar Tabler por defecto.
