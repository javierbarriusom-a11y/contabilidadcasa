// N27 (30/11/2026, D-N67) · hogar FICTICIO con la verdad conocida, escrito como lo escribe un banco.
//
// Por qué existe. N19 («Recibos que se repiten») y N20 (el nombre limpio del comercio) solo se probaron con casos escritos a mano y con
// conceptos limpios; el generador de WP-33 (`build-synthetic-household.mjs`) tiene la verdad conocida pero nombres genéricos («Alquiler
// ficticio»), sin el ruido del banco («COMPRA TARJ. NETFLIX.COM 4512 08/11»). Aquí se genera lo que sí tiene ese ruido, con la respuesta
// correcta escrita al lado, para medir cuánto aciertan los dos motores ANTES de tenerlos delante de los movimientos reales del hogar.
//
// Qué NO es. No es un extracto del hogar ni se parece a uno (importes inventados, un banco imaginario). Que los números salgan bien aquí
// dice que el motor hace lo que su autor imaginó con lo que su autor imaginó; no dice nada de lo que escribe vuestro banco. Lo
// definitivo es el informe de N26 con los movimientos reales (D-N67 c).
//
// Determinista: misma semilla, mismos movimientos (mulberry32 de WP-33, sin Math.random ni reloj). Sin disco ni red.
//   node tools/synthetic-bank-statement.mjs --seed 3
//
// `esperado` por caso: `recibo` (¿debe salir en «Recibos que se repiten» como un recibo vivo?), `subida`, `variable`, `nuevo`, `parado`.
// `dificil`: el caso está elegido porque se sabe que puede romper el motor; su resultado se mide y se documenta, no se da por bueno.

import { fileURLToPath } from "node:url";
import { createRandom, monthKeys } from "./build-synthetic-household.mjs";

export const HOY = "2026-11-20";
export const MESES = 13;

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const MESES_ES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

/**
 * Los casos. `mes(i, mesesTotales, random)` devuelve la lista de cargos del mes i (0 = el más antiguo) como [{ dia, importe, referencia }],
 * o [] si ese mes no hay cargo. `concepto(c)` escribe el movimiento y el detalle como el banco.
 */
