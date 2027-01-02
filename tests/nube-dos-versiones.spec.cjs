const { test, expect } = require("./helpers/navegador-resiliente.cjs");

// 23/12/2026 · con «Hay dos versiones que necesitan tu decisión» sin resolver, un guardado automático pisaba en la nube lo del otro equipo.
// Nube FALSA en memoria (sin red) y datos FICTICIOS. Cada «equipo» es una carga de la app contra esa misma nube.
const vacia = () => ({ tablas: {}, escrituras: 0 });
const fila = (id) => ({ id, custom: true, kind: "expense", sectionName: "Gastos fijos", label: `Prueba ${id}`, monthKey: "2027-02", plannedValue: 40 });

/** Abre la app con sesión ficticia contra `nube`. `falla`: una tabla que no se puede leer. `fallaVigente`: solo su copia vigente. `guardarAlCargar`: un guardado mientras llega la nube. `editarAlCargar`: una partida que se añade en ese momento, un `almacen` que se escribe, o lo que la app anota al pintar (`pinta`). `sinSesion`: no se reconoce la sesión. `antesDeSesion`: una partida añadida mientras se reconoce. */
async function abrir(page, nube, { falla = "", fallaVigente = false, guardarAlCargar = false, editarAlCargar = null, sinSesion = false, antesDeSesion = null, sinRed = false, otraPestana = null } = {}) {
  await page.reload();
  await page.waitForFunction(() => typeof canonicalDailyEngineRuns !== "undefined" && canonicalDailyEngineRuns.active?.rows?.length, null, { timeout: 45000 });
  await page.evaluate(async ({ inicial, falla, fallaVigente, guardarAlCargar, editarAlCargar, sinSesion, antesDeSesion, sinRed, otraPestana }) => {
    const nube = (window.__nube = inicial);
    window.__red = !sinRed;
    const tabla = (n) => (nube.tablas[n] ||= []);
    const consulta = (nombre) => {
      const filtros = [];
      let accion = { tipo: "leer" };
      let unica = false, orden = null, tramo = null;
      const ejecutar = async () => {
        if (!window.__red || nombre === falla) return { data: null, error: { message: "Failed to fetch" } };
        if (otraPestana && nombre === "finance_state_snapshots" && unica && filtros.every((x) => x(tabla(nombre).find((f) => f.id === otraPestana.alLeer)))) { // otra pestaña deja, justo mientras se lee esa copia, un cambio que no le cupo en el dispositivo: solo está en la cola
          const bandeja = ensureDurableOutbox(), previo = await bandeja.get(durableOutboxId()), { fila } = otraPestana;
          otraPestana = null;
          await bandeja.put({ ...previo, revision: previo.revision + 1, savedAt: undefined, pestana: "otra-pestana", sinDisco: true, retoma: previo, payload: { ...previo.payload, customPlanningRows: [...previo.payload.customPlanningRows, fila] } });
        }
        const filas = tabla(nombre);
        const cumple = (f) => filtros.every((x) => x(f));
        const copia = (v) => JSON.parse(JSON.stringify(v));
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
        if (fallaVigente && nombre === "finance_state_snapshots") {
          const id = tabla("finance_source_heads")[0].snapshot_id;
          if (unica) return { data: null, error: { message: "Failed to fetch" } };
          r = r.filter((f) => f.id !== id);
        }
        if (orden) r = [...r].sort((a, b) => String(a[orden.k]).localeCompare(String(b[orden.k])) * (orden.asc ? 1 : -1));
        if (tramo) r = r.slice(tramo[0], tramo[1] + 1);
        return { data: copia(unica ? r[0] ?? null : r), error: null };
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
    window.__sesion = { user: { id: "u-ficticio", email: "ficticio@example.com" } };
    supabaseClient = {
      from: consulta, rpc: async () => ({ data: null, error: { message: "sin rpc en la prueba" } }),
      auth: { getSession: async () => {
        if (antesDeSesion) { customPlanningRows.push(antesDeSesion); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }
        return { data: { session: sinSesion ? null : window.__sesion } };
      }, onAuthStateChange: (f) => { window.__cambiaSesion = f; return { data: {} }; } },
    };
    if (editarAlCargar) {
      const store = window.FinanceCanonicalSupabaseStore;
      const leer = store.loadSettledHead;
      window.FinanceCanonicalSupabaseStore = { ...store, loadSettledHead: async (...a) => { if (editarAlCargar.pinta) { scenarioSettings.healthScoreHistory = [{ at: "2027-01-01", score: 9 }]; scenarioSettings.creadoAlPintar = {}; } else if (editarAlCargar.almacen) storageSet(storageKey(editarAlCargar.almacen), editarAlCargar.valor); else { customPlanningRows.push(editarAlCargar); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); } return leer(...a); } };
    }
    if (guardarAlCargar) {
      const store = window.FinanceCanonicalSupabaseStore;
      const leer = store.loadSettledHead;
      window.FinanceCanonicalSupabaseStore = { ...store, loadSettledHead: async (...a) => { queueRemoteSave(); flushQueuedRemoteSave(); await ensureRemoteSaveQueue().flush(); return leer(...a); } };
    }
    await setupSupabaseSync();
  }, { inicial: nube, falla, fallaVigente, guardarAlCargar, editarAlCargar, sinSesion, antesDeSesion, sinRed, otraPestana });
}
const leerNube = (page) => page.evaluate(() => window.__nube);
const anadir = (page, f) => page.evaluate((x) => { customPlanningRows.push(x); saveCustomPlanningRows(); refreshAllSectionsAfterDataChange(); }, f);
const enviar = (page) => page.evaluate(async () => { flushQueuedRemoteSave(); await ensureRemoteSaveQueue().flush(); });
const vigente = (nube) => {
  const id = nube.tablas.finance_source_heads?.[0]?.snapshot_id;
  const estado = nube.tablas.finance_state_snapshots?.find((s) => s.id === id)?.state;
  return { id, partidas: (estado?.customPlanningRows || []).map((r) => r.id).sort() };
};
const pendiente = (page) => page.evaluate(() => ensureDurableOutbox().get(durableOutboxId()));
const dialogo = (page) => page.locator("#startupRecoveryDialog");

/** Este equipo cambia algo sin poder subirlo y el otro publica después. Devuelve la nube de partida. */
async function dosVersiones(page) {
  await page.goto("/index.html#plan");
  await page.evaluate(() => localStorage.clear());
  await abrir(page, vacia());
  await anadir(page, fila("comun"));
  await enviar(page);
  const partida = await leerNube(page);
  expect(vigente(partida).partidas).toEqual(["comun"]);

  await page.evaluate(() => { window.__red = false; });
  await anadir(page, fila("solo-este"));
  await enviar(page);
  await expect.poll(async () => (await pendiente(page))?.payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "solo-este"]);
  expect((await pendiente(page)).baseHeadSnapshotId).toBe(vigente(partida).id);
  return partida;
}

async function publicarOtroEquipo(page, partida, partidaNueva = "solo-otro") {
  // El otro equipo: mismo código, otro navegador. Se guarda con las funciones de la app para que la huella sea buena.
  return page.evaluate(({ nube, id }) => {
    const store = window.FinanceCanonicalSupabaseStore;
    const cabeza = nube.tablas.finance_source_heads[0];
    const previo = nube.tablas.finance_state_snapshots.find((s) => s.id === cabeza.snapshot_id);
    const estado = JSON.parse(JSON.stringify(previo.state));
    estado.customPlanningRows.push({ id, custom: true, kind: "expense", sectionName: "Gastos fijos", label: `Prueba ${id}`, monthKey: "2027-02", plannedValue: 70 });
    const b = store.buildNormalizedBundle(estado, { userId: "u-ficticio", sourceKey: sourceStateKey() });
    nube.tablas.finance_state_snapshots.push({ created_at: new Date().toISOString(), ...b.snapshotRow });
    Object.assign(cabeza, b.sourceHead);
    nube.escrituras = 0;
    return JSON.parse(JSON.stringify(nube));
  }, { nube: partida, id: partidaNueva });
}

