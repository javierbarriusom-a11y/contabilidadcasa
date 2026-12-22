(function attachCanonicalVencimientos(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceCanonicalVencimientos = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createCanonicalVencimientos() {
  "use strict";

  // PV-8 (22/12/2026, docs/PV8_DIAGNOSTICO_VENCIMIENTOS.md; arquitectura de Codex en #854 y #910): ¿está este vencimiento (un seguro, un objetivo con
  // fecha…) ya incluido en la previsión de caja? Clasifica y nada más: no escribe, no suma, no descuenta y no propone vínculos. Sin DOM, sin red, sin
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

  return Object.freeze({ SCHEMA_ID, ESTADOS, clasificar });
});