function casos() {
  const fijo = (importe, dia) => () => [{ dia, importe }];
  return [
    { id: "gimnasio", esperado: { recibo: true, subida: false, variable: false, nuevo: false, parado: false }, nombre: "",
      concepto: (c) => ({ movement: "CUOTA GIMNASIO VIVAGYM SL", details: `RECIBO N ${4821000 + c.i}` }), mes: fijo(29.9, 3) },
    { id: "netflix-sube", esperado: { recibo: true, subida: true, variable: false, nuevo: false, parado: false }, nombre: "Netflix",
      concepto: (c) => ({ movement: `COMPRA TARJ. NETFLIX.COM 4512 ${c.dd}/${c.mm}`, details: "" }),
      mes: (i, total) => [{ dia: 8, importe: i === total - 1 ? 13.99 : 12.99 }] },
    { id: "spotify", esperado: { recibo: true, subida: false, variable: false, nuevo: false, parado: false }, nombre: "Spotify",
      concepto: (c) => ({ movement: `COMPRA TARJ. SPOTIFY AB 8821 ${c.dd}/${c.mm}`, details: "" }), mes: fijo(10.99, 12) },
    { id: "luz", esperado: { recibo: true, subida: false, variable: true, nuevo: false, parado: false }, nombre: "Iberdrola",
      concepto: (c) => ({ movement: "RECIBO IBERDROLA CLIENTES SAU", details: `REF 77${c.i}0019` }),
      mes: (i, total, r) => [{ dia: 15, importe: round2(Math.max(20, 70 + 28 * r.normal())) }] },
    { id: "movil-sube", esperado: { recibo: true, subida: true, variable: false, nuevo: false, parado: false }, nombre: "Movistar",
      concepto: (c) => ({ movement: "RECIBO MOVISTAR FUSION", details: `FACTURA ${c.mm}${c.yy}` }),
      mes: (i, total) => [{ dia: 5, importe: i === total - 1 ? 49.9 : 45 }] },
    { id: "seguro-hogar", esperado: { recibo: true, subida: false, variable: false, nuevo: false, parado: false }, nombre: "Mapfre",
      concepto: () => ({ movement: "RECIBO MAPFRE FAMILIAR", details: "POLIZA HOGAR" }), mes: fijo(38.5, 20) },
    { id: "alquiler", esperado: { recibo: true, subida: false, variable: false, nuevo: false, parado: false }, nombre: "",
      concepto: () => ({ movement: "TRANSFERENCIA A CASERO PEREZ SL", details: "CONCEPTO ALQUILER" }), mes: fijo(900, 1) },
    { id: "cargo-nuevo", esperado: { recibo: true, subida: false, variable: false, nuevo: true, parado: false }, nombre: "",
      concepto: (c) => ({ movement: `COMPRA TARJ. SERVICIO ALMACENAJE 3390 ${c.dd}/${c.mm}`, details: "" }),
      mes: (i, total) => (i >= total - 3 ? [{ dia: 6, importe: 14.5 }] : []) },
    { id: "cargo-que-paro", esperado: { recibo: false, subida: false, variable: false, nuevo: false, parado: true }, nombre: "",
      concepto: (c) => ({ movement: `COMPRA TARJ. PLATAFORMA SERIES 3301 ${c.dd}/${c.mm}`, details: "" }),
      mes: (i, total) => (i < total - 4 ? [{ dia: 9, importe: 9.99 }] : []) },
    // El comercio del día a día: muchas compras al mes, nunca un recibo. El motor suma por mes y por concepto, así que lo verá como un
    // «recibo que cambia cada mes». Se mide cuántos así salen.
    { id: "supermercado", dificil: true, esperado: { recibo: false, subida: false, variable: false, nuevo: false, parado: false }, nombre: "Mercadona",
      concepto: (c) => ({ movement: `COMPRA TARJ. MERCADONA ${c.n}${c.n} ${c.dd}/${c.mm}`, details: "" }),
      mes: (i, total, r) => Array.from({ length: r.int(8, 12) }, () => ({ dia: r.int(1, 28), importe: round2(12 + r.next() * 55) })) },
    { id: "gasolinera", dificil: true, esperado: { recibo: false, subida: false, variable: false, nuevo: false, parado: false }, nombre: "Repsol",
      concepto: (c) => ({ movement: `COMPRA TARJ. REPSOL EESS ${c.n} ${c.dd}/${c.mm}`, details: "" }),
      mes: (i, total, r) => Array.from({ length: r.int(2, 4) }, () => ({ dia: r.int(1, 28), importe: round2(35 + r.next() * 30) })) },
    // El banco escribe el mes en letras: cada mes sería un concepto distinto para el motor.
    { id: "comunidad-con-mes", dificil: true, esperado: { recibo: true, subida: false, variable: false, nuevo: false, parado: false }, nombre: "",
      concepto: (c) => ({ movement: `RECIBO COMUNIDAD PROPIETARIOS ${MESES_ES[c.mes0]}`, details: "" }), mes: fijo(85, 4) },
    // Una persona con el nombre de un comercio: no es un comercio (N20) y un Bizum de cada mes tampoco es un «recibo».
    { id: "bizum-persona", dificil: true, esperado: { recibo: false, subida: false, variable: false, nuevo: false, parado: false }, nombre: "",
      concepto: (c) => ({ movement: "BIZUM A CARLOS MERCADONA", details: `CONCEPTO CENA ${c.n}` }),
      mes: (i, total, r) => (r.next() < 0.5 ? [{ dia: 18, importe: round2(10 + r.next() * 20) }] : []) },
    { id: "nomina", esperado: { recibo: false, subida: false, variable: false, nuevo: false, parado: false }, nombre: "",
      concepto: () => ({ movement: "NOMINA EMPRESA FICTICIA SL", details: "" }), mes: () => [{ dia: 28, importe: -2150 }] },
  ];
}

export function generateBankStatement({ seed = 1, hoy = HOY, meses = MESES } = {}) {
  const random = createRandom(seed);
  const hoyMes = hoy.slice(0, 7);
  const [hy, hm] = hoyMes.split("-").map(Number);
  const d0 = new Date(Date.UTC(hy, hm - 1 - (meses - 1), 1));
  const claves = monthKeys(`${d0.getUTCFullYear()}-${String(d0.getUTCMonth() + 1).padStart(2, "0")}`, meses);
  const movements = [];
  const truth = {};
  for (const caso of casos()) {
    truth[caso.id] = { id: caso.id, esperado: caso.esperado, nombre: caso.nombre, dificil: Boolean(caso.dificil) };
    claves.forEach((mes, i) => {
      const [y, m] = mes.split("-").map(Number);
      caso.mes(i, claves.length, random).forEach((cargo, n) => {
        const dia = Math.min(28, cargo.dia);
        const date = `${mes}-${String(dia).padStart(2, "0")}`;
        if (date > hoy) return; // lo que aún no ha pasado no está en el extracto
        const dd = String(dia).padStart(2, "0");
        const mm = String(m).padStart(2, "0");
        const { movement, details } = caso.concepto({ i, n: 1000 + random.int(0, 8999), dd, mm, yy: String(y).slice(2), mes0: m - 1 });
        movements.push({ date, movement, details, amount: round2(-cargo.importe), account: "Cuenta ficticia", caso: caso.id });
      });
    });
  }
  movements.sort((a, b) => a.date.localeCompare(b.date) || a.movement.localeCompare(b.movement));
  return { seed, hoy, meses: claves, movements, truth };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const at = process.argv.indexOf("--seed");
  const h = generateBankStatement({ seed: at > 0 ? Number(process.argv[at + 1]) : 1 });
  console.log(JSON.stringify({ seed: h.seed, hoy: h.hoy, movimientos: h.movements.length, casos: Object.keys(h.truth).length, ejemplo: h.movements.slice(0, 6) }, null, 2));
}
