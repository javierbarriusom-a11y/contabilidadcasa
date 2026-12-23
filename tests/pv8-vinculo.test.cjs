"use strict";
// PV-8 · el vínculo entre un vencimiento y su movimiento (23/12/2026). Datos ficticios. Contrato A: cuenta y divisa conocidas e iguales en los dos lados.
const test = require("node:test");
const assert = require("node:assert/strict");
const V = require("../canonical-vencimientos.js");

const SERIE = "expense|hogar";
const poliza = (x = {}) => ({ id: "p1", name: "Seguro hogar", renewalDate: "2027-03-05", premium: 410, ...x });
const evento = (x = {}) => ({ serie: SERIE, mes: "2027-03", date: "2027-03-08", label: "Seguro hogar", kind: "outflow", amount: 410, accountId: "checking", ...x });
const cargo = (fecha, cuenta, serie = SERIE) => ({ serie, fecha, cuenta });
const cuentas = (...pares) => pares.reduce((g, [tipo, id, cuenta]) => V.confirmarCuenta(g, { tipo, id, cuenta }).estado, null);
const CONFIRMADAS = cuentas(["partida", SERIE, "santander"], ["seguro", "p1", "santander"]);
const entrada = (x = {}) => ({ guardado: CONFIRMADAS, vencimientos: V.vencimientosDeSeguros([poliza()], { desde: "2027-01", hasta: "2027-12" }), eventos: [evento()], divisa: "EUR", ...x });
const enlace = (x = {}) => ({ origen: { tipo: "seguro", id: "p1", mes: "2027-03" }, destino: { serie: SERIE, mes: "2027-03" }, ...x });

test("con las dos cuentas confirmadas y la divisa declarada, el vínculo acredita «incluido» y aguanta guardar y leer", () => {
  const r = V.vincular(entrada(), enlace());
  assert.equal(r.ok, true);
  assert.equal(r.resultado.estado, "incluido");
  const otra = V.preparar(entrada({ guardado: JSON.stringify(r.estado) }));
  assert.equal(V.clasificar(otra.datos).resultados[0].estado, "incluido");
  assert.deepEqual(CONFIRMADAS.vinculos, [], "no cambia lo que recibe");
});

test("sin divisa, sin cuenta de un lado o con cuentas distintas no se vincula, y dice qué falta", () => {
  const falla = (x) => { const r = V.vincular(entrada(x), enlace()); assert.equal(r.ok, false); assert.equal("estado" in r, false); return [r.motivo, r.resultado.faltan, r.resultado.contradice]; };
  assert.deepEqual(falla({ divisa: "" }), ["faltan-datos", ["divisa"], []]);
  assert.deepEqual(falla({ guardado: cuentas(["seguro", "p1", "santander"]) }), ["faltan-datos", ["cuenta"], []], "la genérica del motor no vale");
  assert.deepEqual(falla({ guardado: cuentas(["partida", SERIE, "santander"]) }), ["faltan-datos", ["cuenta"], []]);
  assert.deepEqual(falla({ guardado: cuentas(["partida", SERIE, "santander"], ["seguro", "p1", "bbva"]) }), ["vinculo-contradictorio", [], ["cuenta"]]);
  assert.deepEqual(falla({ eventos: [evento({ amount: 410.01 })] }), ["vinculo-contradictorio", [], ["importe"]]);
});

test("un vencimiento y un movimiento solo admiten un vínculo; otro no lo sustituye", () => {
  const guardado = V.confirmarCuenta(V.vincular(entrada(), enlace()).estado, { tipo: "seguro", id: "p2", cuenta: "santander" }).estado;
  const vencimientos = V.vencimientosDeSeguros([poliza(), poliza({ id: "p2" })], { desde: "2027-01", hasta: "2027-12" });
  const datos = entrada({ guardado, vencimientos });
  assert.equal(V.vincular(datos, enlace()).motivo, "vencimiento-ya-vinculado");
  assert.equal(V.vincular(datos, enlace({ origen: { tipo: "seguro", id: "p2", mes: "2027-03" } })).motivo, "movimiento-ya-vinculado");
});

test("no se vincula con lo que no está ni con datos malformados", () => {
  assert.equal(V.vincular(entrada({ eventos: [] }), enlace()).motivo, "vinculo-huerfano");
  assert.equal(V.vincular(entrada({ vencimientos: [] }), enlace()).motivo, "vencimiento-no-encontrado");
  assert.equal(V.vincular(entrada(), enlace({ destino: { serie: "", mes: "2027-03" } })).motivo, "datos-no-validos");
  assert.equal(V.vincular(entrada(), {}).motivo, "datos-no-validos");
});

test("un pago movido al mes siguiente se vincula por su mes de origen", () => {
  assert.equal(V.vincular(entrada({ eventos: [evento({ date: "2027-04-04" })] }), enlace()).ok, true);
});

