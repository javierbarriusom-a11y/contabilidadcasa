/**
 * views/control-meses-partidas.js · «Comparar meses › Por partidas» en Control financiero (20/12/2026; docs/CONTROL_MESES_PARTIDAS.md). Contrato propuesto
 * por Claude en #854 y aprobado por Codex: segundo modo de «Comparar meses», con las mismas columnas (ventana de 3, 6 o 12 meses, años y retorno desde Plan)
 * y, en filas, los grupos del seguimiento mensual (Ingresos › sección y Gastos › sección) plegados con su subtotal; al desplegar, sus partidas.
 *
 * Sin cálculo nuevo: cada mes sale de `planMesCollect` (las mismas filas, secciones y `key` que el seguimiento mensual) con el previsto del plan GUARDADO
 * (`plannedValueForVisualRow`, el de `previsionControlPlanGuardado`; los borradores no cuentan) y el real solo de las partidas con dato real (`hasActual`,
 * `usado`, como `previsionControlReal`). Por eso los subtotales suman, al céntimo, los ingresos y gastos de «Totales».
 *
 * Reglas:
 *   · identidad de la partida: su `key` de `planMesCollect` (tipo y serie), nunca el nombre. Una renombrada es una sola fila, con el nombre del mes más
 *     reciente de la ventana en que está (y «antes: …»); dos homónimas son dos filas (rotuladas «homónima · 1 de 2»);
 *   · cambio de grupo: la partida sale UNA vez, en el grupo del mes más reciente de la ventana en que está. Su histórico no se mueve: en los meses en
 *     que estaba en otro grupo, la celda enseña su cifra con «en el subtotal de «…»», y esa cifra cuenta en el subtotal del grupo de ESE mes (el del plan
 *     guardado de ese mes), no en el actual. Trazable desde ese subtotal (revisión de Codex en #894): su celda dice «incluye 1 partida que ahora está en
 *     …» (cuántas y dónde, sin importes) aunque el grupo esté plegado o ya no tenga partidas propias, y al desplegarlo una fila-referencia sin importe
 *     («ahora en …») lleva con «Ir a la partida en …» a su fila, desplegando el grupo de destino;
 *   · ausencia ≠ cero: una partida que no está en el plan de un mes sale «—» con «no está en el plan»; un 0 guardado sale «0 €»; un mes que no está en el
 *     plan, «—» con «sin datos»;
 *   · real: solo partidas con dato real; el subtotal dice su cobertura («1 de 2 partidas», «parcial») y sin ninguna, «—»;
 *   · signo: el de «Totales» (el gasto con «-» una sola vez; 0 sin signo);
 *   · sin media, acumulado, original ni desviación por partida; sin recortar filas: todas las partidas están en la tabla (las de un grupo plegado, ocultas).
 *
 * Solo lee: no escribe en el almacenamiento. La parte de datos (`modelo`, `vistaValida`, `vistaDeHash`) y `tabla` se prueban en Node con las funciones
 * reales de Plan · Mes y Control (tests/control-meses-partidas.test.cjs).
 */
