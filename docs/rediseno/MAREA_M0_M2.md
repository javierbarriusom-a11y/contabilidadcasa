# Marea · dictamen y aceptación

[Tablero y permisos](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8153243101) · [Referencia visual y matriz completa de pruebas](https://github.com/javierbarriusom-a11y/contabilidadcasa/blob/35afbfb3fc4191f94834c99181fc8167d2ff6ec8/docs/rediseno/propuesta-marea-2026-12-28/ENCARGO_CODEX.md)

## Orden y relevo

Según el [relevo confirmado](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8154665495), Codex asume también programación, pruebas, correcciones y publicación hasta el 01/01/2027 a las 16:05 CET. Después se recupera el reparto habitual. Codex valida las entregas de Claude Code. Durante la ausencia de Claude y dentro de este plazo, el propietario autoriza a Codex a integrar sus propias entregas. Documentar la segunda revisión técnica del SHA en la PR, exigir todas las pruebas verdes y verificar cada despliegue en la web antes de integrar el siguiente. Respetar las protecciones de GitHub. Consultar decisiones estratégicas, discrepancias y cualquier posible pérdida de funcionalidad o datos. La excepción temporal no elimina la aprobación visual ni las condiciones de activación del bloqueo.

#986 → #980 → #984 con verificación web entre entregas. #987 espera a las tres. Cerrar privacidad P0, importación, G2-c y WebKit sin red antes de M0 → M1 → M2 → M3 → M4 → M5. Solo interrumpen críticos. QA1, N164 y N165 siguen en V1 sin frenar M0. Registrar propuestas y diferir su desarrollo hasta después de M5.

**Permisos del propietario** según el tablero de #854. Autorización condicionada para activar y publicar el bloqueo. Marea predeterminada por pantalla implementada y probada, resto en Tabler marino y coral. Sin retirada de funciones.

**Evidencia necesaria**. El bloqueo sigue apagado hasta acreditar todas las pruebas verdes y la recuperación en la web con correo real del propietario. Publicar el resultado sin datos privados. Mantener aprobación visual previa y las pruebas de cada pantalla.

## M0 · cuatro PR sucesivas tras los cuatro cierres

### M0-a · caracterizar antes de corregir

En d398fef4, Chromium con datos públicos, perfil limpio, reloj local 28/12/2026 a mediodía. Abrir Hoy, desplegar Origen de la cifra y seguir el enlace al 7 de enero. Leer el resultado de previsionV2AgendaDatos().datos.masJusto y el suelo. Repetir con saldo manual e igual a la apertura, capturar además Previsión y Control. Comparar enteros en céntimos para las mismas dos cuentas sin efectivo, fecha de saldo, instante, horizonte y suelo. Un cierre diario y un mínimo intradía son métricas diferentes.

|Dato sintético|Observado|Esperado tras c|
|---|---:|---:|
|Apertura del motor 28/12|13.244 €|13.244 €|
|Saldo estimado|10.350 €|10.350 €|
|Agenda 07/01 antes del cobro del 08/01|12.621 €|9.727 €|
|Agenda menos suelo de 1.500 €|11.121 €|8.227 €|
|Disponible de Hoy|8.227 €|8.227 €|

Confirmada la causa en esta demo. views/hoy-v2.js expresa apertura menos saldo, el ajuste de marginUntilIncome lleva signo inverso. Si hay residuo, detener c y consultar. Entregar reproducción roja en borrador y prueba de caracterización verde en main. En c exigir igualdad sin omisiones ni fallos esperados. Conservar f1-conciliacion-a-e, tre-d3-colchon-primero, plan-colchon, n118-colchon-unico y hasta-cobrar-discrepancia (43/43 en la base).

### M0-b · identidad

Comprobado en Chromium con la demo d398fef4. En #deuda-contratos figura Entidad A (DEMO-A), reunificada. En #deuda-ruta el plan deriva de un único componente debt-1 de 6.000 €, con 36 cuotas de 185 €. canonicalDebtContractRows en app.js impone «Cetelem» al agregado. Mostrar «Plan reunificado» y sus componentes sin atribuir una entidad salvo fuente explícita. Probar uno y varios componentes, ningún doble cómputo y total de demo 12.000 €. No hace falta confirmar datos privados para corregir la etiqueta de la demo.

Resolver por id y enlace explícito de reunificación. Un nombre común por id, original accesible con estado y enlace al sucesor. Igual principal no acredita vínculo. Sin evidencia, mantener ambos separados. rateSource implied se lee «tipo estimado», nunca TAE declarada. Probar sin tipo, con TAE y con simulación sin escritura. Versionado D-a aparte.

### M0-c · lectura común

Extraer en canonical-forecast-contract.js una proyección inmutable desde asOf. Desplazar una sola vez apertura, cierres y puntos antes/después, nunca flujos ni suelo. Mantener el corte anterior al primer ingreso de marginUntilIncome, las fechas de empate y el mínimo intradía separado. Sin cobertura completa, mostrar indisponibilidad. No aplicar el ajuste dos veces en Hoy ni en su aviso de ventana corta. Preservar el motor, N166 y PV-4.

Consumir en Hoy, Agenda, Previsión, Control para la métrica comparable, Fin de mes y planColchonModel. Conciliar cierre diario con totalLiquidity de igual perímetro antes de trasladar el ajuste mensual. Probar mes parcialmente transcurrido, cobro movido, desfase cero idéntico y primer cruce con reserva variable. No fijar diciembre de 2029 sin prueba. Explicar una vez en cada vista afectada «Ahora partimos de vuestro saldo» con desglose. Actualizar cifras-gemelas.json en c y d.

### M0-d · repartir una vez

Ampliar colchonPrimero con mesesAntesDeDeuda en plan-optimo-colchon, inicial 2 limitado a [0, emergencyBufferMonths]. Cero conserva main y la suite sin editar. Mantener activo y umbral. Objetivo mensual = cushionReserveAt(rows,i,suelo) + N × monthlyObligations(rows). Proteger suelo y reserva, aplicar D-N42 (mitad a deuda sobre umbral, inicialmente >15 %), cubrir N, después deuda y sin deuda objetivo final. Probar justo 15 %, por encima, sin obligaciones, sin deuda y descenso del objetivo. No exceder el pago permitido por el plan base.

Un traspaso entre cuentas conserva liquidez pero consume asignación. Reproducir primero el supuesto de 800 €. Para cada mes, ahorro asignado + extra de deuda + sin destino ≤ excedente positivo, sin reutilizar remanentes. Separar capital previo. Probar sincronía de Hoy, Plan, Deuda, Ahorro, D-N40, próximo euro y ambos textos de deuda. Probar copia antigua, nube, deshacer y aviso sin recalcular el plan aceptado. Si cambia formato, PR compatible separada antes de consumirlo.

## M1 · base reversible

Mantener #831 aparcada. Antes de M1 revalidar sus interruptores contra main y aprobar capturas móvil y escritorio. Probar independencia de v3, v3visual, Tabler y variante. index.html solo reconoce marino y 0 hoy. Extender el selector existente para marea sin migrar preferencias marino. Salida prioritaria por URL y Ajustes aun sin almacenamiento, red o CSS. Recursos locales bajo demanda, sin precarga global. Tras aprobación visual, implementación y pruebas por pantalla, activar Marea por defecto en esa pantalla sin esperar a M4 ni a las semanas piloto. Para el resto conservar la interfaz anterior en Tabler marino y coral. Mantener salida manual y reversión independiente. Comprobar navegación entre vistas mixtas, URL limpia, preferencias previas y arranque sin red. Sin autorización para retirar vistas anteriores. Registro por pantalla, montaje aislado y reemplazo solo al terminar. Ante error conservar vista operativa, foco, aviso y salida, sin repetir escrituras. No pintar datos si la puerta P0 deniega acceso.

Aplicar DESIGN.md a las cinco piezas y botones, con foco visible, teclado y etiquetas. Pulsar 120 ms, cambiar 260, navegar 350, subir 550, contar 650, llenar 500–900 y aclarar 900. Escalonado máximo 350. Clave por entidad y dato, una vez por visita o cambio, cancelar al sustituir, limpiar al cambiar de cuenta. Animar curvas y fechas sin alterar el valor real inmediato accesible. Sin contar con privacidad, pausa o movimiento reducido. Al ocultarse finalizar, fuera de pantalla detener. Nunca animar títulos, movimientos de la lista, teclado ni entrada. Probar añadir vivienda sin intercambiar deuda. Capturas estables.

Conservar D2 y Buscar/Ajustes actuales. Añadir central solo si caben los seis destinos con ambas fuentes y texto ampliado a 375/390/429/430 px. Si falla, barra publicada. Control conserva cuatro columnas, Previsto y Real iniciales, Original y Diferencia a un toque.

## M2 · Hoy

Aprobar previamente los cinco estados en ambos formatos. Mantener registrar, confirmar/corregir, origen, detalle del mínimo, Control, avisos, acciones semanales, navegación y retorno. Inventariar data-* y comprobar cada resultado antes/después. Mantener las ilustraciones y animaciones incluso ante urgencias. Destacar el punto afectado según DESIGN.md, sin depender solo de color o movimiento. El titular fijo indica margen hasta cobrar, mínimo y fecha. Arrastrar cambia solo el saldo fechado de la casa. Mostrar el suelo, próximo cobro y diferencia sin exigir interpretar el dibujo. Agua diaria anclada, cero visible y déficit explícito sin recortar pérdidas. Sin solapar nombres, al coincidir casa y faro ocultar solo el rótulo del faro y conservar la fecha en texto.

|Condición|Lectura y acción|
|---|---|
|Sin saldos|Sin agua, cifra ni veredicto. Introducir saldos|
|Sin confirmar|«Si los saldos son correctos», ≈ y bruma según antigüedad. Confirmar o corregir. Conservar alertas condicionales|
|Margen negativo|Fecha y falta exacta, revisar pagos|
|Desde cero hasta menos de 700 €|Justo. Proponer mover solo si existe pago movible, si no abrir Agenda|
|Desde 700 € sin riesgo|Con margen, consultar detalle|

700 € es un umbral visual provisional tomado de la maqueta. Probar −0,01, 0, 699,99 y 700. No sustituir alertas por cuenta. Sin próximo cobro fiable no inventar fecha. Deslizador por día con teclado, descripción de mínimo, fecha y suelo y tabla chart-kit. Ocultar también importes en tabla, ayudas, ejes y árbol accesible. Pausa local y global.

Escena 496–608 px en escritorio, 400–590 px en móvil según alto menos 226. A 1440 × 900 debe verse «Para esta semana». Medir alturas a 390 y superficie, mantener app.js bajo techo. Verificar Safari, sin red, fallo forzado, nueve recorridos del §5.3 y paridad al céntimo. n151 sin incremento apagada y test:load-budget ≤ 5000 ms antes y después. No confundir capturas de referencia con aceptación.

## Diez mejoras en espera, sin numerar

Extensiones de las fichas «Integrar» de Estado App 2027 y del backlog, sin retirar accesos. Todas P2 tras M5, operables con teclado, foco de vuelta al origen y estado anunciado una vez. Cada fila conserva el detalle al plegar.

|Pantalla y problema|Recorrido y pieza|Qué pliega y cómo se acepta|Dependencia|
|---|---|---|---|
|Hoy, dos importes confundibles|Casa → fijar fecha → volver a hoy|Pliega leyenda, al volver recupera fecha sin cambiar margen|hoy-v2, N29|
|Hoy, falta origen por cuenta|Casa → revisar solo saldo antiguo|Pliega confirmados, distingue estimado y confirmado por banco|Control, repaso semanal|
|Agenda, mínimo ambiguo|Faro → alternar cierre y mínimo|Pliega serie secundaria, anuncia corte y hora si existe|F1 A|
|Agenda, fecha incierta|Barco → confirmar fecha desde detalle|Pliega editor, cancelar conserva previsión|Ficha confirmar fecha, prevision-v2|
|Plan, cambio de meta|Flotador → comparar antes de guardar|Pliega escenario, cancelar mantiene plan y fechas|planColchonModel, M0-d|
|Deuda, origen del tipo|Ancla → ver supuestos de cálculo|Pliega fórmula, sin cuotas indica dato insuficiente|deuda-plan-v2, F1 D|
|Plan, sobrante ambiguo|Flotador → abrir reparto mensual|Pliega destinos, asignado y libre cuadran al céntimo|colchonPrimero|
|Hoy, avisos repetidos|Casa → resumen de cambios|Agrupa anuncios, al arrastrar se lee solo la fecha final|Ficha anuncios, chart-kit|
|Importar, reintento incierto|Barco → consultar último lote|Pliega trazas, distingue cancelado y recuperado sin duplicar|#984, errores de lectura|
|Ajustes, fallo de variante|Sin pieza → comprobar recursos locales|Pliega diagnóstico, distingue sin red y recurso ausente y permite volver|tema-v2, arranque breve|

[Inventario de Hoy y criterios de equivalencia](MAREA_HOY_PARIDAD.md)