test("deshacer: quitar devuelve lo quitado y se puede volver a poner; también saca de un vínculo repetido", () => {
  const { estado } = V.vincular(entrada(), enlace());
  const r = V.desvincular(estado, enlace().origen);
  assert.deepEqual(r.estado, CONFIRMADAS);
  assert.deepEqual(V.vincular(entrada({ guardado: r.estado }), r.quitados[0]).estado, estado);
  assert.equal(V.desvincular(r.estado, enlace().origen).motivo, "sin-vinculo");
  const doble = { ...estado, vinculos: [...estado.vinculos, ...estado.vinculos] };
  assert.equal(V.desvincular(doble, enlace().origen).estado.vinculos.length, 0);
});

test("lo guardado que no se entiende no se da por vacío: nada escribe encima", () => {
  for (const [guardado, motivo] of [["{roto", "ilegible"], ["[]", "ilegible"], [{ version: 2, vinculos: [], cuentas: [] }, "otra-version"], [{ version: 1, vinculos: {} }, "ilegible"], [0, "ilegible"]]) {
    for (const r of [V.leerEstado(guardado), V.preparar({ guardado }), V.vincular(entrada({ guardado }), enlace()), V.desvincular(guardado, enlace().origen), V.confirmarCuenta(guardado, { tipo: "seguro", id: "p1", cuenta: "bbva" })]) assert.deepEqual(r, { ok: false, motivo });
  }
  assert.deepEqual(V.leerEstado("").estado, { version: 1, vinculos: [], cuentas: [] });
});

test("la cuenta se propone por el último cargo con cuenta elegida; lo que no se eligió no es prueba", () => {
  const de = (...m) => V.proponerCuentas(m)[SERIE];
  assert.deepEqual(de(cargo("2026-03-05", "bbva"), cargo("2026-09-05", "santander")), { cuenta: "santander", fecha: "2026-09-05", cambio: true, posterioresSinCuenta: 0 });
  assert.deepEqual(de(cargo("2026-03-05", "santander"), cargo("2026-09-05", undefined)), { cuenta: "santander", fecha: "2026-03-05", cambio: false, posterioresSinCuenta: 1 });
  assert.equal(de(cargo("2026-03-05", "bbva"), cargo("2026-03-05", "santander")).cuenta, "", "dos el mismo día");
  assert.equal(de(cargo("2026-03-05", "checking")).cuenta, "");
  assert.deepEqual(V.proponerCuentas([cargo("5/3/2026", "bbva"), cargo("2026-03-05", "bbva", "")]), {});
  assert.equal(V.vincular(entrada({ guardado: null, movimientos: [cargo("2026-03-05", "santander")] }), enlace()).motivo, "faltan-datos", "proponer no es confirmar");
});

test("si el último cargo salió de otra cuenta, la confirmada queda en duda y deja de acreditar", () => {
  const guardado = V.vincular(entrada(), enlace()).estado;
  const p = V.preparar(entrada({ guardado, movimientos: [cargo("2027-02-05", "bbva")] }));
  assert.deepEqual(p.enDuda, [SERIE]);
  assert.equal(V.clasificar(p.datos).resultados[0].estado, "no-comprobable");
  assert.deepEqual(V.preparar(entrada({ guardado, movimientos: [cargo("2027-02-05", "santander")] })).enDuda, []);
});

test("cuentas: confirmar otra vez la sustituye, vacía la retira, genérica o malformada no entra y repetida no vale", () => {
  const una = cuentas(["seguro", "p1", "bbva"], ["seguro", "p1", "santander"]);
  assert.deepEqual(una.cuentas, [{ tipo: "seguro", id: "p1", cuenta: "santander" }]);
  assert.deepEqual(V.confirmarCuenta(una, { tipo: "seguro", id: "p1", cuenta: "" }).estado.cuentas, []);
  for (const cuenta of ["checking", " bbva", null, undefined, 3]) assert.equal(V.confirmarCuenta(una, { tipo: "seguro", id: "p1", cuenta }).motivo, "datos-no-validos");
  const repetida = { ...CONFIRMADAS, cuentas: [...CONFIRMADAS.cuentas, { tipo: "seguro", id: "p1", cuenta: "bbva" }] };
  assert.equal(V.vincular(entrada({ guardado: repetida }), enlace()).motivo, "faltan-datos");
});

test("seguros: cada aniversario desde el declarado, prima sin rellenar desconocida y sin identificador no comprobable", () => {
  const meses = (p, desde, hasta) => V.vencimientosDeSeguros([p], { desde, hasta }).map((v) => [v.mes, v.importe, v.estimado]);
  assert.deepEqual(meses(poliza({ renewalDate: "2025-03-05" }), "2026-12", "2028-04"), [["2027-03", 410, true], ["2028-03", 410, true]]);
  assert.deepEqual(meses(poliza({ renewalDate: "2028-03-05" }), "2027-01", "2027-12"), [], "antes del declarado no hay ninguno");
  assert.deepEqual(meses(poliza({ premium: 0 }), "2027-03", "2027-03"), [["2027-03", null, false]]);
  assert.deepEqual(V.vencimientosDeSeguros([poliza({ renewalDate: "" }), null, 4], { desde: "2027-01", hasta: "2027-12" }), []);
  const sinId = V.preparar(entrada({ vencimientos: V.vencimientosDeSeguros([poliza({ id: undefined })], { desde: "2027-01", hasta: "2027-12" }) }));
  assert.equal(V.clasificar(sinId.datos).resultados[0].estado, "no-comprobable");
});