(function attachControlMesesPartidas(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.FinanceControlMesesPartidas = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createControlMesesPartidas(root) {
  "use strict";

  const VISTAS = Object.freeze(["totales", "partidas"]);
  const g = (nombre) => root[nombre];
  const TIPOS = [["income", "Ingresos"], ["expense", "Gastos"]];

  /** «partidas» o «totales» (cualquier otra cosa, «totales»). */
  function vistaValida(valor) {
    return String(valor ?? "").trim() === "partidas" ? "partidas" : "totales";
  }

  /** La vista escrita en la URL de Control (o de Plan viniendo de Control): «partidas»/«totales», o null si la URL no lleva `vista`. */
  function vistaDeHash(hash, vista) {
    const texto = String(hash || "");
    if (!texto.startsWith(`#${vista}?`)) return null;
    const params = new URLSearchParams(texto.slice(texto.indexOf("?") + 1));
    if (vista === "plan" && params.get("desde") !== "control-cuentas") return null;
    return params.has("vista") ? vistaValida(params.get("vista")) : null;
  }

  const r2 = (n) => g("round2")(n);
  const normal = (texto) => String(texto || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  const tituloGrupo = (kind, seccion) => `${kind === "income" ? "Ingresos" : "Gastos"} › ${seccion}`;

  /**
   * Los datos de la ventana: columnas (con el real del mes, para la cabecera), grupos con su subtotal por mes y partidas con su celda por mes. Solo lee.
   * `claves`: las claves de las columnas, de la más antigua a la elegida (las de `FinanceControlMeses.meses`).
   */
  function modelo(clave, claves) {
    const todos = g("cuadroMandosAllMonths")();
    const planeado = g("plannedValueForVisualRow");
    const grupos = new Map(); // id → { id, kind, seccion, titulo, porMes: { mes: { vigente, real, conDato, total } }, pos: { mes: orden } }
    const partidas = new Map(); // key → { key, kind, porMes: { mes: { grupo, titulo, label, vigente, real, conReal } }, pos: { mes: orden } }
    let borradores = 0;
    const columnas = claves.map((key) => {
      const mes = todos.find((m) => m.key === key);
      if (!mes) return { key, existe: false, elegido: key === clave };
      const datos = g("planMesCollect")(mes);
      const real = g("previsionControlReal")(mes, datos);
      [...datos.income, ...datos.expense].forEach((f, orden) => {
        if (f.plannedDraft) borradores += 1;
        const id = `${f.kind}|${f.sectionName}`;
        if (!grupos.has(id)) grupos.set(id, { id, kind: f.kind, seccion: f.sectionName, titulo: tituloGrupo(f.kind, f.sectionName), porMes: {}, pos: {} });
        const grupo = grupos.get(id);
        if (grupo.pos[key] === undefined) grupo.pos[key] = orden;
        const vigente = Number(planeado(f.row, mes) || 0); // el plan guardado: nunca el borrador
        const sub = grupo.porMes[key] || (grupo.porMes[key] = { vigente: 0, real: 0, conDato: 0, total: 0 });
        sub.vigente += vigente;
        sub.total += 1;
        if (f.hasActual) { sub.real += Number(f.usado || 0); sub.conDato += 1; }
        if (!partidas.has(f.key)) partidas.set(f.key, { key: f.key, kind: f.kind, porMes: {}, pos: {} });
        const p = partidas.get(f.key);
        if (p.pos[key] === undefined) p.pos[key] = orden;
        // Una misma `key` dos veces en un mes (no debería pasar): una sola celda con su suma, en el grupo donde aparece primero (cada importe cuenta
        // en el subtotal de su propio grupo, como en el plan guardado).
        const celda = p.porMes[key] || (p.porMes[key] = { grupo: id, titulo: grupo.titulo, label: f.label, vigente: 0, real: 0, conReal: false });
        celda.vigente += vigente;
        if (f.hasActual) { celda.real += Number(f.usado || 0); celda.conReal = true; }
      });
      return { key, existe: true, elegido: key === clave, real };
    });
    const recientes = claves.slice().reverse(); // de la elegida a la más antigua
    // Orden estable: el del mes más reciente en que está (el del seguimiento mensual para el mes elegido) y, a igualdad, su posición en ese mes.
    const rango = (obj) => {
      const i = recientes.findIndex((k) => obj.porMes[k]);
      return [i, obj.pos[recientes[i]]];
    };
    const compara = (a, b) => {
      const [ia, pa] = rango(a);
      const [ib, pb] = rango(b);
      return ia - ib || pa - pb;
    };
    // El grupo y el nombre de cada partida: los del mes más reciente de la ventana en que está.
    for (const p of partidas.values()) {
      const ultimo = p.porMes[recientes.find((k) => p.porMes[k])];
      p.grupo = ultimo.grupo;
      p.label = ultimo.label;
      const presentes = recientes.filter((k) => p.porMes[k]).map((k) => p.porMes[k]);
      p.antes = [...new Set(presentes.map((c) => c.label))].filter((l) => l !== p.label);
      p.otrosGrupos = [...new Set(presentes.filter((c) => c.grupo !== p.grupo).map((c) => c.titulo))];
      for (const c of presentes) { c.vigente = r2(c.vigente); c.real = c.conReal ? r2(c.real) : null; }
    }
    for (const grupo of grupos.values()) {
      for (const s of Object.values(grupo.porMes)) { s.vigente = r2(s.vigente); s.real = s.conDato ? r2(s.real) : null; }
    }
    // Ingresos y después Gastos.
    const listaGrupos = [...grupos.values()].sort((a, b) => (a.kind === b.kind ? compara(a, b) : a.kind === "income" ? -1 : 1));
    const listaPartidas = [...partidas.values()];
    for (const grupo of listaGrupos) {
      grupo.partidas = listaPartidas.filter((p) => p.grupo === grupo.id).sort(compara);
      // Homónimas: mismo nombre (sin tildes ni mayúsculas) y distinta `key` en el mismo grupo.
      const porNombre = new Map();
      grupo.partidas.forEach((p) => porNombre.set(normal(p.label), [...(porNombre.get(normal(p.label)) || []), p]));
      for (const lista of porNombre.values()) if (lista.length > 1) lista.forEach((p, i) => { p.homonima = { n: i + 1, de: lista.length }; });
    }
    // Trazabilidad del cambio de grupo (revisión de Codex en #894): en cada grupo, las partidas que ahora están en otro y cuya cifra de algún mes de la
    // ventana sigue en ESTE subtotal; y, por mes, cuáles. El subtotal lo dice aunque el grupo esté plegado o ya no tenga partidas propias.
    for (const p of listaPartidas) p.grupoTitulo = grupos.get(p.grupo).titulo;
    for (const grupo of listaGrupos) {
      grupo.trasladadas = listaPartidas.filter((p) => p.grupo !== grupo.id && Object.values(p.porMes).some((c) => c.grupo === grupo.id)).sort(compara);
      grupo.fueraPorMes = {};
      for (const k of claves) {
        const fuera = grupo.trasladadas.filter((p) => p.porMes[k]?.grupo === grupo.id);
        if (fuera.length) grupo.fueraPorMes[k] = fuera;
      }
    }
    // Totales por tipo y mes: la suma de los subtotales (paridad con los ingresos y gastos de «Totales»).
    const totales = TIPOS.map(([kind, nombre]) => {
      const porMes = {};
      columnas.filter((c) => c.existe).forEach((c) => {
        const subs = listaGrupos.filter((gr) => gr.kind === kind && gr.porMes[c.key]).map((gr) => gr.porMes[c.key]);
        const conDato = subs.reduce((a, s) => a + s.conDato, 0);
        porMes[c.key] = { vigente: r2(subs.reduce((a, s) => a + s.vigente, 0)), real: conDato ? r2(subs.reduce((a, s) => a + (s.real || 0), 0)) : null,
          conDato, total: subs.reduce((a, s) => a + s.total, 0) };
      });
      return { kind, nombre, porMes };
    });
    return { columnas, grupos: listaGrupos, totales, borradores, partidas: listaPartidas.length };
  }

  const esc = (texto) => g("escapeHtml")(String(texto ?? ""));
  const nombre = (key) => g("planV2MonthName")(key);
  const cifra = (n) => g("previsionControlCifra")(n);
  const conSigno = (kind, n) => (Number.isFinite(n) ? (kind === "expense" ? -n || 0 : n) : null);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

  /** Una celda: la previsión vigente y, debajo, el real, cada cifra en su propio nodo (el ojo de cifras ocultas la tapa). */
  function celda({ atributo, vigente, real, notaReal = "", nota = "", estado = "" }) {
    return `<td data-control-partidas-valor="${esc(atributo)}"${estado ? ` data-estado="${estado}"` : ""}>`
      + `<span class="control-partidas-linea" data-vigente><span class="control-partidas-et">Vigente</span> <span>${vigente}</span></span>`
      + `<span class="control-partidas-linea" data-real><span class="control-partidas-et">Real</span> <span>${real}</span></span>`
      + `${notaReal ? `<small data-cobertura>${esc(notaReal)}</small>` : ""}${nota ? `<small>${esc(nota)}</small>` : ""}</td>`;
  }

  const vacia = (atributo, texto, estado) => `<td data-control-partidas-valor="${esc(atributo)}" data-estado="${estado}"><span aria-hidden="true">—</span><small>${esc(texto)}</small></td>`;

  /** «incluye 1 partida que ahora está en Gastos › B» (por destino; sin importes: la cifra está en la fila de la partida). */
  function notaTrasladadas(lista) {
    const porDestino = new Map();
    lista.forEach((p) => porDestino.set(p.grupoTitulo, (porDestino.get(p.grupoTitulo) || 0) + 1));
    return [...porDestino].map(([destino, n]) => `incluye ${plural(n, "partida", "partidas")} que ahora ${n === 1 ? "está" : "están"} en ${destino}`).join("; ");
  }

  function celdaSuma(kind, s, atributo, trasladadas = null) {
    const cobertura = s.conDato === 0 ? `sin dato real · 0 de ${s.total}`
      : s.conDato < s.total ? `registrado parcial · ${s.conDato} de ${plural(s.total, "partida", "partidas")}` : `${s.conDato} de ${plural(s.total, "partida", "partidas")} con dato real`;
    const html = celda({ atributo, vigente: cifra(conSigno(kind, s.vigente)), real: s.real === null ? "—" : cifra(conSigno(kind, s.real)), notaReal: cobertura,
      estado: s.conDato === 0 ? "sin-real" : s.conDato < s.total ? "parcial" : "completo" });
    return trasladadas ? html.replace(/<\/td>$/, `<small data-control-partidas-trasladadas="${trasladadas.length}">${esc(notaTrasladadas(trasladadas))}</small></td>`) : html;
  }

  /**
   * La tabla del modo «Por partidas» (sin las herramientas, que pinta «Comparar meses»). `cabecera(col)` es la de «Totales» (la misma columna, el mismo
   * botón de mes); `abiertos`, los grupos desplegados (por defecto, ninguno).
   */
  function tabla(clave, claves, { cabecera, abiertos = new Set(), rango = "" } = {}) {
    const m = modelo(clave, claves);
    const cols = m.columnas;
    const idGrupo = (i) => `controlPartidasG${i}`;
    // Cada fila de partida tiene un id (destino de «Ir a …» desde la fila-referencia de su grupo antiguo).
    const idPartida = new Map(m.grupos.flatMap((gr) => gr.partidas).map((p, n) => [p.key, `controlPartidasP${n}`]));
    const cuerpos = m.grupos.map((grupo, i) => {
      const abierto = abiertos.has(grupo.id);
      const subtotal = cols.map((c) => (!c.existe ? vacia(`${grupo.id}#${c.key}`, "sin datos", "sin-datos")
        : grupo.porMes[c.key] ? celdaSuma(grupo.kind, grupo.porMes[c.key], `${grupo.id}#${c.key}`, grupo.fueraPorMes[c.key] || null)
          : vacia(`${grupo.id}#${c.key}`, "no está en el plan", "ausente"))).join("");
      const filas = grupo.partidas.map((p) => {
        const notas = [];
        if (p.homonima) notas.push(`homónima · ${p.homonima.n} de ${p.homonima.de}`);
        if (p.antes.length) notas.push(`antes: ${p.antes.join(", ")}`);
        if (p.otrosGrupos.length) notas.push(`antes en ${p.otrosGrupos.join(", ")}`);
        const celdas = cols.map((c) => {
          const at = `${p.key}#${c.key}`;
          if (!c.existe) return vacia(at, "sin datos", "sin-datos");
          const x = p.porMes[c.key];
          if (!x) return vacia(at, "no está en el plan", "ausente");
          const otro = x.grupo !== p.grupo ? `en el subtotal de ${x.titulo}` : "";
          return celda({ atributo: at, vigente: cifra(conSigno(p.kind, x.vigente)), real: x.real === null ? "—" : cifra(conSigno(p.kind, x.real)),
            notaReal: x.real === null ? "sin dato real" : "", nota: otro, estado: otro ? "otro-grupo" : x.real === null ? "sin-real" : "completo" });
        }).join("");
        return `<tr data-control-partidas-fila="${esc(p.key)}"${abierto ? "" : " hidden"}><th scope="row" id="${idPartida.get(p.key)}" tabindex="-1">${esc(p.label)}${notas.map((n) => `<small>${esc(n)}</small>`).join("")}</th>${celdas}</tr>`;
      }).join("");
      // Fila-referencia (sin importe: la cifra está en la fila de destino y no se duplica) por cada partida que ahora está en otro grupo.
      const referencias = grupo.trasladadas.map((p) => {
        const mesesAqui = cols.filter((c) => c.existe && p.porMes[c.key]?.grupo === grupo.id).map((c) => nombre(c.key));
        return `<tr data-control-partidas-referencia="${esc(p.key)}"${abierto ? "" : " hidden"}><th scope="row">${esc(p.label)}<small>ahora en ${esc(p.grupoTitulo)}</small></th>`
          + `<td colspan="${cols.length}" class="control-partidas-ref"><span>Su cifra de ${esc(mesesAqui.join(", "))} cuenta en este subtotal; se ve en su fila de ${esc(p.grupoTitulo)}.</span>`
          + `<button type="button" class="e19-btn e19-btn-secondary" data-control-partidas-ir="${esc(p.key)}" data-destino="${esc(p.grupo)}" aria-controls="${idPartida.get(p.key)}">Ir a la partida en ${esc(p.grupoTitulo)}</button></td></tr>`;
      }).join("");
      const propias = grupo.partidas.length ? plural(grupo.partidas.length, "partida", "partidas") : "sin partidas propias en la ventana";
      const fuera = grupo.trasladadas.length ? ` · ${grupo.trasladadas.length} ahora en otro grupo` : "";
      const boton = `<button type="button" class="control-partidas-plegar" data-control-partidas-grupo-boton="${esc(grupo.id)}" aria-expanded="${abierto}" aria-controls="${idGrupo(i)}">`
        + `<span>${esc(grupo.titulo)}</span><small>${propias}${fuera}</small></button>`;
      return `<tbody id="${idGrupo(i)}" data-control-partidas-grupo="${esc(grupo.id)}"><tr data-control-partidas-subtotal><th scope="row">${boton}</th>${subtotal}</tr>${filas}${referencias}</tbody>`;
    }).join("");
    const totales = `<tbody data-control-partidas-totales>${m.totales.map((t) => `<tr data-control-partidas-total="${t.kind}"><th scope="row">${t.nombre} · total</th>${cols
      .map((c) => (!c.existe ? vacia(`${t.kind}#${c.key}`, "sin datos", "sin-datos") : celdaSuma(t.kind, t.porMes[c.key], `${t.kind}#${c.key}`))).join("")}</tr>`).join("")}</tbody>`;
    const vacio = m.grupos.length ? "" : `<p class="e19-kpi-note" data-control-partidas-vacio>Ningún mes de la ventana tiene partidas en el plan.</p>`;
    const borradores = m.borradores ? ` Hay ${plural(m.borradores, "cambio sin guardar", "cambios sin guardar")} en estos meses: no cuentan aquí (el seguimiento mensual los rotula).` : "";
    const todosAbiertos = m.grupos.every((gr) => abiertos.has(gr.id));
    const todos = m.grupos.length ? `<p class="control-partidas-todos"><button type="button" class="e19-btn e19-btn-secondary" data-control-partidas-todos aria-expanded="${todosAbiertos}" aria-controls="controlMesesTabla">${todosAbiertos ? "Plegar" : "Desplegar"} todos los grupos</button></p>` : "";
    return `${todos}<div class="control-meses-scroll" role="region" aria-labelledby="controlMesesCaption" tabindex="0">
        <table class="control-meses-tabla control-partidas-tabla" id="controlMesesTabla" data-control-partidas>
          <caption id="controlMesesCaption">Por partidas: previsión vigente y real de ${esc(rango)}, ${plural(m.grupos.length, "grupo", "grupos")} y ${plural(m.partidas, "partida", "partidas")}</caption>
          <thead><tr><th scope="col">Grupo y partida</th>${cols.map(cabecera).join("")}</tr></thead>
          ${cuerpos}${totales}
        </table>
      </div>${vacio}
      <p class="e19-kpi-note" data-control-partidas-leyenda>En cada celda, la previsión vigente (plan guardado, sin borradores) y el real (solo partidas con dato real; el subtotal dice cuántas: «parcial» si faltan). «—» con «no está en el plan» es que la partida no existe ese mes, no un cero. Una partida es la misma fila aunque cambie de nombre; si cambió de grupo, sale en el actual y la cifra de los meses en que estaba en otro cuenta en el subtotal de aquel, que lo dice («incluye … que ahora está en …») y, desplegado, lleva a ella. Sin original, desviación, media ni acumulado por partida.${borradores}</p>`;
  }

  return Object.freeze({ VISTAS, vistaValida, vistaDeHash, modelo, tabla });
});
