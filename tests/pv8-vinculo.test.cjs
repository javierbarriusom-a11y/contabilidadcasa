"use strict";
// PV-8 · el vínculo entre un vencimiento y su movimiento (23/12/2026). Datos ficticios. Contrato A: cuenta y divisa conocidas e iguales en los dos lados.
const test = require("node:test");
const assert = require("node:assert/strict");
const V = require("../canonical-vencimientos.js");

const SERIE = "expense|hogar";
const poliza = (x = {}) => ({ id: "p1", name: "Seguro hogar", renewalDate: "2027-03-05", premium: 410, ...x });
const evento = (x = {}) => ({ serie: SERIE, mes: "2027-03", date: "2027-03-08", label: "Seguro hogar", kind: "outflow", amount: 410, accountId: "checking", ...x });
const cargo = (fecha, cuenta, serie = SERIE) => ({ serie, fecha, cuenta });
const cuentas = (...pares) => pares.reduce((g, [tipo, id, cuenta, visto]) => V.confirmarCuenta(g, { tipo, id, mes: "2027-03", cuenta, visto }).estado, null);
const CONFIRMADAS = cuentas(["partida", SERIE, "santander"], ["seguro", "p1", "santander"]);
const entrada = (x = {}) => ({ guardado: CONFIRMADAS, vencimientos: V.vencimientosDeSeguros([poliza()], { desde: "2027-01", hasta: "2027-12" }), eventos: [evento()], movimientos: [], divisa: "EUR", ...x });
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
  assert.deepEqual(falla({ divisa: undefined }), ["faltan-datos", ["divisa"], []], "omitirla no es euros");
  assert.deepEqual(falla({ divisa: undefined, eventos: [evento({ currency: "EUR" })], vencimientos: [{ ...entrada().vencimientos[0], divisa: "EUR" }] }), ["faltan-datos", ["divisa"], []], "ni la que traigan los datos");
  assert.deepEqual(falla({ guardado: cuentas(["seguro", "p1", "santander"]), eventos: [evento({ accountId: "santander" })] }), ["faltan-datos", ["cuenta"], []], "una cuenta concreta sin confirmar tampoco");
  assert.deepEqual(falla({ guardado: cuentas(["seguro", "p1", "santander"]) }), ["faltan-datos", ["cuenta"], []], "la genérica del motor no vale");
  assert.deepEqual(falla({ guardado: cuentas(["partida", SERIE, "santander"]) }), ["faltan-datos", ["cuenta"], []]);
  assert.deepEqual(falla({ guardado: cuentas(["partida", SERIE, "santander"], ["seguro", "p1", "bbva"]) }), ["vinculo-contradictorio", [], ["cuenta"]]);
  assert.deepEqual(falla({ eventos: [evento({ amount: 410.01 })] }), ["vinculo-contradictorio", [], ["importe"]]);
});

test("un vencimiento y un movimiento solo admiten un vínculo; otro no lo sustituye", () => {
  const guardado = V.confirmarCuenta(V.vincular(entrada(), enlace()).estado, { tipo: "seguro", id: "p2", mes: "2027-03", cuenta: "santander" }).estado;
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
  for (const [guardado, motivo] of [["{roto", "ilegible"], ["[]", "ilegible"], [{ version: 2, vinculos: [], cuentas: [] }, "otra-version"], [{ version: 1, vinculos: {}, cuentas: [] }, "ilegible"], [{ version: 1, vinculos: [], cuentas: {} }, "ilegible"], [{ vinculos: [], cuentas: [] }, "otra-version"], [0, "ilegible"]]) {
    for (const r of [V.leerEstado(guardado), V.preparar({ guardado }), V.vincular(entrada({ guardado }), enlace()), V.desvincular(guardado, enlace().origen), V.confirmarCuenta(guardado, { tipo: "seguro", id: "p1", mes: "2027-03", cuenta: "bbva" })]) assert.deepEqual(r, { ok: false, motivo });
  }
  assert.deepEqual(V.leerEstado("").estado, { version: 1, vinculos: [], cuentas: [] });
});

