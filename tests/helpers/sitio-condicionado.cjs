// El sitio construido con la puerta de cuenta puesta (tools/condicionar-sitio.mjs) y una nube FICTICIA que contesta por HTTP al SDK de verdad. Datos inventados.
const path = require("node:path");
const fs = require("node:fs");
const RAIZ = path.join(__dirname, "..", "..");
const CLAVE = "sb-zz-auth-token";
const sesion = (id) => ({ access_token: `de-${id}`, refresh_token: `r-${id}`, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id, aud: "authenticated", email: `${id}@example.com` } });

/** `nube.estado`: 200, un error, o "caido" (no contesta aunque el navegador diga que hay red). `nube.de(id)`: las tablas de esa cuenta. */
function crearNube() {
  const cuentas = {};
  return { estado: 200, auth: 200, adjuntos: new Map(), pedidos: [], de: (id) => (cuentas[id] ||= {}) };
}

function tabla(filas, req, url) {
  const p = url.searchParams, prefer = req.headers().prefer || "", metodo = req.method();
  const filtros = [...p].filter(([k, v]) => !["select", "order", "limit", "offset", "columns", "on_conflict"].includes(k) && /^(eq|neq)\./.test(v))
    .map(([k, v]) => (f) => (String(f[k]) === v.slice(v.indexOf(".") + 1)) === v.startsWith("eq"));
  const cumple = (f) => filtros.every((x) => x(f));
  let salida;
  if (metodo === "POST") {
    const nuevas = [].concat(req.postDataJSON()).map((f) => ({ created_at: new Date().toISOString(), ...f }));
    if (/merge-duplicates/.test(prefer)) nuevas.forEach((f) => { const i = filas.findIndex((g) => f.entity_id !== undefined && g.entity_id === f.entity_id); if (i >= 0) Object.assign(filas[i], f); else filas.push(f); });
    else if (url.pathname.endsWith("finance_source_heads") && filas.length) return { status: 409, json: { code: "23505", message: "duplicada" } };
    else filas.push(...nuevas);
    salida = nuevas;
  } else if (metodo === "PATCH") { salida = filas.filter(cumple); salida.forEach((f) => Object.assign(f, req.postDataJSON())); } else {
    salida = filas.filter(cumple);
    const [k, sentido] = (p.get("order") || "").split(".");
    if (k) salida = [...salida].sort((a, b) => String(a[k]).localeCompare(String(b[k])) * (sentido === "desc" ? -1 : 1));
    salida = salida.slice(Number(p.get("offset") || 0), p.has("limit") ? Number(p.get("offset") || 0) + Number(p.get("limit")) : undefined);
  }
  if (/vnd.pgrst.object/.test(req.headers().accept || "")) return salida.length === 1 ? { status: 200, json: salida[0] } : { status: 406, json: { code: "PGRST116", details: `The result contains ${salida.length} rows`, message: "no es una" } };
  return { status: metodo === "POST" ? 201 : 200, json: salida };
}

