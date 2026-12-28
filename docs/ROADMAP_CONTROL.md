# Dirección de producto y arquitectura · Finanzas Casa

> **Prevalece desde el 28/12/2026** sobre el reparto y la planificación anteriores el [tablero de #854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8153243101). Codex asume en exclusiva también programación, pruebas, correcciones y publicación, sin autoaprobación ni ampliar permisos. Estrategia del propietario. #986 → #980 → #984, verificando cada despliegue. #987 espera a las tres. Cerrar privacidad P0, importación, G2-c y WebKit sin red antes de M0 → M1 → M2 → M3 → M4 → M5. Solo interrumpen críticos. QA1, N164 y N165 siguen en V1 sin frenar M0. Registrar ideas ahora, construir después de M5. El propietario autoriza activar y publicar el bloqueo solo con todas las pruebas verdes y recuperación real por correo verificada. Marea por defecto en cada pantalla implementada y probada. Las demás conservan su vista con Tabler marino y coral.

Según el [reparto vigente](REPARTO_EQUIPOS.md), Codex dirige producto, arquitectura, prioridades, diseño y validación técnica. Claude Code programa, prueba, corrige y publica. La autorización de publicación de Excel termina en el bloque 7. Las entregas visuales posteriores requieren aprobación del propietario. Se conserva el [inventario completo](BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md). Véase [Control · Como en Excel](rediseno/EXCEL_UX.md).

## Dos vías simultáneas

- Control de cuentas. Pantalla independiente de Plan, accesible desde Hoy. Conectar saldos declarados y extractos, movimientos, Agenda y plan. Mostrar origen y fecha de cada saldo. Conservar las diferencias entre el saldo real, el de apertura del plan, el mínimo intradía y el cierre. Los datos se editan mediante la acción que ya los gobierna. Al confirmar, recalcular y volver a leer. Prohibido copiar datos privados a la demo o al repositorio.
- Cierre funcional. Validar PV-1 a PV-3 en conjunto, mantener decisiones de N77 y N166 separadas, continuar con PV-6 y los estados pendientes. Conservar la numeración PV hasta completar el plan de pruebas A1–A4 y B1–B10.

## Inventario antes del panel

Hoy ya muestra liquidez y acceso a saldos. Movimientos ya tiene búsqueda, filtros, importación y conciliación. Previsión contiene gráfico, Agenda, cierres y ajustes individuales. Conservar todos los recorridos y acciones. En la primera entrega usar los motores existentes y datos ficticios en las pruebas. El contraste con la hoja de referencia detectó criterios de periodo y ajustes de liquidez que requieren decisión del propietario antes de afirmar equivalencia.

## Cierre por evidencia

| Orden | Comprobación y siguiente entrega | Salida verificable |
|---|---|---|
| Ahora · PV-1 y PV-2 | PV-2 hecha (#857). PV-1 parcial: #860 y #862 mueven la fecha dentro del mes y la restauran; #882 permite «Llegará tarde» hasta el día 10 del mes siguiente. Revisar persistencia y restauración en Agenda. Distinguir la edición del importe variable N162. | Una operación movida conserva su serie. Los meses vecinos y los homónimos permanecen intactos. Comparar después de recargar. |
| Ahora · PV-3 | #861 y #863 en esperados-ui.js y views/prevision-v2.js. Fecha de retraso decidida y publicada en #882 (prioridad movida > tarde). Falta integrar en Agenda las respuestas de llegada por el importe previsto u otro y ausencia ese mes. | Hoy, Agenda y Por revisar muestran el mismo estado tras responder y deshacer. Una fecha pospuesta no cambia por sí sola el importe real. |
| Ahora · control de cuentas | balancePulseAccounts y canonical-balance-pulse.js eligen el dato conocido por cuenta. Publicado el 20/12: matriz frente a la hoja (#879), Control interactivo (#880), referencia original congelada por mes (#884), Comparar meses (#889) con 3/6/12 meses y años (#890). Hoy con «Disponible hasta cobrar» (#881, #885, #886). | Conservar origen y fecha, no sumar saldos de días distintos como si fueran simultáneos. Comprobar el retorno desde el editor y la actualización de la previsión. |
| Hogar · validación | [Plan de pruebas](PLAN_DE_PRUEBAS_HOGAR_2026-12-18.md). Recoger A1 avisos, A2 cuotas, A3 fechas, A4 uso y B1–B10 sin pedir de nuevo lo resuelto, incluida B3. | Registrar veredicto, evidencia y fecha por decisión. N77 cerrada por decisión del propietario con el alcance actual de N162. PV-4/N166 solo tras aprobación específica y tabla de diferencias. |
| Hecho · PV-6 a la vista; PV-5 tras ?v3=1 | PV-6 cola de fechas por confirmar (#883; plegada y sin bandera desde el 25/12) y PV-5 sin ingresos probables e inciertos (#888). Pendiente su uso con datos del hogar. | Poder explicar el cambio de margen y volver a la previsión previa sin escritura. |
| Después · PV-7 a PV-10 | Medir precisión al cierre, integrar vencimientos, detectar recurrencias omitidas y llevar la semana a Hoy. | Conciliar una vez por serie y mes. Validar que un vencimiento ya incluido no se descuenta otra vez. |

### Riesgos de la lista antigua

- N77 cerrada con el selector de N162 sin ampliar plazos. N76 sigue en revisión. Conservar su alcance original hasta revisar límites y la reversión después de recargar. N84 y N110 requieren verificar cobertura de ritmo y revisión de datos antes de cierre.
- N172 y N177–N180 siguen pendientes de veredicto. Separar coincidencia exacta de duplicado probable, comprobación de copia de restauración efectiva, conflicto de sincronización de registro histórico, sensibilidad del plan de precisión pasada. Contrastar con el libro, el gestor de copias, conflictos, canonical-forecast-sensitivity.js y canonical-liquidity-backtest.js.
- N181–N185 tienen entregas en main. El siguiente paso es validar falsos positivos y uso. N83, N42 y N169 conservan el descarte B3. La revisión de prioridades no sustituye la auditoría individual de las filas históricas.

## Entregas restantes

Corte 20/12/2026 en 50b026c1, tras #890; PV-3 y PV-8 al 23/12. Lo hecho se comprueba contra el código y PROJECT_STATE.md. Ninguna fila abre número N. Si hay discrepancia o redundancia, se consulta al propietario y se mantiene el comportamiento vigente. El orden es una propuesta de Claude. Codex decide el orden final en #854.

### Estado de las piezas PV

| Pieza | Estado comprobado | Lo que falta |
|---|---|---|
| PV-1 | Parcial. Almacén y motor (#860, #862). «Llegará tarde» hasta el día 10 del mes siguiente (#882). Hoja de acciones en la Agenda construida el 24/12, autorizada por el propietario: fecha (hasta el día 10 del mes siguiente), importe solo esta vez y registrar, juntas y con el efecto antes. | Diseño aprobado el 24/12 (#937). Validación en uso real. |
| PV-2 | Hecha (#857). | Nada. |
| PV-3 | Parcial (#861, #863, #882). | Registrar desde la Agenda, por el importe previsto u otro: hecho (#908, #909). Falta la impresión de uso del propietario. |
| PV-4 | Sin construir. | El «sí» del propietario con la tabla de N166. Cambia cifras. |
| PV-5 | Hecha en #888, voluntaria (solo con ?v3=1). | Uso con datos del hogar y paso fuera de la bandera. |
| PV-6 | Hecha en #883; a la vista y plegada desde el 25/12, con el sí del propietario. | Cobros estimados, acceso desde Hoy y Control, «saltar» persistente y plegado de N164. Decide el propietario. |
| PV-7 | Foto previa de cada mes, medida y tarjeta «¿Acertó la previsión?» ([diseño](PV7_FOTO_DEL_MES.md)). | Verla con datos del hogar: primer mes medible, enero de 2027. |
| PV-8 | Cerrada. Seguros con el contrato A (#910-#912, #932, #933), total del mapa anual (#936), «Son dos pagos distintos» (#938) y confirmar al año siguiente (#939). Objetivos y pagos periódicos: el propietario decidió el 24/12 no construirlos. | Verla en uso con datos del hogar. |
| PV-9 | [Diagnóstico](PV9_DIAGNOSTICO_RECURRENTES.md): la mayor parte ya existía. Completado «¿Me fío de la previsión?» (#935). | Verla en uso con datos del hogar. |
| PV-10 | Sin construir. | Solo si PV-1 sale bien en uso. |

### Orden propuesto

| Orden | Entrega | Dependencia | Decide | Criterio de aceptación |
|---|---|---|---|---|
| 1 | N75 a 390 px. La tabla de la vista previa mide 1.120 px en Agenda y Ajustar ([detalle](N75_TABLA_DESBORDE_2026-12-20.md)). | Integrado en #893. Ancho mínimo cero y ajuste de celdas en la tabla compartida. | Codex aprobó la solución. | Medir las celdas en Agenda, Ajustar y PV-6 a 390 px y en escritorio. Se leen Ahora, Después y Diferencia sin desbordar. |
| 2 | Control · «Por partidas» dentro de «Comparar meses». | Integrado en #894. Mismo contrato de ventanas, años y retorno de #889 y #890. | Codex aprobó el contrato. | Totales por defecto y grupos plegados con subtotales, sin media ni acumulado. Identificadores estables con partidas renombradas u homónimas, sin duplicar al cambiar de grupo ni mover histórico. Ausencia, cero, cobertura parcial y borradores excluidos distinguidos. Sin recortar filas por rendimiento. Subtotales al céntimo con el plan guardado. |
| 2b | Pruebas · endurecer «sin escrituras» en tests/control-comparar-meses.spec.cjs. | Integrado en #892. Solo pruebas. | Codex. | La escritura de canonicalLedgerV1 tras el arranque en Pages es idéntica antes y después de comparar. |
| 3 | H9 · declarado nulo leído como 0 en knownBalance. | Integrado en #896, #897 y #898. Motor, lectura y edición. | Codex revisa. | Un saldo nulo sale «Sin saldo», nunca «0,00 €». Un 0 declarado sigue siendo 0. Prueba de regresión. |
| 4 | Equivalencia con la hoja ([§11 de la matriz](rediseno/F2_MATRIZ_CONTROL_EXCEL.md)). | Resueltos el original congelado, la comparación entre meses y la desviación real cerrado menos original. Lo demás sigue abierto. | Propietario para los cambios de criterio sin decidir (H1, H3, H4, H5, H11). | Ninguna equivalencia numérica se da por validada. Los criterios sin decidir no cambian. No bloquea Agenda ni F3–F7. |
| 5 | PV-3 en Agenda y hoja de PV-1. | PV-1 hoja visual de Codex. | Codex diseña. Claude Code implementa. | Hoy, Agenda y Por revisar dan el mismo estado tras responder, deshacer y recargar. |
| 6 | Pendientes de PV-6 y paso de PV-5 fuera de ?v3=1 (PV-6 ya salió el 25/12). | Uso real. Peso N151 y altura N38 para cualquier acceso desde Hoy. | Propietario para salir de la bandera. Codex para los accesos. | Confirmar una fecha cambia el mínimo explicado y se deshace sin pisar otras ediciones. |
| 7 | PV-4 (N166). | Tabla de diferencias con el extracto real. | Propietario. | No se construye sin la nota de anclaje y el «sí» expreso. |
| 8 | PV-7, PV-8, PV-9 y PV-10. | PV-2 y PV-3 para PV-7. ARQ-4 para PV-9. Uso de PV-1 para PV-10. | Codex prioriza. Propietario autoriza lo que cambie cifras. | Conciliar una vez por serie y mes. Un vencimiento ya incluido no se descuenta dos veces. |
| 9 | Fase 5 · Agenda y resto de pantallas por D1–D8, hasta F7. | Las fases F3 a F6 de PROMPTS.md, cada una en su PR. D2 implementado en #869 y #872, con pruebas a 375, 390, 429 y 430 px con dos fuentes (3407553d). Se mantiene la barra vigente. Paridad de los seis destinos y Añadir en el piloto marino comprobada el 25/12 (tests/f0-marino-destinos.spec.cjs, Chromium, a 390 y 1440 px, claro y oscuro). D3 queda pendiente de evidencia específica. | Codex especifica cada fase. Propietario autoriza cada agrupación sin equivalencia. | No se bloquea por opciones reservadas al propietario: se conserva el acceso actual. Ver la tabla siguiente. |

### Fase 5 · pantallas y rutas restantes

Fuente: el [inventario de 65 rutas](rediseno/propuesta-claude-design-2026-12-19/ANALISIS_CODEX.md) y [PROMPTS.md](rediseno/propuesta-claude-design-2026-12-19/PROMPTS.md). Dictamen de Codex: 19 rutas a conservar, 17 que requieren decisión y 29 en las que la maqueta pierde una capacidad. Ninguna agrupación tiene aún el dictamen «conserva todo». Las agrupaciones son accesos. Las rutas originales se conservan.

| Fase y decisión | Conservar | Requiere decisión | La maqueta pierde | Criterio de aceptación |
|---|---|---|---|---|
| D5a · Hoy, asesores (la parte de F2 sin hacer) | #home | #estado-semana, #asesor-decision | #widget (atajo de solo lectura), #executive-advisor (reservas y compras), #virtual-advisor (comparador). #control-cuentas sigue independiente. | Los parámetros de los asesores siguen editables desde su ruta. |
| F3 · D5g · Movimientos, Añadir, Importar, Cierre | #movements, #registrar, #datos-importar, #cierre | #registrar-mes, #update-hub, #conciliar | #data-entry (carga masiva), #update-data (guardado por campo), #reconciliation (reapertura y libro), #data-audit (auditoría) | Carga solapada, selección, filtros, edición, exportación, conciliación, firma, reapertura y cancelación. |
| F4 · D5b, D5h, D7 · Plan, Previsión, Ahorro | #plan, #prevision, #savings-plan | #income-detail, #expense-detail, #forecast, #savings-agent | #planificacion-partidas (series y lotes), #presupuesto-mes (por categoría), #visual-detail (rangos y lotes), #cashflow (detalle y CSV) | Cinco ediciones, series, lotes y candados. Fecha única, deshacer tras recarga y ambos saldos. Sin ampliar el cruce de mes de #882. |
| F5 · D5c, D5i · Patrimonio, Inversión, Deuda | #patrimonio-resumen, #inversion-cartera, #deuda-ruta, #deuda-contratos, #deuda-comparar | #inversion, #inversion-rebalanceo, #inversion-fiscal, #inversion-jubilacion | #herramientas-patrimonio, #inversion-apalancamiento, #debt-roadmap, #debt-liquidation-plan, #deuda-prestamo | No fusionar contrato original y sustituto. Conservar negociación, simulación y calendario fiscal. |
| F6 · D5d, D5e, D5f, D6 · Decidir, Análisis, Alertas, Ajustes, Ayuda, cuenta | #escenario-simular, #escenario-guardados, #analisis, #alerts-center, #ajustes, #faqs-ayuda | #escenario-comparar, #segunda-opinion, #cuadro-mandos, #mapa-calor | #deuda-simulador, #debt-control, #simulator, #new-life-simulation, #new-life-definitive, #escenario-aplicar, #herramientas-analizar, #herramientas-datos, #herramientas-seguros, #herramientas-fiscal, #cambios-pendientes, #operations-manual | Simular sin escritura, confirmar al aplicar, comparar guardados, exportar, acceso a cuenta y manual sin conexión. PR independientes. |
| F7 · todas las filas | Las 65 rutas | — | — | Recorrer cada enlace antiguo y nuevo con el mismo hogar ficticio. Evidencia antes y después por acción en móvil y escritorio. Una fila sin equivalencia conserva el acceso actual. Sin redirección genérica a la portada. |

**Recorrido del 24/12, a 390 px y con un hogar ficticio.** Las 65 rutas abren sin errores ni desborde de página. `#inversion`, `#income-detail` y `#expense-detail` no tienen pantalla propia y abren Hoy; tres entradas de «Novedades» del 28/10 enlazan a `#inversion` y acaban en Hoy (se corrige aparte), y no se encontró ningún enlace a las otras dos. No demuestra que las acciones de cada ruta sean equivalentes: ese dictamen sigue pendiente, fila a fila.

**Aprobado por el propietario el 25/12 y construido, salvo un enlace.**

1. «Ir a Cierre» e «Ir a Conciliar y cerrar» (`#registrar`), el «Ir a Cierre» de Previsión y «Cierre del mes» en «Lo que la app te pide» abren `#cierre`.
2. Franja «Versión anterior» en las doce pantallas antiguas, con botón a la actual salvo en `#virtual-advisor`, que no tiene. No se quita ninguna pantalla ni acción. «Registrar oferta» sigue llevando a `#debt-roadmap`.
3. **Huchas en Plan › Ahorro y objetivos (aprobado el 25/12).** Hay dos listas de objetivos independientes: las huchas con fecha y aportaciones (`p2State().goals`; las usan Estado de la semana y las metas de la Agenda) y los objetivos por orden de prioridad (`scenarioSettings.savingsGoals`; los usan Cierre, Inversión y Análisis). Las huchas se ven ahora también en Plan, en su bloque, y allí llevan «Ver Huchas» y «Ver huchas» de la Agenda. Se gestionan en `#savings-agent`. Unir las dos listas exigiría decidir qué dato manda y convertir lo guardado: no está decidido.

## Diez propuestas sin numerar para validar

Mejoras candidatas sobre capacidades existentes. Antes de construir, contrastar cada flujo con el catálogo de capacidades y documentar coincidencias. En móvil, tarjetas con detalle a demanda. Navegación con teclado, foco de retorno, estados de carga y error recuperable, texto además de color. Datos ausentes siempre diferenciados del cero.

| Sección y prioridad | Problema y recorrido | Dependencia, riesgo y prueba de aceptación |
|---|---|---|
| Control · P1 | Dos saldos recientes de días distintos producen falsa liquidez. Selector de último día comparable. | Extractos por cuenta. Si falta un día común, explicar el hueco y ofrecer importar. |
| Control · P1 | Un saldo cambia sin razón visible. Abrir una conciliación entre dos cortes con entradas, salidas y diferencia sin explicar. | Libro por cuenta. Verificar al céntimo y excluir movimientos duplicados. |
| Movimientos · P1 | Dos importaciones solapadas pueden repetir filas. Comparar el tramo común antes de confirmar. | N172. Mostrar coincidencias dudosas sin descartar dos pagos legítimos iguales. |
| Plan · P1 | Un gasto puede estar parcialmente pagado. Desglosar pagado y pendiente por partida con enlace a sus cargos. | Asignaciones y fraccionamientos. Dos pagos parciales deben reducir una sola obligación. |
| Agenda · P1 | Una fecha incierta puede cambiar el mínimo. Ordenar por impacto si se retrasa el ingreso. | PV-5 y PV-6. Simular sin guardar y explicar el día de riesgo. |
| Hoy · P2 | Un buen total oculta falta de efectivo en la cuenta pagadora. Alertar del primer descubierto por cuenta confirmada. | Requiere vínculo bancario real. No atribuir una cuenta por su etiqueta. |
| Cierre · P2 | Un mes cerrado cambia por un extracto tardío. Mostrar los apuntes posteriores al cierre y su efecto. | Versiones del cierre. No reabrir el mes automáticamente. |
| Deuda · P2 | Una cuota modificada deja el plan obsoleto. Comparar contrato, partida y cargo real en una fila. | N176. Si hay varias candidatas, pedir selección y evitar altas duplicadas. |
| Decidir · P2 | Una simulación queda desactualizada. Comparar sus supuestos guardados con los actuales antes de aplicar. | Escenarios. Conservar el original y enseñar el cambio de mínimo antes de confirmar. |
| Ajustes · P2 | Una importación o sincronización deja cifras difíciles de explicar. Mostrar cambios por sección y origen desde la última revisión. | N178. Evitar exponer conceptos privados en informes compartidos. Verificar con dos dispositivos. |

## Diez propuestas de Codex del 26/12, sin numerar

Procedencia: [#854, 8091641477](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-8091641477). No cierran ni sustituyen pendientes. En todas: táctil y teclado, estado en texto anunciado, retorno del foco, error recuperable
y rutas conservadas. El estado es el del 27/12.

| Área y procedencia | Recorrido y aceptación | Estado |
|---|---|---|
| Guardado · P1 · #960 | Agotar el espacio, editar, reintentar y recargar. Solo lo releído se da por guardado, y una sola vez. | Cubierto con pruebas en #964. G5, publicado en #970 |
| Recuperación · P1 · #960 | Con un guardado fallido, exportar y restaurar en un perfil limpio sin red, al céntimo. Una copia válida no implica nube sincronizada. | Copia, cubierta en #964. Restauración (G4), publicada en #969 |
| Concurrencia · P1 · #960 | Nube lenta mientras otra pestaña borra: no reaparece lo borrado ni se oculta un conflicto. | #966 y #968 (G2-a), publicadas. #971 (G2-b), publicada. G2-c, pendiente |
| Privacidad · P0 · #854 | A→B→A en un dispositivo: nada de una cuenta se ve, se exporta ni se sube como de la otra. | [Diagnóstico](CUENTAS_AISLADAS_DIAGNOSTICO_2026-12-27.md) hecho. Respuestas tardías, publicadas en #974. Corrección de fondo aprobada por el propietario: núcleo sin conectar en #976; falta conectarlo, con aprobación visual |
| Agenda · P1 · PV-2, #963 | Repintar con un día escrito conserva valor y foco solo en la misma ocurrencia. Cancelar limpia. | Publicada en #972 |
| Agenda · P1 · PV-6, #963 | Si cambia la base con la vista previa abierta, se recalcula. Sin base, no se puede confirmar. Nada se escribe antes de Aplicar. | Publicada en #972 |
| WebKit · P1 · #958 | Medir Hoy y Huchas en frío y separar espera de acción incorrecta, sin subir límites. | Foco en Huchas, corregido en #965. iPhone real, sin comprobar |
| Control · P2 · propuesta 22/12 | Desglosar guardado, borrador y real parcial de un resultado, al céntimo o señalando lo que no se explica. Sin cambiar fórmulas. | Propuesta |
| Año natural · P2 · bloque 6 | Desde «Sin arrastre», ir al primer hueco y volver. Un cero no corta la serie y ningún hueco se rellena. | Propuesta |
| Huchas · P2 · #957 | Desde la consulta, llegar al editor de esa hucha y volver a ella. Si ya no existe, avisar sin elegir otra. | Propuesta |
| Hoy · P2 · PV-10 | Contrastar los siete días con la Agenda por ocurrencia, cuenta y fecha antes de activar otra vista. No activa PV-4. | Propuesta; depende de PV-1 |

## Registro de continuidad del backlog

Corte de partida en 461db44c. Las 57 filas N marcadas con reloj en el inventario anterior siguen localizables por identificador. Una fila puede agrupar varias ideas. Esta clasificación orienta la revisión, sin cambiar ninguna decisión de cierre.

| Grupo | Referencias conservadas | Siguiente comprobación antes de desarrollar |
|---|---|---|
| Cuentas, movimientos y conciliación | N30, N51, N108, N138, N139, N142, N172 | Ensayar importaciones solapadas, selección y barra de acciones de Detalle completo, asignación a partidas y posterior cierre. Separar coincidencia exacta de posible duplicado. |
| Previsión y tesorería | N76, N79, N81, N84, N93, N116, N48, N52, N90, N166, N179, N180 | Contrastar el libro de fechas, alcance de ajustes, banda de caja y precisión histórica. Pedir evidencia antes de cerrar funciones ya parciales. |
| Hoy y comprensión | N82, N89, N29, N60, N62, N88, N94, N95, N113 | Medir recorrido a la primera acción a 390 px, accesibilidad de la explicación y privacidad del resumen. |
| Plan, deuda y decisiones | N80, N38, N64, N45/N47, N49, N50, N53, N54, N63, N111, N112, N92, N91 | Verificar supuestos y costes con contratos ficticios y cierres, preservar escenarios y distinguir titular de cuenta. Consultar relación N80 con descarte N169. |
| Datos y continuidad | N33, N87, N147, N177, N178 | Ensayar copia y recuperación aisladas, identificar conflictos y comprobar permisos antes de conectar fuentes. |
| Uso, diseño e infraestructura | N39, N40, N41, N43, N148, N150, N152, N153, N154, N155, N157 | Medir cobertura y tiempos de carga, validar teclado y estados, mantener temas y opciones mientras se decide. |

### Contrato del panel piloto

- Saldos. Obtener valor, fecha y procedencia por cuenta desde el pulso de Registrar. Mantener el saldo del plan independiente de los extractos hasta una decisión expresa sobre PV-4.
- Seguimiento. Usar las secciones vivas de Plan Mes. Las filas sin dato real muestran un guion y una cobertura parcial, nunca el importe previsto como si ya se hubiese pagado. La referencia congelada al inicio del mes requiere una instantánea identificable.
- Acción. Abrir la partida en el mes seleccionado, usar el editor nativo, mantener los candados y recalcular al volver. Abrir Registrar para saldos, el asistente de importación para extractos y Agenda para fechas individuales.
- Criterios pendientes. Determinar si el seguimiento necesita una vista de cobertura del mes siguiente, cómo rotular extremos y si se guardan referencias históricas. Validar con datos sintéticos, sin copiar extractos ni fórmulas privadas al repositorio.
