# Diez funcionalidades nuevas, N87-N96 (8/12/2026)

> **Solo documentación.** Primeras propuestas bajo la regla permanente de `CLAUDE.md` (D-N80, 8/12: en cada conversación, análisis crítico y diez
> funcionalidades **nuevas**; E2 retirada). La congelación D-N74 sigue en su regla 1: **todas van a «Después de enseñarla»** y ninguna se construye
> sin el «sí» del hogar. Sigue a N75-N84 (`docs/PROPUESTA_PREVISIONES_AGENDA_2026-12-05_N65-N74.md` §10) y a N85-N86 (CI). Sin cifras del hogar.

## 0. Análisis crítico antes de proponer

1. **El problema de la app ya no es que le falten funciones: le sobran puertas.** 119 capacidades (`docs/gobierno/capacidades.json`) y 188 titulares
   para un hogar con un solo móvil en uso (informe de N26, 4/12). Diez funciones más solo valen si **cada una retira o pliega algo**; las que no lo
   hacen llevan el voto más bajo. N88 y N95 son, de hecho, recortes con forma de función.
2. **La Previsión no está validada y casi todo lo que se ha propuesto desde el 3/12 escribe en ella o la enseña** (H1-H7 de
   `docs/TAREAS_N65-N74_DESDE_2026-12-23.md`). Por eso dos de las diez (N89 y N90) **no añaden previsión: la explican y la anclan**. Si solo se
   construyera una cosa de esta lista, sería N90.
3. **El cuello de botella es el dato, no el cálculo.** H7 (aviso de suelo el día de hoy) apunta a un extracto viejo; la app depende de que alguien
   importe a mano. N87 ataca la causa, con un coste de privacidad que se dice entero.
4. **La segunda persona sigue sin ver nada** (A3: la invitación «Solo lectura» no comparte los datos por la RLS). N94 lo resuelve sin servidor ni
   permisos nuevos.
5. **Lo que no hago:** no repito N65-N86 ni lo ya construido. Donde una idea toca algo que existe, lo digo y la propongo como mejora de eso.

## 1. Las diez

### N87 · Bancos conectados (importación automática, opcional)
- **Sección:** Registrar › Importar (junto a «Importar extracto»).
- **Problema:** la previsión parte del último extracto importado; si es de hace días, todo lo de después (avisos de suelo, «¿Llego?») se calcula sobre
  un saldo viejo (H7). Importar es la tarea que más cuesta mantener (`lo-que-pide`).
- **UX/UI:** «Conectar el banco» abre una hoja de tres pasos (elegir entidad → autorizar en la web del banco → elegir cuentas). Después, una línea en
  Saldos: «Actualizado hace 2 h · Banco A ✓ · renovar permiso en 63 días». Los movimientos llegan como un extracto más, pasan por la misma
  huella y conciliación y **N59 dice qué movieron**. Estados: sin conectar (la vía manual de siempre, sin cambios), permiso caducado (aviso en la
  bandeja, no en Hoy), entidad caída (último dato con su fecha), carga (esqueleto en la lista de cuentas). 390 px: la hoja a pantalla completa.
- **Retira:** el recordatorio de importar de las cuentas conectadas y, para ellas, la mitad de `frescura-datos`.
- **Dependencias y riesgo (el gordo):** PSD2 exige un agregador con licencia (p. ej. un AISP) y **un servidor** que guarde el token: hoy los datos
  viven solo en el navegador. Rompe el «nada sale sin un toque» salvo que el hogar lo acepte expresamente, cuenta por cuenta. Permiso de 90-180 días
  que hay que renovar. Coste mensual posible.
- **Voto:** alta utilidad, **decisión de privacidad del hogar antes que de diseño**. Si dice no, la alternativa sin servidor es N90.

### N88 · Bandeja única «Lo que necesita atención»
- **Sección:** Hoy (sustituye a «Decidir esta semana») y un icono con contador en la cabecera.
- **Problema:** lo pendiente está en seis sitios: `decidir-esta-semana`, `cosas-raras`, `contestar-esperados`, `clasificar`, `avisos-cierre`, los
  recibos que suben. Cada uno con su lenguaje y su botón.
- **UX/UI:** una sola cola, ordenada por **impacto en euros y urgencia**, con tres acciones iguales en cada tarjeta: «Hecho», «Mañana», «No es
  nada» (y, si aplica, la acción propia: «Clasificar», «Contestar»). Deslizar a la izquierda = «Mañana» en táctil; `J/K` para moverse y `E` para
  «Hecho» con teclado. Vacía: «Nada pendiente · última revisión hoy 9:14», sin ilustración. Cada tarjeta dice de dónde viene («de Cosas raras»).
- **Retira:** «Decidir esta semana» como bloque y las cinco entradas sueltas pasan a ser filtros de la bandeja (−4 titulares estimados).
- **Riesgo:** mezclar urgencias distintas; se mitiga con el orden por impacto y un tope de 7 visibles.
- **Voto:** **la primera** cuando se descongele: reduce superficie y ordena el uso diario.