test("con las dos versiones sin resolver, ni un guardado automático ni «Continuar en local» ni una edición tocan la nube", async ({ page }) => {
  test.setTimeout(240000);
  const partida = await dosVersiones(page);
  const nube = await publicarOtroEquipo(page, partida);
  expect(vigente(nube).partidas).toEqual(["comun", "solo-otro"]);

  await abrir(page, nube);
  await expect(dialogo(page)).toBeVisible();
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
  const intacta = async (momento) => {
    await page.waitForTimeout(1200); // la escritura de un almacén se agrupa 900 ms antes de pedir el guardado
    await enviar(page);
    const ahora = await leerNube(page);
    expect(vigente(ahora), momento).toEqual(vigente(nube));
    expect(ahora.escrituras, momento).toBe(0);
    expect((await pendiente(page)).baseHeadSnapshotId, momento).toBe(vigente(partida).id);
  };
  // Como la foto de liquidez de los días 1 y 15: un almacén de la copia que se escribe solo.
  await page.evaluate(() => storageSet(storageKey("liquidity-backtest"), JSON.stringify({ freezes: {} })));
  await intacta("guardado automático con el diálogo abierto");
  await page.locator("#recoveryContinueLocal").click();
  await expect(dialogo(page)).toBeHidden();
  await intacta("continuar en local");
  await anadir(page, fila("despues"));
  await intacta("edición posterior");
  expect((await pendiente(page)).payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "solo-este", "despues"]);

  // Al volver a abrir se pregunta otra vez, con lo de este equipo completo; elegida la nube, se sigue guardando con normalidad.
  await abrir(page, await leerNube(page));
  await expect(dialogo(page)).toBeVisible();
  await page.locator("#recoveryUseRemote").click();
  await expect.poll(() => page.evaluate(() => customPlanningRows.map((r) => r.id).sort())).toEqual(["comun", "solo-otro"]);
  await anadir(page, fila("nueva"));
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "nueva", "solo-otro"]);
  expect(await pendiente(page)).toBeFalsy();
});

test("un cambio que no llegó a subir, sin que nadie más publique, no es un conflicto: se puede reanudar y llega a la nube", async ({ page }) => {
  test.setTimeout(240000);
  const partida = await dosVersiones(page);
  await abrir(page, partida);
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay cambios pendientes de una sesión anterior");
  await page.locator("#recoveryResumeSync").click();
  await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "solo-este"]);
  expect(await pendiente(page)).toBeFalsy();
});

for (const [caso, opciones] of [["la nube se lee a medias", { falla: "finance_state_snapshots" }], ["hay un guardado mientras llega", { guardarAlCargar: true }]]) {
  test(`si ${caso}, no se pisa lo que publicó el otro equipo`, async ({ page }) => {
    test.setTimeout(240000);
    await page.goto("/index.html#plan");
    await page.evaluate(() => localStorage.clear());
    await abrir(page, vacia());
    await anadir(page, fila("comun"));
    await enviar(page);
    const nube = await publicarOtroEquipo(page, await leerNube(page));
    await abrir(page, nube, opciones);
    if (opciones.falla) {
      await page.evaluate(() => storageSet(storageKey("liquidity-backtest"), JSON.stringify({ freezes: {} })));
      await page.waitForTimeout(1200);
      await enviar(page);
      expect((await leerNube(page)).escrituras).toBe(0);
    }
    expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "solo-otro"]);
    if (opciones.guardarAlCargar) await expect.poll(() => pendiente(page), { timeout: 20000 }).toBeFalsy(); // no cambió nada: no queda pendiente para la próxima vez
    if (opciones.guardarAlCargar) { // aplicada la nube, se guarda con normalidad
      await anadir(page, fila("nueva"));
      await enviar(page);
      expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "nueva", "solo-otro"]);
    }
  });
}

/** Una base común publicada y, encima, la versión del otro equipo. */
async function nubeDelOtro(page) {
  await page.goto("/index.html#plan");
  await page.evaluate(() => localStorage.clear());
  await abrir(page, vacia());
  await anadir(page, fila("comun"));
  await enviar(page);
  return publicarOtroEquipo(page, await leerNube(page));
}

test("si ninguna copia de la nube pasa la verificación, abrir la app no la sustituye", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  nube.tablas.finance_state_snapshots.forEach((s) => { s.fingerprint = "danada"; });
  await abrir(page, nube);
  await enviar(page);
  const ahora = await leerNube(page);
  expect(ahora.escrituras).toBe(0);
  expect(vigente(ahora)).toEqual(vigente(nube));
});

test("si la vigente no se pudo leer y se aplica otra copia, no se envía sobre la vigente", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  await abrir(page, nube, { fallaVigente: true });
  await expect.poll(() => page.evaluate(() => customPlanningRows.map((r) => r.id))).toEqual(["comun"]);
  await anadir(page, fila("nueva"));
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "solo-otro"]);
});

test("con dos versiones sin resolver no se cierra ni se reabre un mes, y volver a entrar no olvida lo que quedó sin subir", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await dosVersiones(page));
  await abrir(page, nube);
  await expect(dialogo(page)).toBeVisible();
  await page.locator("#recoveryContinueLocal").click();
  const llamadas = await page.evaluate(async () => {
    const rpc = [];
    const pantallaCierre = typeof cierreHistoricoCerrar === "function" ? null : new Promise((ok, no) => { const el = document.createElement("script"); el.src = "views/cierre.js"; el.onload = ok; el.onerror = no; document.head.append(el); });
    supabaseClient.rpc = async (n) => { rpc.push(n); return { error: { message: "no" } }; };
    await closeCurrentMonthTransaction({ monthKey: "2026-11" });
    await reopenLatestMonthTransaction();
    await pantallaCierre;
    await cierreHistoricoCerrar(["2026-10"]);
    return rpc;
  });
  expect(llamadas).toEqual([]);

  // Sale y vuelve a entrar con el formulario.
  await page.evaluate(async () => {
    const user = { id: "u-ficticio", email: "ficticio@example.com" };
    Object.assign(supabaseClient.auth, { signOut: async () => ({}), signInWithPassword: async () => ({ data: { user } }) });
    await handleSyncLogout();
    qs("syncEmail").value = "ficticio@example.com";
    qs("syncPassword").value = "ficticia";
    await handleSyncAuth("signin");
  });
  await expect(dialogo(page)).toBeVisible();
  expect((await pendiente(page)).payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "solo-este"]);
  expect(vigente(await leerNube(page))).toEqual(vigente(nube));
});

/** Este equipo tiene del mes que viene una foto posterior a la que viaja en lo pendiente, con una partida que la nube no conoce. */
async function fotoPosterior(page) {
  return page.evaluate(() => {
    const hoy = isoLocalDate(new Date());
    const mes = fotoMesSiguiente(hoy);
    localStorage.setItem(storageKey("foto-mes"), JSON.stringify({ esquema: "foto-mes/v1", meses: { [mes]: { tomadaEl: `${hoy}|9999`, lineas: [["expense|descartada", `${mes}-05`, 10, "alta"]] } } }));
    return mes;
  });
}
/** Solo lo que la app haya pedido guardar: no se vacía la cola a la fuerza, que lleva dentro lo pendiente. */
const loQuePidaLaApp = async (page) => { await page.waitForTimeout(1500); await page.evaluate(() => flushQueuedRemoteSave()); await page.waitForTimeout(1500); };
const lineasFoto = (page, mes) => page.evaluate((m) => JSON.parse(localStorage.getItem(storageKey("foto-mes"))).meses[m].lineas.map((l) => l[0]), mes);

