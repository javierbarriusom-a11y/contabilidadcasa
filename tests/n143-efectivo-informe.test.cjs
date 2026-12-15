// N143 (15/12/2026, «sí» del hogar) · el informe de N26 lleva UNA cifra nueva: la parte del gasto variable de 12 meses que es «Efectivo». Solo agregados.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const M = require("../informe-uso-motor.js");
const Medidor = require("../medidor-utilidad.js");
const IDS = Medidor.FUNCIONES.map((f) => f.id);
const base = { meses: 13, movimientos: 640, pctPartida: 87, reglas: 21, recibos: null, nombres: null };
const dispositivo = { ancho: 390, alto: 844, instalada: false, nube: true, copiaDias: 12 };
const informe = (efectivo) => M.construir({ hoy: "2026-12-15", ids: IDS, medidor: { desde: "2026-11-01", meses: {} }, dispositivo, calidad: { ...base, efectivo } });

test("el motor copia décimas de %, movimientos y meses; sin dato queda null (no 0)", () => {
  assert.deepEqual(informe({ pct10: 83, mov: 14, meses: 12 }).dispositivos[0].calidad.efectivo, { pct10: 83, mov: 14, meses: 12 });
  assert.equal(informe(null).dispositivos[0].calidad.efectivo, null);
  assert.equal(informe({ pct10: null, mov: 0, meses: 0 }).dispositivos[0].calidad.efectivo.pct10, null);
});

test("PRIVACIDAD: ni un texto ni un importe se cuela por «efectivo» y el informe sigue pasando la comprobación", () => {
  const hostil = { pct10: 83, mov: 14, meses: 12, concepto: "REINT.CAJERO BBVA", importe: 300.5, ejemplo: "Mercadona" };
  const texto = M.aTexto(informe(hostil), IDS);
  assert.doesNotMatch(texto, /CAJERO|Mercadona|300/);
  assert.ok(M.soloAgregados(informe(hostil), IDS));
  assert.equal(M.leerTexto(texto, IDS).ok !== false, true);
});

test("views/informe-uso.js: calcula el % sobre el gasto variable operativo de 12 meses y deja null si no hay gasto", () => {
  const codigo = fs.readFileSync(path.join(__dirname, "..", "views/informe-uso.js"), "utf8");
  const ctx = { isoLocalDate: (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, isVariableOperationalTransaction: (r) => r.amount < 0 && ["Alimentacion", "Efectivo", "Otros gastos"].includes(r.category) };
  vm.createContext(ctx);
  vm.runInContext(`${codigo}\nthis.f = informeUsoEfectivo;`, ctx);
  const filas = [
    { date: "2026-12-01", amount: -100, category: "Efectivo" },
    { date: "2026-11-05", amount: -300, category: "Alimentacion" },
    { date: "2026-10-05", amount: -600, category: "Otros gastos" },
    { date: "2025-12-01", amount: -9999, category: "Efectivo" }, // fuera de los 12 meses (el límite es el 16/12/2025)
    { date: "2026-11-09", amount: -50, category: "Coche" }, // no es gasto variable operativo
  ];
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.f(filas, "2026-12-15"))), { pct10: 100, mov: 1, meses: 3 });
  assert.equal(ctx.f([{ date: "2026-12-01", amount: 500, category: "Nomina" }], "2026-12-15"), null);
});