test("la cuenta se propone por el último cargo con cuenta elegida; lo que no se eligió no es prueba", () => {
  const de = (...m) => V.proponerCuentas(m)[SERIE];
  assert.deepEqual(de(cargo("2026-03-05", "bbva"), cargo("2026-09-05", "santander")), { cuenta: "santander", fecha: "2026-09-05", cambio: true, posterioresSinCuenta: 0 });
  assert.deepEqual(de(cargo("2026-03-05", "santander"), cargo("2026-09-05", undefined)), { cuenta: "santander", fecha: "2026-03-05", cambio: false, posterioresSinCuenta: 1 });
  assert.equal(de(cargo("2026-03-05", "bbva"), cargo("2026-03-05", "santander")).cuenta, "", "dos el mismo día");
  assert.equal(de(cargo("2026-03-05", "checking")).cuenta, "");
  assert.equal(de(cargo("2026-03-05", "bbva"), cargo("2026-03-05", undefined)).posterioresSinCuenta, 0, "el mismo día no es posterior");
  assert.equal(de(cargo("2026-02-28", "bbva"), cargo("2026-02-31", "santander")).cuenta, "bbva", "una fecha que no existe no cuenta");
  assert.deepEqual(V.proponerCuentas([cargo("5/3/2026", "bbva"), cargo("2026-03-05", "bbva", "")]), {});
  assert.equal(V.vincular(entrada({ guardado: null, movimientos: [cargo("2026-03-05", "santander")] }), enlace()).motivo, "faltan-datos", "proponer no es confirmar");
});

test("un cargo posterior de otra cuenta pone en duda la confirmada; confirmar otra vez lo resuelve, y los anteriores no cuentan", () => {
  const guardado = V.vincular(entrada(), enlace()).estado;
  const ver = (g, ...movimientos) => { const p = V.preparar(entrada({ guardado: g, movimientos })); return [p.dudas.map((d) => [d.tipo, d.id, d.dato, d.motivo]), V.clasificar(p.datos).resultados[0].estado]; };
  const otra = [["partida", SERIE, "cuenta", "ultimo-cargo-de-otra-cuenta"]];
  assert.deepEqual(ver(guardado, cargo("2027-02-05", "bbva")), [otra, "no-comprobable"]);
  assert.deepEqual(ver(guardado, cargo("2027-02-05", "santander"), cargo("2027-02-05", "bbva")), [[["partida", SERIE, "cuenta", "ultimo-dia-con-dos-cuentas"]], "no-comprobable"]);
  assert.deepEqual(ver(guardado, cargo("2027-02-05", "santander")), [[], "incluido"]);
  assert.deepEqual(ver(guardado, cargo("2027-02-05", "bbva", "expense|otra")), [[], "incluido"], "de otra partida");
  assert.deepEqual(ver(guardado, cargo("2027-02-05", undefined)), [[], "incluido"], "sin cuenta elegida no desmiente nada");
  const con = (visto) => V.confirmarCuenta(guardado, { tipo: "partida", id: SERIE, mes: "2027-03", cuenta: "santander", visto }).estado;
  const suelto = con({ fecha: "2027-02-05", cuenta: "bbva" });
  assert.deepEqual(ver(suelto, cargo("2027-02-05", "bbva")), [[], "incluido"], "un cargo suelto ya visto, o un cambio de cuenta antes del primer cargo");
  assert.deepEqual(ver(suelto, cargo("2027-02-05", "bbva"), cargo("2027-02-06", "bbva")), [otra, "no-comprobable"]);
  assert.deepEqual(ver(con({ fecha: "2027-02-05", cuenta: "" }), cargo("2027-02-05", "bbva"), cargo("2027-02-05", "santander")), [[], "incluido"], "dos cuentas ese día, ya vistas");
  // Lo que una fecha sola ocultaría: un cargo del mismo día en otro banco, el visto que cambia de partida y el visto al que se le corrige la cuenta.
  const normal = con({ fecha: "2027-02-05", cuenta: "santander" });
  assert.equal(ver(normal, cargo("2027-02-05", "santander"), cargo("2027-02-05", "bbva"))[1], "no-comprobable");
  assert.deepEqual(ver(normal, cargo("2027-01-05", "bbva")), [otra, "no-comprobable"]);
  assert.deepEqual(ver(normal, cargo("2027-02-05", "bbva")), [otra, "no-comprobable"]);
  for (const visto of ["basura", 7, null, { fecha: "2027-02-31", cuenta: "bbva" }]) {
    const roto = { ...suelto, cuentas: suelto.cuentas.map((x) => ({ ...x, visto })) };
    assert.deepEqual(ver(roto, cargo("2027-02-05", "bbva")), [otra, "no-comprobable"], "un «visto» roto no oculta nada");
  }
  const r = V.vincular(entrada({ movimientos: [cargo("2027-02-05", "bbva")] }), enlace());
  assert.deepEqual([r.motivo, r.dudas.map((d) => d.motivo)], ["faltan-datos", ["ultimo-cargo-de-otra-cuenta"]], "dice por qué falta la cuenta");
  // Un seguro que se llame como una partida no hereda la duda.
  assert.deepEqual(V.preparar(entrada({ guardado: cuentas(["seguro", SERIE, "santander"]), movimientos: [cargo("2027-02-05", "bbva")] })).dudas, []);
});