for (const conflicto of [true, false]) {
  test(`la foto del mes que viene no publica nada al continuar en local ${conflicto ? "con dos versiones" : "con cambios pendientes"} y, al elegir la nube, se rehace con lo elegido`, async ({ page }) => {
    test.setTimeout(240000);
    const partida = await dosVersiones(page);
    const nube = conflicto ? await publicarOtroEquipo(page, partida) : { ...partida, escrituras: 0 };
    await abrir(page, nube);
    await expect(dialogo(page)).toBeVisible();
    const mes = await fotoPosterior(page);
    await page.locator("#recoveryContinueLocal").click();
    await expect(dialogo(page)).toBeHidden();
    expect(await lineasFoto(page, mes)).toEqual(["expense|descartada"]); // la más tardía es la de este equipo: la fusión la conserva
    await loQuePidaLaApp(page);
    expect((await leerNube(page)).escrituras).toBe(0);
    expect((await pendiente(page)).payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "solo-este"]);

    await abrir(page, await leerNube(page));
    await expect(dialogo(page)).toBeVisible();
    await fotoPosterior(page);
    await page.locator("#recoveryUseRemote").click();
    await expect(dialogo(page)).toBeHidden();
    const lineas = await lineasFoto(page, mes);
    expect(lineas.length).toBeGreaterThan(1);
    expect(lineas).not.toContain("expense|descartada");
    await loQuePidaLaApp(page);
    expect((await leerNube(page)).escrituras).toBe(0);
  });
}

const ids = (page) => page.evaluate(() => customPlanningRows.map((r) => r.id).sort());

test("el aviso dice qué hay solo en cada versión, y «Quedarme con la de este dispositivo» la publica sin borrar la de la nube", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await dosVersiones(page));
  await abrir(page, nube);
  await expect(dialogo(page)).toBeVisible();
  const tarjetas = page.locator("#startupRecoveryComparison article");
  await expect(tarjetas.nth(0)).toContainText("1 partida: Prueba solo-este");
  await expect(tarjetas.nth(1)).toContainText("1 partida: Prueba solo-otro");
  await expect(page.locator("#startupRecoveryComparison")).not.toContainText("Huella");
  await expect(page.locator("#startupRecoveryComparison")).not.toContainText("También difieren"); // lo que la app recalcula sola no se anuncia
  await expect(page.locator("#recoveryContinueLocal")).toHaveText("Decidir más tarde");
  await expect(page.locator("#startupRecoveryTitle")).toBeFocused(); // un Intro sin querer no elige versión
  await expect(page.locator("#recoveryResumeSync")).toBeHidden();
  const antes = (await leerNube(page)).tablas.finance_state_snapshots.length;
  await page.locator("#recoveryKeepLocal").click();
  await expect(dialogo(page)).toBeHidden();
  await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "solo-este"]);
  const despues = await leerNube(page);
  expect(despues.tablas.finance_state_snapshots.some((s) => s.id === vigente(nube).id)).toBe(true);
  expect(despues.tablas.finance_state_snapshots.length).toBe(antes + 1); // un solo guardado
  await expect.poll(() => pendiente(page)).toBeFalsy();
  await abrir(page, despues);
  await expect(dialogo(page)).toBeHidden();
  expect(await ids(page)).toEqual(["comun", "solo-este"]);
});

test("si otro equipo publica mientras se decide, quedarse con la de este dispositivo no lo pisa y se vuelve a preguntar", async ({ page }) => {
  test.setTimeout(240000);
  await abrir(page, await publicarOtroEquipo(page, await dosVersiones(page)));
  await expect(dialogo(page)).toBeVisible();
  const masNueva = await publicarOtroEquipo(page, await leerNube(page), "ultima");
  await page.evaluate((nube) => { Object.assign(window.__nube.tablas, nube.tablas); }, masNueva);
  await page.locator("#recoveryKeepLocal").click();
  await page.waitForTimeout(1500);
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "solo-otro", "ultima"]);
  await abrir(page, await leerNube(page));
  await expect(dialogo(page)).toBeVisible();
  await expect(page.locator("#startupRecoveryComparison article").nth(0)).toContainText("Prueba solo-este");
});

test("con todas las copias de la nube dañadas y un cambio pendiente, hay salida: publicar la de este dispositivo", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await dosVersiones(page));
  nube.tablas.finance_state_snapshots.forEach((s) => { s.fingerprint = "danada"; });
  await abrir(page, nube);
  await expect(dialogo(page)).toBeVisible();
  await expect(page.locator("#startupRecoveryComparison")).toContainText("No se ha podido leer la versión de la nube");
  await expect(page.locator("#recoveryUseRemote")).toBeHidden();
  await page.locator("#recoveryKeepLocal").click();
  await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "solo-este"]);
});

test("un guardado de este equipo con el aviso de cambios pendientes abierto no crea después un conflicto falso", async ({ page }) => {
  test.setTimeout(240000);
  await abrir(page, await dosVersiones(page));
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay cambios pendientes de una sesión anterior");
  await page.evaluate(() => storageSet(storageKey("liquidity-backtest"), JSON.stringify({ freezes: {} })));
  await page.waitForTimeout(1200);
  await enviar(page);
  await page.locator("#recoveryUseRemote").click();
  await expect(dialogo(page)).toBeHidden();
  await anadir(page, fila("nueva"));
  await enviar(page);
  await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "nueva"]);
});

test("lo que se cambia mientras llega la nube no se pierde: si la nube es la de siempre, se guarda encima sin preguntar", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/index.html#plan");
  await page.evaluate(() => localStorage.clear());
  await abrir(page, vacia());
  await anadir(page, fila("comun"));
  await enviar(page);
  await abrir(page, await leerNube(page), { editarAlCargar: fila("al-cargar") });
  expect(await ids(page)).toEqual(["al-cargar", "comun"]);
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["al-cargar", "comun"]);
  await expect.poll(() => pendiente(page)).toBeFalsy();
});

test("si además el otro equipo había publicado, lo cambiado durante la carga no se pierde ni pisa la nube: se pregunta", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  await abrir(page, nube, { editarAlCargar: fila("al-cargar") });
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
  expect(await page.evaluate(() => startupRecoveryContext.record.payload.customPlanningRows.map((r) => r.id))).toEqual(["comun", "al-cargar"]); // lo que se enseña y se descarga
  await enviar(page);
  expect(vigente(await leerNube(page))).toEqual(vigente(nube));
  expect((await pendiente(page)).payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "al-cargar"]);
  await page.locator("#recoveryContinueLocal").click();
  expect(await page.evaluate(() => [startupRecoveryContext, customPlanningRows.map((r) => r.id)])).toEqual([null, ["comun", "al-cargar"]]);
});

test("si ya había algo pendiente al abrir, lo que se cambia durante la carga se suma y se puede reanudar", async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/index.html#plan");
  await page.evaluate(() => localStorage.clear());
  await abrir(page, vacia());
  await anadir(page, fila("comun"));
  await enviar(page);
  const nube = await leerNube(page);
  await anadir(page, fila("pendiente"));
  await page.evaluate(() => queueRemoteSave());
  await expect.poll(async () => (await pendiente(page))?.payload.customPlanningRows.length).toBe(2);
  await abrir(page, nube, { editarAlCargar: fila("al-cargar") });
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay cambios pendientes de una sesión anterior");
  await page.locator("#recoveryResumeSync").click();
  await expect.poll(async () => vigente(await leerNube(page)).partidas).toEqual(["al-cargar", "comun", "pendiente"]);
});

