// Une la puerta de cuenta con la app (docs/CUENTAS_APARTADAS_DISENO_2026-12-27.md, #975). SIN CONECTAR: solo lo incluye el sitio de prueba que genera `tools/condicionar-sitio.mjs`.
// `index.html` llega sin ejecutar ningún guion de la app. Aquí se decide quién entra; si nadie, se va a `cambio-cuenta.html` sin haber leído ningún dato.
(function (ventana) {
  "use strict";
  const doc = ventana.document, VIGILAR_CADA = 500;
  const salir = () => ventana.location.replace(`cambio-cuenta.html${ventana.location.hash}`);
  doc.documentElement.hidden = true;
  try {
    const proyecto = new URL(ventana.SUPABASE_CONFIG.url).hostname.split(".")[0];
    const a = ventana.FinancePuertaCuenta.usuarioGuardado(ventana.localStorage, proyecto);
    if (!a) { salir(); return; }
    let retirarDescargas = () => {}, protegida = false, inicio = null;
    inicio = ventana.FinanceInicioCuenta.crear({
      ventana, proyecto, a, validar: ventana.FinanceValidarCuenta.crear(proyecto),
      guiones: JSON.parse(doc.getElementById("guionesRetenidos").textContent),
      tapar: () => { if (!inicio?.sigueSiendoSuya()) retirarDescargas(); },
      mostrar() {
        if (protegida) return;
        protegida = true;
        const almacen = ventana.P2PrivateStore;
        if (almacen) ventana.P2PrivateStore = ventana.FinanceSalidasCuenta.justificantes({ almacen, inicio, libro: () => ventana.storageKey("").slice(1), nube: () => ventana.FinanceP2Bridge });
        retirarDescargas = ventana.FinanceSalidasCuenta.descargas({ ventana, inicio });
        // Salir desde la propia pestaña no avisa con «storage»: se mira cada medio segundo.
        ventana.setInterval(() => { if (!doc.hidden) inicio.permite(); }, VIGILAR_CADA);
      },
      bloquear: () => { retirarDescargas(); salir(); },
    });
    ventana.FINANZAS_CASA_PERMITE = () => inicio.permite();
    void inicio.iniciar();
  } catch { salir(); }
})(globalThis);
