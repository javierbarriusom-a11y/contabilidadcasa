const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = require("node:fs").readFileSync(require.resolve("../importar-extracto-ui.js"), "utf8");
const { firma, aviso } = vm.runInNewContext(
  src.slice(src.indexOf("const datosImportarDecisiones ="), src.indexOf("function handleDatosImportarFallo")) +
  "\n({firma:datosImportarDecisiones,aviso:datosImportarImpedimento})",
  { durableOutboxId: () => "demo", FinanceImportarAparte: { disponible: () => true } }
);
for (const campo of ["bankAccount", "from", "to"]) {
  test("cambiar " + campo + " invalida el reintento anterior sin ocultar un resultado incierto", () => {
    const s = { rows: [], fileMeta: { bankAccount: "A", cobertura: { from: "2026-01-01", to: "2026-02-01" } } };
    s.fallo = { revertido: true, decisiones: firma(s), sinEspacio: false };
    assert.equal(aviso(s).estado, "Sin guardar");
    s.fallo.sinEspacio = true;
    assert.equal(aviso(s).estado, "Sin espacio en el navegador");
    if (campo === "bankAccount") s.fileMeta.bankAccount = "B";
    else s.fileMeta.cobertura[campo] = "2026-01-15";
    s.fallo.revertido = false;
    assert.equal(aviso(s).estado, "Sin comprobar");
    s.fallo.revertido = true;
    assert.equal(aviso(s), null);
  });
}