test("una importación deshecha con dos versiones sin resolver no vuelve al reabrir", async ({ page }) => {
  test.setTimeout(240000);
  await abrir(page, await publicarOtroEquipo(page, await dosVersiones(page)));
  await page.locator("#recoveryContinueLocal").click();
  await page.evaluate(async () => {
    const antes = appStatePayload({ includeCanonical: false });
    importBatches.push(window.FinanceCanonicalE5.createImportBatch(antes, antes, { sourceLabel: "Ficticio", recordCount: 1 }));
    queueRemoteSave();
    await ensureRemoteSaveQueue().flush().catch(() => {});
  });
  await expect.poll(async () => (await pendiente(page)).payload.importBatches.map((b) => b.status)).toEqual(["applied"]);
  await page.evaluate(async () => { window.requestOperationConfirmation = async () => ({ reason: "Prueba" }); await undoLastImportBatch(); });
  await expect.poll(async () => (await pendiente(page)).payload.importBatches.map((b) => b.status)).toEqual(["undone"]);
  expect((await leerNube(page)).escrituras).toBe(0);
});

test("con algo pendiente y la vigente sin leer: no se ofrece quedarse con la local, y elegir la nube no deja escribir encima", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await dosVersiones(page));
  await abrir(page, nube, { fallaVigente: true });
  await expect(dialogo(page)).toBeVisible();
  await expect(page.locator("#recoveryKeepLocal")).toBeHidden();
  await page.locator("#recoveryUseRemote").click();
  await expect(dialogo(page)).toBeHidden();
  await anadir(page, fila("nueva"));
  await enviar(page).catch(() => {});
  const ahora = await leerNube(page);
  expect(ahora.escrituras).toBe(0);
  expect(vigente(ahora)).toEqual(vigente(nube));
});

test("sin cabecera en la nube pero con copias dañadas, abrir la app no sube nada", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  nube.tablas.finance_state_snapshots.forEach((s) => { s.fingerprint = "danada"; });
  nube.tablas.finance_source_heads = [];
  await abrir(page, nube);
  await enviar(page).catch(() => {});
  expect((await leerNube(page)).escrituras).toBe(0);
});

test("sin conflicto pero con la vigente sin leer: elegir la otra copia de la nube no deja escribir encima de la vigente", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await dosVersiones(page);
  const { id } = vigente(nube);
  nube.tablas.finance_state_snapshots.push({ ...nube.tablas.finance_state_snapshots.find((s) => s.id === id), id: "copia-anterior", created_at: "2026-01-01T00:00:00.000Z" });
  await abrir(page, nube, { fallaVigente: true });
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay cambios pendientes de una sesión anterior");
  await page.locator("#recoveryUseRemote").click();
  await expect(dialogo(page)).toBeHidden();
  const antes = (await leerNube(page)).escrituras;
  await anadir(page, fila("nueva"));
  await enviar(page).catch(() => {});
  const ahora = await leerNube(page);
  expect(ahora.escrituras).toBe(antes);
  expect(vigente(ahora).id).toBe(id);
});

test("quedarse con la de este dispositivo conserva el mes que cerró el otro equipo", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await dosVersiones(page));
  await abrir(page, nube);
  await expect(dialogo(page)).toBeVisible();
  await page.evaluate(() => { startupRecoveryContext.authoritative.state = { ...startupRecoveryContext.authoritative.state, monthClosures: [{ id: "del-otro", monthKey: "2026-11", status: "closed", closedAt: "2026-12-02T10:00:00.000Z", actuals: { income: {}, expense: {} } }] }; });
  await page.locator("#recoveryKeepLocal").click();
  await expect(dialogo(page)).toBeHidden();
  await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "solo-este"]);
  const ahora = await leerNube(page);
  expect(ahora.tablas.finance_state_snapshots.find((s) => s.id === vigente(ahora).id).state.monthClosures.map((c) => c.id)).toEqual(["del-otro"]);
});

/** 1/1/2027 · Los días 1 a 3 y 15 a 17 la app hace su foto de liquidez y pide guardarla 900 ms después: según la prisa de la máquina, caía a mitad de la prueba. Aquí se hace y se espera; lo que pasa si queda a medias se prueba aparte, al final. */
async function fotoYaGuardada(page) {
  await page.evaluate(() => { freezeLiquidityForecast(); });
  await expect.poll(() => page.evaluate(() => localStoreSyncTimer === null)).toBe(true);
}
/** Este equipo con una partida y dos almacenes ya publicados. */
async function conAlmacenes(page, almacenes) {
  await page.goto("/index.html#plan");
  await page.evaluate(() => localStorage.clear());
  await abrir(page, vacia());
  await anadir(page, fila("comun"));
  await page.evaluate((a) => { Object.entries(a).forEach(([k, v]) => storageSet(storageKey(k), v)); queueRemoteSave(); }, almacenes);
  await fotoYaGuardada(page);
  await enviar(page);
  return leerNube(page);
}
const enNube = async (page, almacen) => { const n = await leerNube(page); return n.tablas.finance_state_snapshots.find((s) => s.id === vigente(n).id).state.localStores[almacen]; };

test("lo que se guarda en un almacén justo antes de acabar la carga tampoco se pierde", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, { "charge-days": '{"x":1}' });
  await abrir(page, nube, { editarAlCargar: { almacen: "charge-days", valor: '{"x":2}' } }); // su guardado se pide 900 ms después
  await expect(dialogo(page)).toBeHidden();
  expect(await page.evaluate(() => storageGet(storageKey("charge-days"), ""))).toBe('{"x":2}');
  await enviar(page);
  expect(await enNube(page, "charge-days")).toBe('{"x":2}');
});

test("un registro automático distinto no inventa un conflicto, y al guardar encima se conserva el de la nube", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, { "deuda-hitos": '{"de":"nube"}' });
  await page.evaluate(() => window.localStorage.setItem(storageKey("deuda-hitos"), '{"de":"aqui"}'));
  await abrir(page, nube, { editarAlCargar: fila("al-cargar") });
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["al-cargar", "comun"]);
  expect(await enNube(page, "deuda-hitos")).toBe('{"de":"nube"}');
});

test("lo que la app anota sola al pintar durante la carga no es un cambio: se aplica la nube sin preguntar", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  await abrir(page, nube, { editarAlCargar: { pinta: true } });
  await expect(dialogo(page)).toBeHidden();
  expect(await ids(page)).toEqual(["comun", "solo-otro"]);
});

test("abrir otro día y editar durante la carga: la nota diaria no inventa un conflicto", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, {});
  await page.evaluate(() => { scenarioSettings.healthScoreHistory = [{ at: "2027-01-01", score: 9 }]; saveLocalSnapshot(); });
  await abrir(page, nube, { editarAlCargar: fila("al-cargar") });
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["al-cargar", "comun"]);
});

const marca = (page) => page.evaluate(() => storageGet("nube-sin-sesion", ""));

