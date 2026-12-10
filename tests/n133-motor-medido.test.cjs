"use strict";
// N133 (10/12/2026): lo que tarda el motor, medido en el dispositivo. Entra en el informe de N26 como agregados (ms), pasa la comprobación de
// privacidad y la vista previa de N75 tiene un estado «Calculando…» para los dispositivos que pasan del presupuesto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const motor = require("../informe-uso-motor.js");
const prev = fs.readFileSync(path.join(__dirname, "..", "views/prevision-v2.js"), "utf8");
const informeVista = fs.readFileSync(path.join(__dirname, "..", "views/informe-uso.js"), "utf8");

const informe = (sistema) => motor.construir({ hoy: "2026-12-10", ids: [], medidor: {}, dispositivo: { ancho: 390, alto: 844, sistema } });

test("N133 · las medidas del motor entran en el informe como números y pasan la privacidad", () => {
  const inf = informe({ campos: 3, motorN: 12, motorPrimera: 410, motorMediana: 120, motorP95: 380 });
  const s = inf.dispositivos[0].sistema;
  assert.deepEqual([s.motorN, s.motorPrimera, s.motorMediana, s.motorP95], [12, 410, 120, 380]);
  assert.equal(motor.soloAgregados(inf).ok, true);
  const leido = motor.leerTexto(motor.aTexto(inf));
  assert.equal(leido.ok, true);
  assert.equal(leido.informe.dispositivos[0].sistema.motorMediana, 120, "sobrevive al ida y vuelta del texto");
  const sucio = informe({ campos: 3, motorN: "x", motorMediana: -4, motorP95: 99999999 });
  assert.equal(sucio.dispositivos[0].sistema.motorN, null);
  assert.equal(sucio.dispositivos[0].sistema.motorMediana, null);
  assert.equal(sucio.dispositivos[0].sistema.motorP95, 600000, "con tope");
});

test("N133 · el resumen lo dice y avisa cuando pasa del presupuesto de 300 ms", () => {
  const lineas = (m) => motor.resumen(informe({ campos: 3, motorN: 5, motorPrimera: 500, motorMediana: m, motorP95: 700 })).join("\n");
  assert.match(lineas(120), /Motor de la previsión: 5 simulaciones, la primera en 500 ms, mediana 120 ms, p95 700 ms/);
  assert.doesNotMatch(lineas(120), /presupuesto/);
  assert.match(lineas(450), /pasa del presupuesto de 300 ms/);
  assert.doesNotMatch(motor.resumen(informe({ campos: 3 })).join("\n"), /Motor de la previsión/, "sin simulaciones, no inventa nada");
});

test("N133 · el estado «Calculando…» no bloquea: «Aplicar» pide siempre el cálculo inmediato y la simulación diferida no se repite", () => {
  assert.match(prev, /const PREVISION_V2_MOTOR_PRESUPUESTO_MS = 300;/);
  assert.match(prev, /data-prevision-vista-previa="calculando"/);
  assert.match(prev, /previsionV2VistaPrevia\(cambios, today, \{ sincrono: true \}\)/, "el flujo del gasto variable pide el cálculo inmediato al aplicar");
  assert.match(prev, /previsionV2VistaPrevia\(cambios, isoLocalDate\(new Date\(\)\), \{ sincrono: true \}\)/, "el flujo de Ajustar también");
  assert.match(prev, /if \(previsionV2VistaPendiente !== key\)/, "una sola simulación diferida por clave");
  assert.match(prev, /previsionV2MotorAnotar\(performance\.now\(\) - inicio\)/, "cada simulación calculada anota su duración");
  assert.match(informeVista, /globalThis\.previsionV2MotorMedidas\?\.\(\)/, "el informe lee las medidas");
});
