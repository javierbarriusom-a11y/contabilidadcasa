// WP-01 (NXP-02, BACKLOG_DEFINITIVO.md §5.1): «Novedades» — una línea por cada cambio visible
// desplegado, la más reciente arriba. Sin límite de entregas visibles (decisión del hogar del
// 3/10/2026), es la forma de que el único usuario sepa qué ha cambiado sin leer el repositorio.
//
// Regla para cada paquete visible: añade aquí su línea en el mismo PR que lo construye.
// - `id`: único y estable (fecha + paquete); marca hasta dónde se ha leído en este dispositivo.
// - `fecha`: AAAA-MM-DD del despliegue. Omitir si coincide con los primeros diez caracteres del id.
// - `texto`: una frase de ≤ 140 caracteres, en lenguaje del hogar, sin cifras reales.
// - `href` (opcional): la pantalla donde se ve el cambio (`#vista`).
// tests/nxp2-sello-version.test.cjs comprueba el formato y el orden.
(function exposeFinanceNovedades(root) {
  const NOVEDADES = [
    {
      id: "2026-12-26-agenda-dia",
      texto: "Agenda: fija el día de cargo viendo antes su efecto, y mira si cada fecha suele acertar. Desde el gráfico, salta a ese día.",
      href: "#plan",
    },
    {
      id: "2026-12-25-pestana-agenda",
      texto: "Plan tiene una pestaña nueva, «Agenda»: cada cobro y cada pago, con su día. Desde Hoy, con «Ver la agenda».",
      href: "#plan",
    },
    {
      id: "2026-12-14-me-lo-puedo-permitir",
      texto: "Hoy: «¿Me lo puedo permitir?» bajo la cifra. Un importe y una fecha, y os dice si llegáis sin bajar del suelo y, si no, qué mover.",
      href: "#home",
    },
    {
      id: "2026-12-08-prevision-de-cuando",
      texto: "Previsión: una línea dice de qué saldo y qué extracto parte, y avisa si un pago de hoy puede estar contado dos veces.",
      href: "#plan",
    },
    {
      id: "2026-12-04-n46-retirada",
      texto: "«Plan deuda óptimo» (Versiones anteriores) se retira: enseñaba cifras de ejemplo, no las vuestras. Vuestro plan está en Deuda › Plan.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-12-04-que-es-esto",
      texto: "Hoy y Previsión: «suelo», «colchón», «de verdad libre» y otros términos llevan puntos debajo; tocadlos y os dice qué significan.",
      href: "#home",
    },
    {
      id: "2026-12-04-pestana-safari",
      texto: "Desde una pestaña de Safari en el iPhone, Hoy y Ajustes lo avisan, con «Descargar copia ahora» y cómo añadir la app a la pantalla de inicio.",
      href: "#ajustes",
    },
    {
      id: "2026-12-04-prevision-tres-preguntas",
      texto: "Previsión en tres preguntas: ¿Llego?, ¿Por qué ha cambiado? y ¿Me fío? Plan B y Mapa de pagos, en «Más herramientas»; se abre si salta el B.",
      href: "#plan",
    },
    {
      id: "2026-12-04-que-ha-movido",
      texto: "Al importar un extracto, una línea dice cuánto ha cambiado la previsión y, si no cambia, por qué: sin partida, mes pasado o firmado.",
      href: "#datos-importar",
    },
    {
      id: "2026-12-03-prevision-aprende",
      texto: "Previsión: los cobros toman su día de los extractos, «Ajustar 12 meses» por partida y el gasto variable medido desde enero. Con deshacer.",
      href: "#plan",
    },
    {
      id: "2026-12-03-me-fio-prevision",
      texto: "Plan › Previsión: «¿Me fío de la previsión?». Partida a partida, el plan frente a los extractos: importe, día y lo que no tiene partida.",
      href: "#plan",
    },
    {
      id: "2026-12-03-renombrar-partida",
      texto: "Movimientos: tocad uno y cambiad su partida, el nombre de la partida o ponedle vuestro nombre al movimiento (el del banco no se toca).",
      href: "#movements",
    },
    {
      id: "2026-12-02-pagar-con-caja",
      texto: "Deuda › Préstamo: «Pagar con mi caja». Sin pedir nada, cuánto cuesta y ahorra pagar de golpe, y si respeta el suelo del cálculo.",
      href: "#deuda-prestamo",
    },
    {
      id: "2026-12-02-lote-series",
      texto: "Plan › Partidas › Series: «Varias partidas a la vez». Cuota de cada una hasta su último mes, vista previa, y deshacer el lote entero.",
      href: "#planificacion-partidas",
    },
    {
      id: "2026-12-01-lanzador-concepto",
      texto: "Buscar o abrir: escribid un comercio («mercadona») y os dice cuánto sumó en 12 meses y lo abre en Movimientos con la búsqueda puesta.",
      href: "#home",
    },
    {
      id: "2026-12-01-probar-copia",
      texto: "Ajustes › Datos: al elegir una copia, antes de restaurar, os dice cuántos movimientos lleva, hasta qué día y cuántos perderíais.",
      href: "#ajustes",
    },
    {
      id: "2026-11-30-un-solo-total-recibos",
      texto: "Análisis: los recibos y su total son ya los de Movimientos (antes veía menos). Lo que se repite cada pocos meses sigue aparte.",
      href: "#analisis",
    },
    {
      id: "2026-11-30-eventos-en-bloque",
      texto: "Movimientos: con una búsqueda, «Poner estos en un evento» (Navidad…) de una vez, con la lista a la vista y sin cambiar partidas.",
      href: "#movements",
    },
    {
      id: "2026-11-30-informe-para-pegar",
      texto: "Ajustes › Uso de la app: «Informe para pegar», solo cuentas (uso, altura de Hoy, recibos reconocidos), y suma el del otro dispositivo.",
      href: "#ajustes",
    },
    {
      id: "2026-11-30-nombre-limpio-recibos",
      texto: "Movimientos: un «RECIBO IBERDROLA…» se lee «Iberdrola»; los recibos de luz, móvil y seguro ya tienen nombre limpio.",
      href: "#movements",
    },
    {
      id: "2026-11-30-repaso-hecho",
      texto: "Hoy: con el repaso de la semana hecho, una línea lo dice hasta el domingo, con los grupos clasificados y el % del gasto con partida.",
      href: "#home",
    },
    {
      id: "2026-11-29-n3-patrimonio-resumen",
      texto: "Patrimonio › Resumen: cuánto tenéis y debéis en una cifra, qué pesa más, el desglose, dentro de 10 años y la serie de cierres.",
      href: "#patrimonio-resumen",
    },
    {
      id: "2026-11-29-dn65-prevision-os-deben",
      texto: "Previsión: cuenta lo que os deben con fecha, el día que esperáis cobrarlo, y dice cuánto peor quedaría la caja si no llega.",
      href: "#plan",
    },
    {
      id: "2026-11-29-n5-diccionario-comercios",
      texto: "Clasificar: un comercio que no habéis clasificado nunca (Mercadona, Repsol, Iberdrola…) ya trae propuesta, con confianza media o baja.",
      href: "#movements",
    },
    {
      id: "2026-11-29-n12-vuestra-inflacion",
      texto: "Análisis: «Vuestra inflación», cuánto os sube la vida frente al IPC y qué partidas suben (más compras o más caras). Se llena con los meses.",
      href: "#analisis",
    },    {
      id: "2026-11-29-n6-inversion-avanzadas",
      texto: "Inversión enseña Cartera y Jubilación; Rebalanceo, Fiscal y Apalancamiento, en «Herramientas avanzadas» (se abre sola cuando toca).",
      href: "#inversion-cartera",
    },    {
      id: "2026-11-29-n8-lo-que-os-deben",
      texto: "Lo que os deben: marcad en la ficha lo que adelantasteis; sale del gasto de su partida y, cuando llega la devolución, se empareja.",
      href: "#movements",
    },    {
      id: "2026-11-29-n13-anyo-en-una-pagina",
      texto: "Cierre, en diciembre y enero: «2026 en una página», con lo que entró, salió y ahorrasteis frente al plan, mes a mes, y para imprimir.",
      href: "#cierre",
    },    {
      id: "2026-11-29-n23-anadir",
      texto: "Botón «Añadir» en todas las pantallas: un gasto, un extracto, el saldo de una cuenta o los reales del mes, sin cambiar de pantalla antes.",
      href: "#movements",
    },    {
      id: "2026-11-29-n20-nombre-limpio",
      texto: "Movimientos: «COMPRA TARJ. MERCADONA 1234» se lee «Mercadona» en la lista; el del banco, al pasar por encima y en la ficha.",
      href: "#movements",
    },    {
      id: "2026-11-29-n19-recibos",
      texto: "Movimientos: «Recibos que se repiten», con lo que os llega cada mes, cuál ha subido y cuál cambia cada mes (la luz, no es subida).",
      href: "#movements",
    },    {
      id: "2026-11-29-n21-ritual-enero",
      texto: "Cierre, del 20/12 al 14/1: «El ritual de enero», tres pasos con su estado (firmar diciembre, IPC y plan de 2027).",
      href: "#cierre",
    },    {
      id: "2026-11-29-n14-eventos",
      texto: "Eventos: poned movimientos en «Navidad 2026» desde su ficha y Hoy dice cuánto lleva frente a su presupuesto. No cambia ninguna partida.",
      href: "#movements",
    },    {
      id: "2026-11-29-n11-buscar-y-sumar",
      texto: "Movimientos: al buscar, cuánto suma lo encontrado, cuántos son y la media al mes, con una barra por mes y fechas rápidas.",
      href: "#movements",
    },    {
      id: "2026-11-29-n10-solvencia",
      texto: "Préstamo: «Lo que el banco os va a mirar», con el ratio de endeudamiento hoy y con cada oferta, los ingresos y la CIRBE, y para imprimir.",
      href: "#deuda-prestamo",
    },    {
      id: "2026-11-29-n2-ajuste-mes",
      texto: "Cierre: «Revisar ajuste» propone el previsto del mes siguiente con lo aprendido (lo real, la media o dejarlo). Se deshace entero.",
      href: "#cierre",
    },    {
      id: "2026-11-28-n1-resolver-por-concepto",
      texto: "Cierre › Resolver diferencias: una fila por concepto con su total. «Clasificar los 25» de una vez, con «Qué ocurrirá» y deshacer.",
      href: "#cierre",
    },    {
      id: "2026-11-28-n9-anyo-pasado",
      texto: "Plan › Mes: lo que pagasteis ese mismo mes del año pasado y no está en el plan, con «Ponerlo en el plan» o «Fue una vez».",
      href: "#plan",
    },
    {
      id: "2026-11-28-n4-datos-veredicto",
      texto: "Préstamo › Comparar: cada oferta dice qué datos faltan (seguro, finalidad, comisión por cancelar) y qué pasaría si el seguro fuera opcional.",
      href: "#deuda-prestamo",
    },
    {
      id: "2026-11-28-prestamo-en-toda-la-app",
      texto: "Préstamo: «Probar en toda la app» guarda la oferta como escenario y abre la Previsión comparándola con hoy. No aplica nada.",
      href: "#deuda-prestamo",
    },
    {
      id: "2026-11-28-partidas-un-solo-gasto",
      texto: "Plan › Partidas: cuántas partidas de un solo gasto creó «Registrar gasto», con la lista. Si son 5 o más, os proponemos juntarlas.",
      href: "#planificacion-partidas",
    },
    {
      id: "2026-11-28-coste-mensual-repartido",
      texto: "Plan › Mes: el coste del mes con los pagos «cada N meses» repartidos, bajo lo gastado. Los reales y Cierre no cambian.",
      href: "#plan",
    },
    {
      id: "2026-11-28-apartar-cada-mes",
      texto: "Mapa de pagos: «Apartar cada mes» crea con un toque la hucha de un pago grande (seguro, IBI…) con lo que hay que guardar al mes.",
      href: "#plan",
    },
    {
      id: "2026-11-28-elegir-partida",
      texto: "Elegir partida: un buscador en vez de la lista larga. Escribid unas letras; arriba, la propuesta y las últimas que habéis usado.",
      href: "#movements",
    },
    {
      id: "2026-11-28-registrar-partida-del-concepto",
      texto: "Registrar gasto: propone la partida que ya usa ese concepto en vez de crear una nueva por cada gasto. Podéis elegir otra.",
      href: "#home",
    },
    {
      id: "2026-11-28-errores-en-su-campo",
      texto: "Formularios: si falta algo o no se entiende, lo dice debajo de ese campo y lleva el cursor allí, en vez del globo del navegador.",
      href: "#home",
    },
    {
      id: "2026-11-27-registrar-gasto-meses",
      texto: "Registrar gasto: partida nueva o una que ya existe, y un mes, un periodo o meses sueltos. Lo que aún no ha pasado va como previsto.",
      href: "#home",
    },
    {
      id: "2026-11-27-ficha-nueva-partida",
      texto: "Ficha de un movimiento: «¿No está? + Nueva partida» bajo el selector, como en Clasificar. Se crea con previsto 0 € y queda elegida.",
      href: "#movements",
    },
    {
      id: "2026-11-27-cinco-destinos",
      texto: "Menú en cinco destinos con su pregunta (Hoy, Movimientos, Plan, Patrimonio, Decidir) y, en el móvil, una barra abajo. Nada se ha quitado.",
      href: "#home",
    },
    {
      id: "2026-11-27-plan-2027",
      texto: "Plan › Mes: preparad el plan de 2027 con lo real de 2026, partida a partida. Previsión lo usa al momento y se puede deshacer.",
      href: "#plan",
    },
    {
      id: "2026-11-26-cerrar-meses-atrasados",
      texto: "Cierre: los meses atrasados sin firmar se pueden cerrar ya, con los saldos de su extracto y no con los de hoy.",
      href: "#cierre",
    },
    {
      id: "2026-11-26-comparar-dos-prestamos",
      texto: "Préstamo para saldar: comparad dos ofertas, con seguros incluidos, y ved cuánto os ahorra o cuesta cada una frente a no pedir nada.",
      href: "#deuda-prestamo",
    },
    {
      id: "2026-11-26-cabecera-ligera",
      texto: "Arriba, menos ruido: el estado es un punto que se abre al tocarlo y «Guía», un enlace. Sin cifras repetidas en Cierre, Contratos y Ofertas.",
      href: "#cierre",
    },
    {
      id: "2026-11-26-ofertas-solo-ofertas",
      texto: "Ofertas, solo ofertas: «¿Dónde va el próximo euro?» pasa a Deuda › Plan, «Repartir la nómina» a Plan › Mes y la capacidad a Contratos.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-25-ofertas-nuevas",
      texto: "Deuda › Ofertas, nueva: cada oferta del banco con su veredicto frente a vuestro plan (os compensa o no y cuánto), y qué podéis pedir.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-11-25-contratos-nuevos",
      texto: "Deuda › Contratos, nueva: una tarjeta por contrato con su % pagado y cuándo acaba, lo que falta y una ficha para editarlo.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-11-25-comparar-formas",
      texto: "Deuda › Plan › «Comparar con otras formas»: el plan, el otro orden, pagar con la caja, un préstamo y solo las cuotas, lado a lado.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-25-ajustar-plan",
      texto: "Deuda › Plan › «Ajustar el plan»: todo lo del plan en un panel, con la fecha y el ahorro cambiando mientras tocáis.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-25-deuda-nueva",
      texto: "Deuda › Plan, nueva: cuándo acabáis, lo de este mes con «Ya lo he pagado» y el orden; bajo la reserva, primero el colchón.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-25-una-sola-fecha-deuda",
      texto: "Deuda: una sola fecha de «libres de deuda» en toda la app, la de vuestro plan; las demás dicen con qué se comparan.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-23-escenario-ajustes",
      texto: "El escenario (Base, Prudente, Ahorro alto) se elige en Ajustes › Plan y ahora sí cambia las cifras; fuera de Base, la cabecera lo avisa.",
      href: "#ajustes",
    },
    {
      id: "2026-11-23-avisos-prevision",
      texto: "Hoy: «Decidir esta semana» avisa si la previsión va a bajar del suelo, del mínimo de la cuenta o del colchón; también en el calendario.",
      href: "#home",
    },
    {
      id: "2026-11-22-ajustes-areas",
      texto: "Ajustes en el móvil, por áreas: se entra por «Cuentas y reserva» y el resto, en pestañas o «Ver todo». En el ordenador, como antes.",
      href: "#ajustes",
    },
    {
      id: "2026-11-22-kit-entidad",
      texto: "Deuda › Contratos: «Kit para la entidad» en cada contrato, con qué pedir, un guion para llamar y una carta lista para imprimir.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-11-22-ocultar-cifras",
      texto: "Un ojo junto a «Menú» tapa todas las cifras con «•••» hasta volver a tocarlo; se recuerda en este móvil.",
      href: "#home",
    },
    {
      id: "2026-11-22-plan-optimo-v2",
      texto: "Deuda › Plan: el extra de cada mes sale de la previsión sin bajar del suelo, y una oferta de quita entra en el plan por lo que rinde.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-22-ruta-y-grafico",
      texto: "Deuda › Plan ya no dice «sin deuda» si quedan deudas sin cuota. Si Hoy no puede dibujar la previsión, lo dice y deja recalcular.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-21-deuda-tres-pestanas",
      texto: "Deuda, en tres pestañas: Plan, Contratos y Ofertas (dentro, Comparar, Préstamo y el simulador). Los enlaces de siempre siguen valiendo.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-21-deuda-orden-y-acuerdos",
      texto: "Deuda: el plan óptimo pregunta antes de empezar por la más pequeña y recuerda el orden; un acuerdo ya no paga también la cuota ese mes.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-21-plan-optimo-deuda",
      texto: "Deuda › Ruta: plan óptimo de saldo. Cuánto poner al mes, en qué orden saldar, cuándo acabáis y cuánto os ahorráis.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-11-21-hoy-por-areas",
      texto: "Hoy, por áreas (Hoy, Mes, Caja, Patrimonio y deuda, Seguimiento), y vuelve el gráfico del saldo, que se perdía al reabrir la app.",
      href: "#home",
    },
    {
      id: "2026-11-21-te-sirve",
      texto: "Novedades: las de las dos últimas semanas preguntan «¿Te sirve?». Lo que respondáis sale en Ajustes › Uso de la app.",
      href: "#ajustes",
    },
    {
      id: "2026-11-21-semana-que-viene",
      texto: "Previsión y el final del repaso: una frase con lo que sale y lo que entra en los próximos 7 días y el día más justo.",
      href: "#plan",
    },
    {
      id: "2026-11-20-repaso-desde-calendario",
      texto: "El aviso del domingo en el calendario abre la app en el repaso semanal. Descargad otra vez los recordatorios en Ajustes para tenerlo.",
      href: "#ajustes",
    },
    {
      id: "2026-11-20-sin-conexion",
      texto: "Sin conexión, la app lo dice bajo el chip de la nube: los datos son los de este dispositivo. Lo que necesita la nube espera.",
    },
    {
      id: "2026-11-20-recibo-por-dia",
      texto: "Clasificar: un recibo cuyo concepto cambia cada mes recibe propuesta por su importe y su día, si ya lo llevasteis a una partida.",
      href: "#movements",
    },
    {
      id: "2026-11-19-esperados-solos",
      texto: "Al importar un extracto, los cobros y cargos esperados que ya están en él se confirman solos; la bandeja lo dice, con «No era esto».",
      href: "#movements",
    },
    {
      id: "2026-11-19-dividir-movimiento",
      texto: "Movimientos: un ticket o un Bizum que mezcla cosas se puede dividir entre varias partidas desde su ficha; cada una recibe su parte.",
      href: "#movements",
    },
    {
      id: "2026-11-19-nombres-en-ajustes",
      texto: "Vuestros nombres ya no están en el código: la app dice «Persona 1» y «Persona 2» hasta que los escribáis en Ajustes › Hogar y cuentas.",
      href: "#ajustes",
    },
    {
      id: "2026-11-18-verbos-decidir",
      texto: "Hoy: los avisos de «Decidir esta semana» dicen qué hacer y adónde llevan (la previsión, la deuda, la cartera), sin falsas fechas límite.",
      href: "#home",
    },
    {
      id: "2026-11-18-desplegables-uso",
      texto: "Ajustes › Uso de la app cuenta qué desplegables abrís, para retirar en su día los que nadie abre en 60 días.",
      href: "#ajustes",
    },
    {
      id: "2026-11-18-versiones-anteriores-uso",
      texto: "Ajustes › Uso de la app dice qué pantallas de «Versiones anteriores» habéis abierto en 30 días y cuáles no.",
      href: "#ajustes",
    },
    {
      id: "2026-11-18-copia-aviso",
      texto: "Ajustes y el repaso avisan si la última copia de seguridad tiene más de 30 días, con «Descargar copia» a mano.",
      href: "#ajustes",
    },
    {
      id: "2026-11-18-meta-con-partida",
      texto: "Movimientos: la bandeja dice qué parte del gasto tiene partida frente al 95 %, cuánto falta y cuántos conceptos bastan.",
      href: "#movements",
    },
    {
      id: "2026-11-18-huella-extracto",
      texto: "Ajustes › Uso de la app: «Huella anónima del extracto» para mejorar Clasificar con vuestro banco, sin importes ni nombres.",
      href: "#ajustes",
    },
    {
      id: "2026-11-18-simulador-pantalla-nueva",
      texto: "Simulador de deuda nuevo: una fila por contrato con su estrategia y lo que da; el de siempre, en «Ver el simulador anterior».",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-18-simulador-desde-visita",
      texto: "Simulador de deuda: «Desde vuestra última visita» cuenta lo que ha cambiado fuera (contratos, acuerdos, pagos).",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-17-simulador-escenario-propuesta",
      texto: "Simulador de deuda: guarda la estrategia como escenario y apunta «Lo hemos propuesto»; la respuesta sale en Hoy.",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-17-acuerdo-seguimiento",
      texto: "Deuda › Contratos: un acuerdo avisa si su pago se quitó del plan y, cuando el extracto trae el pago, propone liquidar.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-11-17-cuotas-en-el-plan",
      texto: "Deuda › Contratos: «¿Están las cuotas en el plan?» dice qué cuota paga ya la previsión y cuál falta.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-11-17-simulador-acuerdo-aceptado",
      texto: "Simulador de deuda: «La entidad lo ha aceptado» aplica el acuerdo con su justificante a Contratos, plan y Ruta de una vez.",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-17-simulador-esperar-paga-cuota",
      texto: "Deuda › Simulador visual: «Esperar» sigue pagando la cuota de hoy y el simulador dice si acaba el mismo mes que Ruta.",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-17-simulador-deuda-lee-contratos",
      texto: "Deuda › Simulador visual: cada deuda enseña lo que dice Contratos (TAE, cuota, estado, atraso) y avisa si cambia después de simular.",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-17-simulador-deuda-contratos-reales",
      texto: "Deuda › Simulador visual: ya no suma las cuentas de ejemplo; trabaja con vuestros contratos y os deja pasar lo que teníais simulado.",
      href: "#deuda-simulador",
    },
    {
      id: "2026-11-16-reglas-por-palabras-a-la-vista",
      texto: "Movimientos: todas las reglas por palabras en un desplegable, con cuánto clasifica cada una y «Quitar».",
      href: "#movements",
    },
    {
      id: "2026-11-15-alta-varios-contratos",
      texto: "Deuda › Contratos: dad de alta varios contratos a la vez pegando una lista, una línea por contrato. También desde el móvil.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-11-15-traspasos-propios",
      texto: "Movimientos: la bandeja propone los traspasos entre vuestras cuentas; marcados, no piden partida ni cuentan como gasto.",
      href: "#movements",
    },
    {
      id: "2026-11-15-reglas-por-palabras",
      texto: "Clasificar: «Recordar también por palabras» reconoce el Bizum a la misma persona y el recibo con otra referencia, sin volver a preguntar.",
      href: "#movements",
    },
    {
      id: "2026-11-14-gasto-variable-a-la-vista",
      texto: "Previsión: el gasto variable de verdad frente a lo previsto, en su tarjeta y con las tarjetas Carrefour («Financie-…») dentro. Solo mide.",
      href: "#plan",
    },
    {
      id: "2026-11-14-gasto-variable-medido",
      texto: "Previsión: el gasto variable de verdad frente a lo previsto, mes a mes. Solo mide: la previsión no cambia.",
      href: "#plan",
    },
    {
      id: "2026-11-14-prestamo-saldar",
      texto: "Deuda › Préstamo: simulad un préstamo para cancelar lo más caro y un plan agresivo, frente a pagar lo mismo sin pedirlo.",
      href: "#deuda-prestamo",
    },
    {
      id: "2026-11-13-recordatorio-repaso",
      texto: "Recordatorios del calendario: un aviso cada domingo para el repaso semanal (unos 5 min). Volved a descargar el fichero en Ajustes.",
      href: "#ajustes",
    },
    {
      id: "2026-11-13-antes-de-decidir-pr3",
      texto: "«Antes de decidir» también al aportar a un plan de pensiones y en el guardarraíl del apalancamiento: si unos saldos antiguos lo cambiarían.",
      href: "#inversion-jubilacion",
    },
    {
      id: "2026-11-16-rango-probable",
      fecha: "2026-11-13",
      texto: "Previsión: con 3 meses, el gráfico enseña el rango probable (8 de cada 10 casos), según qué día caigan los pagos sin día confirmado.",
      href: "#plan",
    },
    {
      id: "2026-11-16-cobertura-90-dias",
      fecha: "2026-11-13",
      texto: "Movimientos: la cobertura de los últimos 90 días por cuenta, con los huecos sin extracto y qué periodo importar para cerrarlos.",
      href: "#movements",
    },
    {
      id: "2026-11-16-local-renta",
      fecha: "2026-11-13",
      texto: "Fiscal: «El local alquilado para la Renta» calcula lo que va a la base general de cada uno, con gastos, amortización y retención.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-11-16-revision-tres-caminos",
      fecha: "2026-11-13",
      texto: "Previsión: a 120 días de la revisión de la hipoteca, «Euribor» va primero y la enseña en tres caminos (y la oferta fija) con su colchón.",
      href: "#plan",
    },
    {
      id: "2026-11-16-antes-de-decidir-pr2",
      fecha: "2026-11-13",
      texto: "«Antes de decidir» también al cancelar una deuda, en «Comparar con» y en Escenarios: si los saldos o el Euribor le darían la vuelta.",
      href: "#plan",
    },
    {
      id: "2026-11-16-proyeccion-en-prevision",
      fecha: "2026-11-13",
      texto: "«Proyección» ya está en Plan › Previsión con «Hasta 2036»: la línea sin proyectos, los objetivos de ahorro como hitos y vuestras pruebas.",
      href: "#plan",
    },
    {
      id: "2026-11-16-hasta-2036",
      fecha: "2026-11-13",
      texto: "Previsión: con «Hasta 2036», el año a año con su abanico (cuánto cambia con los supuestos) y los hitos: colchón completo, deuda cero.",
      href: "#plan",
    },
    {
      id: "2026-11-16-dias-de-cargo",
      fecha: "2026-11-13",
      texto: "Previsión: si un recibo cae justo antes de cobrar, propone a qué día pedir que lo pasen y cuánto sube vuestro mínimo del mes.",
      href: "#plan",
    },
    {
      id: "2026-11-16-resumen-periodo",
      fecha: "2026-11-13",
      texto: "Previsión: el resumen por periodo es una cascada (con cuánto empezáis, qué suma, qué resta y con cuánto acabáis). La tabla cabe en el móvil.",
      href: "#prevision",
    },
    {
      id: "2026-11-16-botones-quietos",
      fecha: "2026-11-13",
      texto: "Los botones ya no se mueven al pasar el ratón: si el ratón se quedaba en su borde, temblaban.",
    },
    {
      id: "2026-11-16-ritmo-variable",
      fecha: "2026-11-13",
      texto: "Plan › Mes y Previsión: con 3 meses de extracto, a qué ritmo va el gasto variable y cómo acabaría el mes así; la previsión no cambia.",
      href: "#plan",
    },
    {
      id: "2026-11-16-carta-prevision",
      fecha: "2026-11-13",
      texto: "Cierre: la carta del mes cuenta la previsión: cuánto hubo en caja frente a lo previsto el día 1 y el 15, y qué espera del mes siguiente.",
      href: "#cierre",
    },
    {
      id: "2026-11-16-trayectoria-cosida",
      fecha: "2026-11-13",
      texto: "Previsión y Hoy: el gasto variable se reparte por los días del mes; el punto más bajo cae la víspera del cobro, ya no cada día 8.",
      href: "#plan",
    },
    {
      id: "2026-11-11-panel-y-centena",
      texto: "Previsión: el panel del día, una línea por pago; deuda y patrimonio a 24 meses, a la centena: amortizar ya enseña el interés ahorrado.",
      href: "#plan",
    },
    {
      id: "2026-11-10-aplazar-pago",
      texto: "Previsión: «¿Y si…?» ya aplaza un pago uno, dos o tres meses; desde el panel del día, «aplazar» junto a cada pago.",
      href: "#plan",
    },
    {
      id: "2026-11-10-patrimonio-24m",
      texto: "Previsión: al comparar con una prueba, la tabla añade la deuda y el patrimonio a 24 meses; con el Euribor se ve que también se debe más.",
      href: "#plan",
    },
    {
      id: "2026-11-10-por-cuenta",
      texto: "Previsión: «Por cuenta» pinta la cuenta corriente y el ahorro, y si la cuenta se queda corta con el total sano, propone el traspaso.",
      href: "#plan",
    },
    {
      id: "2026-11-09-y-si",
      texto: "Previsión: «¿Y si…?» en «Comparar con» responde si os lo podéis permitir: un gasto único o un cambio de ingreso o gasto al mes.",
      href: "#plan",
    },
    {
      id: "2026-11-09-comparar-pruebas",
      texto: "Escenarios › Comparar: las pruebas de estrés también sin guardarlas, y una línea por columna con la liquidez a fin de mes.",
      href: "#escenario-comparar",
    },
    {
      id: "2026-11-09-repaso-prevision",
      texto: "Repaso semanal: el paso «Listo» cuenta la previsión en tres líneas: lo más bajo en 30 días, qué ha cambiado y, si lo hay, el aviso.",
    },
    {
      id: "2026-11-09-supuestos-en-prevision",
      texto: "Previsión: «Con estos supuestos» dice cuánto os quitaría cada supuesto del plan si sale peor, y lleva a cambiarlos en Ajustes.",
      href: "#plan",
    },
    {
      id: "2026-11-09-lo-que-viene",
      texto: "Previsión: «Lo que viene en 90 días» va por semanas, desde el importe que elijas, con «¿sabes el día?» y sus marcas en el gráfico.",
      href: "#plan",
    },
    {
      id: "2026-11-08-suelo-inicial",
      texto: "Previsión: si no habéis fijado el suelo, dice que el de 1.500 € es el inicial de la app y lleva directo a fijarlo en Ajustes.",
      href: "#plan",
    },
    {
      id: "2026-11-08-recalculo-fallido",
      texto: "Si un cambio no se puede recalcular, la app lo dice en todas las pantallas y sigue con las cifras de antes, en vez de quedarse a medias.",
    },
    {
      id: "2026-11-09-escenario-guardado-en-prevision",
      fecha: "2026-11-08",
      texto: "Previsión: en «Comparar con», también tus escenarios guardados (los que no están ya en el plan), sobre la línea del plan y con su tabla.",
      href: "#plan",
    },
    {
      id: "2026-11-09-pruebas-con-proyectos",
      fecha: "2026-11-08",
      texto: "Previsión: las pruebas de estrés y «qué ha cambiado» cuentan ya los proyectos y pagos de deuda programados, como la línea del plan.",
      href: "#plan",
    },
    {
      id: "2026-11-09-puente-en-por-que",
      fecha: "2026-11-08",
      texto: "Previsión: el puente del 31/12 (por qué cambia el fin de año de cierre a cierre) pasa a «Por qué», bajo la cifra; ya no va aparte.",
      href: "#plan",
    },
    {
      id: "2026-11-09-que-ha-cambiado",
      fecha: "2026-11-08",
      texto: "Previsión: bajo la cifra, cuánto ha cambiado desde tu última visita y, en «Por qué», si fue el tiempo, el saldo, los supuestos o el plan.",
      href: "#plan",
    },
    {
      id: "2026-11-09-inflacion",
      fecha: "2026-11-08",
      texto: "Ajustes: con una inflación anual distinta de 0 la app dejaba de recalcular; ya recalcula bien con cualquier valor.",
      href: "#plan",
    },
    {
      id: "2026-11-09-dos-pruebas",
      fecha: "2026-11-08",
      texto: "Previsión: «Sumar otra prueba» junta dos pruebas de estrés (p. ej. un sueldo menos y un imprevisto) y dice cuánto quita cada una.",
      href: "#plan",
    },
    {
      id: "2026-11-09-colchon-meses",
      fecha: "2026-11-08",
      texto: "Previsión: cada prueba de estrés dice cuántos meses de gasto os quedan en el punto más bajo, y si baja de vuestro objetivo.",
      href: "#plan",
    },
    {
      id: "2026-11-09-limite-diez-deuda",
      fecha: "2026-11-08",
      texto: "Deuda › Comparar: con diez escenarios guardados ya no guarda otro; te lleva a archivar uno, como en Escenarios.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-11-09-prueba-a-escenario",
      fecha: "2026-11-08",
      texto: "Previsión: «Guardar como escenario» lleva la prueba de estrés a Escenarios › Guardados, sin aplicar nada, para seguir con ella.",
      href: "#plan",
    },
    {
      id: "2026-11-09-imprevisto-importe",
      fecha: "2026-11-08",
      texto: "Previsión: en la prueba del imprevisto eliges el importe (1.000, 3.000 o 6.000 €) y la tabla dice cuánto te quita.",
      href: "#plan",
    },
    {
      id: "2026-11-09-punto-confianza-hoy",
      fecha: "2026-11-08",
      texto: "Hoy: junto a «Fin de mes», un punto dice cuánto fiarse de la previsión (○ baja, ◐ media, ● alta); tócalo para ver por qué.",
      href: "#home",
    },
    {
      id: "2026-11-07-de-verdad-libre",
      texto: "Previsión: «De verdad libre» resta de lo libre lo que el plan aún no descuenta (lo devengado de los pagos grandes).",
      href: "#plan",
    },
    {
      id: "2026-11-07-arreglo-en-prevision",
      texto: "Previsión: si la liquidez va a bajar del suelo en 30 días, el arreglo más barato sale debajo del gráfico.",
      href: "#plan",
    },
    {
      id: "2026-11-07-panel-dia-confianza",
      texto: "Previsión: el panel del día dice qué mueve cada día (un clic lo fija) y una sola insignia de confianza, con su porqué y qué la sube.",
      href: "#plan",
    },
    {
      id: "2026-11-06-reserva-en-cuenta",
      texto: "El traspaso al ahorro deja ahora en la cuenta corriente la reserva operativa de Ajustes, no solo un mes de gastos.",
      href: "#ajustes",
    },
    {
      id: "2026-11-06-suelo-cuenta-corriente",
      texto: "Previsión: el suelo también en la cuenta corriente. Avisa si quedaría bajo su reserva o en descubierto, y cuánto pasar y cuándo.",
      href: "#plan",
    },
    {
      id: "2026-11-06-comparar-un-escenario",
      texto: "Escenarios: «Comparar con el plan» funciona con un solo escenario guardado, y Simular se explica sin jerga.",
      href: "#escenario-guardados",
    },
    {
      id: "2026-11-06-pruebas-estres",
      texto: "Plan › Previsión: «Comparar con» el sueldo de cada uno, el Euribor en la revisión o un imprevisto, y si bajaríais del suelo y cuándo.",
      href: "#plan",
    },
    {
      id: "2026-11-06-prevision-v2",
      texto: "Plan › Previsión nueva: el punto más bajo con su fecha, un gráfico con el suelo y los cobros, y lo que viene en 90 días.",
      href: "#plan",
    },
    {
      id: "2026-11-06-hoy-fin-de-mes",
      texto: "Hoy: «Fin de noviembre» enseña el saldo previsto, el mismo de Previsión, y debajo cuánto queda sobre el suelo.",
      href: "#home",
    },
    {
      id: "2026-11-06-supuestos-impacto",
      texto: "Ajustes › Supuestos: cada supuesto de la previsión dice cuánta liquidez os quita si sale peor, a fin del año que viene y del plan.",
      href: "#ajustes",
    },
    {
      id: "2026-11-06-prevision-una-cifra",
      texto: "Previsión: el punto más bajo, desde hoy y con su día (el mismo cálculo que Hoy), sin céntimos ni jerga, y cabe en el móvil.",
      href: "#prevision",
    },
    {
      id: "2026-11-05-informe-renta",
      texto: "Herramientas avanzadas › Fiscal: el informe de inversión para la Renta de cada declarante, con lo que le falta y en CSV.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-11-05-renta-rendimientos",
      texto: "«Datos para la Renta» suma los dividendos e intereses cobrados, y cada pérdida arrastrada dice ya su bloque y su titular.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-11-05-renta-datos",
      texto: "Inversión › Cartera: «Datos para la Renta», de quién es cada posición y dónde está depositada, para el informe de la Renta.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-11-05-pulido-nielsen",
      texto: "Más claro: «Colchón más justo» en meses, «Deuda» en Hoy sin activos, un solo «Registrar gasto» y todas las pestañas de Plan en el móvil.",
      href: "#home",
    },
    {
      id: "2026-11-05-ahorro-partida",
      texto: "Plan › Mes: el ahorro del mes es una partida más del reparto, así que «Sin asignar» ya lo descuenta.",
      href: "#plan",
    },
    {
      id: "2026-11-05-reserva-liquidez",
      texto: "Hoy: la reserva protegida se mide con toda la liquidez, como en el resto de la app. CaixaBank sigue con su aviso propio.",
      href: "#home",
    },
    {
      id: "2026-11-04-intro-dialogos",
      texto: "Intro en «Cerrar mes» y «Registrar gasto» confirma; antes cancelaba sin avisar. Para cancelar, «Cancelar» o Esc.",
      href: "#cierre",
    },
    {
      id: "2026-11-04-coste-cierre",
      texto: "El cierre mide solo lo que os lleva: minutos activos, grupos sin partida al empezar y lo que queda en «Por clasificar» al firmar.",
      href: "#cierre",
    },
    {
      id: "2026-11-04-cierre-nuevo",
      texto: "Cierre nuevo: las tres comprobaciones a la vez, cada una con lo que falta y su botón, y la confianza del cierre junto a «Firmar».",
      href: "#cierre",
    },
    {
      id: "2026-11-04-cierre-mes-anterior",
      texto: "Cierre sigue en el mes anterior mientras no lo firméis, y «Firmar» dice qué falta en vez de no hacer nada.",
      href: "#cierre",
    },
    {
      id: "2026-11-04-dinero-parado",
      texto: "En prueba: arriba de la escalera del próximo euro, el dinero parado que la previsión no toca y cuánto rendiría neto.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-11-03-cada-cuanto-prevision",
      texto: "Lo que marcáis «cada N meses» sale en el mapa de pagos de Plan › Previsión, con su próximo mes y lo que falta en el plan.",
      href: "#plan",
    },
    {
      id: "2026-11-03-cada-cuanto",
      texto: "En la ficha de un movimiento, «¿Cada cuánto?» admite cada mes, cada 2, 3, 4 o 6 meses, cada año o puntual.",
      href: "#movements",
    },
    {
      id: "2026-11-03-por-clasificar",
      texto: "Cierre: si solo faltan movimientos sin partida, puedes dejarlos en «Por clasificar» y firmar sin que el mes pierda ese dinero.",
      href: "#cierre",
    },
    {
      id: "2026-11-03-casillas",
      texto: "Las casillas de toda la app vuelven a su tamaño y van delante de su texto, no encima.",
    },
    {
      id: "2026-11-03-ficha-movimiento",
      texto: "La ficha de un movimiento: partida y tipo de acción por separado, a cuáles se aplica y cuántos son, y «Deshacer» al guardar.",
      href: "#movements",
    },
    {
      id: "2026-11-02-octubre-primero",
      texto: "Clasificar enseña primero lo del mes que cierras, y una regla vale para el concepto de cualquier mes (FINANCIE-OCTUBRE…).",
      href: "#movements",
    },
    {
      id: "2026-11-02-partida-serie",
      texto: "Una partida creada para un solo mes ya cuenta los movimientos de los meses siguientes que su regla le manda.",
      href: "#movements",
    },
    {
      id: "2026-11-02-nueva-partida",
      texto: "En Clasificar, si la partida que buscas no existe, «+ Nueva partida» la crea ahí mismo, con previsto 0 €, sin salir del panel.",
      href: "#movements",
    },
    {
      id: "2026-11-02-duplicados",
      texto: "Importar ya no pregunta «¿duplicado?» por lo que ya estaba ni por lo que el banco lista dos veces: son dos movimientos.",
      href: "#datos-importar",
    },
    {
      id: "2026-11-01-hoy-fecha",
      texto: "Hoy enseña la fecha de hoy, dice de qué saldos parte la cifra y avisa si un cobro ya pasó desde ellos.",
      href: "#home",
    },
    {
      id: "2026-11-01-excel-repetidos",
      texto: "Importar un Excel ya no junta dos movimientos iguales del mismo día (dos Bizum del mismo importe): son dos cargos y el cuadre sale.",
      href: "#datos-importar",
    },
    {
      id: "2026-11-01-mes-a-mes",
      texto: "Importar dice mes a mes qué confirma o completa el extracto, y los meses pasados sin firmar se ponen al día con el banco.",
      href: "#datos-importar",
    },
    {
      id: "2026-10-31-plan-nuevo",
      texto: "Plan › Mes, nuevo: arriba lo que queda sin asignar y el ritmo del mes; las partidas con su real, y en el móvil ya caben las cifras.",
      href: "#plan",
    },
    {
      id: "2026-10-29-reales-aparte",
      texto: "Reales: lo pagado fuera del banco (efectivo) ya no se pierde al importar. El real es banco más lo anotado aparte.",
      href: "#registrar",
    },
    {
      id: "2026-10-29-importar-ya-estaban",
      texto: "Importar: al volver a importar un extracto que se solapa, dice cuántos movimientos son nuevos y cuántos ya estaban (ninguno se repite).",
      href: "#registrar",
    },
    {
      id: "2026-10-29-cierre-reales",
      texto: "Cierre: un real anotado a mano sin movimiento del banco (efectivo, otra cuenta) ya no impide firmar, y la guía se ve mejor, con su avance.",
      href: "#cierre",
    },
    {
      id: "2026-10-29-cierre-mes",
      texto: "Cierre: para firmar un mes solo cuentan las tareas de ese mes. Lo pendiente de otros meses se ve aparte y no impide firmar.",
      href: "#cierre",
    },
    {
      id: "2026-10-29-cierre-guia",
      texto: "Cierre: una guía con los pasos del cierre de mes, dónde se hace cada uno y qué hacer si algo no cuadra. Del 1 al 3 sale abierta.",
      href: "#cierre",
    },
    {
      id: "2026-10-28-siguiente-paso",
      texto: "En prueba y apagada: arriba de Inversión › Cartera, la cartera en una línea y el siguiente paso que toca, con su motivo.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-28-cartera-porcentajes",
      texto: "Inversión › Cartera: la XIRR, la plusvalía y el índice de referencia se escriben como el resto de la app («+43,1 % al año»).",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-28-aportado",
      texto: "En prueba y apagada: en Inversión › Cartera, cuánto pusisteis y cuánto el mercado, y la rentabilidad del mercado (TWR) junto a la XIRR.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-27-fiscal-vivienda",
      texto: "Campaña fiscal: la deducción por vivienda ya está comprobada con la fuente oficial, tramo autonómico incluido. El cálculo no cambia.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-10-27-antes-de-decidir",
      texto: "En prueba y apagada: en los simuladores que miran el colchón, «Antes de decidir» avisa si unos saldos antiguos podrían cambiar el veredicto.",
      href: "#ajustes",
    },
    {
      id: "2026-10-27-descubierto",
      texto: "En prueba y apagada: si la liquidez prevista baja del suelo, «El arreglo más barato» dice cuánto falta y cómo cubrirlo al menor coste.",
      href: "#ajustes",
    },
    {
      id: "2026-10-27-ver-ejemplo",
      texto: "En prueba y apagada: «Ver cómo quedaría» enseña el plan B y la política de inversión con un hogar inventado antes de darlos de alta.",
      href: "#ajustes",
    },
    {
      id: "2026-10-26-lo-que-pide",
      texto: "En prueba y apagada: «Lo que la app te pide» suma los minutos que cuesta mantener cada función. Se enciende en Funciones en prueba.",
      href: "#ajustes",
    },
    {
      id: "2026-10-26-que-mueve-cada-dia",
      texto: "En prueba y apagada: «Qué mueve cada día» desglosa un día de la banda de caja. Se enciende en Ajustes › Funciones en prueba.",
      href: "#ajustes",
    },
    {
      id: "2026-10-26-vigia-recompra",
      texto: "Vender con pérdida y recomprar lo mismo difiere la pérdida: el libro de operaciones lo avisa y la campaña fiscal dice hasta cuándo esperar.",
      href: "#inversion-fiscal",
    },
    {
      id: "2026-10-26-clasificar-mide",
      texto: "Clasificar dice cuántos grupos faltan y cuánto llevará, y mide si sus propuestas aciertan; lo ves en Ajustes › Uso de la app.",
      href: "#movements",
    },
    {
      id: "2026-10-26-texto-pdf",
      texto: "Extractos en PDF: en Importar, pega su texto y la app lee fechas, conceptos e importes; el signo que no trae lo saca del saldo.",
      href: "#datos-importar",
    },
    {
      id: "2026-10-26-cobertura-extractos",
      texto: "Al importar, dices qué periodo cubre el extracto; el cierre avisa de los días sin extracto y no se pregunta por recibos en un hueco.",
      href: "#datos-importar",
    },
    {
      id: "2026-10-25-importar-un-toque",
      texto: "Importar en un toque: desde Movimientos o el repaso semanal, «Importar» abre ya el selector con lo último que descargaste.",
      href: "#movements",
    },
    {
      id: "2026-10-24-hoy-repaso",
      fecha: "2026-10-24",
      texto: "Desde el 1/11, Hoy te recuerda el repaso semanal mientras el de esa semana esté por hacer; hecho, desaparece.",
      href: "#home",
    },
    {
      id: "2026-10-24-hoy-esperados-movimientos",
      texto: "Desde el 25/10, «¿ha llegado la nómina?» y las demás preguntas de cobros y cargos se contestan en Movimientos; Hoy lleva a ellas.",
      href: "#movements",
    },
    {
      id: "2026-10-24-repaso-semanal",
      texto: "Repaso semanal, en Movimientos: saldos, extracto, lo que vino y la bandeja en unos 5 minutos, con cronómetro.",
      href: "#movements",
    },
    {
      id: "2026-10-24-plurales-decimales",
      texto: "Toda la app escribe «1 movimiento» y «3 movimientos», no «movimiento(s)», y los decimales con coma: «2,9 meses», «18,9%».",
      href: "#home",
    },
    {
      id: "2026-10-24-fechas-legibles",
      texto: "Fechas que se leen a la primera: «19 oct» o «8 ene 2027», no «19 oct 26». La fecha libre de deuda dice el año entero.",
      href: "#home",
    },
    {
      id: "2026-10-24-graficos-tabla-movil",
      texto: "Gráficos en el móvil: «Ver como tabla» ya no corta el gráfico. La tabla se desplaza y el día se queda fijo a la izquierda.",
      href: "#prevision",
    },
    {
      id: "2026-10-23-cierre-movil",
      texto: "Cierre en el móvil: en «Conciliar cuentas» cada cuenta se lee en su bloque. Antes las cifras se montaban unas sobre otras.",
      href: "#cierre",
    },
    {
      id: "2026-10-23-wp23-fuentes",
      texto: "Campaña fiscal: cada acción dice con qué fuente oficial se comprobó. Vivienda aún espera confirmar el tramo autonómico.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-10-22-xgo02-medidor",
      texto: "Medidor de utilidad: cuánto usáis cada función nueva y si actuáis con ella. En Uso de la app y junto a cada función en prueba.",
      href: "#ajustes",
    },
    {
      id: "2026-10-22-xgo03-funciones-en-prueba",
      texto: "Funciones en prueba, en Ajustes: el diseño nuevo se enciende o apaga ahí, y a las dos semanas os pregunto si cada pantalla se queda.",
      href: "#ajustes",
    },
    {
      id: "2026-10-21-redis-a5-confianza",
      texto: "Clasificar dice cuánta confianza tiene cada propuesta y por qué, y aprovecha las reglas que ya tienes del mismo comercio.",
      href: "#movements",
    },
    {
      id: "2026-10-21-redis-a5-clasificar",
      texto: "Clasificar por lotes: desde «conceptos sin partida», 5 grupos cada vez con propuesta, y cada regla se puede deshacer.",
      href: "#movements",
    },
    {
      id: "2026-10-21-redis-a4-importar",
      texto: "Importar extracto, más corto: eliges el fichero, ves si cuadra y lo importas. Los duplicados claros se descartan solos.",
      href: "#datos-importar",
    },
    {
      id: "2026-10-21-redis-a4-movimientos",
      texto: "Movimientos con el diseño nuevo: lo pendiente arriba y la lista por día con su partida. Lo de siempre, en «Ver todo el detalle».",
      href: "#movements",
    },
    {
      id: "2026-10-21-wp41d",
      texto: "Deuda en la sombra: ahora ves aparte los cargos que se repiten cada mes y no he marcado, por si alguno es una financiación.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-10-16-wp23c",
      texto: "Campaña fiscal: marca cada tarea como «hecha» y el aviso del 20/12 solo te recuerda lo que falte.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-10-16-wp23b",
      texto: "Campaña fiscal: ya puedes teclear tus datos fiscales y la lista deja de ser un ejemplo. Lo que no sepas, déjalo vacío.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-10-15-venta-sin-importe",
      texto: "Una venta sin importe cobrado ya no cuenta como pérdida: su plusvalía sale «no calculable» hasta que lo anotes.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-14-wp47b",
      texto: "Repartir la nómina: avisa si lo que repartes choca con tu política firmada o si el plan B está activo.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-10-14-wp46b",
      texto: "Patrimonio neto: avisa si algún dato (cartera, activos, saldos) es viejo o no tiene fecha, también en cada cierre.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-14-wp44b",
      texto: "Cierre: si la cartera cae un 20 % o más desde su máximo, lo avisa con calma y recuerda lo que acordasteis.",
      href: "#cierre",
    },
    {
      id: "2026-10-13-wp43b",
      texto: "Cierre: si la previsión de fin de año cambia mucho desde el cierre anterior, ahora lo avisa y lleva al puente.",
      href: "#cierre",
    },
    {
      id: "2026-10-13-wp42b",
      texto: "Deuda › Comparar: el reparto del próximo euro avisa si choca con vuestra política firmada o si el plan B está activo.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-10-13-wp41b",
      texto: "Cierre: si el extracto muestra compras o móviles financiados que no están en Contratos, ahora os lo cuenta cada mes.",
      href: "#cierre",
    },
    {
      id: "2026-10-13-wp40b",
      texto: "Recordatorios: si tecleaste un informe de la CIRBE, el calendario avisa a los 11 meses de que toca pedir otro.",
      href: "#ajustes",
    },
    {
      id: "2026-10-13-wp39b",
      texto: "Cartera: al añadir una compra o venta, se compara con vuestra política y, si la contradice, pide el motivo (sin bloquear).",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-13-wp38b",
      texto: "Cierre: si ya acordasteis un plan B, ahora lo vigila y os dice si salta, está en vigilancia o no se puede vigilar.",
      href: "#cierre",
    },
    {
      id: "2026-10-13-wp37b",
      texto: "Ajustes: quitar una cuenta remunerada, póliza, tabla fiscal o escala de IRPF ya se puede deshacer 10 segundos.",
      href: "#ajustes",
    },
    {
      id: "2026-10-12-wp36b",
      texto: "Cosas raras: ahora puedes ver lo que silenciaste y volver a vigilarlo, y dos comercios con el mismo prefijo del banco ya no se confunden.",
      href: "#movements",
    },
    {
      id: "2026-10-12-wp35",
      texto: "Plan › Previsión: el mes en tres capas (comprometido, probable, discrecional) y los ingresos con su certeza; solo lee.",
      href: "#prevision",
    },
    {
      id: "2026-10-12-wp34",
      texto: "Plan › Partidas: revisión base cero, una partida por pantalla con sus reales: mantener, ajustar a lo real o quitar.",
      href: "#planificacion-partidas",
    },
    {
      id: "2026-10-12-wp29",
      texto: "Cierre escribe la carta del mes: resultado frente a lo previsto, la mayor desviación, un hito, una acción y cuánto es real.",
      href: "#cierre",
    },
    {
      id: "2026-10-11-wp53",
      texto: "Importar extracto empareja lo anotado a mano con su fila del banco (importe, ±2 días, comercio) y deja la del banco.",
      href: "#registrar",
    },
    {
      id: "2026-10-11-wp51",
      texto: "Registrar › Importar extracto: lee CSV de otros formatos, avisa de lo dudoso, lista las filas ilegibles y guarda perfiles.",
      href: "#registrar",
    },
    {
      id: "2026-10-11-wp50",
      texto: "Inversión › Cartera › Vivienda y local por índice: revaloriza lo declarado con un índice que tecleáis y enseña el LTV.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-11-wp49",
      texto: "Plan › Previsión › Mapa anual de pagos grandes: lo que cae de golpe en los próximos 12 meses y cuánto hay reservado.",
      href: "#plan",
    },
    {
      id: "2026-10-10-wp48",
      texto: "Inversión › Cartera › Libro de operaciones: corrige compras y ventas viendo antes qué cambia en las plusvalías.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-10-wp47",
      texto: "Deuda › Comparar › Repartir la nómina: lo que cabe sobre el suelo, con botones para ajustarlo y una lista de transferencias.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-10-10-wp46",
      texto: "Inversión › Cartera › Patrimonio neto: la serie por cierres y la proyección a 10 años en tres escenarios, con vuestros supuestos.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-10-wp45",
      texto: "Registrar › Saldos › Frescura de tus datos: la edad de cada fuente y qué tarea quita más incertidumbre por minuto.",
      href: "#registrar",
    },
    {
      id: "2026-10-10-wp44",
      texto: "Inversión › Cartera › Calma, cobertura y exposición: la caída desde el máximo, qué parte del gasto pagan los activos y depósitos.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-10-wp43",
      texto: "Plan › Previsión › Puente de previsión: cada cierre congela el fin de año y el siguiente explica por qué cambió.",
      href: "#plan",
    },
    {
      id: "2026-10-10-wp42",
      texto: "Deuda › Comparar › ¿Dónde va el próximo euro?: colchón, deuda cara, pensión e inversión, en orden y con su porqué.",
      href: "#deuda-comparar",
    },
    {
      id: "2026-10-10-wp41",
      texto: "Deuda › Contratos › Deuda en la sombra: financiaciones en la factura y la TAE real de una oferta «sin intereses».",
      href: "#deuda-contratos",
    },
    {
      id: "2026-10-09-wp40",
      texto: "Deuda › Contratos › Conciliación con la CIRBE: compara el informe del Banco de España con vuestros contratos.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-10-09-wp39",
      texto: "Inversión › Rebalanceo › Política de inversión: seis preguntas firmadas y la cartera comparada con ellas.",
      href: "#inversion-rebalanceo",
    },
    {
      id: "2026-10-09-wp38",
      texto: "Plan › Previsión › Plan B del hogar: acordad en calma cuándo salta y qué hacer, y firmadlo las dos personas.",
      href: "#plan",
    },
    {
      id: "2026-10-09-wp37",
      texto: "Quitar un contrato, una hucha, una nómina o un dato de índice ya no pregunta: lo hace y deja «Deshacer» 10 segundos.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-10-09-wp36",
      texto: "Movimientos › Cosas raras: señala duplicados, recibos devueltos, comisiones nuevas e importes altos, con su evidencia.",
      href: "#movements",
    },
    {
      id: "2026-10-08-wp31",
      texto: "Herramientas › Fiscal › Nóminas y retenciones: apunta cada nómina y suma lo retenido en el año; avisa si cambia el %.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-10-08-wp19",
      texto: "Deuda › Ruta › Camino a deuda cero: pon un extra al mes y mira cuándo acabáis y cuántos intereses os ahorráis.",
      href: "#deuda-ruta",
    },
    {
      id: "2026-10-07-wp20b",
      texto: "Ajustes › Recordatorios: avisos en el calendario del móvil 60 y 30 días antes de revisar el tipo de la hipoteca.",
      href: "#ajustes",
    },
    {
      id: "2026-10-07-wp20",
      texto: "Deuda › Contratos › Revisión del tipo variable: cuándo se revisa y entre qué cuotas caerá la nueva, con avisos a 60 y 30 días.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-10-07-wp13",
      texto: "Deuda › Contratos › Índices de referencia: Euribor, €STR e IPC con la fecha del dato y su caducidad.",
      href: "#deuda-contratos",
    },
    {
      id: "2026-10-07-wp14b",
      texto: "«Aún no» y «Llegará tarde» ya cuentan en la previsión diaria. Los días de cargo que indicas también la actualizan.",
      href: "#home",
    },
    {
      id: "2026-10-07-wp14",
      texto: "Hoy › Bandeja: «¿Ha llegado la nómina?» y «este recibo no ha llegado», con respuesta en un toque y deshacer.",
      href: "#home",
    },
    {
      id: "2026-10-07-wp32",
      texto: "Ajustes › Recordatorios: un fichero .ics para el calendario del móvil con avisos antes de cobrar, tras un cargo grande y al cerrar el mes.",
      href: "#ajustes",
    },
    {
      id: "2026-10-07-audit",
      texto: "Arreglos: «Valor por posición» (Inversión) ya no solapa sus barras y las tablas se leen bien en modo oscuro.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-07-wp16",
      texto: "Plan › Previsión: «Banda de caja a 30 días», con la probabilidad de bajar del suelo en vez de una línea que finge saber el día.",
      href: "#prevision",
    },
    {
      id: "2026-10-06-wp28",
      texto: "Escenarios › Bandas de confianza: el cono se lee con el dedo, el ratón o las flechas, con la lectura fija y «Ver como tabla».",
      href: "#new-life-simulation",
    },
    {
      id: "2026-10-06-wp23",
      texto: "Herramientas › Fiscal: campaña fiscal de fin de año, con cifras de ejemplo marcadas hasta que haya datos tuyos.",
      href: "#herramientas-fiscal",
    },
    {
      id: "2026-10-06-wp15",
      texto: "Inversión › Cartera: «Actualizar valoración». Pon al día el valor de cada posición, con la fecha, y deshaz en 8 s. El cierre avisa si falta.",
      href: "#inversion-cartera",
    },
    {
      id: "2026-10-05-wp30-hoja",
      texto: "Hoy › «+ Registrar gasto»: con tarjetas dadas de alta, una hoja para anotar cada compra con su concepto y deshacer en 8 s.",
      href: "#home",
    },
    {
      id: "2026-10-05-real-parcial",
      texto: "El gasto variable del mes en curso ya no baja a lo gastado hasta ahora: vale lo mayor entre previsto y real. Registrar lo marca «en curso».",
      href: "#registrar",
    },
    {
      id: "2026-10-05-wp30-tarjetas",
      texto: "Plan › Partidas: «Tarjetas de crédito». Indica el corte y el cargo de cada tarjeta; la hoja para anotar compras llega después.",
      href: "#planificacion-partidas",
    },
    {
      id: "2026-10-05-wp12",
      texto: "Plan › Previsión: «Acierto de la caja a fin de mes». Los días 1 y 15 congela lo que espera tener y lo compara al cerrar el mes.",
      href: "#prevision",
    },
    {
      id: "2026-10-04-wp26-extracto",
      texto: "Importar extracto: su saldo final puede pasar a ser el de la cuenta, y te avisa si al fichero le faltan movimientos.",
      href: "#registrar",
    },
    {
      id: "2026-10-04-wp26-pulso",
      texto: "Registrar › Saldos: «Pulso de saldos». Ves lo último que se sabe de cada cuenta y basta con «Coincide» o «Corregir».",
      href: "#registrar",
    },
    {
      id: "2026-10-04-wp24",
      texto: "Plan › Partidas: asignación personal para cada uno, sin detalle. Sale del gasto variable, así que el gasto total previsto no cambia.",
      href: "#planificacion-partidas",
    },
    {
      id: "2026-10-04-wp25",
      texto: "Enlaces de registro: un Atajo del iPhone abre «Registrar gasto» ya relleno (importe, concepto, fecha). Nada se guarda sin tu toque.",
      href: "#registrar",
    },
    {
      id: "2026-10-04-wp11",
      texto: "Registrar: los importes se escriben y pegan como en España (1.234,56 €), con botón ± para el signo y saldos legibles en el móvil.",
      href: "#registrar",
    },
    {
      id: "2026-10-04-wp08",
      texto: "Plan › Partidas: indica qué día se cobra cada gasto y la previsión día a día lo pone ahí. Te propone el que ve en tus extractos.",
      href: "#planificacion-partidas",
    },
    {
      id: "2026-10-04-wp10",
      texto: "Previsión dice qué parte de los gastos tiene día conocido y cuánto del mes ya es real, con qué hacer para mejorarlo.",
      href: "#prevision",
    },
    {
      id: "2026-10-04-wp09",
      texto: "Cierre de mes: guarda el saldo de cada cuenta con su fecha y, del día 1 al 3, propone cerrar el mes que acaba.",
      href: "#cierre",
    },
    {
      id: "2026-10-03-wp04",
      texto: "Ajustes dice si el día de cobro de cada gasto se puede aprender de tus extractos o tendrás que indicarlo tú.",
      href: "#ajustes",
    },
    {
      id: "2026-10-03-wp03",
      texto: "Panel de uso: días de uso, saldos frescos y minutos por semana, frente a sus objetivos. En Ajustes › Uso de la app.",
      href: "#ajustes",
    },
    {
      id: "2026-10-03-wp02",
      texto: "Prueba de 30 segundos: mide cuánto tardas en tener la cifra de Hoy al abrir la app. En Ajustes › Uso de la app.",
      href: "#ajustes",
    },
    {
      id: "2026-10-03-wp01",
      texto: "Sello de versión y «Novedades» en el menú: ves qué versión usas, qué ha cambiado y un aviso cuando hay una nueva.",
    },
    {
      id: "2026-10-02-p9",
      texto: "Hoy dice la edad de tus saldos junto a la cifra, y un saldo antiguo baja la confianza de la liquidez a «media».",
      href: "#home",
    },
    {
      id: "2026-10-02-s5",
      texto: "Hoy tiene un único titular: «Disponible para gastar».",
      href: "#home",
    },
  ];
  for (const entrada of NOVEDADES) entrada.fecha ??= entrada.id.slice(0, 10);
  if (typeof module === "object" && module.exports) module.exports = NOVEDADES;
  if (root) root.FinanceNovedades = NOVEDADES;
})(typeof globalThis !== "undefined" ? globalThis : this);