for (const otro of [false, true]) {
  test(`sesión caducada: lo editado sin ella, tras cerrar y abrir, ${otro ? "se pregunta si otro equipo publicó" : "se guarda encima si la nube sigue igual"}`, async ({ page }) => {
    test.setTimeout(240000);
    let nube = await conAlmacenes(page, {});
    if (otro) nube = await publicarOtroEquipo(page, nube);
    await abrir(page, nube, { sinSesion: true });
    await anadir(page, fila("sin-sesion"));
    expect((await leerNube(page)).escrituras).toBe(nube.escrituras);
    await abrir(page, nube, { sinSesion: true }); // otra visita, aún sin sesión: el punto de partida es el de la primera
    await anadir(page, fila("otra-visita"));
    await abrir(page, nube);
    if (otro) {
      await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
      await expect(page.locator("#startupRecoveryComparison article").nth(0)).toContainText(/2 partidas: Prueba (sin-sesion, Prueba otra-visita|otra-visita, Prueba sin-sesion)/);
      await enviar(page);
      expect(vigente(await leerNube(page))).toEqual(vigente(nube));
      await page.locator("#recoveryKeepLocal").click();
      await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "otra-visita", "sin-sesion"]);
    } else {
      await expect(dialogo(page)).toBeHidden();
      await enviar(page);
      expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "otra-visita", "sin-sesion"]);
    }
    expect(await marca(page)).toBe("");
  });
}

test("abrir sin sesión y no cambiar nada: al volver se aplica la nube sin preguntar", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  await abrir(page, nube, { sinSesion: true });
  expect(JSON.parse(await marca(page)).datos).toBeTruthy(); // queda anotado desde que se abre, no desde el primer cambio
  await abrir(page, nube);
  await expect(dialogo(page)).toBeHidden();
  expect(await ids(page)).toEqual(["comun", "solo-otro"]);
  expect(await marca(page)).toBe("");
});

test("lo que se cambia antes de que la app reconozca la sesión no se pierde", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, {});
  await abrir(page, nube, { antesDeSesion: fila("al-abrir") });
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["al-abrir", "comun"]);
});

test("la sesión caduca con la app abierta y vuelve: lo editado entre medias se guarda", async ({ page }) => {
  test.setTimeout(240000);
  await conAlmacenes(page, {});
  await page.evaluate(() => window.__cambiaSesion("SIGNED_OUT", null));
  await anadir(page, fila("entre-medias"));
  expect(JSON.parse(await marca(page)).cambios).toBe(true);
  await page.evaluate(() => window.__cambiaSesion("SIGNED_IN", window.__sesion));
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "entre-medias"]);
  expect(await marca(page)).toBe("");
});

test("la ubicación de un movimiento y la bandeja previa se suben, no se quedan solo en este equipo", async ({ page }) => {
  test.setTimeout(240000);
  await conAlmacenes(page, {});
  const estado = await page.evaluate(async () => {
    Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition: (ok) => ok({ coords: { latitude: 1, longitude: 2, accuracy: 3 } }) } });
    const antes = ensureRemoteSaveQueue().snapshot().requestedRevision;
    handleMovementDetailSaveGeo({ date: "2026-12-01", amount: -1, movement: "Ficticio" });
    const geo = ensureRemoteSaveQueue().snapshot().requestedRevision;
    toggleE11bInbox();
    return [geo > antes, ensureRemoteSaveQueue().snapshot().requestedRevision > geo];
  });
  expect(estado).toEqual([true, true]);
  await enviar(page);
  const n = await leerNube(page);
  expect(Object.values(n.tablas.finance_state_snapshots.find((s) => s.id === vigente(n).id).state.receiptAttachments)[0].geo.lat).toBe(1);
});

// Mirar no es cambiar: las pantallas rellenan campos y piden guardar solas al pintarse.
const PASEOS = { "las de Plan, Deuda e Inversión": ["plan", "movimientos", "deuda-contratos", "deuda-simulador", "deuda-ruta", "inversion-cartera", "inversion-fiscal"], "Ajustes y herramientas": ["ajustes-datos", "ajustes", "herramientas-seguros", "herramientas-fiscal", "cierre", "analisis", "asesor-decision"] };
for (const [nombre, vistas] of Object.entries(PASEOS)) {
  test(`equipo nuevo sin sesión que solo mira ${nombre}: al entrar se aplica la nube, sin preguntar`, async ({ page }) => {
    test.setTimeout(240000);
    const nube = await nubeDelOtro(page);
    await page.goto("/version.json"); // fuera de la app: si sigue abierta, con sesión, lo que guarde sola después del borrado ya no es un equipo nuevo
    await page.evaluate(async () => { localStorage.clear(); await new Promise((r) => { const q = indexedDB.deleteDatabase("finanzas-casa-durable-outbox"); q.onsuccess = q.onerror = q.onblocked = r; }); });
    await page.goto("/index.html#home");
    await abrir(page, nube, { sinSesion: true });
    for (const vista of vistas) {
      await page.evaluate((v) => { location.hash = `#${v}`; }, vista);
      await expect.poll(() => page.evaluate(() => location.hash)).toContain("#");
      await page.waitForTimeout(400);
    }
    if (vistas.includes("deuda-simulador")) await expect.poll(() => page.evaluate(() => Object.keys(debtRoadmapState).length), { timeout: 20000 }).toBeGreaterThan(5); // el simulador ya ha mandado sus valores de partida
    await abrir(page, nube);
    await expect(dialogo(page)).toBeHidden();
    expect(await ids(page)).toEqual(["comun", "solo-otro"]);
    await enviar(page);
    expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "solo-otro"]);
  });
}

test("equipo ya usado, con una partida sin titular: abrir Ajustes sin sesión no es un cambio, y elegir titular sí", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await nubeDelOtro(page);
  await abrir(page, nube, { sinSesion: true });
  const clave = () => page.evaluate(() => window.FinanceCanonicalSupabaseStore.inputsKey(appStatePayload()));
  const antes = await clave();
  await page.evaluate(() => { location.hash = "#ajustes"; });
  await expect(page.locator("[data-owner-key]").first()).toBeAttached({ timeout: 20000 });
  expect(await clave()).toBe(antes);
  await page.evaluate(() => { const s = document.querySelector("[data-owner-key]"); s.value = [...s.options].find((o) => o.value !== s.value).value; s.dispatchEvent(new Event("change", { bubbles: true })); });
  expect(await clave()).not.toBe(antes);
  await abrir(page, nube);
  await expect(dialogo(page)).toBeVisible();
});

test("sin red con algo pendiente, luego sin sesión: al volver no se pierde ninguno de los dos cambios", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, {});
  await abrir(page, nube, { sinRed: true });
  await anadir(page, fila("sin-red"));
  await expect.poll(async () => (await pendiente(page))?.payload.customPlanningRows.length).toBe(2);
  await page.evaluate(() => window.__cambiaSesion("SIGNED_OUT", null));
  await anadir(page, fila("sin-sesion"));
  await page.evaluate(() => { window.__red = true; return window.__cambiaSesion("SIGNED_IN", window.__sesion); });
  await expect(dialogo(page)).toBeVisible();
  await page.locator("#recoveryContinueLocal").click();
  expect(await ids(page)).toEqual(["comun", "sin-red", "sin-sesion"]);
  expect((await pendiente(page)).payload.customPlanningRows.map((r) => r.id).sort()).toEqual(["comun", "sin-red", "sin-sesion"]);
});

test("importar otro libro sin sesión no hace olvidar lo cambiado antes", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, {});
  await abrir(page, nube, { sinSesion: true });
  await anadir(page, fila("antes-del-libro"));
  await page.evaluate(() => { const d = JSON.parse(JSON.stringify(baseData)); d.metadata.sourceWorkbook = "otro.xlsx"; applyImportedWorkbookData(d, "otro.xlsx"); });
  await abrir(page, nube);
  await expect(dialogo(page)).toBeHidden();
  expect(await ids(page)).toEqual(["antes-del-libro", "comun"]);
  expect(await marca(page)).toBe("");
});

