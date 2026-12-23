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
      const base = { tipo: v.tipo, id: v.id, mes: v.mes, nombre: v.nombre, movimiento: null, candidatos: [], faltan: [], contradice: [] };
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
      const base = { tipo: v.tipo, id: v.id, mes: v.mes, nombre: v.nombre, movimiento: null, candidatos: [], faltan: [], contradice: [] };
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
  //   { version: 1, vinculos: [{ origen: {tipo,id,mes}, destino: {serie,mes} }], cuentas: [{ tipo, id, cuenta }] }   tipo «partida» → id = serie

  const VERSION = 1;
  const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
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

  const mismaCuenta = (x, tipo, id) => objeto(x) && x.tipo === tipo && x.id === id;

  /** La cuenta que confirmó el hogar; dos confirmaciones para lo mismo es un dato corrupto y vale como ninguna. */
  function cuentaConfirmada(estado, tipo, id) {
    const suyas = estado.cuentas.filter((x) => mismaCuenta(x, tipo, id));
    return suyas.length === 1 ? cuentaDe(suyas[0].cuenta) : "";
  }

  /**
   * Confirma (o, con cuenta vacía, retira) la cuenta de una partida o de un vencimiento.
   * @param {any} guardado
   * @param {{ tipo?: string, id?: string, cuenta?: string }} [datos]
   */
  function confirmarCuenta(guardado, { tipo, id, cuenta } = {}) {
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    if (!exacto(tipo) || !exacto(id) || (cuenta !== "" && !cuentaDe(cuenta))) return { ok: false, motivo: "datos-no-validos" };
    const resto = leido.estado.cuentas.filter((x) => !mismaCuenta(x, tipo, id));
    return { ok: true, estado: { ...leido.estado, cuentas: cuenta === "" ? resto : [...resto, { tipo, id, cuenta }] } };
  }

  /**
   * De qué cuenta salió el último cargo de cada partida, para PROPONERLA: no confirma nada. Solo cuentan los movimientos con la cuenta elegida al
   * importar: el libro pone «caixabank» a los demás y eso no es una prueba. Dos cuentas en la última fecha: no se propone ninguna.
   * @param {Array<{ serie?: string, fecha?: string, cuenta?: string }>} movimientos
   */
  function proponerCuentas(movimientos) {
    const porSerie = new Map();
    lista(movimientos).forEach((m) => {
      if (!exacto(m.serie) || !FECHA.test(exacto(m.fecha))) return;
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
   * @param {any[]} polizas
   * @param {{ desde?: string, hasta?: string }} [ventana]
   */
  function vencimientosDeSeguros(polizas, { desde, hasta } = {}) {
    if (!mesDe(desde) || !mesDe(hasta)) return [];
    return lista(polizas).filter((p) => FECHA.test(exacto(p.renewalDate))).flatMap((p) => {
      const [anio, mes] = [Number(p.renewalDate.slice(0, 4)), p.renewalDate.slice(5, 7)];
      const anios = Array.from({ length: Math.max(0, Number(hasta.slice(0, 4)) - anio + 1) }, (_, i) => anio + i);
      return anios.map((a) => ({ a, clave: `${a}-${mes}` })).filter((x) => x.clave >= desde && x.clave <= hasta).map((x) => ({
        tipo: "seguro", id: exacto(p.id), mes: x.clave, nombre: nombreDe(p.name), sentido: "outflow", importe: p.premium > 0 ? p.premium : null, estimado: x.a > anio,
      }));
    });
  }

  /**
   * Pone a cada lado la divisa que dice quien llama y la cuenta CONFIRMADA. La cuenta genérica del motor («checking») no pasa. Si el último cargo real de
   * la partida salió de una cuenta distinta de la confirmada, la confirmación ha quedado vieja: se retira de la comparación y se dice en `enDuda`.
   * @param {{ guardado?: any, vencimientos?: any[], eventos?: any[], movimientos?: any[], divisa?: string }} [entrada]
   */
  function preparar({ guardado, vencimientos = [], eventos = [], movimientos = [], divisa = "" } = {}) {
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    const { estado } = leido;
    const propuestas = proponerCuentas(movimientos);
    const enDuda = estado.cuentas.filter((x) => objeto(x) && x.tipo === "partida" && propuestas[x.id]?.fecha && propuestas[x.id].cuenta !== x.cuenta).map((x) => x.id);
    return {
      ok: true, estado, propuestas, enDuda: [...new Set(enDuda)],
      datos: {
        vencimientos: lista(vencimientos).map((v) => ({ ...v, divisa, cuenta: cuentaConfirmada(estado, v.tipo, v.id) })),
        ocurrencias: lista(eventos).map((e) => ({ ...e, currency: divisa, accountId: enDuda.includes(e.serie) ? "" : cuentaConfirmada(estado, "partida", e.serie) })),
        vinculos: estado.vinculos,
      },
    };
  }

  /**
   * Vincula un vencimiento con un movimiento. Solo si queda acreditado del todo («incluido»): si el vencimiento o el movimiento ya tienen vínculo, falta
   * un dato o algo no cuadra, no cambia nada y dice por qué. No sustituye un vínculo: antes hay que quitarlo.
   * @param {any} entrada lo mismo que `preparar`
   * @param {{ origen?: any, destino?: any }} [enlace]
   */
  function vincular(entrada, { origen, destino } = {}) {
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
    if (resultado.estado !== "incluido") return { ok: false, motivo: resultado.motivo, resultado };
    return { ok: true, estado, resultado };
  }

  /** Quita el vínculo de un vencimiento y devuelve lo quitado, para poder deshacer. Quita también los repetidos: es la salida de un dato corrupto. */
  function desvincular(guardado, origen) {
    const leido = leerEstado(guardado);
    if (!leido.ok) return leido;
    const k = claveOrigen(origenDe(origen));
    const quitados = k ? leido.estado.vinculos.filter((x) => claveOrigen(origenDe(x?.origen)) === k) : [];
    if (!quitados.length) return { ok: false, motivo: "sin-vinculo" };
    return { ok: true, estado: { ...leido.estado, vinculos: leido.estado.vinculos.filter((x) => !quitados.includes(x)) }, quitados };
  }

  return Object.freeze({ SCHEMA_ID, VERSION, ESTADOS, clasificar, leerEstado, confirmarCuenta, proponerCuentas, vencimientosDeSeguros, preparar, vincular, desvincular });
});