### N89 · «¿De dónde sale esta cifra?» en toda la app
- **Sección:** transversal (Hoy, Previsión, Cierre, Deuda).
- **Problema:** H6: las salidas a 12 meses de la Agenda no cuadran con lo medido y nadie puede ver por qué sin abrir el código. `puente-prevision` y
  `que-ha-cambiado` explican **cambios**, no la **composición** de una cifra.
- **UX/UI:** mantener pulsada (o `?` con foco) cualquier cifra grande abre una hoja con su árbol: cifra → sumandos (partidas, cuotas, variable
  medido, inciertos) → los movimientos o meses que los forman, con «excluido» explícito (traspasos, puntuales). Cada nivel suma exactamente al
  anterior; si no, la hoja lo dice en ámbar («faltan 120 € sin explicar»): **es un detector de fallos, no solo una ayuda**. Lectura en voz con
  `aria-describedby`; 390 px en una hoja que crece.
- **Retira:** las explicaciones sueltas en texto pequeño junto a cifras (las que hoy repiten «incluye…»).
- **Dependencias:** que cada motor `canonical-*` devuelva su desglose (algunos ya lo hacen: `canonical-ocurrencias.js`). Sin motor nuevo.
- **Voto:** **alta, junto a N90**: es la herramienta para cerrar H6 antes del 22/12 si el hogar lo autoriza como arreglo.

### N90 · Previsión anclada al último saldo real
- **Sección:** Plan › Previsión, cabecera y gráfico; Hoy, «Fin de mes».
- **Problema:** la previsión no dice desde qué saldo y qué fecha arranca. Si el extracto es de hace una semana, el tramo intermedio se trata como
  conocido sin serlo (H7).
- **UX/UI:** una línea fija bajo el título: «Parte del saldo del 2/12 (extracto) · 6 días sin datos». En el gráfico, el tramo entre el último dato
  y hoy en **trazo punteado y gris**, con lo que la Agenda esperaba en esos días marcado como «sin confirmar». Si pasan más de 7 días, «Fin de mes»
  en Hoy lleva el sello «con datos de hace N días» y un botón «Actualizar saldo» (lleva a `pulso-saldos`, que ya existe). Sin extracto: el estado
  vacío dice qué hace falta, no enseña una cifra.
- **Retira:** nada de superficie; corrige la honestidad de lo que hay.
- **Voto:** **la más importante de las diez** y la candidata natural a arreglo E1 si el diagnóstico confirma H7. Coste: una sesión.

### N91 · Diario de decisiones (y su revisión a 3, 6 y 12 meses)
- **Sección:** Plan › Simuladores (al final de «Antes de decidir») y Cierre.
- **Problema:** la app ayuda a decidir (crédito, cancelar deuda, `pagar-con-caja`, escenarios) pero nunca comprueba si la decisión salió como se
  esperaba. Un consultor lo llamaría «sin post-mortem».
- **UX/UI:** «Guardar esta decisión» al aplicar un simulador: título, la cifra que se esperaba (cuota, ahorro, fecha de deuda cero), los supuestos y
  una fecha de revisión. En el Cierre del mes que toca: tarjeta «Hace 6 meses decidisteis X: se esperaba Y, ha sido Z», con «Bien / Revisar el
  supuesto». Lista cronológica plegada. Sin decisiones: no sale nada.
- **Retira:** las notas libres sueltas de escenarios guardados que hacen esto a medias.
- **Voto:** media-alta, **después del crédito** (D-N69), que es la primera decisión grande que merece este seguimiento.

### N92 · Documentos con fecha (recibos, contratos, garantías)
- **Sección:** ficha del movimiento y Deuda › Contratos.
- **Problema:** el contrato del préstamo, la póliza o la factura de una garantía viven fuera de la app; cuando hacen falta (banco, Renta, una
  reclamación) no están junto al dato.
- **UX/UI:** «Adjuntar» en la ficha (cámara o archivo; PDF o foto, comprimida). Si el documento tiene un vencimiento (garantía, fin de permanencia,
  revisión del tipo), se pide la fecha y entra en la Agenda como **recordatorio sin importe**. Galería por año con búsqueda por comercio.
  Almacenamiento en IndexedDB del dispositivo; la copia de seguridad lo incluye opcionalmente («con documentos: 38 MB»).
- **Retira:** nada; **riesgo de tamaño** en Safari (cuota y borrado a los 7 días sin uso si no está instalada, A1).
- **Voto:** media; útil, pero **no antes de A1** (app instalada) ni sin `persist()` confirmado.