test("dos pestañas sin sesión: la que no cambió nada se pone al día con lo de la otra en vez de pisarlo, sin recargarse", async ({ page, context }) => {
  test.setTimeout(240000);
  const nube = await conAlmacenes(page, {});
  await abrir(page, nube, { sinSesion: true });
  const otra = await context.newPage();
  await otra.goto("/index.html#plan");
  await abrir(otra, nube, { sinSesion: true });
  await page.evaluate(() => storageSet(storageKey("charge-days"), JSON.stringify({ x: 9 }))); // un almacén, común a las dos pestañas, y una partida
  await anadir(page, fila("en-la-otra"));
  await page.close();
  await expect.poll(() => ids(otra)).toEqual(["comun", "en-la-otra"]);
  expect(await otra.evaluate(() => nubeSinSesionOtraPestana()), "ya conoce el cambio: no hace falta recargar").toBe(false);
  await otra.evaluate(async () => { window.__sinRecargar = true; await window.__cambiaSesion("SIGNED_IN", window.__sesion); });
  expect([await otra.evaluate(() => window.__sinRecargar), await ids(otra)]).toEqual([true, ["comun", "en-la-otra"]]);
  await enviar(otra);
  expect(vigente(await leerNube(otra)).partidas).toEqual(["comun", "en-la-otra"]);
  await abrir(otra, await leerNube(otra));
  await expect(dialogo(otra)).toBeHidden();
  expect(await ids(otra)).toEqual(["comun", "en-la-otra"]);
  expect(await otra.evaluate(() => storageGet(storageKey("charge-days"), ""))).toBe(JSON.stringify({ x: 9 }));
});

test("lo que el hogar cambia en el simulador de deuda sin sesión sí es un cambio, y llega a la nube", async ({ page }) => {
  test.setTimeout(240000);
  const abrirSimulador = async () => {
    await page.evaluate(() => { location.hash = "#deuda-simulador"; });
    await expect.poll(() => page.evaluate(() => Object.keys(debtRoadmapState).length), { timeout: 20000 }).toBeGreaterThan(5);
  };
  await conAlmacenes(page, {});
  await abrirSimulador();
  await enviar(page);
  const nube = await leerNube(page);
  await abrir(page, nube, { sinSesion: true });
  await abrirSimulador();
  await expect.poll(() => page.evaluate(() => qs("debtRoadmapFrame").contentDocument?.__svdTocado)).toBe(false);
  await page.waitForTimeout(1500); // que haya mandado ya sus valores de partida
  await page.evaluate(() => { const campo = qs("debtRoadmapFrame").contentDocument.getElementById("buffer"); campo.value = "1234"; ["input", "change"].forEach((tipo) => campo.dispatchEvent(new Event(tipo, { bubbles: true }))); });
  await expect.poll(() => page.evaluate(() => debtRoadmapState.buffer)).toBe("1234");
  await abrir(page, nube);
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  const n = await leerNube(page);
  expect(n.tablas.finance_state_snapshots.find((s) => s.id === vigente(n).id).state.debtRoadmapState.buffer).toBe("1234");
});

for (const avisa of [true, false]) {
  test(`cerrar sesión con el botón y seguir editando: se guarda al volver${avisa ? "" : ", aunque el servicio no avise del cierre"}`, async ({ page }) => {
    test.setTimeout(240000);
    await conAlmacenes(page, {});
    await page.evaluate((a) => { supabaseClient.auth.signOut = async () => { if (a) await window.__cambiaSesion("SIGNED_OUT", null); }; return handleSyncLogout(); }, avisa);
    expect(JSON.parse(await marca(page))).toMatchObject({ cambios: false });
    await anadir(page, fila("tras-cerrar"));
    await page.evaluate(() => window.__cambiaSesion("SIGNED_IN", window.__sesion));
    await expect(dialogo(page)).toBeHidden();
    await enviar(page);
    expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "tras-cerrar"]);
  });
}

test("una copia pendiente no crea cabecera al encontrar copias dañadas sin referencia vigente", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await dosVersiones(page);
  nube.tablas.finance_state_snapshots.forEach((s) => { s.fingerprint = "danada"; });
  nube.tablas.finance_source_heads = [];
  nube.escrituras = 0;
  await abrir(page, nube);
  const pendiente = () => page.evaluate(() => Boolean(durableResumeRecord));
  expect(await pendiente()).toBe(true);
  await enviar(page).catch(() => {});
  const despues = await leerNube(page);
  expect(despues.escrituras).toBe(0);
  expect(despues.tablas.finance_source_heads).toEqual([]);
  expect(await pendiente()).toBe(true);
});

// 1/1/2027 · La foto de liquidez (días 1 a 3 y 15 a 17) pide guardarse sola. Si la app se cierra antes de enviarla queda un pendiente sin nada del hogar.
// El de estas pruebas se crea a mano: fallaban 179 y 377 solo esos días, y según la prisa de la máquina.
async function pendienteAutomatico(page) {
  await page.goto("/index.html#plan");
  await page.evaluate(() => localStorage.clear());
  await abrir(page, vacia());
  await anadir(page, fila("comun"));
  await enviar(page);
  await page.evaluate(() => { window.__red = false; storageSet(storageKey("liquidity-backtest"), JSON.stringify({ freezes: { ficticia: { marca: 1 } } })); });
  await page.waitForTimeout(1200);
  await enviar(page);
  await expect.poll(() => pendiente(page)).toBeTruthy();
  const nube = await leerNube(page);
  expect((await pendiente(page)).baseHeadSnapshotId).toBe(vigente(nube).id);
  return nube;
}

test("un pendiente con solo la foto automática no pregunta nada si otro equipo publicó: se aplica la nube y no se escribe encima", { tag: "@safari" }, async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await pendienteAutomatico(page));
  await abrir(page, nube);
  await expect(dialogo(page)).toBeHidden();
  expect(await ids(page)).toEqual(["comun", "solo-otro"]);
  const ahora = await leerNube(page);
  expect(vigente(ahora)).toEqual(vigente(nube));
  expect(ahora.escrituras).toBe(0);
  await anadir(page, fila("nueva"));
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "nueva", "solo-otro"]);
  await expect.poll(() => pendiente(page)).toBeFalsy();
});

test("un pendiente con solo la foto automática y un cambio durante la carga: se guarda encima sin preguntar", async ({ page }) => {
  test.setTimeout(240000);
  await abrir(page, await pendienteAutomatico(page), { editarAlCargar: fila("al-cargar") });
  expect(await ids(page)).toEqual(["al-cargar", "comun"]);
  await expect(dialogo(page)).toBeHidden();
  await enviar(page);
  await expect.poll(async () => vigente(await leerNube(page)).partidas).toEqual(["al-cargar", "comun"]);
  await expect.poll(() => pendiente(page)).toBeFalsy();
});

test("un pendiente con solo la foto automática, otro equipo que publicó y un cambio durante la carga: el cambio no se pierde y se pregunta", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await pendienteAutomatico(page));
  await abrir(page, nube, { editarAlCargar: fila("al-cargar") });
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
  await enviar(page);
  const ahora = await leerNube(page);
  expect(vigente(ahora)).toEqual(vigente(nube));
  expect(ahora.escrituras).toBe(0);
  expect((await pendiente(page)).payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "al-cargar"]);
});

for (const [caso, romper] of [["dañada", (s) => { s.fingerprint = "danada"; }], ["borrada", null]]) {
  test(`si la copia de partida está ${caso}, no se da por hecho que no cambió nada: se pregunta y se conserva`, async ({ page }) => {
    test.setTimeout(240000);
    const partida = await pendienteAutomatico(page);
    const base = vigente(partida).id;
    const nube = await publicarOtroEquipo(page, partida);
    const copias = nube.tablas.finance_state_snapshots;
    if (romper) romper(copias.find((s) => s.id === base)); else nube.tablas.finance_state_snapshots = copias.filter((s) => s.id !== base);
    await abrir(page, nube);
    await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
    expect((await pendiente(page)).baseHeadSnapshotId).toBe(base);
    expect((await leerNube(page)).escrituras).toBe(0);
  });
}

