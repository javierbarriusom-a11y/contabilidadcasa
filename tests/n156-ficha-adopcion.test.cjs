// N156 (14/12/2026): la ficha de adopción ordena, no decide. Datos de ejemplo inventados; ningún dato real del hogar.
const test = require("node:test");
const assert = require("node:assert/strict");
const Informe = require("../informe-uso-motor.js");
const Medidor = require("../medidor-utilidad.js");
const IDS = Medidor.FUNCIONES.map((f) => f.id);

const disp = (desde) => ({ ancho: 390, alto: 844, instalada: false, nube: true, copiaDias: 3, desde });
function texto({ generado, desde, uso, dispositivos = 1 }) {
  const informe = Informe.construir({
    hoy: generado,
    ids: IDS,
    medidor: { desde, meses: uso, alturas: [] },
    dispositivo: disp(desde),
    calidad: { meses: 12, movimientos: 100, pctPartida: 80, reglas: 5, recibos: null, nombres: null },
  });
  while (informe.dispositivos.length < dispositivos) informe.dispositivos.push(informe.dispositivos[0]);
  return Informe.aTexto(informe, IDS);
}
const fila = (v) => ({ vistas: v[0], acciones: v[1], diasAccion: v[2], descartes: v[3], deshechos: 0 });

async function modulo() {
  return import("../tools/ficha-adopcion.mjs");
}

test("con menos de 14 días de datos nada se interpreta", async () => {
  const { leerInformes, construirFicha } = await modulo();
  const { informes } = leerInformes(texto({ generado: "2026-12-20", desde: "2026-12-10", uso: { "2026-12": { "hoy-v2": fila([30, 10, 8, 0]) } } }));
  const ficha = construirFicha(informes);
  assert.equal(ficha.diasDatos, 10);
  assert.ok(ficha.filas.every((f) => f.veredicto === "Aún no se puede interpretar"));
});

test("un solo dispositivo nunca da «Retirar», aunque haya 0 vistas y mucho tiempo", async () => {
  const { leerInformes, construirFicha } = await modulo();
  const { informes } = leerInformes(texto({ generado: "2027-01-14", desde: "2026-10-01", uso: { "2026-12": { "hoy-v2": fila([30, 10, 8, 0]) } } }));
  const ficha = construirFicha(informes);
  assert.ok(ficha.diasDatos >= 60);
  assert.ok(!ficha.filas.some((f) => f.veredicto.startsWith("Retirar")));
  const sinUso = ficha.filas.find((f) => f.id === "kit-entidad");
  assert.equal(sinUso.veredicto, "Preguntar");
});

test("con dos dispositivos, ≥ 60 días y 0 vistas sale «Retirar (candidata)»; con uso, Mantener o Plegar", async () => {
  const { leerInformes, construirFicha } = await modulo();
  const { informes } = leerInformes(texto({
    generado: "2027-01-14", desde: "2026-10-01", dispositivos: 2,
    uso: { "2026-12": { "hoy-v2": fila([30, 10, 8, 0]), "movimientos-v2": fila([12, 0, 0, 1]) } },
  }));
  const ficha = construirFicha(informes);
  const por = (id) => ficha.filas.find((f) => f.id === id).veredicto;
  assert.equal(ficha.dispositivos, 2);
  assert.equal(por("kit-entidad"), "Retirar (candidata)");
  assert.equal(por("hoy-v2"), "Mantener");
  assert.equal(por("movimientos-v2"), "Plegar");
});

test("el Markdown dice sus límites y no emite nada fuera de la tabla y las notas; un texto ajeno se rechaza", async () => {
  const { leerInformes, construirFicha, aMarkdown } = await modulo();
  const { informes, errores } = leerInformes(`${texto({ generado: "2026-12-20", desde: "2026-10-01", uso: { "2026-12": { "hoy-v2": fila([30, 10, 8, 0]) } } })}\nesto no es un informe`);
  assert.equal(informes.length, 1);
  assert.equal(errores.length, 1);
  const md = aMarkdown(construirFicha(informes, { capacidades: 120 }), { fecha: "2026-12-20" });
  assert.match(md, /^## Ficha de adopción · 2026-12-20/);
  assert.match(md, /Un solo dispositivo: la ficha no propone retirar nada/);
  assert.match(md, /no tienen vínculo con el medidor/);
  assert.match(md, /\| Función \| Vistas \|/);
});