### N93 · La Renta como movimiento previsto
- **Sección:** Agenda (N65) y `campana-fiscal`.
- **Problema:** el resultado de la declaración (a pagar o a devolver, en junio-julio) es uno de los movimientos grandes del año y hoy no aparece en la
  previsión. H5 (la fila de Hacienda solo pasado) es un síntoma.
- **UX/UI:** con las nóminas y retenciones que ya tiene la app (`nominas-retenciones`, `datos-renta`), una ocurrencia **incierta** en la Agenda:
  «Renta 2026: a devolver, entre A y B», en el carril de inciertos (N67), **nunca dentro del plan base**. Al presentar la declaración, «Ya sé la
  cifra» la convierte en cierta con su día. Si no hay datos de retenciones, la ocurrencia no se crea y lo dice.
- **Retira:** el aviso suelto de campaña fiscal en Hoy, que pasa a ser esta línea.
- **Dependencias:** N67 (inciertos) y N72 (previsto puntual). **Voto:** media; entra sola cuando estén esas dos.

### N94 · Resumen semanal para compartir (sin cuenta ni servidor)
- **Sección:** Hoy (menú «Compartir») y Cierre.
- **Problema:** la segunda persona solo consulta (D-N74) y la vía de compartir datos no funciona (A3). Lo que quiere es **saber**, no navegar.
- **UX/UI:** «Compartir el resumen» genera una tarjeta-imagen y un texto corto: saldo libre, el momento más justo de los próximos 30 días, los
  tres pagos grandes de la semana y una frase («vamos 4 % por encima en súper»). Se envía con la hoja de compartir del sistema (Web Share API:
  WhatsApp, Mensajes). Vista previa antes de enviar y conmutador «Ocultar importes» (reutiliza `ocultar-cifras`). Nada sale sin el toque.
- **Retira:** la necesidad de N82 (ficha de consulta en `?consulta=1`) mientras A3 siga bloqueado.
- **Voto:** **alta y barata** (sin almacén nuevo); pero **enseña cifras de la previsión**: solo tras validarla.

### N95 · Modo esencial
- **Sección:** Ajustes (un conmutador) y la barra de pestañas.
- **Problema:** 188 titulares; el uso real se concentra en muy pocos (lo dirá el informe de N26 del 18-20/12).
- **UX/UI:** al activarlo, la app enseña **cinco cosas**: Hoy, Agenda, Movimientos (importar y clasificar), Cierre y Buscar. Todo lo demás sigue
  accesible desde «Buscar o abrir» (`buscar-concepto-lanzador`), nunca borrado. Una línea en Ajustes: «Ocultas 31 pantallas · ver cuáles». La
  selección por defecto **sale del medidor de uso**, no de mi criterio.
- **Retira:** visualmente, la mayoría de la superficie; en código, nada (regla «redirigir sin borrar»).
- **Voto:** **alta, tras el informe de N26**. Es el recorte que la app necesita sin pelear pantalla a pantalla (N17, N18).

### N96 · Metas con fecha, dentro de la Agenda
- **Sección:** Plan › Partidas (meta) y Agenda.
- **Problema:** una meta («6.000 € para junio») hoy es una cifra en una partida; no se ve si es compatible con el suelo ni cuándo hay que apartar.
- **UX/UI:** al crear una meta con fecha, la app propone el aporte mensual y su día (tras el cobro), lo pone en la Agenda como **traspaso previsto
  a la hucha** y enseña antes de aplicar si toca el suelo (N75). Barra de progreso con lo real apartado frente a lo previsto; «Pausar un mes»
  con su efecto en la fecha final. Varias metas: orden por fecha, con aviso si suman más de lo que cabe.
- **Retira:** las reglas fijas de «Colchón deuda» y «Hucha Coche» del Cuadro de mandos antiguo (aparcadas en `APP_CERRADA` «Después»).
- **Dependencias:** N72 y N75. **Voto:** media; **no mientras siga el freno de «Apartar»** de la hoja del hogar.

## 2. Orden que propongo (cuando se descongele) y lo que cuestiono

**N90 → N89 → N88 → N95 → N94 → N91 → N93 → N96 → N92 → N87** (N87 antes si el hogar acepta un servidor).

- N90 y N89 **no son «nuevas» en el sentido vistoso**, pero sin ellas cualquier función que enseñe la previsión hereda H6 y H7. Si el diagnóstico de
  las capturas confirma H7 como fallo, N90 podría entrar antes del 22/12 **como arreglo E1**, y eso lo decide el hogar, no yo.
- N88 y N95 son las únicas que bajan la superficie de forma apreciable. Si el informe de N26 no muestra concentración de uso, N95 pierde fuerza.
- **Lo que no sé:** el coste real de N87 (agregador y servidor) y si el hogar acepta sacar datos del navegador. Mi lectura: sin ese «sí», no se diseña.
- **Lo que descarto de entrada:** widgets de pantalla de inicio (una PWA en iPhone no los tiene) y cualquier cosa con «IA» que necesite servidor.
