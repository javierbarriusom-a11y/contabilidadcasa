// Prueba aislada de arranque asíncrono. No se incluye en la compilación publicada.
(function adjuntar(root, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./puerta-cuenta.js"), require("./transicion-cuenta.js"));
  else root.FinanceInicioCuenta = fabrica(root.FinancePuertaCuenta, root.FinanceTransicionCuenta);
})(globalThis, function inicio(puerta, transicion) {
  "use strict";
  const documentos = new WeakSet();

  // Solo admite la lista fija emitida por condicionar(). No se admiten URL
  // absolutas, saltos de directorio, nombres codificados ni atributos extra.
  function rutas(guiones) {
    if (!Array.isArray(guiones) || !guiones.length) throw new Error("Faltan guiones");
    const lista = guiones.map((etiqueta) => {
      const resultado = /^<script defer src="((?:[\w-]+\/)*[\w.-]+\.js(?:\?v=[\w.-]+)?)"><\/script>$/.exec(etiqueta);
      if (!resultado) throw new Error("Guion inesperado");
      return resultado[1];
    });
    if (new Set(lista.map((src) => src.split("?")[0])).size !== lista.length) throw new Error("Guion repetido");
    return lista;
  }

  function crear({ ventana, proyecto, a, validar, guiones, tapar = () => {}, mostrar = () => {}, segun, espacioNuevo, recargar = () => ventana.location.reload(), bloquear = () => {}, espera = 3000, montar = null }) {
    const doc = ventana.document;
    if (documentos.has(doc)) throw new Error("El arranque requiere un documento nuevo");
    documentos.add(doc);
    let control, turno, arranque, carga, retirado = false, lista = false, visible = false;
    let motivo = "", avisado = false, recargando = false, reintento = null;
    const cancelar = new AbortController();
    // Lo tapado siempre tiene salida: quien conecte esto enseña la pantalla que
    // corresponda. Una sola vez, y nunca si solo se está recargando.
    function avisarBloqueo(definitivo = true) {
      if (avisado || recargando) return;
      avisado = true;
      bloquear({ motivo: motivo || "sin-comprobar", definitivo });
    }
    function ocultar() {
      visible = false;
      doc.documentElement.hidden = true;
      tapar();
    }
    ocultar();
    // `montar`: otra forma de poner la página (el simulador de deuda pone su cuerpo entero).
    const fuentes = montar ? [] : rutas(guiones);
    function retirar() {
      if (retirado) return;
      retirado = true;
      cancelar.abort();
      avisarEspera();
      ventana.clearTimeout?.(reintento);
      if (control) control.retirar(); else ocultar();
    }
    const vigente = () => !retirado && control?.permite(turno) === true;
    const permite = () => visible && vigente();
    function comprobar() {
      if (!vigente()) throw new Error("Turno caducado");
    }
    const provisional = () => { try { return ventana.localStorage.getItem(puerta.CONTINUIDAD) === "?"; } catch { return false; } };
    const suya = () => !retirado && control?.sigueSiendoSuya() === true;
    const turnoLibre = () => ventana.navigator.locks.request("finanzas-casa-dispositivo", { mode: "shared" }, () => {});
    let avisarEspera = () => {};
    // Que otra pestaña esté validando, o que esta quede en segundo plano, no es
    // una retirada: se espera. Solo se abandona si ya no es de esta cuenta.
    async function esperarTurno() {
      for (let veces = 0; !vigente(); veces += 1) {
        if (!suya() || veces > 20) throw new Error("Turno caducado");
        if (doc.hidden) await new Promise((seguir) => { avisarEspera = seguir; });
        else if (provisional()) await turnoLibre();
        else if (!await control.comprobar() && !provisional() && !doc.hidden) throw new Error("Turno caducado");
      }
    }
    async function cargar() {
      if (montar) {
        await esperarTurno();
        await montar(comprobar);
        lista = true;
        return;
      }
      // Descargar primero el conjunto completo. Un script con src pendiente
      // se ejecutaría antes de poder comprobar la sesión en su evento load.
      const textos = [];
      let siguiente = 0;
      async function descargar() {
        while (siguiente < fuentes.length) {
          if (!suya()) throw new Error("Turno caducado");
          const i = siguiente++;
          const url = new URL(fuentes[i], ventana.location.href);
          const respuesta = await ventana.fetch(url.href, { mode: "same-origin", redirect: "error", signal: cancelar.signal });
          if (!respuesta.ok || !/^(?:text|application)\/javascript(?:;|$)/i.test(respuesta.headers.get("content-type"))) throw new Error("Guion no disponible");
          textos[i] = await respuesta.text();
        }
      }
      await Promise.all(Array.from({ length: Math.min(8, fuentes.length) }, descargar));
      await esperarTurno();
      // Si la política de la página no permite bloques en línea, detenerse
      // sin intentar modificar CSP ni revelar una vista vacía o a medias.
      const prueba = doc.createElement("script");
      prueba.textContent = 'document.currentScript.dataset.ejecutado = "1";';
      doc.body.appendChild(prueba);
      prueba.remove();
      if (prueba.dataset.ejecutado !== "1") throw new Error("Bloques en línea no permitidos");
      // Con el DOM completo, Ajuste del mes y Plan 2027 enlazan sus controles
      // inmediatamente. Proveer la misma búsqueda que app.js hasta que se cargue.
      const buscar = (id) => doc.getElementById(id);
      if (!("qs" in ventana)) ventana.qs = buscar;
      let fallo = false;
      const fallar = () => { fallo = true; };
      ventana.addEventListener("error", fallar);
      try {
        for (const [i, src] of fuentes.entries()) {
          comprobar();
          const script = doc.createElement("script");
          script.dataset.origen = src;
          script.textContent = textos[i];
          doc.body.appendChild(script);
          if (fallo) throw new Error("Falló el arranque");
        }
      } finally {
        ventana.removeEventListener("error", fallar);
        if (ventana.qs === buscar) delete ventana.qs;
      }
      lista = true;
    }
    // El diálogo se abre cuando el documento aún está oculto y el navegador
    // ignora focus(). Restaurar el destino solo al mostrar la primera vista.
    let primerAcceso = true;
    async function ensenar() {
      await esperarTurno();
      presentar();
    }
    function presentar() {
      if (!lista || !vigente()) return;
      doc.documentElement.hidden = false;
      visible = true;
      mostrar(turno);
      if (!primerAcceso || !permite()) return;
      primerAcceso = false;
      const gasto = doc.getElementById?.("homeQuickExpenseDialog");
      if (gasto?.open) {
        const campos = ["homeQuickExpenseLabel", "homeQuickExpenseAmount"].map((id) => doc.getElementById(id));
        const destino = campos.find((campo) => campo && !campo.value) || doc.getElementById("homeQuickExpenseSubmit");
        destino?.focus();
      } else if (doc.getElementById?.("repasoV2")?.open) {
        doc.getElementById("repasoV2Titulo")?.focus();
      }
    }
    function abrir(nuevoTurno) {
      turno = nuevoTurno;
      avisarEspera();
      if (lista) presentar();
      else carga ??= cargar().then(ensenar).catch(() => { motivo = "sin-guiones"; retirar(); });
    }
    const clave = `sb-${proyecto}-auth-token`;
    const marca = `finanzas-casa-renovada-${proyecto}`;
    function caducada(datos) {
      return Number.isSafeInteger(datos?.expires_at) && datos.expires_at > 0 && datos.expires_at * 1000 <= Date.now();
    }
    // Solo se renueva en el arranque, antes de cargar cualquier formulario.
    // Una vuelta desde segundo plano nunca recarga una vista con edición pendiente.
    async function renovar(inicial) {
      let cancelada = false;
      const cancelarEspera = () => { cancelada = true; };
      const cambio = (evento) => { if (evento.key === null || evento.key === clave) cancelarEspera(); };
      ventana.addEventListener("pagehide", cancelarEspera);
      ventana.addEventListener("storage", cambio);
      try {
        const resultado = await validar.renovar(a);
        if (resultado?.estadoSesion !== "renovada" || retirada() || puerta.vuelveDelCorreo(ventana.location)) return resultado?.estadoSesion;
        const texto = ventana.localStorage.getItem(clave);
        const nueva = JSON.parse(texto);
        if (texto === inicial || nueva?.user?.id !== a || !Number.isSafeInteger(nueva.expires_at) ||
            nueva.expires_at * 1000 <= Date.now() || !nueva.access_token?.trim()) return;
        // Transferencia de un solo uso, por pestaña y proyecto. Nunca guardar
        // tokens ni parámetros de sesión en la URL o en la marca.
        ventana.sessionStorage.setItem(marca, a);
        if (ventana.sessionStorage.getItem(marca) !== a || retirada() || ventana.localStorage.getItem(clave) !== texto) return;
        recargando = true;
        retirar();
        recargar();
      } finally {
        ventana.removeEventListener("pagehide", cancelarEspera);
        ventana.removeEventListener("storage", cambio);
      }
      function retirada() { return cancelada || retirado || ventana.document !== doc; }
    }
    // Al volver con el acceso caducado se renueva antes de validar, sin recargar.
    // Si lo está haciendo el SDK de la propia app, se espera a que termine.
    const vencida = () => { try { return caducada(JSON.parse(ventana.localStorage.getItem(clave))); } catch { return false; } };
    async function renovarAlVolver() {
      const { estadoSesion } = await validar.renovar(a) ?? {};
      if (estadoSesion === "rechazada") motivo = "sesion-rechazada";
      if (estadoSesion === "sin-validar" && vencida()) await ventana.navigator.locks.request(`lock:${clave}`, { mode: "shared" }, () => {});
      return { estadoSesion };
    }
    const alDia = () => (lista && ventana.navigator.onLine === true && typeof validar.renovar === "function" && vencida() ? renovarAlVolver() : null);
    async function arrancar() {
      try {
        const inicial = ventana.localStorage.getItem(clave);
        const datos = JSON.parse(inicial);
        if (!a || datos?.user?.id !== a || puerta.vuelveDelCorreo(ventana.location)) return false;
        const esperada = ventana.sessionStorage?.getItem(marca) ?? null;
        if (esperada !== null) {
          ventana.sessionStorage.removeItem(marca);
          if (ventana.sessionStorage.getItem(marca) !== null || esperada !== a || caducada(datos) ||
              ventana.navigator.onLine === false) return false;
        } else if (caducada(datos) && ventana.navigator.onLine === true && typeof validar.renovar === "function") {
          const fin = await renovar(inicial);
          if (fin !== "sin-red" && fin !== "no-disponible") { motivo = fin === "rechazada" ? "sesion-rechazada" : fin ?? ""; return false; }
        }
        async function comprobarCuenta() {
          let estado;
          const consultar = async () => {
            estado = await validar();
            // La puerta decide con lo mismo que la transición: averiado es como sin red.
            if (estado?.estadoSesion === "no-disponible") estado = { estadoSesion: "sin-red" };
            return estado;
          };
          consultar.sinRed = () => {
            if (validar.sinRed?.() !== true) return false;
            estado = { estadoSesion: "sin-red" };
            return true;
          };
          let resultado;
          for (let veces = 0; veces < 10; veces += 1) {
            resultado = await transicion.transitar({ ventana, proyecto, a, validar: consultar, segun, espacioNuevo });
            if (resultado.motivo !== "ocupado" || retirado) break;
            await turnoLibre(); // otra pestaña está validando: se espera a que acabe
          }
          motivo = resultado.motivo;
          return resultado.pasa ? estado : null;
        }
        const primera = await comprobarCuenta();
        if (!primera || retirado || ventana.localStorage.getItem(clave) !== inicial) return false;
        if (esperada !== null && (primera.estadoSesion !== "validada" || primera.usuarioValidado !== a)) return false;
        let consumir = true;
        control = puerta.vigilar({ ventana, proyecto, titular: a, tapar: ocultar, mostrar: abrir, preparar: alDia,
          avisar: ({ definitivo }) => {
            if (definitivo) { avisarEspera(); avisarBloqueo(); return; }
            if (!lista) return;
            // La página ya estaba abierta y puede haber algo a medio escribir: se
            // sigue intentando en vez de llevarse a la persona a otro sitio.
            ventana.clearTimeout?.(reintento);
            reintento = ventana.setTimeout?.(() => { if (!retirado && !ventana.document.hidden) void control.comprobar(); }, espera);
          },
          validar: async () => {
            // Aprovechar una sola vez la comprobación del mismo documento y
            // credencial. Después, cada reaparición pasa por el turno exclusivo.
            const resultado = consumir ? primera : await comprobarCuenta();
            consumir = false;
            return resultado ?? { estadoSesion: "sin-validar" };
          },
        });
        ventana.document.addEventListener?.("visibilitychange", () => { if (!doc.hidden) avisarEspera(); });
        await esperarTurno();
        await carga;
        return permite();
      } catch { retirar(); return false; }
    }
    function iniciar() {
      if (retirado) return Promise.resolve(false);
      arranque ??= arrancar().then((pasa) => { if (!pasa && !permite()) avisarBloqueo(); return pasa; });
      return arranque.then(permite);
    }
    /** Para `salidas-cuenta.js`: siempre con el turno de ahora, que cambia cada vez que se vuelve a la pestaña. */
    const justificantes = (libroActual, almacen) => {
      if (!control) throw new Error("Acceso al justificante bloqueado.");
      return control.justificantes(turno, libroActual, almacen);
    };
    const sigueSiendoSuya = () => !retirado && control?.sigueSiendoSuya() === true;
    return { iniciar, permite, retirar, justificantes, sigueSiendoSuya };
  }
  return { crear };
});
