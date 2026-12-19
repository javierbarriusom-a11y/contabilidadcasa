# Dirección de producto y arquitectura · Finanzas Casa

Codex dirige arquitectura, prioridades, roadmap, UX, pruebas de integración y seguimiento de entregas. Claude Code implementa funcionalidad, datos e interfaz, prueba y publica tras la revisión de Codex según el protocolo compartido. El propietario decide cambios de criterio financiero, redundancias, recortes y publicación visual. Se conserva el [inventario completo](BACKLOG_NUEVAS_FUNCIONES_PENDIENTES.md), incluidos los trabajos parciales y su procedencia.

## Dos vías simultáneas

- Control de cuentas. Pantalla independiente de Plan, accesible desde Hoy. Conectar saldos declarados y extractos, movimientos, Agenda y plan. Mostrar origen y fecha de cada saldo. Conservar las diferencias entre el saldo real, el de apertura del plan, el mínimo intradía y el cierre. Los datos se editan mediante la acción que ya los gobierna. Al confirmar, recalcular y volver a leer. Prohibido copiar datos privados a la demo o al repositorio.
- Cierre funcional. Validar PV-1 a PV-3 en conjunto, mantener decisiones de N77 y N166 separadas, continuar con PV-6 y los estados pendientes. Conservar la numeración PV hasta completar el plan de pruebas A1–A4 y B1–B10.

## Inventario antes del panel

Hoy ya muestra liquidez y acceso a saldos. Movimientos ya tiene búsqueda, filtros, importación y conciliación. Previsión contiene gráfico, Agenda, cierres y ajustes individuales. Conservar todos los recorridos y acciones. En la primera entrega usar los motores existentes y datos ficticios en las pruebas. El contraste con la hoja de referencia detectó criterios de periodo y ajustes de liquidez que requieren decisión del propietario antes de afirmar equivalencia.

## Cierre por evidencia

| Orden | Comprobación y siguiente entrega | Salida verificable |
|---|---|---|
| Ahora · PV-1 y PV-2 | #857, #860 y #862. Revisar la fecha de una única ocurrencia, persistencia y restauración en Agenda. Distinguir la edición del importe variable N162. | Una operación movida conserva su serie. Los meses vecinos y los homónimos permanecen intactos. Comparar después de recargar. |
| Ahora · PV-3 | #861 y #863 en esperados-ui.js y views/prevision-v2.js. Falta integrar en Agenda las respuestas de llegada por el importe previsto u otro y ausencia ese mes. Pedir decisión para la fecha de retraso. | Hoy, Agenda y Por revisar muestran el mismo estado tras responder y deshacer. Una fecha pospuesta no cambia por sí sola el importe real. |
| Ahora · control de cuentas | balancePulseAccounts y canonical-balance-pulse.js eligen el dato conocido por cuenta. Registrar o importar por los flujos existentes. Agenda conserva su motor diario. | Conservar origen y fecha, no sumar saldos de días distintos como si fueran simultáneos. Comprobar el retorno desde el editor y la actualización de la previsión. |
| Hogar · validación | [Plan de pruebas](PLAN_DE_PRUEBAS_HOGAR_2026-12-18.md). Recoger A1 avisos, A2 cuotas, A3 fechas, A4 uso y B1–B10 sin pedir de nuevo lo resuelto, incluida B3. | Registrar veredicto, evidencia y fecha por decisión. N77 cerrada por decisión del propietario con el alcance actual de N162. PV-4/N166 solo tras aprobación específica y tabla de diferencias. |
| Siguiente · PV-6 y PV-5 | Priorizar fechas con mayor impacto y comparar cobros inciertos incluidos y excluidos. | Poder explicar el cambio de margen y volver a la previsión previa sin escritura. |
| Después · PV-7 a PV-10 | Medir precisión al cierre, integrar vencimientos, detectar recurrencias omitidas y llevar la semana a Hoy. | Conciliar una vez por serie y mes. Validar que un vencimiento ya incluido no se descuenta otra vez. |

### Riesgos de la lista antigua

- N77 cerrada con el selector de N162 sin ampliar plazos. N76 sigue en revisión. Conservar su alcance original hasta revisar límites y la reversión después de recargar. N84 y N110 requieren verificar cobertura de ritmo y revisión de datos antes de cierre.
- N172 y N177–N180 siguen pendientes de veredicto. Separar coincidencia exacta de duplicado probable, comprobación de copia de restauración efectiva, conflicto de sincronización de registro histórico, sensibilidad del plan de precisión pasada. Contrastar con el libro, el gestor de copias, conflictos, canonical-forecast-sensitivity.js y canonical-liquidity-backtest.js.
- N181–N185 tienen entregas en main. El siguiente paso es validar falsos positivos y uso. N83, N42 y N169 conservan el descarte B3. La revisión de prioridades no sustituye la auditoría individual de las filas históricas.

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
