"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { resolver } = require("../pestana-tres-versiones.js");
const valor = (v) => ({ estado: "valor", valor: v });
const ausente = { estado: "ausente" };
const borrado = { estado: "borrado" };
const version = (dato, revision = "r1", unidad = "sobre:enero") =>
  ({ titular: "A", libro: "demo", generacion: "g1", revision, unidad, dato });
const caso = (b, l, g, unidad) => ({
  base: version(b, "r1", unidad), local: version(l, "r1", unidad), guardada: version(g, "r2", unidad),
});

for (const k of ["titular", "libro", "generacion", "unidad"]) {
  test("bloquea diferencias y ausencias de " + k + " incluso al elegir", () => {
    const entrada = caso(ausente, valor(0), borrado);
    const conflicto = resolver(entrada);
    for (const id of ["", "otra", " "]) {
      const distinta = { ...entrada.guardada, [k]: id };
      assert.equal(resolver({ ...entrada, guardada: distinta }).motivo, "ambito");
      assert.equal(resolver({ ...entrada, local: distinta }).motivo, "ambito");
      assert.equal(conflicto.elegir("local", distinta).motivo, "ambito");
    }
  });
}

test("un cambio, edición idéntica y borrado en los dos órdenes", () => {
  for (const dato of [valor(0), valor(null), valor(false), borrado, valor([1, 2])]) {
    for (const [a, b] of [[dato, ausente], [ausente, dato], [dato, dato]]) {
      assert.deepEqual(resolver(caso(ausente, a, b)), { estado: "propuesta", dato, revision: "r2" });
    }
  }
  assert.equal(resolver(caso(ausente, valor({ a: 1, b: 2 }), valor({ b: 2, a: 1 }))).estado, "propuesta");
  assert.equal(resolver(caso(ausente, valor([1, 2]), valor([2, 1]))).estado, "conflicto");
});

test("revisión de partida incorrecta o datos ilegibles no producen propuestas", () => {
  const entrada = caso(valor(1), valor(2), valor(3));
  assert.equal(resolver({ ...entrada, local: version(valor(2), "r0") }).motivo, "revision");
  for (const dato of [null, valor(NaN), valor({ importe: undefined }), { ...borrado, valor: 0 }]) {
    assert.equal(resolver({ ...entrada, local: version(dato) }).motivo, "dato");
  }
});

test("borrado frente a edición y dos destinos del mismo sobrante mantienen ambas versiones", () => {
  const primera = valor({ euros: 20, destino: "viaje", origen: "enero" });
  const segunda = valor({ euros: 20, destino: "ahorro", origen: "enero" });
  for (const [a, b] of [[primera, segunda], [segunda, primera], [primera, borrado], [borrado, primera]]) {
    const entrada = caso(valor({ euros: 20 }), a, b);
    const r = resolver(entrada);
    assert.equal(r.estado, "conflicto");
    assert.deepEqual(r.elegir("local", entrada.guardada).dato, a);
    assert.deepEqual(r.elegir("guardada", entrada.guardada).dato, b);
    assert.equal(r.elegir("cancelar", entrada.guardada).estado, "bloqueado");
    assert.equal(r.elegir("local", version(b, "r3")).motivo, "revisar");
    assert.equal(r.elegir("guardada", version(valor(0), "r2")).motivo, "revisar");
  }
});

const saldo = (a, b, total, extra = {}) => valor({
  balanceDate: "2026-12-29", balanceMode: "manual", manualCaixaBalance: a,
  manualMediolanumBalance: b, manualInitialCash: total, efectivoBalance: 40, ...extra,
});
const inicial = saldo(5, 6, 11);
const una = saldo(0.1, 6, 6.1);
const otra = saldo(5, 0.2, 5.2);
test("dos bancos en ambos órdenes suman al céntimo sin el efectivo", () => {
  for (const [a, b] of [[una, otra], [otra, una]]) {
    assert.deepEqual(resolver(caso(inicial, a, b, "balanceSettings")).dato, saldo(0.1, 0.2, 0.3));
  }
});

test("cambios de fecha, modo, total incoherente, banco ausente o efectivo exigen decidir", () => {
  const falta = saldo(5, 0, 5);
  delete falta.valor.manualMediolanumBalance;
  for (const dato of [falta, saldo(5, null, 5), saldo(5, 1, 7), saldo(5, 1, 6, { balanceDate: "2026-12-30" }),
    saldo(5, 1, 6, { balanceMode: "auto" }), saldo(5, 1, 6, { efectivoBalance: 0 }), saldo(7, 6, 13)]) {
    const r = resolver(caso(inicial, una, dato, "balanceSettings"));
    assert.equal(r.estado, "conflicto");
    assert.deepEqual(r.guardada, dato);
  }
});

test("el diálogo no puede cambiar la foto ni elegir contra una versión mutada", () => {
  const entrada = caso(ausente, valor({ pagos: [1] }), valor({ pagos: [2] }));
  const r = resolver(entrada);
  const releida = structuredClone(entrada.guardada);
  entrada.local.dato.valor.pagos.push(3);
  entrada.guardada.dato.valor.pagos.push(4);
  assert.throws(() => r.local.valor.pagos.push(5), TypeError);
  assert.throws(() => r.guardada.valor.pagos.push(6), TypeError);
  r.local = borrado;
  r.guardada = ausente;
  assert.equal(r.elegir("local", entrada.guardada).motivo, "revisar");
  assert.deepEqual(r.elegir("local", releida).dato, valor({ pagos: [1] }));
  assert.deepEqual(r.elegir("guardada", releida).dato, valor({ pagos: [2] }));
});
