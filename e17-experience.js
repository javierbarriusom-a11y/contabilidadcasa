(function attachE17Experience(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceE17Experience = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function e17ExperienceFactory() {
  "use strict";

  const TASKS = Object.freeze([
    { target: "home", label: "Hoy", group: "main", keywords: "inicio caja alertas decisiones hoy riesgo" },
    // T2 (sesión 199): las cuatro de abajo son enlaces de navegación principal (`side-nav`,
    // index.html) sin entrada aquí desde que se construyeron — el comentario que vivía en este
    // sitio decía que Plan y Cierre no la necesitaban porque ya los cubrían `cuadro-mandos` y
    // `conciliar`, pero ninguno de los dos aparece por su nombre real en ese caso: quien escribe
    // «plan» o «cierre» en el buscador se quedaba sin resultado con ese nombre. Deuda sí sigue sin
    // entrada propia a propósito — su nav apunta a `deuda-ruta`, que ya lleva "deuda" en sus
    // keywords.
    { target: "planificacion-partidas", label: "Planificación de partidas", group: "analysis", keywords: "planificacion partidas forecast unificado confirmado provisional previsto real usado" },
    { target: "registrar", label: "Registrar", group: "main", keywords: "registrar saldo cuentas reales del mes extracto bancario lote excel puerta escritura datos previsto real usado" },
    // Agenda no es otra pantalla: es una pestaña de Plan (`tab`, la abre setPlanTab).
    { target: "plan", tab: "agenda", label: "Agenda: próximos cobros y pagos", group: "main", keywords: "agenda proximos cobros pagos calendario vencimientos recibos fechas por confirmar" },
    { target: "plan", label: "Plan", group: "main", keywords: "plan previsto mes ahorro sobres reserva protegida colchon guardar sesion" },
    { target: "cierre", label: "Cierre", group: "main", keywords: "cierre conciliacion confianza del dato" },
    { target: "update-hub", label: "Actualizar datos", group: "main", keywords: "saldos reales importar excel csv movimientos previsiones" },
    { target: "ajustes", label: "Ajustes", group: "main", keywords: "ajustes reserva operativa cuentas partidas umbrales exportar csv v6 laboratorio pantallas heredadas archivo" },
    { target: "faqs-ayuda", label: "FAQs y ayuda", group: "main", keywords: "faq ayuda manual usuario casos de uso actualizar datos predicciones simular conclusiones preguntas frecuentes" },
    // A17-1 (bloque 3, septiembre): solo lectura, pensado para un atajo del icono instalado, no
    // para navegar desde el menú — pero sigue siendo localizable desde el buscador como cualquier
    // otra pantalla.
    { target: "widget", label: "Widget de solo lectura", group: "data", keywords: "widget saldo colchon proximo evento atajo shortcut inicio reloj a17 solo lectura" },
    { target: "datos-importar", label: "Importar extracto en 4 pasos", group: "data", keywords: "importar extracto csv excel duplicados reglas clasificar incorporar deshacer nuevo e20 v4-4" },
    { target: "registrar-mes", label: "Registrar el mes", group: "data", keywords: "registrar mes real previsto usado desviacion partida guardado automatico nuevo e20 copiar reales" },
    { target: "cuadro-mandos", label: "Cuadro de mandos · detalle por partida", group: "analysis", keywords: "cuadro mandos detalle partida impacto editar celda previsto matriz nuevo e20" },
    { target: "cambios-pendientes", label: "Cambios pendientes", group: "analysis", keywords: "cambios pendientes bandeja revertir guardar descartar impacto conjunto nuevo e20" },
    { target: "mapa-calor", label: "Mapa de calor mensual", group: "analysis", keywords: "mapa calor colchon salud mensual peor mes riesgo nuevo e20" },
    // U-4 (FASE 5): mismo destino, vocabulario ampliado con lo construido en FASE 2-4 — simulador,
    // objetivos/rachas, badges, reto y patrones estacionales no eran localizables por su propio
    // nombre en el buscador, solo por "presupuesto".
    { target: "presupuesto-mes", label: "Presupuesto del mes", group: "analysis", keywords: "presupuesto mes categoria gasto progreso alertas proyeccion ritmo diario hucha simulador y si simulacion recorte ahorro impacto caja cobertura objetivos racha badge logro ahorrista equilibrador reto record notificaciones patrones estacionales cohortes" },
    { target: "estado-semana", label: "Estado de la semana", group: "analysis", keywords: "estado semana mes resumen alertas caja riesgo e16 ritmo presupuesto objetivos vencimientos calendario e15 track-3" },
    // T2 (sesión 199): otras dos de «Herramientas avanzadas» (data-e17-group="analysis" en
    // index.html) sin entrada propia hasta ahora.
    { target: "analisis", label: "Análisis", group: "analysis", keywords: "analisis colchon doce meses patrimonio neto hitos confianza del dato acierta el plan previsto real meses cerrados" },
    { target: "forecast", label: "Prever", group: "analysis", keywords: "forecast proyeccion liquidez futuro" },
    { target: "prevision", label: "Previsión mensual", group: "analysis", keywords: "prevision mensual dia a dia horizonte previsto" },
    { target: "escenario-simular", label: "Escenario · simular", group: "main", keywords: "escenario motor decision amortizar deuda nuevo e20 simular refinanciar reunificar quita retomar pagos compra proyecto imprevisto cambio ingreso gasto" },
    { target: "escenario-guardados", label: "Escenario · guardados", group: "analysis", keywords: "escenario motor guardados aplicado nuevo e20" },
    { target: "deuda-comparar", label: "Comparar estrategias de deuda", group: "analysis", keywords: "deuda estrategia comparar avalancha bola nieve nuevo e20" },
    { target: "deuda-ruta", label: "Plan de deuda · ruta", group: "main", keywords: "deuda ruta plan libre nuevo e20" },
    { target: "deuda-prestamo", label: "Préstamo para saldar la deuda", group: "analysis", keywords: "deuda prestamo personal saldar cancelar reunificar consolidar agresivo cuota tae tin plazo" },
    { target: "deuda-contratos", label: "Contratos de deuda", group: "analysis", keywords: "deuda contratos capital tae cuota editar corregir nuevo e20 d-2" },
    { target: "deuda-simulador", label: "Simulador visual de deuda", group: "analysis", keywords: "deuda simulador visual quita pago unico refinanciacion calendario perfil escenario asnef cirbe" },
    // I1 (Contabilidadcasa 2.0): hub único de Inversión, mismo patrón de pestañas que Deuda —
    // Cartera es la entrada principal del menú lateral; las otras 4 viven en Herramientas
    // avanzadas, igual que las de Deuda de arriba. Ola 1.4: `group` describe dónde vive la pantalla
    // en el menú (`main` = entrada principal); un test cruza este campo con index.html.
    { target: "inversion-cartera", label: "Inversión · Cartera", group: "main", keywords: "inversion cartera posiciones xirr rentabilidad registro i1" },
    { target: "inversion-rebalanceo", label: "Inversión · Rebalanceo", group: "analysis", keywords: "inversion rebalanceo objetivo reparto umbral desapalancar vender primero i1" },
    { target: "inversion-fiscal", label: "Inversión · Fiscal", group: "analysis", keywords: "inversion fiscal dividendos venta parcial compensacion perdidas plusvalia i1" },
    { target: "inversion-apalancamiento", label: "Inversión · Apalancamiento", group: "analysis", keywords: "inversion apalancamiento lombard margin call ltv deuda invertir i1" },
    { target: "inversion-jubilacion", label: "Inversión · Jubilación", group: "analysis", keywords: "inversion jubilacion pension rescate aportacion proyeccion i1" },
    { target: "conciliar", label: "Conciliación", group: "data", keywords: "conciliacion cerrar mes tareas extracto nuevo e20" },
    { target: "asesor-decision", label: "Asesor ejecutivo", group: "assistants", keywords: "asesor ejecutivo decision oferta deuda vencimiento nuevo e20" },
    // OPT-25 (fase 3, 11 sept. 2026): trasladada desde Ajustes > Fiscal > Herramientas.
    { target: "segunda-opinion", label: "Segunda opinión: decisión externa al plan", group: "analysis", keywords: "segunda opinion decision externa compromiso oferta prestamo cambio ingresos caja tension cpx2 opt-25" },
    // OPT-25 (reorganización de Ajustes, opción B, 11 sept. 2026): primera categoría nueva de
    // Herramientas avanzadas — las 4 tarjetas vivían en Ajustes > Seguros > Herramientas.
    { target: "herramientas-seguros", label: "Seguros: comparadores y simuladores", group: "analysis", keywords: "seguros deducible franquicia autoseguro poliza vida hogar reposicion cobertura siniestro opt-25" },
    // OPT-25 (fase 2, 11 sept. 2026): las 7 tarjetas vivían en Ajustes > Fiscal > Herramientas.
    { target: "herramientas-fiscal", label: "Fiscal: calculadoras y comparadores", group: "analysis", keywords: "fiscal irpf dividendos retencion doble imposicion venta parcial tramo ahorro pension aportacion rescate renta borrador perdidas ganancias compensacion opt-25" },
    // OPT-25 (fase 4, 11 sept. 2026): 8 tarjetas vivían en Ajustes > Patrimonio, Reserva y Fiscal.
    { target: "patrimonio-resumen", label: "Patrimonio: resumen", group: "analysis", keywords: "patrimonio neto cuanto tenemos debemos resumen activos deuda efectivo cartera vivienda diez anos serie cierres n3" },
    { target: "herramientas-patrimonio", label: "Patrimonio e inversión: comparadores", group: "analysis", keywords: "patrimonio inversion cartera analisis comparativa indice benchmark comisiones concentracion glide path escalera liquidez dca aportacion periodica desapalancar vender primero continuidad independencia financiera runway resiliencia linea credito emergencia perdidas latentes opt-25" },
    // OPT-25 (fase 5, 11 sept. 2026): 6 tarjetas vivían en Ajustes > Operación y Ajustes > Fiscal.
    { target: "herramientas-analizar", label: "Análisis de previsión: control de versiones, deriva y backtesting", group: "analysis", keywords: "prevision control versiones snapshot diario recalibracion deriva partida arbol causal cifra revision anual backtesting acierto opt-25" },
    // OPT-25 (fase 6, 11 sept. 2026): 4 tarjetas vivían en Ajustes > Datos y exportación.
    { target: "herramientas-datos", label: "Continuidad, compartir y archivo", group: "data", keywords: "simulacro perdida acceso hogar compartido enlace solo lectura asesor externo informe pdf certificado cierre archivados opt-25" },
    { target: "debt-roadmap", label: "Plan de deuda", group: "legacy", keywords: "deuda negociar ofertas cuota refinanciacion" },
    { target: "savings-agent", label: "Objetivos y ahorro", group: "legacy", keywords: "objetivos huchas aportaciones ahorro" },
    { target: "movements", label: "Movimientos", group: "main", keywords: "movimientos banco categorias buscar" },
    { target: "data-entry", label: "Carga de datos", group: "data", keywords: "importar csv excel datos lote" },
    // V2-8 relegó cuatro pantallas que solo se alcanzaban desde el menú avanzado. Bloque 5
    // (E-14/A-12, 20 de agosto) retira del lanzador simulador, plan ahorro y flujo mensual — ya
    // documentadas en el catálogo de Laboratorio, con su propio botón de acceso de solo lectura.
    // Cuadro de mandos sigue sin entrada propia fuera de aquí: relegar no es desconectar.
    { target: "visual-detail", label: "Cuadro de mandos", group: "legacy", keywords: "cuadro mandos detalle liquidez proyectada resumen plan" },
    // T2 (sesión 199): las dos últimas heredadas de «Versiones anteriores» sin entrada propia.
    { target: "update-data", label: "Registrar reales del mes", group: "legacy", keywords: "registrar reales mes heredado actualizar datos" },
    { target: "operations-manual", label: "Guía operativa", group: "legacy", keywords: "guia operativa manual operaciones" },
    // V3-5 hace lo mismo con las dos heredadas de Deuda que tampoco tenían entrada propia. Ojo:
    // `#debt-control` sí se alcanza desde una tarjeta de ruta (`data-home-nav="debt-control"`) y
    // `#debt-liquidation-plan` enlaza a ella, pero ninguna de las dos vías sirve si lo que el
    // usuario recuerda es el nombre de la pantalla, que es justo para lo que existe el lanzador.
    { target: "debt-liquidation-plan", label: "Plan deuda óptimo", group: "legacy", keywords: "deuda liquidacion optimo orden amortizar plan entidades" },
    { target: "debt-control", label: "Control de deuda", group: "legacy", keywords: "control deuda estrategia reserva aplicar revision" },
    { target: "alerts-center", label: "Centro de alertas", group: "legacy", keywords: "alertas riesgo caja deuda capacidad" },
    // V1-4 relega las dos últimas heredadas de Hoy que quedaban en «Decidir». `#executive-advisor` y
    // `#virtual-advisor` no tenían entrada propia en el lanzador —solo la tenía su reemplazo, «Asesor
    // ejecutivo (nuevo)»—, así que sin esta línea el grupo apagado las habría dejado sin ninguna vía.
    { target: "executive-advisor", label: "Asesor ejecutivo", group: "legacy", keywords: "asesor ejecutivo consejos prioridades decisiones" },
    { target: "virtual-advisor", label: "Asesor virtual", group: "legacy", keywords: "asesor virtual chat preguntas ahorro" },
  ]);

  const GUIDANCE = Object.freeze({
    home: ["Para qué sirve", "Revisar primero caja, riesgos y las tres decisiones de hoy.", "Solo lectura", "Abrir Actualizar si falta un saldo o movimiento."],
    "update-hub": ["Para qué sirve", "Poner al día saldos, movimientos, reales, previsiones e importaciones.", "Puede guardar cambios", "Elige una ruta y confirma el recibo antes de continuar."],
    ajustes: ["Para qué sirve", "Fijar la reserva operativa y encontrar dónde se editan cuentas, partidas, umbrales y exportación.", "Guarda solo la reserva", "El resto de tarjetas te llevan a la pantalla donde ese dato se edita de verdad."],
    "herramientas-seguros": ["Para qué sirve", "Comparar deducible, autoseguro, vida y hogar antes de decidir una póliza.", "Solo lectura, sin persistencia salvo lo ya guardado en Ajustes", "El inventario de pólizas se edita en Ajustes → Seguros, no aquí."],
    "herramientas-fiscal": ["Para qué sirve", "Estimar IRPF, dividendos, venta parcial, pensiones y compensación de pérdidas antes de decidir.", "Ninguna sustituye asesoría fiscal", "Las tablas, escalas y supuestos se editan en Ajustes → Fiscal, no aquí."],
    "patrimonio-resumen": ["Para qué sirve", "Saber cuánto tenéis y debéis: el patrimonio neto, qué pesa más, el desglose, dentro de 10 años y la serie de cierres.", "Solo lectura", "Lo que falta se añade en Inversión (posiciones) y en Ajustes (inmuebles); los supuestos, en Inversión › Cartera."],
    "herramientas-patrimonio": ["Para qué sirve", "Analizar la cartera, priorizar qué vender, ver continuidad, independencia financiera, runway y resiliencia.", "Solo lectura, sin persistencia salvo lo ya guardado en Ajustes", "El patrimonio neto, los objetivos de reparto y las posiciones se editan en Ajustes → Patrimonio e inversión, no aquí."],
    "herramientas-analizar": ["Para qué sirve", "Comparar qué preveíamos frente a lo real, ver deriva por partida y navegar por qué es cada cifra.", "Solo lectura", "El autoajuste de la previsión y los umbrales se editan en Ajustes → Presupuesto y operación, no aquí."],
    "herramientas-datos": ["Para qué sirve", "Comprobar el simulacro de pérdida de acceso, compartir con un asesor externo y descargar informes.", "Genera enlaces y descargas, no persiste datos financieros", "El hogar compartido y la exportación de CSV/PDF/calendario se hacen en Ajustes → Datos y exportación."],
    "segunda-opinion": ["Para qué sirve", "Comprobar si tu caja aguanta un compromiso externo al plan, también en un año peor de lo esperado.", "Solo lectura, sin persistencia", "Calculadora puntual: no guarda nada entre visitas."],
    "datos-importar": ["Para qué sirve", "Importar un extracto tomando una decisión por movimiento dudoso y por posible duplicado, antes de que nada toque el plan.", "Requiere confirmación", "Nada se incorpora hasta el paso 4; se puede deshacer después desde «Carga de datos»."],
    "registrar-mes": ["Para qué sirve", "Ver qué partidas del mes siguen sin real y anotarlas una a una.", "Guarda al salir de la casilla", "Vaciar un real recupera el previsto; escribir 0 significa «ocurrió por cero»."],
    "cuadro-mandos": ["Para qué sirve", "Cambiar el previsto de una partida y ver qué le hace al plan antes de guardar.", "Requiere confirmación", "Nada se guarda hasta que pulses «Guardar cambios» en el pie de impacto."],
    "cambios-pendientes": ["Para qué sirve", "Ver el efecto conjunto de todo lo que has tocado en la sesión y revertir línea a línea.", "Requiere confirmación", "Guarda todo de una vez o descarta; cada cambio se puede revertir por separado."],
    "mapa-calor": ["Para qué sirve", "Localizar de un vistazo los meses en los que el colchón se queda corto.", "Solo lectura", "Abre el cuadro de mandos o un escenario para actuar sobre el mes que peor pinta."],
    "presupuesto-mes": ["Para qué sirve", "Seguir el ritmo de gasto por categoría, decidir la hucha, simular «¿y si...?» y ver rachas y logros.", "Guarda al editar", "El simulador no guarda nada: es una prueba en memoria hasta que recargues la página."],
    "estado-semana": ["Para qué sirve", "Ver de un vistazo alertas de caja, ritmo de presupuesto y próximos vencimientos de objetivos, sin ir pantalla por pantalla.", "Solo lectura", "Cada tarjeta enlaza a la pantalla donde sí se actúa (Hoy, Presupuesto del mes o Huchas)."],
    forecast: ["Para qué sirve", "Entender la evolución futura de liquidez y gasto.", "Solo lectura", "Abre Escenarios si quieres probar un cambio sin tocar el plan."],
    "new-life-definitive": ["Para qué sirve", "Preparar una decisión de proyecto, deuda o traspaso con su impacto completo.", "Requiere confirmación", "Revisa la comparación antes de preparar cualquier cambio."],
    "new-life-simulation": ["Para qué sirve", "Comparar escenarios de coche, deuda y estabilidad sin modificar el plan.", "Solo lectura", "Guarda o vuelve a calcular el escenario que quieras estudiar."],
    "debt-roadmap": ["Para qué sirve", "Consultar las ofertas y la estrategia de deuda con datos canónicos.", "Requiere confirmación", "Compara las alternativas antes de aplicar una estrategia."],
  });

  const GUIDE_TOPICS = Object.freeze({
    "update-hub": ["Actualizar datos", "Registra un saldo, un real o una previsión según el dato disponible. Las importaciones pasan siempre por una vista previa y confirmación."],
    "data-entry": ["Importar con seguridad", "Carga CSV o Excel en la bandeja previa, revisa duplicados y diferencias, y confirma antes de que el libro cambie."],
    forecast: ["Proyectar", "La proyección es de solo lectura. Revisa fuente, fecha y confianza antes de usarla para decidir."],
    "new-life-simulation": ["Simular", "Los escenarios son una prueba aislada: compara alternativas y guarda solo lo que quieras recuperar más tarde."],
    "debt-control": ["Aplicar deuda", "Compara la estrategia, protege la reserva y confirma con motivo. La aplicación crea una revisión recuperable."],
    reconciliation: ["Recuperar y conciliar", "Compara antes de restaurar, conserva una copia descargable y elige explícitamente entre tu versión local y la nube si hay conflicto."],
  });

  // NAV-2 (BACKLOG_CONTABILIDADCASA_3_0.md §2.3): getUsageWeight es opcional y por defecto pesa
  // 0 para todo, así que sin argumento el orden de salida sigue siendo el de declaración de TASKS
  // (comportamiento previo a NAV-2, el que ya cubren los tests de T2). Con un peso real (frecuencia
  // de apertura de cada pantalla, ARQ-0) los resultados con más uso suben primero; a igualdad de
  // peso se conserva el orden original de TASKS como desempate estable.
  function findTasks(query, normalize = (value) => String(value || "").toLowerCase(), getUsageWeight = () => 0) {
    const term = normalize(query);
    return TASKS.map((item, index) => ({ item, index }))
      .filter(({ item }) => !term || normalize(`${item.label} ${item.keywords}`).includes(term))
      .sort((a, b) => (Number(getUsageWeight(b.item.target)) || 0) - (Number(getUsageWeight(a.item.target)) || 0) || a.index - b.index)
      .map(({ item }) => item);
  }

  function guidanceFor(viewId, fallback) {
    return GUIDANCE[viewId] || fallback;
  }

  function guideTopicFor(viewId) {
    return GUIDE_TOPICS[viewId] || ["Guía operativa", "Esta pantalla usa solo la copia local hasta que confirmes una operación. Puedes volver atrás sin perder el estado actual."];
  }

  return { TASKS, GUIDANCE, GUIDE_TOPICS, findTasks, guidanceFor, guideTopicFor };
});