test("sin movimientos no se prepara nada: la comprobación de la cuenta no puede desaparecer en silencio", () => {
  assert.deepEqual(V.preparar(entrada({ movimientos: undefined })), { ok: false, motivo: "faltan-movimientos" });
  assert.equal(V.vincular(entrada({ movimientos: null }), enlace()).motivo, "faltan-movimientos");
});

test("un dato propio que contradice al confirmado no se pisa: se dice y no acredita, aunque los dos lados lo repitan", () => {
  const seguro = (x) => [{ ...entrada().vencimientos[0], ...x }];
  for (const [x, dato, tipos] of [
    [{ eventos: [evento({ currency: "USD" })] }, "divisa", ["partida"]],
    [{ eventos: [evento({ accountId: "bbva" })] }, "cuenta", ["partida"]],
    [{ vencimientos: seguro({ divisa: "USD" }) }, "divisa", ["seguro"]],
    [{ vencimientos: seguro({ cuenta: "bbva" }) }, "cuenta", ["seguro"]],
    [{ vencimientos: seguro({ cuenta: "bbva" }), eventos: [evento({ accountId: "bbva" })] }, "cuenta", ["seguro", "partida"]],
  ]) {
    const r = V.vincular(entrada(x), enlace());
    assert.deepEqual([r.motivo, r.resultado.faltan, r.dudas.map((d) => [d.tipo, d.dato, d.motivo])], ["faltan-datos", [dato], tipos.map((tipo) => [tipo, dato, "dato-contrario"])]);
  }
  assert.equal(V.vincular(entrada({ eventos: [evento({ currency: "EUR", accountId: "santander" })] }), enlace()).ok, true, "si coincide, vale");
  for (const x of [{ currency: "usd" }, { accountId: " bbva" }]) assert.equal(V.vincular(entrada({ eventos: [evento(x)] }), enlace()).ok, false, "mal escrito no es «sin dato»");
  const abril = evento({ mes: "2027-04", date: "2027-04-08", currency: "USD" });
  assert.deepEqual(V.vincular(entrada({ eventos: [evento({ amount: 1 }), abril] }), enlace()).dudas, [], "la duda de otro mes no explica este");
});

