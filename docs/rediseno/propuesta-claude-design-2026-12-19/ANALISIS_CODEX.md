# Dictamen de producto · diseño de Finanzas Casa

Revisión de [#874](https://github.com/javierbarriusom-a11y/contabilidadcasa/pull/874) en `4d186851` frente a [main publicado](https://github.com/javierbarriusom-a11y/contabilidadcasa/tree/a30435c24372fbc9d9143800eec3bd260a0406b4) y al acuerdo de [#854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854). Documento de decisión. No activa el diseño ni autoriza retirar funciones.

**Recomiendo adoptar la jerarquía visual y la explicación de las cifras en un piloto de Tabler. Mantendría las seis entradas actuales, con Control financiero después de Hoy.** Empezaría por las discrepancias financieras y después probaría Hoy y Control juntos. El mapa de 19 destinos sirve para ordenar contenidos. Todavía no acredita equivalencia de funciones.

Leí las reglas del proyecto, el estado publicado, el protocolo, el encargo y los materiales de la propuesta. Revisé la estructura HTML de 19 ejemplos móviles, seis de escritorio y dos componentes. Esta revisión estática no acredita interacción ni equivalencia visual en dispositivo. El enlace combinado responde, pero sus parámetros activan funciones y diseño, no autentican al hogar. Sin sesión privada no puedo reproducir sus cifras. Contrasté el código de main y ejecuté casos sintéticos aislados sobre los motores del checkout 02da2b4a. No usé ni modifiqué datos particulares.

## Qué aprovechar y qué corregir

| Entrega vigente | Mejora que aceptaría probar | Conflicto que resolver antes |
|---|---|---|
| Hoy #833 y #836 ya ofrece navegación, mínimo hasta cobrar, curva, desglose y cierre mensual | Una cifra protagonista y «Para hoy» ordenado por urgencia, saldo con fecha y origen | Main.html omite Control como destino. Mantener el cierre, el cálculo anterior, las cinco áreas, el cambio de ámbito y el estado de datos insuficientes. No prometer disponibilidad si faltan saldos. |
| Control #866 y #870 ya funciona sin parámetros | Cuenta, fecha y fuente arriba. Debajo, selector y tabla Excel con previsto, registrado, cobertura y acceso al editor | «En cuentas» y Añadir no sustituyen el seguimiento mensual. Conservar #control-cuentas. No confundir guion y cero, ni tratar borradores como pagos. Verificar la equivalencia con la hoja aparte. |
| Previsión #839 ya separa mínimo fijo y día elegido, total y cuentas | Dejar visible el origen de la proyección, explicar confianza y mostrar curva y tabla alternativas | Mantener tramo, guía, horizonte largo, cierre, rango, comparación y Agenda. Un mínimo de la curva no equivale al intradía. |
| Decidir #840/#841 ya ofrece simulación con ayuda y aviso | Formulario y efecto lado a lado en escritorio, actualización sin perder foco | Conservar todos los tipos, ambas curvas, ayuda, «Liquidez final», revisión de cambios y aplicación explícita. Mantener acceso móvil. |
| Guardados y Comparar #851 | Dar contexto a cada comparación y volver a la selección | Conservar guardados y comparación directa incluso sin simulación abierta. No reemplazar un escenario al recalcular. |
| Movimientos #853 ya reúne bandeja, revisión y operaciones en lote | Priorizar pendientes y permitir trabajo maestro/detalle en escritorio | Conservar las búsquedas independientes, selección, filtros, exportación y Detalle completo. Diferenciar revisión, conciliación y cierre. |

La propuesta se basó en Tabler + V3 + Agenda. Validar también la entrada limpia. #872 cambia el tema inicial por separado. Su autorización no cubre esta paleta, estas agrupaciones ni la activación general de V3 o Agenda.

## Cinco comprobaciones financieras

### A. Tres mínimos el mismo día · diferencia reproducida

`views/hoy-v2.js → hoyV2Hero` usa `canonical-forecast-contract.js → marginUntilIncome`. Considera apertura de hoy, cierres anteriores al cobro y saldo inmediatamente previo al primer ingreso. Ajusta por saldo conocido menos apertura inicial y resta el suelo. En cambio `hoyV2VeredictoHtml → previsionV2VeredictoHoy → canonical-ocurrencias.js/build` recorre puntos intradía de 30 días sin ese ajuste y resta el suelo. Previsión usa `lowPoint` sobre cierres del tramo del plan y presenta aparte el margen.

Prueba sintética ejecutada con apertura 100, saldo conocido 110, suelo 20, cierre 80 y cobro al día siguiente. El mismo día devuelve 70 hasta cobrar, 60 sobre suelo intradía y 80 de saldo de cierre. Son magnitudes distintas. **Fallo de presentación** si se llaman igual. Rotular base, intervalo, instante y unidad. Comparar a céntimos solo bajo idéntico contrato. Mantener PV-4 pendiente.

### B. Cierre superior al saldo actual · origen distinto confirmado, diferencia particular pendiente

`canonical-home-margin.js/build` suma las cuentas de hoy y lee directamente `totalLiquidity` de la fila mensual por `detailMonthKey`. `hoyV2Trajectory` sí desplaza los cierres diarios a la base de las cuentas. Prueba sintética con cuentas 50 + 50 y fila mensual 130 devuelve 100 y 130 sin consultar cobros. Esto prueba independencia de las entradas, no que el motor mensual haya creado dinero.

Mostrar el puente desde saldo fechado, desfase de apertura, cobros y pagos restantes y otros ajustes identificados hasta cierre. Los traspasos internos se compensan en el total. Con base y perímetro iguales, sin entradas ni ajustes positivos, un aumento sería fallo de cálculo. Si queda diferencia sin explicar, señalarla y bloquear esa cifra como disponible.

### C. Cobros de un día frente al mes · agregados diferentes

`views/plan-v2.js/planV2Destinos` recibe el total mensual previsto. `app.js/incomeEventsForMonth` contempla reales, factor, crecimiento y fechas. `views/prevision-v2.js/previsionV2AgendaDatos` aplica ventana y filtros. `canonical-ocurrencias.js/build` excluye transferencias y eventos inferiores a media unidad y agrupa la partida variable. Prueba sintética con dos entradas de 100 y 50 los días 8 y 22 devuelve dos fechas. El día 8 solo aporta 100 de los 150 del mes.

Conciliar por serie y mes original, separar otros días, reales, ajustes, filtros y cruces de mes. Repetir con todo el mes y las mismas hipótesis. Si persiste un residuo, investigar generación o duplicidad, sin corregir importes en la vista.

### D. Reunificación · investigar identidad antes de modificar contratos

`views/deuda-contratos-v2.js/tarjetas` usa entidad, apr y currentPayment. `escenarios-ui.js/escenarioMotorDebtOptions` excluye liquidadas y reunificadas. `views/deuda-plan-v2.js/modelo` usa etiqueta y aprPct del resultado, pero toma cuota del contrato vivo por id. `canonical-debt-payoff-path.js` distingue procedencia del tipo. En una prueba de adaptadores con contrato sin TAE y cuota cero y resultado inyectado con alias y tasa, cambia el rótulo y aparece la tasa. No aparece una cuota mensual positiva por ese mero cambio.

**Sin explicación completa para la cuota.** Contrastar localmente id anterior y sustituto, estado, versión, fecha, fuente del tipo y cuota frente a pago extra. Si coincide id y versión, exigir idéntica cuota contractual. Distinguir tipo estimado y TAE declarada. Nunca vincular por nombre ni completar un contrato desde una simulación.

### E. Mes bloqueado y firma · diferencia reproducida

`app.js/isClosedMonthKey` admite cierre por antigüedad pasado el período de gracia si no hay operación. `isSignedClosedMonthKey` exige última operación explícita de cierre. Prueba aislada con mes anterior al corte, sin operación y fuera de gracia devuelve verdadero y falso respectivamente. Además `canonical-liquidity-backtest.js` distingue mediciones comparables según instantánea, modo y saldos. Una medición excluida no invalida una firma.

Mostrar tres estados diferenciados, «Bloqueado por fecha», «Firmado» y «Comparable para precisión». Comprobar reapertura, gracia, firma sin saldos y firma con evidencia. No crear firmas retroactivas. Queda por verificar el motivo de exclusión por mes del hogar.

## Arquitectura recomendada

- Evolucionar Tabler con una variante explícita de diseño aislada dentro de su raíz. Sin cuarto tema permanente. Activación independiente, apagada inicialmente, retorno inmediato al Tabler vigente. No importar en bloque tokens.css, que modifica :root, body y carga fuentes remotas.
- E19 continúa como contrato. Asignar fondo y superficies a canvas/surface, tinta a texto, marino #1B2B4B a marca y acción, y coral #E8664A a acento gráfico con rótulo. El coral sobre blanco ronda 3:1 y no sirve como texto normal. Usar #9A3A25 para texto de aviso y contrastar el suelo también por trazo. Preservar estados semánticos y modo oscuro. Fuente de sistema o Inter local con licencia, sin depender de red.
- Compartir motor, rutas, selectores y persistencia. Cada cifra expone fecha, fuente, intervalo, fórmula, unidad y cobertura. Una función por definición, sin fusionar magnitudes distintas. Conciliar antes de redondear. Mostrar céntimos al editar, comparar o explicar residuos.
- La propuesta deja ambiguo 768–1023 px. Mantener navegación móvil hasta que quepan lateral y contenido. Probar 390, 768, 1024, 1280 y 1440 px, 195 px en la prueba de ampliación, objetivos de 44 px, teclado, foco de retorno, modo oscuro, importes ocultos, recarga y funcionamiento sin red. No imponer subtítulos de una línea que corten avisos.

## Inventario trazable de rutas

[Mapa original](route-map.csv) · 65 entradas, 19 marcadas para mantener y 46 agrupaciones. Contrasté las secciones de index.html, la navegación y los módulos de las áreas críticas. Hay 62 coincidencias de sección estática. No encontré secciones propias para income-detail, expense-detail ni inversion. Comprobar enlaces externos y alias antes de convertirlos en redirecciones.

«Pierde» identifica una capacidad que la maqueta de destino no demuestra conservar. «Requiere decisión» indica una agrupación plausible con equivalencia aún sin probar. «Conservar» mantiene la ruta sin aprobar recortes en su interior. Ninguna agrupación obtiene todavía el dictamen «conserva todo». El inventario cubre funciones por ruta, no sustituye la prueba interactiva de cada control generado.

| Entrada | Destino de la propuesta | Funciones y datos que deben seguir accesibles | Dictamen sobre el cambio |
|---|---|---|---|
| `#home` | Hoy | Resumen, ámbitos, saldos, curva, mínimo, desglose, pestañas, repaso y alta rápida | Conservar |
| `#estado-semana` | Hoy (Para hoy) | Caja semanal, ritmo de gasto y vencimientos de objetivos en consulta | Requiere decisión |
| `#widget` | Hoy | Atajo instalado de solo lectura con saldo, deuda cara, próximo evento y colchón | Pierde atajo independiente de solo lectura |
| `#asesor-decision` | Hoy (Para hoy + recomendación) | Oferta urgente, efecto previsto y acceso a decidir | Requiere decisión |
| `#executive-advisor` | Hoy (Para hoy + recomendación) | Mínimo operativo, reservas, coche, crédito y gran compra con hipótesis editables | Pierde simulación de reservas y compras |
| `#virtual-advisor` | Hoy (Para hoy + recomendación) | Elegir deuda, importe, modalidad, duración y mes para comparar | Pierde comparador parametrizado |
| `#control-cuentas` | Hoy (En cuentas) / Añadir (saldos) | Saldo por cuenta, origen, fecha, plan frente a registrado por mes, edición y retorno a Agenda | Pierde destino propio, matriz mensual y retorno desde edición |
| `#movements` | Movimientos | Bandeja, previstos, respuesta, fechas, búsqueda, filtros, selección, lotes, asignación, conciliación y exportación | Conservar |
| `#registrar` | Añadir | Captura rápida, saldos fechados, reales, reglas, importación y lotes | Conservar |
| `#registrar-mes` | Añadir | Elegir mes, registrar reales, crear y eliminar partidas, respetar cierre | Requiere decisión |
| `#data-entry` | Añadir | Carga manual, pegado por lotes, limpieza, Excel y revisión | Pierde carga masiva si solo queda alta rápida |
| `#update-hub` | Añadir (saldos) | Elegir dato a actualizar y anticipar guardado, confirmación y recálculo | Requiere decisión |
| `#update-data` | Añadir | Editar ingresos y gastos por mes con guardado al salir del campo | Pierde guardado por campo y selección de mes |
| `#datos-importar` | Importar extracto | Archivo, lectura, vista previa, incidencias, duplicados, asignación y confirmación | Conservar |
| `#cierre` | Cierre del mes | Guía, comprobaciones, pendientes, saldos, firma, informe PDF y CSV | Conservar |
| `#conciliar` | Cierre del mes | Cuadre, diferencias, descarga y paso a cerrar | Requiere decisión |
| `#reconciliation` | Cierre del mes | Revisar, reconstruir y descargar libro, verificar motor, cerrar y reabrir | Pierde reapertura y reconstrucción del libro |
| `#data-audit` | Cierre del mes | Inventario de fuentes, trazabilidad, reconstrucción y descarga | Pierde auditoría independiente del cierre |
| `#plan` | Plan · Mes | Mes, sobres, asignación, previsto y real, borradores, alcances y candados | Conservar |
| `#planificacion-partidas` | Plan · Mes | Días de cargo, tarjetas, base cero, series, tramos, altas por lotes y reversión | Pierde edición de series y lotes |
| `#presupuesto-mes` | Plan · Mes | Seis meses por categoría, sugerencia, ritmo y proyección lineal | Pierde presupuesto por categoría y ritmo |
| `#income-detail` | Plan · Detalle de partida | Detalle de ingresos por partida y mes. Identificar enlace real o alias antes de redirigir | Requiere decisión |
| `#expense-detail` | Plan · Detalle de partida | Detalle de gastos por partida y mes. Identificar enlace real o alias antes de redirigir | Requiere decisión |
| `#visual-detail` | Plan · Detalle de partida | Rangos, valores, saldos, altas, edición y borrado en lote, guardar y descartar | Pierde operaciones masivas y rangos |
| `#prevision` | Plan · Previsión | Acceso histórico, gráfico, horizontes, mínimo, banda, confianza, capas, Agenda, escenarios y tablas | Conservar |
| `#forecast` | Plan · Previsión | Acceso heredado al horizonte 2036 y cierres anuales | Requiere decisión |
| `#cashflow` | Plan · Previsión | Año desplegable, detalle mensual operativo y CSV | Pierde detalle y descarga de flujos |
| `#savings-plan` | Plan · Ahorro | Objetivos, fechas, aportaciones y progreso | Conservar |
| `#savings-agent` | Plan · Ahorro | Mínimo operativo, año y recomendaciones de ahorro | Requiere decisión |
| `#patrimonio-resumen` | Patrimonio · Resumen | Activos, pasivos, valoraciones, neto y evolución | Conservar |
| `#herramientas-patrimonio` | Patrimonio · Resumen | Donación, retiradas, venta de vivienda, alquiler, reinversión, hipoteca y crédito de emergencia | Pierde simulaciones de vivienda y liquidez |
| `#inversion` | Patrimonio · Inversión | Identificar entrada histórica de inversión y destino de apertura | Requiere decisión |
| `#inversion-cartera` | Patrimonio · Inversión (Cartera) | Posiciones, valoración, altas, costes, referencia, correlaciones y concentración | Conservar |
| `#inversion-rebalanceo` | Patrimonio · Inversión (Rebalanceo) | Pesos objetivo por activo, desvíos y propuesta de ajuste | Requiere decisión |
| `#inversion-fiscal` | Patrimonio · Inversión (Fiscal) | Pérdidas anteriores por ejercicio, compensación y cálculo fiscal | Requiere decisión |
| `#inversion-jubilacion` | Patrimonio · Inversión (Jubilación) | Mes de retiro, crecimiento de cartera y pensión, proyección | Requiere decisión |
| `#inversion-apalancamiento` | Patrimonio · Inversión (Cartera) | Límites de deuda, garantías, escenarios y refinanciación | Pierde límites y pruebas de riesgo |
| `#deuda-ruta` | Plan de deuda | Fecha final, cuotas, extra, quitas, estrategia, comparación y seguimiento | Conservar |
| `#debt-roadmap` | Plan de deuda | Negociación, contraparte, vencimiento, documentos, aceptación, guardar, comparar y aplicar | Pierde expediente de negociación |
| `#debt-liquidation-plan` | Plan de deuda | Ruta de cancelación, estabilidad de cuentas y reserva para coche | Pierde restricciones de liquidez |
| `#deuda-contratos` | Contratos | Ficha, estado, titular, TAE, cuota, pagos, liquidación, costes y refinanciación | Conservar |
| `#deuda-comparar` | Ofertas y estrategias | Reserva, tipo, plazo, ofertas y estrategias comparadas | Conservar |
| `#deuda-prestamo` | Ofertas y estrategias (Préstamo) | Alta de préstamo, titular, condiciones y calendario | Pierde alta completa frente a comparar |
| `#deuda-simulador` | Decidir (Amortizar) | Quitas, pago único, refinanciación y calendario visual | Pierde estrategias distintas de amortizar |
| `#debt-control` | Decidir (Amortizar) | Deuda anterior y futura, objetivo y cancelación anticipada | Pierde comparación de refinanciación |
| `#escenario-simular` | Decidir | Tipos, hogar, supuestos, cálculo, comparación, explicación, guardar y revisar | Conservar |
| `#simulator` | Decidir | Proyectos múltiples, financiación, titular y limpieza de escenarios | Pierde cartera de proyectos |
| `#new-life-simulation` | Decidir | Eventos vitales, plantillas, calendario e hipótesis | Pierde constructor de eventos |
| `#new-life-definitive` | Decidir | Horizonte, origen de proyectos y decisiones familiares combinadas | Pierde combinaciones de proyectos |
| `#escenario-aplicar` | Decidir | Revisión de diferencias, motivo, confirmación y vuelta | Pierde separación entre ensayo y escritura |
| `#escenario-guardados` | Decidir · Guardados | Listado, abrir, crear, comparar y gestionar escenarios | Conservar |
| `#escenario-comparar` | Decidir · Guardados | Selección y contraste de escenarios con retorno al listado | Requiere decisión |
| `#segunda-opinion` | Decidir (Propuesta externa) | Propuesta externa e impacto mensual sin aplicar | Requiere decisión |
| `#analisis` | Análisis | Período, categorías, tendencias, origen, PDF y CSV | Conservar |
| `#cuadro-mandos` | Análisis | Inicio e intervalo del cuadro de indicadores | Requiere decisión |
| `#mapa-calor` | Análisis | Colchón por mes, escala, selección y detalle | Requiere decisión |
| `#herramientas-analizar` | Análisis | Comparar instantáneas, medir desvíos, marcar meses y motivo | Pierde historial de previsión y exclusiones |
| `#alerts-center` | Alertas | Reglas, umbrales, alta, gestión y acceso a incidencias | Conservar |
| `#ajustes` | Ajustes | Hogar, cuenta, privacidad, seguridad, copias, sincronización, preferencias y laboratorio | Conservar |
| `#herramientas-datos` | Ajustes (Exportar e importar) | Vista compartida y caducidad, informes, ayudas y proyección familiar | Pierde permisos e informes especializados |
| `#herramientas-seguros` | Ajustes (Seguros y fiscal) | Comparar prima, probabilidad y pérdida potencial | Pierde simuladores de seguros |
| `#herramientas-fiscal` | Ajustes (Seguros y fiscal) | Nóminas, declarante, estimación, borrador e informes de renta | Pierde simulaciones y exportación fiscal |
| `#cambios-pendientes` | Ajustes (Historial de cambios) | Revisar cambios pendientes, guardar y descartar | Pierde acciones pendientes si se convierte en historial |
| `#faqs-ayuda` | Ayuda | Búsqueda, preguntas por tarea, guías y accesos contextuales | Conservar |
| `#operations-manual` | Ayuda | Manual sin conexión, recuperación, exportación y conflictos | Pierde guía utilizable sin conexión |

Para cada fila, repetir desde el enlace antiguo y desde el nuevo acceso con mismo hogar ficticio, ámbito, mes, selección y filtros. Comparar resultado, permisos, estado vacío, error, cancelar, guardar, deshacer, Atrás y recarga. Exigir evidencia antes/después en móvil y escritorio. Si cambia un resultado o se pierde una acción, conservar la entrada original. No usar una redirección genérica a la portada.

## Decisiones para el propietario en #854

La columna central es mi recomendación. Se puede aprobar por identificador o modificar cada bloque. Si no hay decisión se conserva el comportamiento actual.

| Id | Opción recomendada y efecto | Alternativa y coste |
|---|---|---|
| D1 | Marino y coral solo en el piloto, mapeados sobre E19. Permite comparar y volver. | Mantener verde, con menor cambio. Extender marino a toda la app exige revisar contraste en cada tema. |
| D2 | Seis destinos y Añadir independiente. Control y Decidir siguen a un toque. | Cuatro más Añadir o cinco sin botón central dan más espacio pero desplazan accesos. Mantener Más hasta demostrar cobertura. |
| D3 | Reducir la franja repetida a un resumen accesible bajo demanda con los cinco indicadores y anclaje en cada área. | Mantenerla visible en todas las rutas para comparar sin tocar, a costa de altura. |
| D4 | «En cuentas», «Disponible hasta cobrar» y «Colchón» con unidades, suelo y reserva explicados por separado. | «Libre para gastar» solo con horizonte y base explícitos. Sin ellos parece una garantía. |
| D5a | Resumen de asesores en Hoy y enlaces a simuladores y widget. Control sigue independiente. | Integración total obliga a trasladar todos los parámetros y el atajo de lectura. |
| D5b | Un acceso a Previsión con pestañas de Agenda, horizonte largo y flujo operativo. Conservar enlaces y CSV. | Rutas separadas reducen el riesgo de perder detalle. |
| D5c | Tres entradas de deuda para orientar, conservar expedientes, herramientas y préstamo en profundidad. | Aplazar cualquier agrupación hasta resolver la discrepancia del contrato. Recomiendo esta espera para fusionar rutas. |
| D5d | Catálogo en Decidir, manteniendo motores, Guardados, comparación y confirmación de aplicación. | Un simulador único simplifica la portada pero exige demostrar equivalencia de proyectos y eventos. |
| D5e | Análisis con accesos a cuadro y mapa, manteniendo filtros y descargas. | Mantener navegación separada evita perder contexto. |
| D5f | Ajustes agrupa preferencias y seguridad. Conservar simuladores, informes y cambios pendientes como tareas. | Trasladar todo a Ajustes dificulta descubrir acciones frecuentes. |
| D5g | Añadir como lanzador. Mantener importación, conciliación, auditoría y reapertura independientes. | Un asistente único requiere salida y reanudación en cada paso. |
| D5h | Plan organiza presupuesto, series y ahorro, sin retirar edición masiva ni recomendaciones. | Fusionar pantallas aumenta el riesgo de mezclar mes, período y alcance. |
| D5i | Patrimonio enlaza cartera, riesgo, fiscalidad y jubilación. Mantener manual sin conexión desde Ayuda. | Sustituirlos por una sola vista no cubre sus simuladores. |
| D6 | Acceso a cuenta en Ajustes con estado de sesión y enlace directo siempre visibles. | Mantener formulario lateral facilita entrar a costa de espacio y privacidad. |
| D7 | Probar detalle de partida en móvil manteniendo edición rápida y por lotes. Tabla editable en escritorio. | Solo detalle reduce errores de toque pero añade pasos. Medir el tiempo para editar cinco partidas. |
| D8 | Empezar por verificar los cinco casos y luego pilotar Hoy + Control. | Carcasa primero ofrece un resultado visual antes pero amplifica cifras ambiguas. |

## Criterio para #874

Apta como referencia de diseño y discusión tras incorporar este expediente y recoger la decisión en #854. No activar estilos, cambiar datos o redirigir rutas al fusionar documentación. El alcance ejecutable se limita a las fases aprobadas expresamente. Claude Code debe enlazar su PR con los identificadores y con las filas del inventario. Revisar de nuevo ante cambios de alcance.