const registros = new WeakMap(); // por contexto: qué se pidió, qué contestó y qué errores hubo
async function servir(context, nube) {
  const registro = [];
  registros.set(context, registro);
  const corta = (url) => url.replace("https://zz.supabase.co", "").slice(0, 60);
  context.on("response", (r) => { if (r.url().includes("zz.supabase") || r.status() >= 400) registro.push(`${r.request().method()} ${corta(r.url())} ${r.status()}`); });
  context.on("requestfailed", (r) => registro.push(`FALLA ${corta(r.url())} ${r.failure()?.errorText}`));
  context.on("weberror", (e) => registro.push(`ERROR ${e.error().message.slice(0, 160)}`));
  context.on("console", (m) => { if (m.type() === "error") registro.push(`CONSOLA ${m.text().slice(0, 160)}`); });
  const { condicionarApp, NUEVOS } = await import("../../tools/condicionar-sitio.mjs");
  const { condicionarDeuda } = await import("../../tools/arranque-condicionado.mjs");
  const dist = (nombre) => fs.readFileSync(path.join(RAIZ, "dist", nombre), "utf8");
  const paginas = { "/": condicionarApp(dist("index.html")), "/debt-roadmap.html": condicionarDeuda(dist("debt-roadmap.html")), "/vacia.html": "<!doctype html>" };
  paginas["/index.html"] = paginas["/"];
  await context.route((url) => url.pathname in paginas, (ruta) => ruta.fulfill({ contentType: "text/html", body: paginas[new URL(ruta.request().url()).pathname] }));
  await context.route((url) => NUEVOS.includes(url.pathname.slice(1)), (ruta) => ruta.fulfill({ path: path.join(RAIZ, new URL(ruta.request().url()).pathname) }));
  await context.route((url) => url.pathname === "/supabase-config.js", (ruta) => ruta.fulfill({ contentType: "text/javascript", body: 'window.SUPABASE_CONFIG={url:"https://zz.supabase.co",anonKey:"prueba"};' }));
  await context.route("https://zz.supabase.co/**", async (ruta) => {
    const req = ruta.request(), url = new URL(req.url()), headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    if (req.method() === "OPTIONS") return ruta.fulfill({ status: 200, headers });
    const quien = (req.headers().authorization || "").replace("Bearer de-", "");
    nube.pedidos.push({ quien, metodo: req.method(), ruta: url.pathname, cuerpo: req.postData() || "" });
    if (nube.estado === "caido") return ruta.abort("internetdisconnected");
    if (nube.espera && url.pathname.startsWith("/rest/")) await nube.espera;
    if (nube.estado !== 200) return ruta.fulfill({ status: nube.estado, headers, json: { message: "prueba" } });
    if (url.pathname.startsWith("/auth/v1/")) {
      const que = url.pathname.split("/").pop();
      if (que === "user") return ruta.fulfill(nube.auth === 200 ? { headers, json: sesion(quien).user } : { status: nube.auth, headers, json: { message: "rechazada" } });
      if (que === "token") { const { email = "", refresh_token: r = "" } = req.postDataJSON(); return ruta.fulfill({ headers, json: sesion(email ? email.split("@")[0] : r.slice(2)) }); }
      return ruta.fulfill({ status: que === "logout" ? 204 : 200, headers, json: que === "logout" ? undefined : {} });
    }
    if (url.pathname.startsWith("/rest/v1/rpc/")) return ruta.fulfill({ status: 404, headers, json: { message: "sin rpc en la prueba" } });
    if (url.pathname.startsWith("/rest/v1/")) { const { status, json } = tabla(nube.de(quien)[url.pathname.split("/").pop()] ||= [], req, url); return ruta.fulfill({ status, headers, json }); }
    return ruta.fulfill({ status: 404, headers, json: {} });
  });
}

const esperarListo = (page, { sinNube = false } = {}) => page.waitForFunction((sinNube) => !document.documentElement.hidden && typeof canonicalDailyEngineRuns !== "undefined" && canonicalDailyEngineRuns.active?.rows?.length && typeof remoteLoadedUserId !== "undefined" && (remoteLoadedUserId || sinNube), sinNube, { timeout: 45000 });
/** Si no llega a estar lista, el error dice cómo estaba: en la CI es lo único que se puede leer. */
async function listo(page, opciones) {
  try { await esperarListo(page, opciones); } catch (error) {
    const como = await page.evaluate(() => ({ url: location.href, tapada: document.documentElement.hidden, app: typeof baseData, nube: typeof remoteLoadedUserId === "undefined" ? null : remoteLoadedUserId,
      chip: document.getElementById("syncBadge")?.textContent, aviso: document.getElementById("syncPanel")?.innerText?.slice(0, 400), titulo: document.querySelector("h1")?.textContent,
      marcas: Object.fromEntries(["cuenta-requiere-validacion", "cuenta-continuidad-local", "dueno-del-dispositivo", "cambio-de-cuenta"].map((k) => [k, localStorage.getItem(k)])) })).catch((e) => String(e));
    throw new Error(`No llegó a estar lista: ${JSON.stringify(como)}\nRed: ${JSON.stringify(registros.get(page.context())?.slice(-25))}\n${error.message}`);
  }
}
/** El estado que la nube tiene como vigente para esa cuenta. */
function vigente(nube, id) {
  const t = nube.de(id), cabeza = t.finance_source_heads?.[0]?.snapshot_id;
  return t.finance_state_snapshots?.find((s) => s.id === cabeza)?.state || null;
}
module.exports = { crearNube, servir, sesion, listo, vigente, CLAVE };
