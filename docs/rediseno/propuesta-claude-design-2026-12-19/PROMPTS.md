# Encargos a Claude Code · diseño del 19/12

Estos encargos sustituyen al borrador inicial. Son instrucciones condicionales. Lee primero AGENTS.md, CLAUDE.md, docs/COORDINACION_IA.md, DESIGN.md, docs/rediseno/ESTADO.md, [el análisis](ANALISIS_CODEX.md) y el acuerdo del propietario en [#854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854). Ninguna fase está autorizada por este archivo.

## Secuencia de trabajo

Antes de empezar cada bloque, cita el comentario del propietario y sus identificadores D en #854. Declara archivos y rutas, parte de main actualizado en claude/* y abre PR en borrador. Una entrega revisable por bloque. Mantén en paralelo los trabajos ya autorizados, en particular la recuperación de partidas, los aplazamientos y el dashboard. No introducir datos reales en pruebas, capturas ni documentación.

| Orden | Encargo si se aprueba | Criterio de aceptación |
|---|---|---|
| F1 · D8 | Reproducir A–E por separado con datos sintéticos. Registrar definición, perímetro, anclaje, período y precisión. Elevar discrepancias antes de cambiar motores. | A concilia mínimo, suelo y saldo. B explica el cierre al céntimo. C cuadra serie y fecha. D enlaza contrato e hipótesis por id y versión. E separa bloqueo, firma y comparabilidad. Cada caso incluye contraejemplo y prueba de regresión. |
| F0 · D1–D4 | Crear variante voluntaria de Tabler con tokens locales E19. Mantener temas y accesos no autorizados para cambio. | Entrada limpia, enlace combinado, tema guardado, vuelta atrás y modo sin red. Sin cambio en V3, Agenda, cálculos o persistencia financiera. |
| F2 · D5a | Prototipar Hoy y Control juntos. Vincular cada indicador a su desglose y origen. Contrastar la tabla de Control con la hoja de referencia sin copiarla al repo. | Mantener los seis destinos salvo decisión distinta. Diferenciar ausente, cero y borrador. Editar y volver al mes original. Verificar mínimo, cierre, caja y retorno. |
| F3 · D5g | Revisar Movimientos, Añadir, Importar y Cierre por recorridos. | Probar carga solapada, selección, filtros, edición, exportación, conciliación, firma, reapertura y cancelación. |
| F4 · D5b, D5h y D7 | Plan, detalle, flujo operativo, previsión y ahorro. Conservar selector directo de mes junto a navegación paso a paso. | Comparar cinco ediciones, serie, lotes y candados. Probar fecha única, deshacer tras recarga y ambos saldos. No ampliar el cruce de mes fuera del acuerdo de «Llegará tarde». |
| F5 · D5c y D5i | Patrimonio, inversión y deuda. Identificar fuentes antes de reagrupar. | No fusionar contrato original y sustituto. Conservar negociación, simulación y calendario fiscal. Exigir cierre de D financiera o mantener vistas previas. |
| F6 · D5d–f y D6 | Decidir, análisis, alertas, ajustes, ayuda y acceso a cuenta en PR independientes. | Simular sin escritura, confirmar al aplicar, comparar guardados, exportar, acceder a cuenta y manual sin conexión. |
| F7 · todas las filas aprobadas | Recorrer enlaces antiguos y nuevos con matriz de equivalencia. | Entregar evidencia antes y después por acción. Una fila sin equivalencia conserva el acceso actual. |

## Salida de cada PR

Publica origen y destino, controles dinámicos, datos y permisos, costes de interacción, estados vacío/error/carga, privacidad, navegación por teclado, capturas sintéticas a 390 y 1440 px, ampliación y ancho intermedio. Prueba Chromium y WebKit. Identifica por separado cualquier prueba en iPhone real. Adjunta npm run verify, CI, SHA y reversión. Codex revisa el último SHA. Claude integra y verifica Pages con CI verde y autorización aplicable. Cambiar el valor predeterminado de la variante requiere aprobación específica. No retirar opciones ni resolver solapes por silencio.
