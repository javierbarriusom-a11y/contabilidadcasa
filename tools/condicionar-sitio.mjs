// Genera, a partir de `dist`, el sitio con la puerta de cuenta puesta, en `dist-condicionado`. NO se publica: `pages.yml` y `build-public-site.mjs` no lo usan. Sirve para probar la conexión completa.
//   npm run build:site && node tools/condicionar-sitio.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { condicionar, condicionarDeuda, PUERTA } from "./arranque-condicionado.mjs";

/** Piezas que hoy no van en `dist`, en el orden en que se cargan. */
export const PIEZAS = ["puerta-cuenta.js", "cuenta-apartada.js", "transicion-cuenta.js", "validar-cuenta.js", "inicio-cuenta.js", "salidas-cuenta.js", "arranque-app.js"];
export const NUEVOS = [...PIEZAS, "puerta-deuda.js", "cambio-cuenta.js", "cambio-cuenta.html"];

export function condicionarApp(html) {
  const pagina = condicionar(html, { enLinea: 6 });
  const de = (nombre) => pagina.guiones.find((una) => una.includes(`src="${nombre}`)).replace(" defer", "");
  const previas = [de("vendor/supabase-js-"), de("supabase-config.js"), ...PIEZAS.map((una) => `<script src="${una}"></script>`).filter((una) => una !== PUERTA)];
  const lista = JSON.stringify(pagina.guiones).replaceAll("<", "\\u003c");
  const partes = pagina.html.split("</body>");
  if (partes.length !== 2) throw new Error("Estructura inesperada de index.html");
  return `${partes[0]}<script type="application/json" id="guionesRetenidos">${lista}</script>\n${previas.join("\n")}\n</body>${partes[1]}`;
}

/** Sin esto, sin red no abriría: la puerta tiene que estar en la caché, y con ella `supabase-config.js`, que hoy no está porque la app publicada abre sin él. */
export function condicionarCache(sw) {
  const marca = '"./debt-roadmap.html",';
  if (sw.split(marca).length !== 2) throw new Error("Estructura inesperada de service-worker.js");
  return sw.replace(marca, `${marca}${[...NUEVOS, "supabase-config.js"].map((una) => `"./${una}",`).join("")}`);
}

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export function generar(salida = path.join(raiz, "dist-condicionado")) {
  const dist = path.join(raiz, "dist");
  fs.rmSync(salida, { recursive: true, force: true });
  fs.cpSync(dist, salida, { recursive: true });
  NUEVOS.forEach((una) => fs.copyFileSync(path.join(raiz, una), path.join(salida, una)));
  const cambiar = (nombre, como) => fs.writeFileSync(path.join(salida, nombre), como(fs.readFileSync(path.join(dist, nombre), "utf8")));
  cambiar("index.html", condicionarApp);
  cambiar("debt-roadmap.html", condicionarDeuda);
  cambiar("service-worker.js", condicionarCache);
  return salida;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) generar();