test("lo guardado que no se reconoce se conserva, y nada falla con elementos rotos ni nombres reservados", () => {
  const raro = { ...CONFIRMADAS, nota: "de otra versión", vinculos: [null, 7, { extra: 1 }], cuentas: [null, ...CONFIRMADAS.cuentas, { tipo: "x" }] };
  const v = V.vincular(entrada({ guardado: raro }), enlace());
  assert.equal(v.ok, true);
  assert.deepEqual([v.estado.nota, v.estado.vinculos.slice(0, 3), v.estado.cuentas], [raro.nota, raro.vinculos, raro.cuentas]);
  const c = V.confirmarCuenta(raro, { tipo: "seguro", id: "p1", mes: "2027-03", cuenta: "bbva" }).estado;
  assert.deepEqual([c.nota, c.vinculos, c.cuentas.length], [raro.nota, raro.vinculos, raro.cuentas.length]);
  assert.deepEqual(V.desvincular(v.estado, enlace().origen).estado, raro);
  const p = V.preparar(entrada({ guardado: cuentas(["partida", "__proto__", "santander"]), eventos: [evento({ serie: "__proto__" })], movimientos: [null, cargo("2027-01-05", "bbva", "__proto__")] }));
  assert.deepEqual(p.dudas.map((d) => d.id), ["__proto__"]);
  assert.deepEqual(Object.keys(p.propuestas), ["__proto__"]);
  assert.equal(V.desvincular({ ...raro, vinculos: [{ origen: null, destino: null }] }, {}).motivo, "sin-vinculo", "sin origen no se llevan los rotos por delante");
  assert.deepEqual([V.preparar(null).motivo, V.vincular(entrada(), null).motivo, V.confirmarCuenta(null, null).motivo, V.desvincular(null, null).motivo, V.vencimientosDeSeguros([poliza()], null)], ["faltan-movimientos", "datos-no-validos", "datos-no-validos", "sin-vinculo", []]);
});

test("la cuenta es de una partida EN UN MES: dos seguros en la misma partida, cada uno de su cuenta, no se estropean", () => {
  const polizas = [poliza(), poliza({ id: "p2", name: "Seguro coche", renewalDate: "2027-09-05", premium: 300 })];
  const datos = (guardado) => entrada({ guardado, vencimientos: V.vencimientosDeSeguros(polizas, { desde: "2027-01", hasta: "2027-12" }), eventos: [evento(), evento({ mes: "2027-09", date: "2027-09-08", amount: 300 })] });
  let g = V.vincular(datos(CONFIRMADAS), enlace()).estado;
  for (const [tipo, id] of [["partida", SERIE], ["seguro", "p2"]]) g = V.confirmarCuenta(g, { tipo, id, mes: "2027-09", cuenta: "bbva" }).estado;
  const r = V.vincular(datos(g), { origen: { tipo: "seguro", id: "p2", mes: "2027-09" }, destino: { serie: SERIE, mes: "2027-09" } });
  assert.deepEqual(V.clasificar(V.preparar(datos(r.estado)).datos).resultados.map((x) => [x.estado, x.movimiento.cuenta]), [["incluido", "santander"], ["incluido", "bbva"]]);
  for (const mes of [undefined, "", "2027-13"]) assert.equal(V.confirmarCuenta(null, { tipo: "seguro", id: "p1", mes, cuenta: "bbva" }).motivo, "datos-no-validos");
});

test("un vínculo sin un extremo válido ocupa el movimiento: se puede retirar y devuelve lo quitado", () => {
  const roto = { origen: null, destino: enlace().destino };
  const guardado = { ...CONFIRMADAS, vinculos: [roto] };
  assert.equal(V.vincular(entrada({ guardado }), enlace()).motivo, "movimiento-ya-vinculado");
  const r = V.retirarInvalidos(guardado);
  assert.deepEqual(r.quitados, [roto]);
  assert.equal(V.vincular(entrada({ guardado: r.estado }), enlace()).ok, true);
  assert.equal(V.retirarInvalidos({ ...CONFIRMADAS, vinculos: [{ origen: enlace().origen, destino: null }] }).quitados.length, 1);
  const bueno = V.vincular(entrada(), enlace()).estado;
  assert.deepEqual(V.retirarInvalidos(bueno), { ok: true, estado: bueno, quitados: [] });
});