/** Como si la página se hubiera cerrado a mitad de escribir: de lo pendiente solo queda la marca, sin su contenido. */
const dejarSoloLaMarca = (page) => page.evaluate(() => new Promise((ok, mal) => {
  const abrirla = indexedDB.open("finanzas-casa-durable-outbox");
  abrirla.onerror = () => mal(abrirla.error);
  abrirla.onsuccess = () => {
    const t = abrirla.result.transaction("pending-writes", "readwrite");
    t.objectStore("pending-writes").clear();
    t.oncomplete = () => { abrirla.result.close(); ok(); };
  };
}));

test("si de la foto automática solo queda la marca, tampoco se pregunta: se aplica la nube sin escribir", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await pendienteAutomatico(page));
  await dejarSoloLaMarca(page);
  expect((await pendiente(page)).payload).toBeUndefined();
  await abrir(page, nube);
  await expect(dialogo(page)).toBeHidden();
  expect(await ids(page)).toEqual(["comun", "solo-otro"]);
  expect((await leerNube(page)).escrituras).toBe(0);
  await anadir(page, fila("nueva"));
  await enviar(page);
  expect(vigente(await leerNube(page)).partidas).toEqual(["comun", "nueva", "solo-otro"]);
  await expect.poll(() => pendiente(page)).toBeFalsy();
});

test("si de un cambio del hogar solo queda la marca, se pregunta y no se pierde", async ({ page }) => {
  test.setTimeout(240000);
  const nube = await publicarOtroEquipo(page, await dosVersiones(page));
  await dejarSoloLaMarca(page);
  await abrir(page, nube);
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
  expect(await ids(page)).toEqual(["comun", "solo-este"]);
  expect((await leerNube(page)).escrituras).toBe(0);
  expect(await pendiente(page)).toBeTruthy();
});

// Lo contrario de lo anterior: junto a la foto automática hay algo del hogar, por pequeño que sea. Nunca se retira: se pregunta y se conserva.
for (const [caso, cambiar, leer, queda] of [
  ["un céntimo", () => { customPlanningRows.find((r) => r.id === "comun").plannedValue = 40.01; saveCustomPlanningRows(); }, (p) => p.customPlanningRows[0].plannedValue, 40.01],
  ["un contrato", () => { debtContractCustomEntries.push({ id: "contrato-ficticio", name: "Contrato ficticio", balance: 10 }); }, (p) => p.debtContractCustomEntries.at(-1).id, "contrato-ficticio"],
  ["un cierre", () => { monthClosures.push({ schemaId: "finance-month-close-v1", id: "cierre-ficticio", monthKey: "2026-11", status: "closed", closedAt: "2026-12-01T10:00:00.000Z", reason: "Ficticio", actuals: { income: {}, expense: {} } }); }, (p) => p.monthClosures.at(-1).id, "cierre-ficticio"],
  ["una importación", () => { importBatches.push({ id: "lote-ficticio", fileName: "ficticio.csv", appliedAt: "2026-12-31T10:00:00.000Z", transactions: [] }); }, (p) => p.importBatches.at(-1).id, "lote-ficticio"],
]) {
  test(`junto a la foto automática, ${caso} del hogar sobrevive: se pregunta y no se pierde ni se pisa la nube`, async ({ page }) => {
    test.setTimeout(240000);
    const partida = await pendienteAutomatico(page);
    await page.evaluate(`(${cambiar})(); queueRemoteSave();`);
    await expect.poll(async () => { try { return leer((await pendiente(page)).payload); } catch { return null; } }).toBe(queda);
    const nube = await publicarOtroEquipo(page, partida);
    await abrir(page, nube);
    await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
    await enviar(page);
    expect(leer((await pendiente(page)).payload)).toBe(queda);
    const ahora = await leerNube(page);
    expect(vigente(ahora)).toEqual(vigente(nube));
    expect(ahora.escrituras).toBe(0);
  });
}

test("si otra pestaña deja en la cola un cambio que solo está ahí mientras se comprueba la copia de partida, lo suyo sigue y se pregunta, también tras un guardado automático", async ({ page }) => {
  test.setTimeout(240000);
  const partida = await pendienteAutomatico(page);
  const nube = await publicarOtroEquipo(page, partida);
  await abrir(page, nube, { otraPestana: { alLeer: (await pendiente(page)).baseHeadSnapshotId, fila: fila("de-otra-pestana") } });
  await expect(page.locator("#startupRecoveryTitle")).toHaveText("Hay dos versiones que necesitan tu decisión");
  await page.evaluate(async () => { queueRemoteSave(); await pestana.anotada; }); // como la foto automática, que puede pedirlo en cualquier momento
  const queda = await pendiente(page);
  expect(queda.pestana).toBe("otra-pestana");
  expect(queda.payload.customPlanningRows.map((r) => r.id)).toEqual(["comun", "de-otra-pestana"]);
  expect((await leerNube(page)).escrituras).toBe(0);
});

/** Retiene las lecturas de copias de la nube, una a una y por orden: `__soltar(n)` deja seguir la n-ésima; `__soltarTodo()`, todas las que queden y las que vengan. `__retenidas` dice cuántas esperan o han esperado. */
const retenerCopias = (page) => page.evaluate(() => {
  const from = supabaseClient.from, sueltas = [];
  let abierto = false;
  window.__retenidas = 0;
  window.__soltarTodo = () => { abierto = true; sueltas.forEach((f) => f()); };
  window.__soltar = (n) => sueltas[n]();
  supabaseClient.from = (nombre) => {
    const q = from(nombre);
    if (nombre !== "finance_state_snapshots") return q;
    const seguir = q.then;
    q.then = (ok, mal) => { const turno = new Promise((r) => abierto ? r() : sueltas.push(r)); window.__retenidas += 1; return turno.then(() => seguir(ok, mal)); };
    return q;
  };
});
const retenidas = (page, n) => expect.poll(() => page.evaluate(() => window.__retenidas)).toBe(n);
/** La otra cuenta dejó un cambio del que solo queda la marca, a partir de la copia `base`. */
async function marcaDeOtraCuenta(page, base) {
  await page.evaluate((baseHeadSnapshotId) => ensureDurableOutbox().put({ id: durableOutboxId("u-otra"), revision: 1, pestana: PESTANA_ID, baseHeadSnapshotId, payload: appStatePayload() }), base);
  await page.evaluate(() => new Promise((ok, mal) => {
    const abrirla = indexedDB.open("finanzas-casa-durable-outbox");
    abrirla.onerror = () => mal(abrirla.error);
    abrirla.onsuccess = () => {
      const t = abrirla.result.transaction("pending-writes", "readwrite");
      t.objectStore("pending-writes").delete(durableOutboxId("u-otra"));
      t.oncomplete = () => { abrirla.result.close(); ok(); };
    };
  }));
}
const entra = (page, id, nombre) => page.evaluate(([usuario, n]) => { window[n] = window.__cambiaSesion("SIGNED_IN", { user: { id: usuario, email: "ficticio@example.com" } }); }, [id, nombre]);
const deOtraCuenta = (page) => page.evaluate(() => ensureDurableOutbox().get(durableOutboxId("u-otra")));
/** La cuenta nueva cambia un céntimo y llega lo que pidió la anterior. `enCola`: el cambio ya ha pedido guardarse, y la marca es la suya; si no, solo está en el dispositivo y de lo pendiente consta la marca de antes. */
const unCentimoYLlegaLoAnterior = (page, n, enCola = false) => page.evaluate(async ([turno, pedir]) => {
  customPlanningRows.find((r) => r.id === "comun").plannedValue = 40.01;
  // La app también guarda sola cuando le toca (la foto automática, la nota diaria). Con solo la marca, ese guardado la completaría con el cambio y ya no sería
  // este caso: se retiene hasta `__dejarGuardar` (1/1/2027: en una máquina lenta caía justo aquí). Ese otro caso tiene su prueba.
  if (!pedir) { const guardar = window.queueRemoteSave; window.queueRemoteSave = () => {}; window.__dejarGuardar = () => { window.queueRemoteSave = guardar; }; }
  if (pedir) { saveCustomPlanningRows(); await pestana.anotada; } else storageSet(storageKey("customPlanningRows"), JSON.stringify(customPlanningRows));
  window.__soltar(turno);
  await window.__cargaA;
}, [n, enCola]);
const centimo = (page) => page.evaluate(() => customPlanningRows.find((r) => r.id === "comun").plannedValue);

