"use strict";

// Prototipo G2-c aislado. La edición sigue en poder del llamante hasta «guardada».
// La vista de origen debe abortar signal al perder el turno o al ocultar cifras.
(function conectar(root) {
  const dinero = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
  const bloqueo = (motivo) => ({ estado: "bloqueado", motivo });
  const elemento = (tipo, texto) => {
    const nodo = document.createElement(tipo);
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  };

  function tarjeta(titulo, dato) {
    const bloque = elemento("section");
    bloque.append(elemento("h3", titulo));
    if (dato.estado !== "valor") {
      bloque.append(elemento("p", dato.estado === "borrado" ? "Saldo eliminado" : "Sin registro"));
      return bloque;
    }
    const v = dato.valor;
    const lista = elemento("dl");
    const fila = (nombre, valor) => lista.append(elemento("dt", nombre), elemento("dd", valor));
    fila("Fecha", v.balanceDate || "Sin fecha");
    fila("Modo", v.balanceMode === "manual" ? "Manual" : "Automático");
    if (v.balanceMode === "auto") bloque.append(elemento("p", "Los importes manuales son de referencia."));
    for (const [campo, nombre] of [["manualCaixaBalance", "CaixaBank"], ["manualMediolanumBalance", "Mediolanum"],
      ["manualInitialCash", "Total bancario manual"], ["efectivoBalance", "Efectivo aparte"]]) {
      fila(nombre, Number.isFinite(v[campo]) ? dinero.format(v[campo]) : "Sin dato");
    }
    bloque.append(lista);
    return bloque;
  }

  async function abrir({ base, local, almacen, permite, signal, ocultas }) {
    if (base?.unidad !== "balanceSettings" || document.getElementById("g2Saldos")) return bloqueo("unidad");
    function acceso() {
      try { return !document.hidden && signal?.aborted === false && permite() === true && ocultas() === false; }
      catch { return false; }
    }
    if (!acceso()) return bloqueo("acceso");
    const foco = document.activeElement;
    const dialogo = elemento("dialog");
    dialogo.id = "g2Saldos";
    dialogo.setAttribute("aria-labelledby", "g2Titulo");
    dialogo.setAttribute("aria-describedby", "g2Aviso");
    document.body.append(dialogo);
    const eventos = new AbortController();
    let vista, ocupado = true, terminado = false, resolver;
    const salida = new Promise((fin) => { resolver = fin; });

    function cerrar(resultado) {
      if (terminado) return;
      terminado = true;
      eventos.abort();
      dialogo.replaceChildren();
      dialogo.close();
      dialogo.remove();
      if (acceso() && foco?.isConnected) foco.focus();
      resolver(resultado);
    }
    const retirar = () => cerrar(bloqueo("acceso"));
    signal.addEventListener("abort", retirar, { signal: eventos.signal });
    root.addEventListener("pagehide", retirar, { signal: eventos.signal });
    document.addEventListener("visibilitychange", () => { if (!acceso()) retirar(); }, { signal: eventos.signal });
    dialogo.addEventListener("cancel", (e) => { e.preventDefault(); if (!ocupado) actuar(() => vista.cancelar()); });
    dialogo.addEventListener("close", retirar);

    async function actuar(tarea) {
      if (ocupado || terminado) return;
      if (!acceso()) return retirar();
      ocupado = true;
      dialogo.setAttribute("aria-busy", "true");
      for (const boton of dialogo.querySelectorAll("button")) boton.disabled = true;
      try { presentar(await tarea()); } catch { cerrar(bloqueo("almacen")); }
    }
    function boton(texto, tarea) {
      const b = elemento("button", texto);
      b.type = "button";
      b.addEventListener("click", () => actuar(tarea));
      return b;
    }

    function presentar(siguiente) {
      if (terminado) return;
      if (!acceso()) return retirar();
      if (!["conflicto", "propuesta"].includes(siguiente.estado)) return cerrar(siguiente);
      vista = siguiente;
      const titulo = elemento("h2", "Revisar saldos");
      titulo.id = "g2Titulo";
      titulo.tabIndex = -1;
      const aviso = elemento("p", vista.actualizada
        ? "Se ha vuelto a leer la copia. Revisa los importes antes de elegir."
        : "Compara las versiones. Si decides más tarde, se conserva tu edición pendiente.");
      aviso.id = "g2Aviso";
      aviso.setAttribute("role", "status");
      const opciones = elemento("div");
      const tarjetas = [["local", "Esta pestaña"], ["guardada", "Copia guardada"]];
      if (vista.propuesta) tarjetas.push(["propuesta", "Resultado propuesto"]);
      for (const [clave, etiqueta] of tarjetas) {
        const dato = vista[clave];
        if (dato.estado === "valor" && !["manual", "auto"].includes(dato.valor?.balanceMode)) return cerrar(bloqueo("dato"));
        const bloque = tarjeta(etiqueta, dato);
        if (!vista.propuesta || clave === "propuesta") {
          bloque.append(boton("Usar " + etiqueta.toLowerCase(), () => vista.elegir(clave)));
        }
        opciones.append(bloque);
      }
      const pie = elemento("footer");
      pie.append(boton("Decidir más tarde", () => vista.cancelar()), boton("Volver a revisar", () => vista.revisar()));
      dialogo.replaceChildren(titulo, aviso, opciones, pie);
      ocupado = false;
      dialogo.removeAttribute("aria-busy");
      if (!dialogo.open) dialogo.showModal();
      dialogo.scrollTop = 0;
      titulo.focus();
    }

    try { presentar(await root.FinanceResolverPestana.abrir({ base, local, almacen, permite: acceso })); }
    catch { cerrar(bloqueo("almacen")); }
    return salida;
  }
  root.FinanceDialogoSaldos = { abrir };
})(globalThis);
