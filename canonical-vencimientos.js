(function attachCanonicalVencimientos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalVencimientos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalVencimientos() {
  "use strict";

  // PV-8 (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md; arquitectura de Codex en #854 y #910): ¿está este vencimiento (un seguro, un objetivo con
  // fecha…) ya incluido en la previsión de caja? No escribe, no suma, no descuenta y no elige vínculos: los confirma el hogar. Sin DOM, sin red, sin
  // almacenamiento y sin reloj. Todavía no lo carga ninguna pantalla.
  //
  // Los datos que acreditan algo (tipo, id, serie, mes, cuenta, divisa) solo valen si son textos exactos: nada se convierte ni se recorta, porque
  // dos valores malformados distintos acabarían siendo «iguales». Lo que no vale cuenta como desconocido, nunca como coincidencia.
  //
  // La regla de fondo: PARECERSE NO ES SER EL MISMO. Solo un vínculo explícito acredita «incluido». Un parecido, aunque sea único, es «revisar».
  //   · incluido          vínculo a UN movimiento y mes de origen, sentido, importe al céntimo, cuenta concreta y divisa conocidos e iguales.
  //   · revisar           hay candidatos sin vínculo, o el vínculo se contradice o se disputa. Nunca se elige uno.
  //   · sin-coincidencia  no hay candidatos libres. No quiere decir que falte dinero.
  //   · no-comprobable    falta un dato imprescindible. No es lo mismo que «no está».

  const SCHEMA_ID = "finance-vencimientos/v1";
  const ESTADOS = Object.freeze(["incluido", "revisar", "sin-coincidencia", "no-comprobable"]);
  const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
  const LIMITE = 2 ** 45; // por encima, los céntimos dejan de representarse con exactitud (como en canonical-ocurrencias.js)

  // Categorías del motor y de la app, no cuentas: dos bancos distintos comparten «checking».
  const CUENTAS_GENERICAS = new Set(["checking", "savings", "cash", "unassigned", "total"]);
  // Sin la lista del entorno ninguna divisa se da por válida (queda «no comprobable»).
  const DIVISAS = new Set(typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("currency") : []);

  const lista = (value) => (Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : []);
  const nombreDe = (value) => (typeof value === "string" ? value.trim() : ""); // para enseñar y buscar parecidos, no acredita
  const exacto = (value) => (typeof value === "string" && value !== "" && value === value.trim() ? value : "");
  const mesDe = (value) => (MES.test(exacto(value)) ? value : "");
  const cuentaDe = (value) => (CUENTAS_GENERICAS.has(exacto(value).toLowerCase()) ? "" : exacto(value));
  const divisaDe = (value) => (DIVISAS.has(exacto(value)) ? value : "");
  const clave = (...partes) => JSON.stringify(partes); // sin separador que un id pueda contener; solo recibe textos ya validados

  /** Importe en céntimos enteros, o null si no se conoce o no es exacto (vacío no es cero; un texto no se interpreta; sin tolerancia). */
  function centimos(value) {
    if (typeof value !== "number" || !(value >= 0) || value >= LIMITE) return null;
    const c = Math.round(value * 100);
    return c / 100 === value ? c + 0 : null; // + 0: el cero negativo es cero
  }

  function sentido(value) {
    if (value === "income") return "income";
    return value === "outflow" || value === "expense" ? "outflow" : "";
  }

  const origenDe = (x) => ({ tipo: exacto(x?.tipo), id: exacto(x?.id), mes: mesDe(x?.mes) });
  const destinoDe = (x) => ({ serie: exacto(x?.serie), mes: mesDe(x?.mes) });
  const claveOrigen = (o) => (o.tipo && o.id && o.mes ? clave(o.tipo, o.id, o.mes) : "");
  const claveDestino = (d) => (d.serie && d.mes ? clave(d.serie, d.mes) : "");

  function palabras(value) {
    return nombreDe(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  }

  /** Pista, no identidad: las palabras de un nombre están todas en el otro. */
  function nombreParecido(a, b) {
    const [corto, largo] = [palabras(a), palabras(b)].sort((x, y) => x.length - y.length);
    return corto.length > 0 && corto.every((palabra) => largo.includes(palabra));
  }

  function normalizarOcurrencia(item, indice) {
    return {
      indice,
      ...destinoDe(item),
      fecha: nombreDe(item.date),
      nombre: nombreDe(item.label),
      sentido: sentido(item.kind),
      importe: centimos(item.amount),
      cuenta: cuentaDe(item.accountId),
      divisa: divisaDe(item.currency),
    };
  }

  /** Cada dato, por separado: «igual», «distinto» o «desconocido» (si falta en cualquiera de los dos lados). */
  function comparar(vencimiento, ocurrencia) {
    const dato = (a, b) => (a === null || a === "" || b === null || b === "" ? "desconocido" : a === b ? "igual" : "distinto");
    return {
      mes: dato(vencimiento.mes, ocurrencia.mes),
      sentido: dato(vencimiento.sentido, ocurrencia.sentido),
      importe: dato(vencimiento.importe, ocurrencia.importe),
      cuenta: dato(vencimiento.cuenta, ocurrencia.cuenta),
      divisa: dato(vencimiento.divisa, ocurrencia.divisa),
    };
  }

  function publico(vencimiento, ocurrencia) {
    const conocidos = vencimiento.importe !== null && ocurrencia.importe !== null;
    return {
      serie: ocurrencia.serie,
      mes: ocurrencia.mes,
      fecha: ocurrencia.fecha,
      nombre: ocurrencia.nombre,
      importe: ocurrencia.importe === null ? null : ocurrencia.importe / 100,
      cuenta: ocurrencia.cuenta,
      divisa: ocurrencia.divisa,
      nombreParecido: nombreParecido(vencimiento.nombre, ocurrencia.nombre),
      comparacion: comparar(vencimiento, ocurrencia),
      diferenciaImporte: conocidos ? (ocurrencia.importe - vencimiento.importe) / 100 : null,
      vinculable: Boolean(ocurrencia.serie && ocurrencia.mes),
    };
  }

  /**
   * @param {{
   *   vencimientos?: Array<{ tipo?: string, id?: string, mes?: string, nombre?: string, sentido?: string, importe?: number|null, cuenta?: string, divisa?: string }>,
   *   ocurrencias?: Array<{ serie?: string, mes?: string, date?: string, label?: string, kind?: string, amount?: number, accountId?: string, currency?: string }>,
   *   vinculos?: Array<{ origen?: { tipo?: string, id?: string, mes?: string }, destino?: { serie?: string, mes?: string } }>,
   * }} [datos] `mes` es siempre el mes de ORIGEN: una ocurrencia movida al mes siguiente conserva el suyo.
   */
  function clasificar({ vencimientos = [], ocurrencias = [], vinculos = [] } = {}) {
    const movimientos = lista(ocurrencias).map(normalizarOcurrencia);
    const porDestino = new Map();
    movimientos.filter((o) => claveDestino(o)).forEach((o) => {
      const k = claveDestino(o);
      porDestino.set(k, [...(porDestino.get(k) || []), o]);
    });

    const entradas = lista(vencimientos).map((v) => ({
      ...origenDe(v),
      nombre: nombreDe(v.nombre),
      sentido: sentido(v.sentido),
      importe: centimos(v.importe),
      cuenta: cuentaDe(v.cuenta),
      divisa: divisaDe(v.divisa),
      estimado: v.estimado === true, // importe proyectado desde un año anterior: viaja con el resultado para que se diga
    }));
    const veces = new Map();
    entradas.forEach((v) => veces.set(claveOrigen(v), (veces.get(claveOrigen(v)) || 0) + 1));

    // Los vínculos, únicos en los dos sentidos. Repetir el mismo vínculo también es un dato corrupto: se dice, no se arregla.
    const enlaces = lista(vinculos).map((x) => ({ origen: claveOrigen(origenDe(x.origen)), destino: claveDestino(destinoDe(x.destino)), copia: { origen: x.origen, destino: x.destino } }));
    const porOrigen = new Map();
    const origenesDe = new Map();
    enlaces.forEach(({ origen, destino }) => {
      if (origen) porOrigen.set(origen, [...(porOrigen.get(origen) || []), destino]);
      if (origen && destino) origenesDe.set(destino, [...(origenesDe.get(destino) || []), origen]);
    });

    const ocupadas = new Map(); // índice del movimiento → origen que lo tiene acreditado
    const cerrados = entradas.map((v) => {
      const k = claveOrigen(v);
      const base = { tipo: v.tipo, id: v.id, mes: v.mes, nombre: v.nombre, movimiento: null, candidatos: [], faltan: [], contradice: [], estimado: v.estimado };
      const faltan = [["tipo", v.tipo], ["id", v.id], ["mes", v.mes], ["sentido", v.sentido]].filter(([, valor]) => !valor).map(([nombre]) => nombre);
      if (faltan.length) return { ...base, estado: "no-comprobable", motivo: "sin-identificador-fiable", faltan };
      if (veces.get(k) > 1) return { ...base, estado: "no-comprobable", motivo: "identificador-repetido" };
      const destinos = porOrigen.get(k);
      if (!destinos) return null; // sin vínculo: se busca parecido después, cuando se sabe qué movimientos están ocupados
      if (destinos.length > 1) return { ...base, estado: "revisar", motivo: "vinculo-repetido", candidatos: movimientosDe([...new Set(destinos)], v) };
      if (!destinos[0]) return { ...base, estado: "no-comprobable", motivo: "vinculo-invalido" };
      const halladas = porDestino.get(destinos[0]) || [];
      const candidatos = halladas.map((o) => publico(v, o));
      if (origenesDe.get(destinos[0]).length > 1) return { ...base, estado: "revisar", motivo: "movimiento-disputado", candidatos };
      if (!halladas.length) return { ...base, estado: "no-comprobable", motivo: "vinculo-huerfano" };
      if (halladas.length > 1) return { ...base, estado: "revisar", motivo: "varios-movimientos", candidatos };
      const comparacion = Object.entries(comparar(v, halladas[0]));
      const contradice = comparacion.filter(([, r]) => r === "distinto").map(([nombre]) => nombre);
      if (contradice.length) return { ...base, estado: "revisar", motivo: "vinculo-contradictorio", candidatos, contradice };
      const sinDato = comparacion.filter(([, r]) => r === "desconocido").map(([nombre]) => nombre);
      if (sinDato.length) return { ...base, estado: "no-comprobable", motivo: "faltan-datos", candidatos, faltan: sinDato };
      ocupadas.set(halladas[0].indice, k);
      return { ...base, estado: "incluido", motivo: "vinculo-verificado", movimiento: candidatos[0] };
    });

    function movimientosDe(destinos, v) {
      return destinos.flatMap((destino) => porDestino.get(destino) || []).map((o) => publico(v, o));
    }

    // Sin vínculo: mismo sentido y mes de origen, y nombre parecido o importe idéntico. Un movimiento que sirve a varios se enseña a todos, marcado.
    const parecidos = entradas.map((v, i) => (cerrados[i] ? [] : movimientos.filter((o) => o.mes === v.mes && o.sentido === v.sentido
      && (nombreParecido(v.nombre, o.nombre) || (v.importe !== null && v.importe === o.importe)))));
    const aspirantes = new Map();
    parecidos.forEach((ocurrenciasDeV) => ocurrenciasDeV.forEach((o) => aspirantes.set(o.indice, (aspirantes.get(o.indice) || 0) + 1)));

    const resultados = entradas.map((v, i) => {
      if (cerrados[i]) return cerrados[i];
      const base = { tipo: v.tipo, id: v.id, mes: v.mes, nombre: v.nombre, movimiento: null, candidatos: [], faltan: [], contradice: [], estimado: v.estimado };
      const libres = parecidos[i].filter((o) => !ocupadas.has(o.indice));
      const faltan = v.importe === null ? ["importe"] : [];
      if (libres.length) {
        const candidatos = libres.map((o) => ({ ...publico(v, o), compartido: aspirantes.get(o.indice) > 1 }))
          .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.serie.localeCompare(b.serie));
        return { ...base, estado: "revisar", motivo: libres.length > 1 ? "varios-candidatos" : "parecido-sin-vinculo", candidatos, faltan };
      }
      if (faltan.length) return { ...base, estado: "no-comprobable", motivo: "faltan-datos", faltan };
      return { ...base, estado: "sin-coincidencia", motivo: parecidos[i].length ? "parecidos-ya-vinculados" : "sin-candidatos" };
    });

    return {
      schema: SCHEMA_ID,
      resultados,
      vinculosSinOrigen: enlaces.filter((x) => x.origen && x.destino && !veces.has(x.origen)).map((x) => x.copia),
      vinculosInvalidos: enlaces.filter((x) => !x.origen || !x.destino).map((x) => x.copia),
    };
  }

  // ── El vínculo (23/12/2026) ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // Lo que el hogar confirma, en una colección con versión: qué movimiento es cada vencimiento y de qué cuenta sale cada partida y cada seguro. Aquí
  // solo se calcula el estado siguiente: guardarlo, copiarlo y sincronizarlo es de quien lo llame. Ningún dato se da por confirmado sin el hogar.
  //   { version: 1, vinculos: [{ origen: {tipo,id,mes}, destino: {serie,mes} }], cuentas: [{ tipo, id, mes, cuenta, visto }] }
  //   En una cuenta, tipo «partida» → id = serie; vale para ese mes: una partida puede llevar dos seguros, cada uno de su cuenta; `visto` es la propuesta que había al confirmarla,
  //   { fecha, cuenta }: qué cargo se vio, no solo cuándo. Con la fecha sola, un cargo del mismo día o corregido después pasaría inadvertido.

  const VERSION = 1;
  /** Una fecha AAAA-MM-DD que existe en el calendario, o vacío. */
  function fechaDe(value) {
    const f = exacto(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return "";
    const d = new Date(`${f}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === f ? f : "";
  }
  const vacio = () => ({ version: VERSION, vinculos: [], cuentas: [] });
  const objeto = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

  /** Lo guardado, o un motivo para no tocarlo. Nada guardado es una colección vacía; algo ilegible o de una versión posterior NO: escribir encima lo perdería. */
  function leerEstado(guardado) {
    if (guardado === null || guardado === undefined || guardado === "") return { ok: true, estado: vacio() };
    let valor = guardado;
    if (typeof guardado === "string") {
      try { valor = JSON.parse(guardado); } catch { return { ok: false, motivo: "ilegible" }; }
    }
    if (!objeto(valor)) return { ok: false, motivo: "ilegible" };
    if (valor.version !== VERSION) return { ok: false, motivo: "otra-version" };
    if (!Array.isArray(valor.vinculos) || !Array.isArray(valor.cuentas)) return { ok: false, motivo: "ilegible" };
    return { ok: true, estado: valor };
  }

  const mismaCuenta = (x, tipo, id, mes) => objeto(x) && x.tipo === tipo && x.id === id && x.mes === mes;

  /** Lo que se vio al confirmar. Sin fecha válida es «no se vio nada»: así dudan todos los cargos, en vez de ninguno. */
  const vistoDe = (x) => (fechaDe(x?.fecha) ? { fecha: x.fecha, cuenta: cuentaDe(x.cuenta) } : { fecha: "", cuenta: "" });

  /** Lo que confirmó el hogar; dos confirmaciones para lo mismo es un dato corrupto y vale como ninguna. */
  function confirmacion(estado, tipo, id, mes) {
    const suyas = estado.cuentas.filter((x) => mismaCuenta(x, tipo, id, mes));
    return suyas.length === 1 && cuentaDe(suyas[0].cuenta) ? { cuenta: suyas[0].cuenta, visto: vistoDe(suyas[0].visto) } : null;
  }

  /**
   * Confirma (o, con cuenta vacía, retira) la cuenta de una partida o de un vencimiento, en un mes de origen. `visto` es lo que daba `proponerCuentas` al confirmar:
   * mientras siga dando eso, no hay duda; así confirmar otra vez siempre la resuelve. Para deshacer, quien llama conserva lo anterior.
   * @param {any} guardado
   * @param {{ tipo?: string, id?: string, mes?: string, cuenta?: string, visto?: { fecha?: string, cuenta?: string }|null }|null} [datos]
   */
  function confirmarCuenta(guardado, datos) {
    const { tipo, id, mes, cuenta, visto } = datos || {};
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    if (!exacto(tipo) || !exacto(id) || !mesDe(mes) || (cuenta !== "" && !cuentaDe(cuenta)) || (visto?.fecha && !fechaDe(visto.fecha))) return { ok: false, motivo: "datos-no-validos" };
    const resto = leido.estado.cuentas.filter((x) => !mismaCuenta(x, tipo, id, mes));
    return { ok: true, estado: { ...leido.estado, cuentas: cuenta === "" ? resto : [...resto, { tipo, id, mes, cuenta, visto: vistoDe(visto) }] } };
  }

  /**
   * De qué cuenta salió el último cargo de cada partida, para PROPONERLA: no confirma nada. Solo cuentan los movimientos con la cuenta elegida al
   * importar: el libro pone «caixabank» a los demás y eso no es una prueba. Dos cuentas en la última fecha: no se propone ninguna.
   * De app.js: `serie` = mapping.rowKey, `fecha` = date y `cuenta` = `account` TAL CUAL. Nunca `accountId` de canonicalLedgerTransactions, que ya viene relleno.
   * Sin los cargos posteriores a hoy: este módulo no tiene reloj, y una fecha mal leída en el futuro taparía a todos los siguientes.
   * @param {Array<{ serie?: string, fecha?: string, cuenta?: string }>} movimientos
   */
  function proponerCuentas(movimientos) {
    const porSerie = new Map();
    lista(movimientos).forEach((m) => {
      if (!exacto(m.serie) || !fechaDe(m.fecha)) return;
      porSerie.set(m.serie, [...(porSerie.get(m.serie) || []), { fecha: m.fecha, cuenta: cuentaDe(m.cuenta) }]);
    });
    return Object.fromEntries([...porSerie].map(([serie, suyos]) => {
      const conCuenta = suyos.filter((m) => m.cuenta);
      const fecha = conCuenta.reduce((max, m) => (m.fecha > max ? m.fecha : max), "");
      const ultimas = [...new Set(conCuenta.filter((m) => m.fecha === fecha).map((m) => m.cuenta))];
      return [serie, {
        cuenta: ultimas.length === 1 ? ultimas[0] : "",
        fecha,
        cambio: new Set(conCuenta.map((m) => m.cuenta)).size > 1, // antes salió de otra
        posterioresSinCuenta: suyos.filter((m) => !m.cuenta && m.fecha > fecha).length,
      }];
    }));
  }

  /**
   * Los seguros que vencen entre dos meses, cada aniversario desde el declarado. Una prima vacía o cero es «no se sabe»: la app guarda 0 si no se rellenó.
   * Un seguro sin fecha válida no desaparece: sale una vez, sin mes, y el clasificador dice que no se puede comprobar.
   * @param {any[]} polizas
   * @param {{ desde?: string, hasta?: string }|null} [ventana]
   */
  function vencimientosDeSeguros(polizas, ventana) {
    const { desde, hasta } = ventana || {};
    if (!mesDe(desde) || !mesDe(hasta)) return [];
    return lista(polizas).flatMap((p) => {
      const base = { tipo: "seguro", id: exacto(p.id), nombre: nombreDe(p.name), sentido: "outflow", importe: p.premium > 0 ? p.premium : null };
      const fecha = fechaDe(p.renewalDate);
      if (!fecha) return [{ ...base, mes: "", estimado: false }];
      const anio = Number(fecha.slice(0, 4));
      return Array.from({ length: Math.max(0, Number(hasta.slice(0, 4)) - anio + 1) }, (_, i) => anio + i)
        .map((a) => ({ ...base, mes: `${a}-${fecha.slice(5, 7)}`, estimado: a > anio }))
        .filter((v) => v.mes >= desde && v.mes <= hasta);
    });
  }

  /** ¿Pone en duda la cuenta confirmada lo que dicen ahora los cargos? Solo si no es lo mismo que se vio al confirmarla. */
  function dudaDeCuenta(propuesta, { cuenta, visto }) {
    if (!propuesta?.fecha || propuesta.cuenta === cuenta) return "";
    if (propuesta.fecha === visto.fecha && propuesta.cuenta === visto.cuenta) return "";
    return propuesta.cuenta ? "ultimo-cargo-de-otra-cuenta" : "ultimo-dia-con-dos-cuentas";
  }

  /**
   * Pone a cada lado la divisa que dice quien llama y la cuenta CONFIRMADA. La cuenta genérica del motor («checking») no pasa. Lo que no se sostiene deja
   * de acreditar y se explica en `dudas`: la cuenta confirmada que desmienten los cargos, y el dato propio que contradice al confirmado.
   * `movimientos` es obligatorio: sin él, la primera comprobación desaparecería sin decirlo. La lista `vinculosSinOrigen` del clasificador depende de los
   * vencimientos que se pasen (los de otra ventana salen ahí): no es una lista de cosas que borrar.
   * @param {{ guardado?: any, vencimientos?: any[], eventos?: any[], movimientos?: any[], divisa?: string }|null} [entrada]
   */
  function preparar(entrada) {
    const { guardado, vencimientos = [], eventos = [], movimientos, divisa = "" } = entrada || {};
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    if (!Array.isArray(movimientos)) return { ok: false, motivo: "faltan-movimientos" };
    const { estado } = leido;
    const dudas = [];
    const propuestas = new Map(Object.entries(proponerCuentas(movimientos)));
    const dudar = (tipo, id, mes, dato, motivo) => { if (!dudas.some((x) => x.tipo === tipo && x.id === id && x.mes === mes && x.dato === dato)) dudas.push({ tipo, id, mes, dato, motivo }); };
    // Un dato propio distinto del declarado, aunque esté mal escrito, no se pisa ni se elige: se dice y queda como desconocido.
    const contrastar = (tipo, id, mes, dato, propio, declarado) => {
      const nada = propio === undefined || propio === null || propio === "" || (dato === "cuenta" && CUENTAS_GENERICAS.has(String(propio).toLowerCase()));
      if (!declarado || nada || propio === declarado) return declarado;
      dudar(tipo, id, mes, dato, "dato-contrario");
      return "";
    };
    const porOcurrencia = new Map();
    const cuentaDePartida = (serie, mes) => {
      const k = clave(serie ?? "", mes ?? "");
      if (!porOcurrencia.has(k)) {
        const suya = confirmacion(estado, "partida", serie, mes);
        const motivo = suya ? dudaDeCuenta(propuestas.get(serie), suya) : "";
        if (motivo) dudar("partida", serie, mes, "cuenta", motivo);
        porOcurrencia.set(k, suya && !motivo ? suya.cuenta : "");
      }
      return porOcurrencia.get(k);
    };
    return {
      ok: true,
      estado,
      propuestas: Object.fromEntries(propuestas),
      dudas,
      datos: {
        vencimientos: lista(vencimientos).map((v) => ({
          ...v,
          divisa: contrastar(v.tipo, v.id, v.mes, "divisa", v.divisa, divisa),
          cuenta: contrastar(v.tipo, v.id, v.mes, "cuenta", v.cuenta, confirmacion(estado, v.tipo, v.id, v.mes)?.cuenta || ""),
        })),
        ocurrencias: lista(eventos).map((e) => ({
          ...e,
          currency: contrastar("partida", e.serie, e.mes, "divisa", e.currency, divisa),
          accountId: contrastar("partida", e.serie, e.mes, "cuenta", e.accountId, cuentaDePartida(e.serie, e.mes)),
        })),
        vinculos: estado.vinculos,
      },
    };
  }

  /**
   * Vincula un vencimiento con un movimiento. Solo si queda acreditado del todo («incluido»): si el vencimiento o el movimiento ya tienen vínculo, falta
   * un dato o algo no cuadra, no cambia nada y dice por qué (con las `dudas` de esas dos partes). No sustituye un vínculo: antes hay que quitarlo.
   * @param {any} entrada lo mismo que `preparar`
   * @param {{ origen?: any, destino?: any }|null} [enlace]
   */
  function vincular(entrada, enlace) {
    const { origen, destino } = enlace || {};
    const listo = preparar(entrada);
    if (!listo.ok) return listo;
    const [o, d] = [origenDe(origen), destinoDe(destino)];
    if (!claveOrigen(o) || !claveDestino(d)) return { ok: false, motivo: "datos-no-validos" };
    const hechos = lista(listo.estado.vinculos);
    if (hechos.some((x) => claveOrigen(origenDe(x.origen)) === claveOrigen(o))) return { ok: false, motivo: "vencimiento-ya-vinculado" };
    if (hechos.some((x) => claveDestino(destinoDe(x.destino)) === claveDestino(d))) return { ok: false, motivo: "movimiento-ya-vinculado" };
    const estado = { ...listo.estado, vinculos: [...listo.estado.vinculos, { origen: o, destino: d }] };
    const resultado = clasificar({ ...listo.datos, vinculos: estado.vinculos }).resultados.find((r) => claveOrigen(r) === claveOrigen(o));
    if (!resultado) return { ok: false, motivo: "vencimiento-no-encontrado" };
    if (resultado.estado !== "incluido") {
      const dudas = listo.dudas.filter((x) => (x.tipo === o.tipo && x.id === o.id && x.mes === o.mes) || (x.tipo === "partida" && x.id === d.serie && x.mes === d.mes));
      return { ok: false, motivo: resultado.motivo, resultado, dudas };
    }
    return { ok: true, estado, resultado };
  }

  /**
   * Quita el vínculo de un vencimiento, con sus repetidos, y devuelve lo quitado. Para DESHACER hay que reponer el estado anterior entero, que conserva quien
   * llama: volver a vincular exige que siga acreditado y puede no salir.
   */
  function desvincular(guardado, origen) {
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    const k = claveOrigen(origenDe(origen));
    const quitados = k ? leido.estado.vinculos.filter((x) => claveOrigen(origenDe(x?.origen)) === k) : [];
    if (!quitados.length) return { ok: false, motivo: "sin-vinculo" };
    return { ok: true, estado: { ...leido.estado, vinculos: leido.estado.vinculos.filter((x) => !quitados.includes(x)) }, quitados };
  }

  /** Quita los vínculos a los que les falta un extremo válido: no acreditan nada, pero ocupan el movimiento y no se pueden quitar por su vencimiento. */
  function retirarInvalidos(guardado) {
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    const vale = (x) => Boolean(claveOrigen(origenDe(x?.origen)) && claveDestino(destinoDe(x?.destino)));
    return { ok: true, estado: { ...leido.estado, vinculos: leido.estado.vinculos.filter(vale) }, quitados: leido.estado.vinculos.filter((x) => !vale(x)) };
  }

  return Object.freeze({ SCHEMA_ID, VERSION, ESTADOS, clasificar, leerEstado, confirmacion, confirmarCuenta, proponerCuentas, vencimientosDeSeguros, preparar, vincular, desvincular, retirarInvalidos });
});