for (const enCola of [false, true]) test(`una carga que llega cuando ya ha entrado otra cuenta no retira lo pendiente de esa cuenta ni escribe (${enCola ? "su cambio ya está en la cola" : "de lo suyo solo consta la marca"})`, async ({ page }) => {
  test.setTimeout(240000);
  await conAlmacenes(page, {});
  const nube = await leerNube(page), base = vigente(nube).id;
  nube.escrituras = 0;
  for (const f of [...nube.tablas.finance_source_heads, ...nube.tablas.finance_state_snapshots]) f.user_id = "u-otra"; // la nube simulada es una sola: es la de la cuenta nueva
  await abrir(page, nube, { sinSesion: true });
  await marcaDeOtraCuenta(page, base);
  await retenerCopias(page);
  await entra(page, "u-ficticio", "__cargaA");
  await retenidas(page, 1);
  await entra(page, "u-otra", "__cargaB");
  await retenidas(page, 2);
  expect(await page.evaluate(() => [durableResumeRecord?.baseHeadSnapshotId, durableResumeRecord?.payload])).toEqual([base, undefined]);

  await unCentimoYLlegaLoAnterior(page, 0, enCola);
  const queda = await deOtraCuenta(page);
  expect(queda?.pending, "lo pendiente de la cuenta nueva sigue").toBe(true);
  if (enCola) expect(queda.payload.customPlanningRows.find((r) => r.id === "comun").plannedValue).toBe(40.01);
  else expect(queda.baseHeadSnapshotId).toBe(base);
  expect(await page.evaluate(() => durableResumeRecord?.baseHeadSnapshotId), "y se sigue contando con ella").toBe(base);
  expect(await centimo(page)).toBe(40.01);
  expect((await leerNube(page)).escrituras).toBe(0);

  await page.evaluate(() => { window.__dejarGuardar?.(); window.__soltarTodo(); return window.__cargaB; });
  await expect.poll(() => page.evaluate(() => remoteLoadedUserId)).toBe("u-otra");
  expect(await centimo(page), "ni al acabar su propia carga").toBe(40.01);
  if (enCola) return;
  await expect(dialogo(page), "con solo la marca se pregunta").toBeVisible();
  await page.locator("#recoveryResumeSync").click();
  await expect.poll(async () => {
    const ahora = await leerNube(page);
    return ahora.tablas.finance_state_snapshots.find((s) => s.id === vigente(ahora).id).state.customPlanningRows.map((r) => r.plannedValue);
  }, { message: "y al reanudarlo, el céntimo llega a la nube", timeout: 20000 }).toEqual([40.01]);
});

for (const guardaSola of [false, true]) test(`si entra otra cuenta mientras se lee la copia de partida, no se retira lo pendiente de ninguna de las dos${guardaSola ? ", tampoco si la app guarda sola antes de acabar de cargar y se cierra" : ""}`, async ({ page }) => {
  test.setTimeout(240000);
  const partida = await pendienteAutomatico(page), base = vigente(partida).id;
  const nube = await publicarOtroEquipo(page, partida);
  await abrir(page, nube, { sinSesion: true });
  await marcaDeOtraCuenta(page, base);
  await retenerCopias(page);
  await entra(page, "u-ficticio", "__cargaA");
  await retenidas(page, 1);
  await page.evaluate(() => window.__soltar(0));
  await retenidas(page, 2); // la segunda lectura es la de la copia de partida
  await entra(page, "u-otra", "__cargaB");
  await retenidas(page, 3);

  await unCentimoYLlegaLoAnterior(page, 1);
  if (guardaSola) { // la marca pasa a llevar el cambio, pero aún no se sabe de qué revisión parte: al volver a abrir se conserva y se pregunta
    await page.evaluate(async () => { window.__dejarGuardar(); queueRemoteSave(); await pestana.anotada; });
    expect((await deOtraCuenta(page)).payload.customPlanningRows.map((r) => r.plannedValue)).toEqual([40.01]);
    const despues = await leerNube(page);
    for (const f of [...despues.tablas.finance_source_heads, ...despues.tablas.finance_state_snapshots]) f.user_id = "u-otra";
    await abrir(page, despues, { sinSesion: true });
    await entra(page, "u-otra", "__cargaB");
    await page.evaluate(() => window.__cargaB);
    await expect(dialogo(page)).toBeVisible();
    expect(await centimo(page)).toBe(40.01);
    expect((await deOtraCuenta(page))?.pending).toBe(true);
    expect((await leerNube(page)).escrituras).toBe(0);
    return;
  }
  expect((await deOtraCuenta(page))?.baseHeadSnapshotId, "la marca de la cuenta nueva sigue").toBe(base);
  expect((await page.evaluate(() => ensureDurableOutbox().get(durableOutboxId("u-ficticio"))))?.baseHeadSnapshotId, "lo de la anterior también").toBe(base);
  expect(await page.evaluate(() => durableResumeRecord?.baseHeadSnapshotId)).toBe(base);
  expect(await centimo(page)).toBe(40.01);
  expect((await leerNube(page)).escrituras).toBe(0);
});

// 1/1/2027 · La foto automática queda pendiente y, al volver, el hogar cambia algo sin sesión. Con la foto entera se ve que no es del hogar y no se pregunta; con
// solo la marca no se puede saber qué había, y se pregunta. En los dos casos lo cambiado llega a la nube.
for (const libro of [false, true]) for (const soloMarca of [false, true]) test(`foto automática pendiente${soloMarca ? " (solo la marca)" : ""} y un cambio sin sesión${libro ? " con otro libro importado" : ""}: ${soloMarca ? "se pregunta y, al reanudar," : "no se pregunta y"} el cambio llega`, async ({ page }) => {
  test.setTimeout(240000);
  const nube = await pendienteAutomatico(page);
  if (soloMarca) {
    await dejarSoloLaMarca(page);
    const queda = await pendiente(page);
    expect([queda.pending, queda.payload]).toEqual([true, undefined]);
  }
  await abrir(page, nube, { sinSesion: true });
  await anadir(page, fila("sin-sesion"));
  if (libro) await page.evaluate(() => { const d = JSON.parse(JSON.stringify(baseData)); d.metadata.sourceWorkbook = "otro.xlsx"; applyImportedWorkbookData(d, "otro.xlsx"); });
  await abrir(page, nube);
  if (soloMarca) {
    await expect(dialogo(page)).toBeVisible();
    await page.locator("#recoveryResumeSync").click();
  } else {
    await expect(dialogo(page)).toBeHidden();
    await enviar(page);
  }
  await expect.poll(async () => vigente(await leerNube(page)).partidas, { timeout: 20000 }).toEqual(["comun", "sin-sesion"]);
  await expect.poll(() => pendiente(page)).toBeFalsy();
  expect(await ids(page)).toEqual(["comun", "sin-sesion"]);
});