test("cuentas: confirmar otra vez la sustituye, vacía la retira, genérica o malformada no entra y repetida no vale", () => {
  const una = cuentas(["seguro", "p1", "bbva"], ["seguro", "p1", "santander"]);
  assert.deepEqual(una.cuentas, [{ tipo: "seguro", id: "p1", mes: "2027-03", cuenta: "santander", visto: { fecha: "", cuenta: "" } }]);
  assert.deepEqual(V.confirmarCuenta(una, { tipo: "seguro", id: "p1", mes: "2027-03", cuenta: "" }).estado.cuentas, []);
  for (const cuenta of ["checking", " bbva", null, undefined, 3]) assert.equal(V.confirmarCuenta(una, { tipo: "seguro", id: "p1", mes: "2027-03", cuenta }).motivo, "datos-no-validos");
  assert.equal(V.confirmarCuenta(una, { tipo: "seguro", id: "p1", mes: "2027-03", cuenta: "bbva", visto: { fecha: "2027-02-31" } }).motivo, "datos-no-validos");
  const repetida = { ...CONFIRMADAS, cuentas: [...CONFIRMADAS.cuentas, { tipo: "seguro", id: "p1", mes: "2027-03", cuenta: "bbva" }] };
  assert.equal(V.vincular(entrada({ guardado: repetida }), enlace()).motivo, "faltan-datos");
});

test("seguros: cada aniversario desde el declarado, prima sin rellenar desconocida y sin identificador no comprobable", () => {
  const meses = (p, desde, hasta) => V.vencimientosDeSeguros([p], { desde, hasta }).map((v) => [v.mes, v.importe, v.estimado]);
  assert.deepEqual(meses(poliza({ renewalDate: "2025-03-05" }), "2026-12", "2028-04"), [["2027-03", 410, true], ["2028-03", 410, true]]);
  assert.deepEqual(meses(poliza({ renewalDate: "2028-03-05" }), "2027-01", "2027-12"), [], "antes del declarado no hay ninguno");
  assert.deepEqual(meses(poliza({ premium: 0 }), "2027-03", "2027-03"), [["2027-03", null, false]]);
  for (const premium of [-410, "410", NaN]) assert.equal(meses(poliza({ premium }), "2027-03", "2027-03")[0][1] === 410, false);
  assert.deepEqual(meses(poliza({ premium: -410 }), "2027-03", "2027-03")[0][1], null);
  assert.deepEqual(meses(poliza(), "2027-12", "2027-01"), [], "ventana al revés");
  for (const renewalDate of ["", "2027-02-31", "5/3/2027"]) {
    const [v, ...resto] = V.vencimientosDeSeguros([poliza({ renewalDate }), null, 4], { desde: "2027-01", hasta: "2027-12" });
    assert.deepEqual([v.mes, resto], ["", []], "sin fecha no desaparece");
    assert.deepEqual(V.clasificar({ vencimientos: [v] }).resultados[0].faltan, ["mes"]);
  }
  const proyectado = V.vincular(entrada({ vencimientos: V.vencimientosDeSeguros([poliza({ renewalDate: "2026-03-05" })], { desde: "2027-01", hasta: "2027-12" }) }), enlace());
  assert.deepEqual([proyectado.resultado.estado, proyectado.resultado.estimado], ["incluido", true], "acredita, pero dice que la prima es la del año anterior");
  const sinId = V.preparar(entrada({ vencimientos: V.vencimientosDeSeguros([poliza({ id: undefined })], { desde: "2027-01", hasta: "2027-12" }) }));
  assert.equal(V.clasificar(sinId.datos).resultados[0].estado, "no-comprobable");
});
