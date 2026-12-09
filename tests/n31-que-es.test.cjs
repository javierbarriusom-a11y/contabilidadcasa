// N31 · «¿Qué es esto?» (D-N74 C2, 4/12/2026). Los términos de Hoy y de Plan › Previsión que quien solo consulta no tiene por qué conocer
// llevan un subrayado de puntos y, al tocarlos, una línea debajo. Lo de pantalla lo recorre la e2e «N31 · ¿qué es esto?» (qa1); aquí, las
// definiciones (que no se pierdan ni crezcan sin control), el botón y el cableado.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const QueEs = require("../views/que-es.js");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("seis términos, cada uno con una sola frase corta y sin cifras del hogar (solo el suelo inicial, que es de la app)", () => {
  assert.deepEqual(Object.keys(QueEs.TERMINOS), ["disponible", "suelo", "reserva", "libre", "colchon", "partida"]);
  for (const [id, texto] of Object.entries(QueEs.TERMINOS)) {
    assert.ok(texto.length <= 200, `${id}: una línea, no un párrafo (${texto.length})`);
    assert.match(texto, /\.$/, `${id}: termina en punto`);
    assert.doesNotMatch(texto.replace(QueEs.SUELO_INICIAL, ""), /\d/, `${id}: sin cifras («en vuestro caso» queda fuera de C2)`);
  }
  // El suelo inicial es el mismo que usa el cálculo de Hoy.
  assert.match(read("canonical-home-margin.js"), /const DEFAULT_LIQUIDITY_FLOOR = 1500;/);
  assert.equal(QueEs.SUELO_INICIAL, "1.500 €");
  assert.match(QueEs.TERMINOS.suelo, /1\.500 €/);
  assert.match(QueEs.TERMINOS.disponible, /la menor de las dos/, "como canonical-home-margin.js: la menor de hoy y fin de mes");
  assert.match(QueEs.TERMINOS.reserva, /no cambia lo disponible/);
});

test("el botón: un <button> con su término, cerrado; un id desconocido deja el texto tal cual", () => {
  assert.equal(QueEs.boton("suelo", "suelo inicial"), '<button type="button" class="que-es" data-que-es="suelo" aria-expanded="false">suelo inicial</button>');
  assert.equal(QueEs.boton("no-existe", "texto"), "texto");
  // En un título que viene de un motor: la primera vez, palabra entera, sin distinguir mayúsculas.
  assert.equal(QueEs.marcar("Construir colchón antes de acelerar", "colchon", "colchón"), `Construir ${QueEs.boton("colchon", "colchón")} antes de acelerar`);
  assert.equal(QueEs.marcar("Previsión: el Colchón baja", "colchon", "colchón"), `Previsión: el ${QueEs.boton("colchon", "Colchón")} baja`);
  assert.equal(QueEs.marcar("Sin colchones", "colchon", "colchón"), "Sin colchones", "solo la palabra entera");
  assert.equal(QueEs.marcar("Nada que ver", "colchon", "colchón"), "Nada que ver");
});

test("cableado: Hoy (disponible, suelo, reserva, colchón) y Previsión (suelo, de verdad libre, partida), con el texto tal cual si falta el fichero", () => {
  const hoy = read("views/hoy-v2.js");
  assert.match(hoy, /const hoyV2QueEs = \(id, texto\) => \(typeof queEs === "function" \? queEs\(id, texto\) : texto\);/);
  assert.equal((hoy.match(/hoyV2QueEs\("disponible", kicker\)/g) || []).length, 2, "la cifra de Hoy, con y sin cálculo");
  assert.match(hoy, /Sin bajar del \$\{hoyV2QueEs\("suelo", "suelo"\)\}/);
  assert.match(hoy, /hoyV2QueEs\("reserva", "Reserva protegida"\)/);
  assert.match(hoy, /<strong>\$\{hoyV2QueEsEn\(escapeHtml\(item\.title\), "colchon", "colchón"\)\}<\/strong>/, "«Decidir esta semana»: el colchón en el título");
  const prev = read("views/prevision-v2.js");
  assert.match(prev, /const previsionV2QueEs = \(id, texto\) => \(typeof queEs === "function" \? queEs\(id, texto\) : texto\);/);
  assert.match(prev, /const suelo = previsionV2QueEs\("suelo", inicial \? "suelo inicial" : "suelo"\);/);
  assert.equal((prev.match(/previsionV2QueEs\("libre", "De verdad libre"\)/g) || []).length, 2);
  assert.match(prev, /previsionV2QueEs\("partida", "partidas"\)/);
  const vista = read("views/que-es.js");
  assert.match(vista, /\}, true\);/, "en captura: tocar el término no activa la tarjeta que lo contiene");
  assert.match(vista, /FinanceMedidor\?\.anotar\?\.\("que-es", "accion"\)/);
  assert.doesNotMatch(vista, /<h[1-6]/, "XGO-01: sin titulares");
  assert.match(read("medidor-utilidad.js"), /\{ id: "que-es", nombre: "¿Qué es esto\?"/);
  const html = read("index.html");
  assert.ok(html.indexOf("views/que-es.js?v=20261209copy") < html.indexOf("views/hoy-v2.js?v="), "antes de Hoy");
  assert.match(read("tools/build-public-site.mjs"), /^  "views\/que-es\.js",$/m);
  assert.match(read("service-worker.js"), /^  "\.\/views\/que-es\.js",$/m);
  assert.match(read("tema-v2.css"), /:root\[data-tema="v2"\] \.que-es \{[\s\S]*?text-decoration: underline dotted;/);
});
