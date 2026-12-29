"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { abrir } = require("../pestana-resolver.js");
const { closeMonth } = require("../canonical-month-close.js");

const version = (valor, revision = "r1", unidad = "prueba") => ({
  titular: "A", libro: "demo", generacion: "g1", unidad, revision, dato: { estado: "valor", valor },
});
function escenario() {
  const e = {
    base: version(1), local: version(2), vigente: version(3, "r2"),
    intentos: [], permite: () => true,
  };
  e.almacen = {
    leer: () => ({ estado: "leida", version: structuredClone(e.vigente) }),
    guardar(entrada) {
      e.intentos.push(entrada);
      if (entrada.guardada.revision !== e.vigente.revision) return { estado: "bloqueado", motivo: "revisar" };
      return { estado: "guardada", revision: "nueva" };
    },
  };
  return e;
}
test("cancelar o revisar inutiliza la vista previa sin persistir nada", async () => {
  const e = escenario();
  const vista = await abrir(e);
  const segunda = await vista.revisar();
  assert.equal((await vista.elegir("local")).motivo, "caducada");
  assert.equal(segunda.cancelar().estado, "cancelada");
  assert.equal((await segunda.elegir("guardada")).motivo, "cancelada");
  assert.equal(e.intentos.length, 0);
});
test("una tercera edición se presenta sin repetir la elección ni aceptar un doble clic", async () => {
  const e = escenario();
  const vista = await abrir(e);
  e.vigente = version(4, "r3");
  const pendiente = vista.elegir("local");
  assert.equal((await vista.elegir("guardada")).motivo, "guardando");
  const nueva = await pendiente;
  assert.equal(nueva.actualizada, true);
  assert.equal(nueva.guardada.valor, 4);
  assert.equal(e.intentos.length, 1);
  nueva.guardada.valor = 500;
  e.local.dato.valor = 500;
  assert.equal((await nueva.elegir("guardada")).estado, "guardada");
  assert.equal(e.intentos[1].local.dato.valor, 2);
  assert.equal(e.intentos[1].guardada.dato.valor, 4);
});
test("la propuesta automática exige confirmación expresa y sesión vigente", async () => {
  const e = escenario();
  e.vigente = e.base;
  let acceso = true;
  e.permite = () => acceso;
  const vista = await abrir(e);
  assert.equal(vista.propuesta.valor, 2);
  assert.equal((await vista.elegir("local")).motivo, "opcion");
  acceso = false;
  assert.equal((await vista.elegir("propuesta")).motivo, "acceso");
  assert.equal(e.intentos.length, 0);
});
test("ninguna opción genérica puede descartar el cierre concurrente", async () => {
  const e = escenario(), unidad = "contratos-pagos-cierres";
  const b = { debtContracts: [{ id: "A", currentPayment: 20 }], debtLiquidations: [], monthClosures: [],
    incomeActuals: {}, expenseActuals: {}, "debt-capital-snapshot-at-close": null };
  const monthKey = "2026-12", closedAt = "2026-12-29T09:00:00Z";
  e.base = version(b, "r1", unidad);
  e.local = version({ ...b, debtContracts: [{ id: "A", currentPayment: 30 }] }, "r1", unidad);
  e.vigente = version({ ...closeMonth(b, monthKey, { closedAt }),
    "debt-capital-snapshot-at-close": { monthKey, closedAt, total: 450 } }, "r2", unidad);
  const vista = await abrir(e);
  for (const opcion of ["local", "guardada"]) assert.equal((await vista.elegir(opcion)).motivo, "conciliar-cierre");
  assert.equal(e.intentos.length, 0);
});

test("retirar el permiso durante la lectura impide entregar las alternativas", async () => {
  const e = escenario();
  let acceso = true;
  e.permite = () => acceso;
  const leer = e.almacen.leer;
  e.almacen.leer = async () => { acceso = false; return leer(); };
  assert.deepEqual(await abrir(e), { estado: "bloqueado", motivo: "acceso" });
  assert.equal(e.intentos.length, 0);
});

test("si falla el almacenamiento se conserva el borrador para revisar desde cero", async () => {
  const e = escenario();
  const guardar = e.almacen.guardar;
  e.almacen.guardar = async () => { throw new Error("Sin espacio"); };
  const vista = await abrir(e);
  assert.equal((await vista.elegir("local")).motivo, "almacen");
  assert.equal((await vista.elegir("local")).motivo, "caducada");
  assert.equal(e.local.dato.valor, 2);
  e.almacen.guardar = guardar;
  const nueva = await abrir(e);
  assert.equal((await nueva.elegir("local")).estado, "guardada");
  assert.equal(e.intentos.length, 1);
});
