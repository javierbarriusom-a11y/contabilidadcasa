// Nube FALSA en memoria del proceso de prueba (sin red), COMPARTIDA por todas las pestañas y perfiles que se conecten a ella. La de
// nube-dos-versiones.spec.cjs vive dentro de una página: no sirve para dos pestañas abiertas a la vez. Datos FICTICIOS.
const crearNube = () => ({ tablas: {}, escrituras: 0 });

const fila = (id, extra = {}) => ({ id, custom: true, kind: "expense", sectionName: "Gastos fijos", label: `Prueba ${id}`, monthKey: "2027-02", plannedValue: 40, ...extra });

const listo = (page) => page.waitForFunction(() => typeof canonicalDailyEngineRuns !== "undefined" && canonicalDailyEngineRuns.active?.rows?.length, null, { timeout: 45000 });

/** Conecta la nube a un contexto, una vez, antes de abrir sesión en ninguna de sus pestañas. */
async function compartir(context, nube) {
  await context.exposeFunction("__nubeLeer", () => nube);
  await context.exposeFunction("__nubeGuardar", (nueva) => { Object.assign(nube, nueva); });
}

/** Inicia una sesión ficticia en la pestaña y espera a la carga. `sinRed`: como si no hubiera conexión (`__red = true` la devuelve). `esperar: false`: no aguarda a que acabe. */
async function iniciarSesion(page, { sinRed = false, esperar = true, usuario = "u-ficticio" } = {}) {
  await page.evaluate(async ({ sinRed, esperar, usuario }) => {
    window.__red = !sinRed;
    const copia = (v) => JSON.parse(JSON.stringify(v));
    const consulta = (nombre) => {
      const filtros = [];
      let accion = { tipo: "leer" }, unica = false, orden = null, tramo = null;
      const operar = (nube) => {
        const quien = window.__sesion?.user.id || usuario;
        const filas = (nube.tablas[quien === "u-ficticio" ? nombre : `${quien}/${nombre}`] ||= []); // cada cuenta tiene su nube
        const cumple = (f) => filtros.every((x) => x(f));
        if (accion.tipo !== "leer") nube.escrituras += 1;
        if (accion.tipo === "insertar") {
          const nuevas = [].concat(accion.filas);
          if (nombre === "finance_source_heads" && filas.length) return { data: null, error: { code: "23505", message: "duplicada" } };
          filas.push(...copia(nuevas).map((f) => ({ created_at: new Date().toISOString(), ...f })));
          return { data: copia(nuevas), error: null };
        }
        if (accion.tipo === "fusionar") {
          for (const f of copia([].concat(accion.filas))) {
            const i = filas.findIndex((g) => f.entity_id !== undefined && g.entity_id === f.entity_id);
            if (i >= 0) filas[i] = { ...filas[i], ...f }; else filas.push(f);
          }
          return { data: null, error: null };
        }
        if (accion.tipo === "cambiar") {
          const tocadas = filas.filter(cumple);
          tocadas.forEach((f) => Object.assign(f, copia(accion.cambio)));
          return { data: unica ? copia(tocadas[0] ?? null) : copia(tocadas), error: null };
        }
        let r = filas.filter(cumple);
        if (orden) r = [...r].sort((a, b) => String(a[orden.k]).localeCompare(String(b[orden.k])) * (orden.asc ? 1 : -1));
        if (tramo) r = r.slice(tramo[0], tramo[1] + 1);
        return { data: copia(unica ? r[0] ?? null : r), error: null };
      };
      // `__demora`: una promesa que retiene las respuestas de esta pestaña hasta que la prueba la suelta; `__retenidas` dice de qué tablas se ha leído ya.
      const ejecutar = async () => {
        if (!window.__red) return { data: null, error: { message: "Failed to fetch" } };
        const respuesta = await (window.__turnos || navigator.locks).request("nube-ficticia", async () => {
          const nube = await window.__nubeLeer();
          const r = operar(nube);
          if (accion.tipo !== "leer") await window.__nubeGuardar(nube);
          return r;
        });
        if (window.__demora) { (window.__retenidas ||= []).push(nombre); await window.__demora; }
        return respuesta;
      };
      const q = {
        select: () => q, eq: (k, v) => { filtros.push((f) => f[k] === v); return q; }, neq: (k, v) => { filtros.push((f) => f[k] !== v); return q; },
        order: (k, o) => { orden = { k, asc: o?.ascending !== false }; return q; }, limit: (n) => { tramo = [0, n - 1]; return q; }, range: (a, b) => { tramo = [a, b]; return q; },
        maybeSingle: () => { unica = true; return q; }, single: () => { unica = true; return q; },
        insert: (f) => { accion = { tipo: "insertar", filas: f }; return q; }, upsert: (f) => { accion = { tipo: "fusionar", filas: f }; return q; },
        update: (c) => { accion = { tipo: "cambiar", cambio: c }; return q; },
        then: (ok, mal) => ejecutar().then(ok, mal),
      };
      return q;
    };
    window.__sesion = { user: { id: usuario, email: "ficticio@example.com" } };
    supabaseClient = {
      from: consulta, rpc: async () => ({ data: null, error: { message: "sin rpc en la prueba" } }),
      auth: { getSession: async () => ({ data: { session: window.__sesion } }), onAuthStateChange: (f) => { window.__cambiaSesion = f; return { data: {} }; } },
    };
    window.__cargando = setupSupabaseSync();
    if (esperar) await window.__cargando;
  }, { sinRed, esperar, usuario });
}

const anadir = (page, f) => page.evaluate((x) => { customPlanningRows.push(x); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, f);
const quitar = (page, id) => page.evaluate((x) => { customPlanningRows = customPlanningRows.filter((r) => r.id !== x); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, id);
const enviar = (page) => page.evaluate(async () => { flushQueuedRemoteSave(); await ensureRemoteSaveQueue().flush(); });
const ids = (page) => page.evaluate(() => customPlanningRows.map((r) => r.id).sort());
const pendiente = (page) => page.evaluate(() => ensureDurableOutbox().get(durableOutboxId()));
const vigente = (nube) => {
  const id = nube.tablas.finance_source_heads?.[0]?.snapshot_id;
  return (nube.tablas.finance_state_snapshots?.find((s) => s.id === id)?.state?.customPlanningRows || []).map((r) => r.id).sort();
};

module.exports = { crearNube, compartir, iniciarSesion, listo, fila, anadir, quitar, enviar, ids, pendiente, vigente };
