/** Comparación manual del mismo mes. No consume las instantáneas de la simulación diaria. */
(function instalarHistorico(root) {
  "use strict";
  const ajustes = typeof module === "object" && module.exports
    ? require("./control-excel-ajustes.js") : root.FinanceExcelAjustes;
  const metricas = [
    ["resultado", "Resultado del mes"],
    ["maximo", "Máximo"],
    ["minimo", "Mínimo sin ajustar"],
  ];

  function comparar(actual, apertura, referencias) {
    return metricas.map(([clave, titulo]) => {
      const valor = clave === "resultado" ? ajustes.sumar(actual[clave]) : ajustes.sumar(apertura, actual[clave]);
      const referencia = referencias[clave];
      const diferencia = Number.isFinite(valor) && Number.isFinite(referencia)
        ? ajustes.sumar(valor, -referencia) : null;
      return { clave, titulo, valor, diferencia };
    });
  }

  function montar(caja, actual, mes, cifra) {
    const apertura = caja.querySelector("#excelInicio");
    const panel = caja.querySelector(".excel-historico");
    const contenido = panel.querySelector(".excel-edicion");
    const secciones = metricas.map(([clave, titulo]) => {
      const id = "historico-" + clave;
      const seccion = document.createElement("section");
      seccion.innerHTML = `<h5 id="${id}-titulo">${titulo}</h5>
        <div class="excel-actual">Plan actual <strong></strong></div>
        <label id="${id}-etiqueta" for="${id}">Referencia histórica (€)</label>
        <div class="excel-campo"><input id="${id}" type="text" inputmode="decimal" autocomplete="off" maxlength="20"
          aria-labelledby="${id}-etiqueta ${id}-titulo" aria-describedby="${id}-error"></div>
        <small id="${id}-error"></small>
        <div class="excel-delta">Diferencia <strong></strong></div>`;
      return seccion;
    });
    const contenedor = contenido.querySelector(".excel-referencias");
    contenedor.replaceChildren(...secciones);
    const campos = secciones.map(s => s.querySelector("input"));
    const aviso = contenido.querySelector("[role=status]");
    contenido.querySelector(".excel-periodo").textContent = mes;
    function actualizar() {
      const base = ajustes.parsear(apertura.value);
      const referencias = {};
      campos.forEach((campo, i) => {
        const numero = ajustes.parsear(campo.value);
        const error = Boolean(campo.value.trim() && numero === null);
        campo.setAttribute("aria-invalid", String(error));
        secciones[i].querySelector("small").textContent = error ? "Revisa el importe. Ejemplo válido, 1.250,50." : "";
        referencias[metricas[i][0]] = numero;
      });
      const filas = comparar(actual, base, referencias);
      filas.forEach(({ valor, diferencia }, i) => {
        const seccion = secciones[i];
        seccion.querySelector(".excel-actual strong").innerHTML = valor === null ? "Sin saldo" : cifra(valor);
        const salida = seccion.querySelector(".excel-delta strong");
        salida.innerHTML = diferencia === null ? "Pendiente" : cifra(diferencia);
        salida.classList.toggle("excel-menor", diferencia < 0);
      });
      const n = filas.filter(f => f.diferencia !== null).length;
      aviso.textContent = `${n} de 3 comparaciones disponibles.${base === null ? " Para comparar máximos y mínimos, introduce el saldo inicial arriba." : ""}`;
    }
    contenido.addEventListener("input", actualizar);
    apertura.addEventListener("input", actualizar);
    contenido.querySelector("button").addEventListener("click", () => {
      campos.forEach(campo => { campo.value = ""; });
      actualizar();
      campos[0].focus();
    });
    actualizar();
  }
  const api = { comparar, montar };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceExcelHistorico = api;
})(globalThis);
