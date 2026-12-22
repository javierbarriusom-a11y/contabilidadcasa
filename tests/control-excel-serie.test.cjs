// Auditoría sintética de las reglas de arrastre descritas en docs/rediseno/EXCEL_UX.md.
// No contiene datos reales ni verifica equivalencia con un libro concreto.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
function funcion(archivo, nombre) {
  const codigo = fs.readFileSync(path.join(root, archivo), "utf8");
  const bloque = codigo.match(new RegExp(`^function ${nombre}\\([\\s\\S]*?^}`, "m"));
  assert.ok(bloque, nombre);
  return bloque[0];
}
const serie = vm.runInNewContext([
  funcion("app.js", "round2"),
  funcion("app.js", "previousBudgetMonthKey"),
  funcion("views/prevision-v2.js", "controlExcelSerie"),
  "controlExcelSerie",
].join("\n"));

function calendario(n) {
  return Array.from({ length: n }, (_, i) => ({
    key: new Date(Date.UTC(2026, 11 + i, 1)).toISOString().slice(0, 7),
    entrada: (i * 7919 + 10012) % 310001,
    salida: (i * 17713 + 4000) % 330001,
  }));
}
function plan(datos) {
  return Object.freeze(datos.map(({ key, entrada, salida }) =>
    Object.freeze({ key, ingresos: entrada / 100, gastos: salida / 100 })));
}

// Oráculo en céntimos. La columna inicial se repite como fuente.
// El mínimo equivale al saldo acumulado antes del ingreso aplicado.
function comprobar(datos) {
  const salida = serie(plan(datos));
  assert.equal(salida.length, datos.length);
  const origenes = [datos[0], ...datos.slice(0, -1)];
  let entradas = 0;
  let gastos = 0;
  datos.forEach(({ key, salida: gasto }, i) => {
    const fuente = origenes[i];
    gastos += gasto;
    const minimo = entradas - gastos;
    entradas += fuente.entrada;
    const esperado = {
      key, fuente: fuente.key, ingresos: fuente.entrada / 100, gastos: gasto / 100,
      resultado: (fuente.entrada - gasto) / 100,
      maximo: (entradas - gastos) / 100, minimo: minimo / 100,
    };
    for (const [campo, valor] of Object.entries(esperado)) {
      assert.equal(salida[i][campo], valor, `${key} · ${campo}`);
    }
  });
}

test("Excel · 104 meses, nueve cambios de año y procedencia de cada importe", () => {
  const datos = calendario(104);
  assert.equal(datos.at(-1).key, "2035-07");
  comprobar(datos);
  comprobar(datos.slice(0, 1));
  comprobar(datos.slice(12));
});

test("Excel · céntimos, cero, devoluciones y cancelación de importes grandes", () => {
  const ejemplos = [[0, 0], [1, -1], [-7, 3], [99999999999, 10], [30, 99999999998], [0, 30]];
  comprobar(calendario(104).map(({ key }, i) => {
    const [entrada, salida] = ejemplos[i % ejemplos.length];
    return { key, entrada, salida };
  }));
});

test("Excel · huecos interiores, duplicados y desorden invalidan toda la serie", () => {
  const meses = plan(calendario(104));
  assert.equal(serie([]).length, 0);
  for (let i = 1; i < meses.length - 1; i++) {
    assert.equal(serie(meses.filter((_, j) => j !== i)).length, 0, meses[i].key);
  }
  assert.equal(serie([meses[0], ...meses]).length, 0);
  assert.equal(serie([...meses].reverse()).length, 0);
});

test("Excel · importes ausentes o no finitos invalidan incluso el último mes", () => {
  const meses = plan(calendario(104));
  for (const i of [0, 51, 103]) {
    for (const campo of ["ingresos", "gastos"]) {
      for (const valor of [undefined, null, NaN, Infinity, -Infinity, "0"]) {
        const copia = [...meses];
        copia[i] = { ...meses[i], [campo]: valor };
        assert.equal(serie(copia).length, 0, `${i} · ${campo} · ${valor}`);
      }
    }
  }
});
