// N61 (D-N72, 4/12/2026) · la Previsión v2 en tres preguntas: ¿Llego?, ¿Por qué ha cambiado?, ¿Me fío? El plan B (WP-38) y el mapa
// anual de pagos grandes (WP-49) pasan a «Más herramientas de previsión», plegado: no se retira nada. Lo de pantalla lo recorre la e2e
// «N61 · previsión en tres preguntas» (qa1); aquí, el cableado que no debe perderse.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

test("las tres preguntas, en orden: ¿Llego? con la cifra y el gráfico, ¿Por qué ha cambiado?, ¿Me fío?", () => {
  const vista = read("views/prevision-v2.js");
  const html = vista.slice(vista.indexOf("function previsionV2Html("));
  const llego = html.indexOf('id="prevV2PreguntaLlego">¿Llego?</p>');
  const hero = html.indexOf("previsionV2HeroHtml(", llego);
  const porQue = html.indexOf('pregunta("PorQue", "¿Por qué ha cambiado?"');
  const meFio = html.indexOf('pregunta("MeFio", "¿Me fío?"');
  assert.ok(llego > 0 && hero > llego && porQue > hero && meFio > porQue, "¿Llego? (con la cifra) → ¿Por qué? → ¿Me fío?");
  // «Qué ha cambiado» sale de la cifra principal y abre «¿Por qué ha cambiado?»: no se pinta dos veces.
  assert.match(vista, /cambios === false \? "" : previsionV2CambioHtml\(/);
  assert.match(html, /cambios: false/);
  // Una pregunta sin nada dentro no deja un título suelto.
  assert.match(html, /const pregunta = \(id, texto, cuerpo\) => \(cuerpo\.trim\(\) \?/);
  // Lo que antes eran tres enlaces al pie: la calidad del dato va con «¿Me fío?»; abajo queda solo «Ver todo el detalle».
  assert.match(html, /Rango probable, calidad del dato y acierto de la caja/);
});

test("«Más herramientas»: plan B y mapa dentro, vuelven a su sitio sin la v2, se abre al saltar el plan B y desde los enlaces", () => {
  const vista = read("views/prevision-v2.js");
  assert.match(vista, /const PREVISION_V2_HERRAMIENTAS = \["planBCard", "mapaPagosCard"\];/);
  const fn = vista.slice(vista.indexOf("function previsionV2Herramientas("), vista.indexOf("function previsionV2AbrirHerramienta("));
  assert.match(fn, /if \(planB && puente\) puente\.before\(planB\);/, "sin la v2, el plan B vuelve antes del puente");
  assert.match(fn, /if \(mapa && puente\) puente\.after\(mapa\);/, "y el mapa, después");
  assert.match(fn, /⚠ se cumple vuestro plan B/);
  assert.match(fn, /\(salta && !previsionV2HerramientasSaltaba\) \|\| previsionV2HerramientasAbierto/, "se abre al pasar a «salta», no en cada repintado");
  const render = vista.slice(vista.indexOf("function previsionV2Render("), vista.indexOf("function previsionV2Render(") + 1500);
  assert.match(render, /previsionV2Herramientas\(false\)/);
  assert.match(render, /previsionV2Herramientas\(true\)/);
  assert.match(vista, /previsionV2AbrirHerramienta\("mapaPagosCard"\)/, "el enlace al mapa abre el desplegable");
  assert.match(read("contingencia-ui.js"), /\[data-planb-aviso-ver\][\s\S]{0,160}previsionV2AbrirHerramienta\?\.\("planBCard"\)/, "el aviso de Cierre abre el plan B");
  // El desplegable se pinta antes que el plan B (renderPlanPrevision): renderPlanB lo avisa después, si no, nunca sabría que salta.
  assert.match(read("contingencia-ui.js"), /if \(qs\("prevV2Herramientas"\)\) globalThis\.previsionV2Herramientas\?\.\(true\);/);
});

test("estilos en el tema v2: la tabla del contraste cabe en escritorio y en móvil se desplaza dentro de su tarjeta", () => {
  const css = read("tema-v2.css");
  for (const sel of [".prev-v2-pregunta", ".prev-v2-pregunta-titulo", ".prev-v2-herramientas", ".prev-v2-porque", ".prev-v2-contraste .table-wrap"]) {
    assert.ok(css.includes(`:root[data-tema="v2"] ${sel}`) || css.includes(sel), sel);
  }
  assert.match(css, /@media \(min-width: 900px\)[\s\S]*?\.prev-v2-contraste-tabla[\s\S]*?min-width: 0/);
  assert.match(read("index.html"), /tema-v2\.css\?v=(?:20261215n162|20261214n145|20261214n149|20261204n61|20261204n31|20261208n115|20261209audit|20261209diseno|20261209campos|20261210n75|20261210dianas|20261209hoymovil)/); // y a 20261204n31 con N31
});
