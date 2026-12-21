/** Como en Excel · filas 106 y 107. Solo recibe los ingresos del mes consultado. */
(function attachExcelAjustes(root) {
  "use strict";

  // Cada término se redondea una vez, antes de sumar. Rechazar si se pierden céntimos
  // al volver de la representación entera al importe en euros.
  function sumar(...euros) {
    if (!euros.length) return null;
    let suma = 0;
    for (const valor of euros) {
      if (!Number.isFinite(valor)) return null;
      const [base, exponente = "0"] = Math.abs(valor).toString().split("e");
      const centimos = Math.sign(valor) * Math.round(Number(`${base}e${Number(exponente) + 2}`));
      if (!Number.isSafeInteger(centimos) || !Number.isSafeInteger(suma + centimos)) return null;
      suma += centimos;
    }
    const resultado = suma / 100;
    return Math.round(resultado * 100) === suma ? resultado : null;
  }

  // Mismo formato de consulta que el saldo de apertura. Vacío e inválido no aportan cero.
  function parsear(texto) {
    if (typeof texto !== "string") return null;
    const limpio = texto.trim();
    if (!/^[-+]?(?:\d{1,12}|\d{1,3}(?:\.\d{3}){1,3})(?:,\d{1,2})?$/.test(limpio)) return null;
    return sumar(Number(limpio.replaceAll(".", "").replace(",", ".")));
  }

  function calcular(actual, ingresos = [], manuales = {}) {
    const tecnicas = ingresos.filter(p => !p.custom && !p.personalAllowance && (!p.kind || p.kind === "income"));
    const componentes = [8, 9].map(fila => {
      const candidatas = tecnicas.filter(p => p.fila === fila);
      const partida = candidatas.length === 1 ? candidatas[0] : null;
      const repetida = partida?.key && tecnicas.some(p => p !== partida && p.key === partida.key);
      const guardado = sumar(partida?.importe);
      let estado = "ok";
      if (!candidatas.length) estado = "ausente";
      else if (!partida || repetida) estado = "duplicada";
      else if (guardado === null) estado = "sin-importe";

      const importe = estado === "ok" ? guardado : sumar(manuales[fila]);
      return { fila, label: partida?.label ?? "", estado, importe, manual: estado !== "ok" && importe !== null };
    });
    const ajuste = sumar(...componentes.map(c => c.importe));
    return {
      componentes,
      ajuste,
      maximo: sumar(actual?.maximo),
      minimo: sumar(actual?.minimo, ajuste),
    };
  }

  const api = { calcular, sumar, parsear };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceExcelAjustes = api;
})(globalThis);
