/**
 * Marea · la escena de Hoy (casa, faro, mar y fecha) de las maquetas aprobadas, con la previsión diaria de la app.
 *
 * Solo se carga con ?variante=marea. No calcula nada: recibe de views/hoy-v2.js los días del motor, el mínimo y el disponible ya calculados.
 * Si este fichero o su hoja no llegan, Hoy sigue como estaba (hoyV2Costa).
 * Con las cifras ocultas el agua es plana y el aviso va sin importe: ni la curva ni el nivel dejan deducir el saldo.
 */
(function exponerMarea(root) {
  "use strict";
  const doc = root.document;
  const PAUSA = "marea-pausa";
  const reducido = root.matchMedia?.("(prefers-reduced-motion: reduce)");
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fecha = (iso, opciones) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-ES", opciones);
  const corta = (iso) => fecha(iso, { day: "numeric", month: "short" }).replace(".", "");
  const larga = (iso) => fecha(iso, { day: "numeric", month: "long" });
  const conDia = (iso) => fecha(iso, { weekday: "long", day: "numeric", month: "short" }).replace(",", "").replace(".", "");
  const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const leerPausa = () => { try { return root.localStorage.getItem(PAUSA) === "1"; } catch { return false; } };

  let datos = null, dia = 0, pausa = leerPausa(), anim = null, ultimo = 0, bucle = 0, arrastra = false;

  /** El estado y la frase del aviso, a partir del margen en céntimos. Sin importes si las cifras están ocultas. */
  function aviso(d, ocultas, dinero) {
    if (!d.serie.length || d.margen === null) return { estado: "pendiente", texto: d.sinSaldo?.length ? "Introduce los saldos para ver el margen hasta cobrar" : d.cobroPasado ? "Actualiza los saldos para ver el margen hasta cobrar" : "Faltan datos para ver el margen hasta cobrar" };
    const c = Math.round(d.margen * 100), si = d.manual ? "" : "Si los saldos son correctos, ";
    const frase = (t) => (si ? si + t.charAt(0).toLowerCase() + t.slice(1) : t);
    if (c < 0) return { estado: "riesgo", texto: frase(ocultas ? `El ${larga(d.fechaMinimo)} no llegáis al suelo` : `El ${larga(d.fechaMinimo)} faltan ${dinero(-c / 100)} para el suelo`) };
    if (c < 70000) return { estado: "justo", texto: frase("Llegáis justos al cobro") };
    return { estado: "margen", texto: frase("Llegáis al cobro con margen") };
  }

  /** Los días que se pintan: desde hoy hasta pasado el cobro (18 como mínimo, 45 como máximo), al saldo de hoy. */
  function serieDe(rows, { asOf, hoy, saldo, cobro }) {
    const a = rows.findIndex((r) => r.date === asOf), h = rows.findIndex((r) => r.date === hoy);
    if (a < 0 || h < a || !Number.isFinite(saldo) || !Number.isFinite(rows[a].openingTotal)) return [];
    const ajuste = saldo - rows[a].openingTotal, c = cobro ? rows.findIndex((r) => r.date === cobro) : -1;
    return rows.slice(h, h + Math.min(45, Math.max(18, c - h + 7)))
      .map((r, i) => ({ date: r.date, value: Math.round(((i ? r.total : r.openingTotal) + ajuste) * 100) / 100 }));
  }

  const detalle = () => Boolean(doc.getElementById("home")?.classList.contains("hoy-v2-detalle"));
  const ocultas = () => Boolean(root.FinanceOcultarCifras?.activo?.());
  const dinero = (v) => `${v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("es-ES", { useGrouping: "always", minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })} €`;
  const ver = (v) => (ocultas() ? "••• €" : dinero(v));

  function textoDia() {
    const p = datos.serie[dia];
    if (!p) return null;
    const sobre = Math.round((p.value - datos.suelo) * 100) / 100;
    return { cuando: (dia ? "" : "Hoy, ") + conDia(p.date), saldo: ver(p.value), suelo: ocultas() ? "" : `${dinero(Math.abs(sobre))} ${sobre < 0 ? "bajo" : "sobre"} el suelo` };
  }

  function html() {
    const d = datos, n = d.serie.length, a = aviso(d, ocultas(), dinero), iCobro = d.serie.findIndex((p) => p.date === d.cobro);
    const marcas = [...new Set([0, 4, 7, iCobro, 14, n <= 20 ? n - 1 : 21, 28, 35, 42])].filter((i) => i >= 0 && i < n && (i === iCobro || iCobro < 0 || Math.abs(i - iCobro) > (n > 20 ? 3 : 1)) && (n <= 20 || i !== 4));
    const cifra = d.margen === null ? "—" : `${d.manual ? "" : "<i>≈</i>"}${esc(ver(d.margen))}`;
    const cuentas = d.cuentas.map((c) => `${esc(c.nombre)} ${esc(ver(c.saldo))}`).join(", ");
    const confirmar = d.confirmado ? `<p class="esc-confirma es-hecho">Saldos confirmados hoy</p>`
      : d.cuentas.length ? `<div class="esc-confirma" role="group" aria-label="Confirmar saldos"><p><b>¿Coinciden con el banco?</b><span>${cuentas}</span></p>
        <button type="button" data-home-nav="update-hub">No</button><button type="button" class="es-si" data-marea-coinciden>Sí, coinciden</button></div>`
        : `<div class="esc-confirma"><p><b>${d.sinSaldo?.length === 1 ? `Falta el saldo de ${esc(d.sinSaldo[0])}` : "Faltan los saldos"}</b></p><button type="button" class="es-si" data-home-nav="update-hub">Introducir saldos</button></div>`;
    return `<div class="esc-mar" data-marea-estado="${a.estado}" ${n ? "data-marea-arrastre" : ""}>
        <img class="esc-faro" src="marea/faro.webp" alt=""><canvas aria-hidden="true"></canvas><img class="esc-casa" src="marea/casa.webp" alt=""><canvas aria-hidden="true"></canvas>
        <span class="esc-pie es-faro" aria-hidden="true">Próximo cobro</span><span class="esc-pie es-casa" aria-hidden="true">Vuestro saldo</span>
        <span class="esc-suelo">Suelo: ${esc(ver(d.suelo))}</span>
        ${marcas.map((i) => `<span class="esc-fecha${i === 0 || i === iCobro || (n <= 20 ? i === n - 1 : i === 21 || i === 42) ? "" : " es-extra"}" data-f="${i / Math.max(1, n - 1)}" aria-hidden="true">${esc(corta(d.serie[i].date))}${i === iCobro ? ", cobro" : ""}</span>`).join("")}
        <p class="esc-dia" aria-hidden="true"></p>
        <div class="esc-arriba"><h2>${esc(a.texto)}</h2>${confirmar}</div>
        <div class="esc-disponible"><p>${esc(d.etiqueta)}</p><strong>${cifra}</strong>${d.margen === null || !d.fechaMinimo ? "" : `<p>El día más justo es el ${esc(larga(d.fechaMinimo))}, con ${esc(ver(Math.round((d.margen + d.suelo) * 100) / 100))} en cuentas.</p>`}</div>
      </div>
      ${n ? `<div class="esc-mover"><label for="mareaDia">Mover la fecha</label><input id="mareaDia" type="range" min="0" max="${n - 1}" value="${dia}">
        <button type="button" data-marea-ver-dia>Ver este día</button><button type="button" data-marea-pausa title="${pausa ? "Mover el agua" : "Parar el agua"}">${botonPausa()}</button></div>` : ""}
      <div class="esc-accesos"><button type="button" class="es-fuerte" data-marea-va="#abrirControl">Control de cuentas</button>
        <button type="button" class="es-fuerte" data-marea-agenda>Agenda</button>
        <button type="button" data-marea-va="#hoyV2 [data-hoy-v2-expense]">+ Registrar gasto</button>
        <button type="button" data-home-nav="datos-importar">Importar</button>
        <button type="button" data-marea-va="#hoyV2 [data-permitir-abrir]">Simular</button>
        <button type="button" class="es-detalle" data-marea-va="#hoyV2 [data-hoy-v2-detail][aria-expanded]" aria-expanded="${detalle()}">${detalle() ? "Ocultar el detalle" : "Ver todo el detalle ›"}</button></div>
      ${indicadores(d.indicadores, ocultas(), dinero)}`;
  }

  /** En el móvil solo se ve el dibujo; el nombre sigue para el lector de pantalla y al dejar el puntero encima. */
  const botonPausa = () => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="${pausa ? "M8 5v14l11-7z" : "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"}"/></svg><span>${pausa ? "Mover el agua" : "Parar el agua"}</span>`;

  /** Los cuatro indicadores. Sin dato se dice; con las cifras ocultas no hay ni importe ni dibujo que lo insinúe. */
  function indicadores(i, ocultas, dinero) {
    if (!i) return "";
    const barra = (n, tono) => (ocultas || n === null || !Number.isFinite(n) ? "" : `<span class="esc-barra es-${tono}"><i style="width:${Math.max(0, Math.min(100, n)).toFixed(1)}%"></i></span>`);
    const eur = (v) => (v === null ? "—" : ocultas ? "••• €" : dinero(v));
    const tarjeta = (destino, titulo, valor, nota, dibujo) => `<button type="button" class="esc-dato" ${destino}><b>${titulo}</b><strong>${esc(valor)}</strong>${dibujo}<small>${esc(nota)} ›</small></button>`;
    const parte = i.gasto !== null && i.ingreso > 0 ? (i.gasto / i.ingreso) * 100 : null;
    const margen = i.reserva === null || i.liquidez === null ? null : Math.round((i.liquidez - i.reserva) * 100) / 100;
    return `<div class="esc-datos" role="group" aria-label="Indicadores">
      ${tarjeta('data-marea-area="salud"', "Salud financiera", i.salud === null ? "—" : ocultas ? "•• / 100" : `${Math.round(i.salud)} / 100`, i.salud === null ? "Faltan datos" : i.saludFaltan ? `Parcial: faltan ${i.saludFaltan} de ${i.saludPartes} factores` : "Ver los cinco factores",
    barra(i.salud, "salud"))}
      ${tarjeta('data-marea-area="mes"', "Gasto previsto", (i.estimado ? "≈ " : "") + eur(i.gasto), i.gasto === null ? "Este mes no tiene plan" : i.estimado ? "Lo estima la app: falta vuestro plan" : parte === null ? "Sin ingresos previstos" : ocultas ? "Del ingreso previsto" : `Del ingreso previsto · ${Math.round(parte)} %`, barra(parte, parte > 100 ? "mal" : "gasto"))}
      ${tarjeta('data-marea-area="caja"', "Reserva protegida", eur(i.reserva), margen === null ? "Faltan los saldos" : ocultas ? "Ver la caja" : margen < 0 ? `Faltan ${dinero(-margen)}` : `${dinero(margen)} de margen`, margen === null ? "" : barra(i.liquidez > 0 ? (i.reserva / i.liquidez) * 100 : 100, margen < 0 ? "mal" : "reserva"))}
      ${tarjeta('data-home-nav="plan-ahorro"', "Capacidad del mes", (i.estimado ? "≈ " : "") + eur(i.capacidad), i.capacidad === null ? "Este mes no tiene plan" : i.estimado ? "Sale de esa estimación, sin ingresos" : "Antes de repartir el ahorro", ocultas || i.estimado || i.capacidad === null ? "" : curva(i.meses))}
    </div>`;
  }
  /** La capacidad de los próximos doce meses, del plan: no es un adorno. El cero se marca si hay algún mes por debajo. */
  function curva(meses) {
    if (!meses || meses.length < 2 || !meses.every(Number.isFinite)) return "";
    const alto = Math.max(...meses, 0), bajo = Math.min(...meses, 0), rango = alto - bajo || 1;
    const y = (v) => (3 + ((alto - v) / rango) * 30).toFixed(1), puntos = meses.map((v, n) => `${((n * 240) / (meses.length - 1)).toFixed(1)} ${y(v)}`).join("L");
    return `<svg class="esc-curva" viewBox="0 0 240 36" preserveAspectRatio="none" aria-hidden="true"><path class="es-fondo" d="M0 ${y(0)}L${puntos}L240 ${y(0)}Z"/>${bajo < 0 ? `<path class="es-cero" d="M0 ${y(0)}H240"/>` : ""}<path class="es-linea" d="M${puntos}"/></svg>`;
  }

  /** Lo que pinta el mar en este instante. Con las cifras ocultas o sin datos, siempre el mismo nivel. */
  function objetivo() {
    const plano = ocultas() || !datos.serie.length, n = datos.serie.length || 18;
    const iCobro = datos.serie.findIndex((p) => p.date === datos.cobro), iMin = datos.serie.findIndex((p) => p.date === datos.fechaMinimo);
    return { plano, vacio: !datos.serie.length, v: plano ? Array(n).fill(7) : datos.serie.map((p) => p.value), suelo: plano ? 0.5 : datos.suelo, c: iCobro, m: plano ? -1 : iMin, sel: dia, q: datos.manual ? 1 : 0 };
  }

  /** Sin barra lateral (hasta 860 px, como en la hoja) la confirmación ocupa todo el ancho y la escena se reparte de arriba abajo. */
  const estrecho = () => root.innerWidth <= 860;

  /** Con el texto ampliado o poco ancho, el título, la casa y la cifra no caben en la altura de siempre: la escena crece y nada se pisa. */
  function crece(el) {
    const primero = datos.serie[0]?.value, bajo = estrecho() && !ocultas() && primero !== undefined && primero < 5 * datos.suelo;
    el.toggleAttribute("data-marea-bajo", bajo); // móvil con poca agua: la casa queda donde va la cifra, y la cifra sube al cielo
    const arriba = el.querySelector(".esc-arriba"), disp = el.querySelector(".esc-disponible"), texto = el.querySelector(".esc-dia");
    const cae = arriba.offsetTop + arriba.offsetHeight;
    if (bajo) disp.style.cssText = `top:${cae + 8}px;bottom:auto`; else if (disp.style.top) { disp.style.cssText = ""; el.sube = 0; }
    const ocupa = cae + texto.offsetHeight + 126 + disp.offsetHeight + (bajo ? 130 : Number.parseFloat(root.getComputedStyle(disp).bottom) || 0);
    if (el.minimo !== ocupa) { el.minimo = ocupa; el.style.minHeight = `${Math.ceil(ocupa)}px`; }
  }

  function pinta(el, dt, quieto) {
    crece(el);
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    const o = objetivo(), n = o.v.length, movil = W < 560, [L, R] = movil ? [62, 34] : [128, 104];
    if (!anim || anim.v.length !== n || anim.plano !== o.plano) anim = { v: o.v.slice(), p: o.sel, q: o.q, t: anim?.t || 0, plano: o.plano };
    const s = anim, ra = quieto ? 1 : Math.min(1, dt * 5), rb = quieto ? 1 : Math.min(1, dt * 9);
    s.t += quieto ? 0 : dt;
    for (let i = 0; i < n; i += 1) s.v[i] += (o.v[i] - s.v[i]) * ra;
    s.p += (o.sel - s.p) * rb; s.q += (o.q - s.q) * ra;
    const { t, q } = s, mx = Math.max(...s.v, o.suelo), mn = Math.min(...s.v, 0);
    // Lo más alto deja sitio al título y a la casa; lo más bajo, aunque haya números rojos, se ve entero.
    // En el móvil manda el sitio: el agua de hoy queda bajo la confirmación, el día elegido y la casa; la del cobro, bajo el faro. También con texto grande.
    const cabecera = el.querySelector(".esc-arriba"), bajo = el.hasAttribute("data-marea-bajo"), cae = cabecera.offsetTop + cabecera.offsetHeight + (bajo ? el.querySelector(".esc-disponible").offsetHeight + 12 : 0), cabe = (px, valor) => Math.max(60, H - 38 - cae - px) / Math.max(1, valor - mn);
    const ez = movil ? 1 : estrecho() ? 0.62 : Math.max(0.62, Math.min(1, H / 700)), casaAlta = (movil ? 92 : 178 * ez) * 0.83, faroAlto = (movil ? 58 : 104 * ez) * 1.577;
    const k = estrecho() ? Math.min(cabe((movil ? el.querySelector(".esc-dia").offsetHeight : 0) + casaAlta + 4, s.v[0]), cabe(faroAlto, mx)) : (H * 0.56) / Math.max(1, mx - mn), base = H - Math.max(8, 38 - (o.suelo - mn) * k);
    const nivel = (valor) => base - (valor - mn) * k, X = (i) => L + ((W - L - R) * i) / Math.max(1, n - 1);
    const en = (d) => { if (d <= 0) return s.v[0]; if (d >= n - 1) return s.v[n - 1]; const i = Math.floor(d); let f = d - i; if (Math.abs(s.v[i + 1] - s.v[i]) > 600) f = f * f * (3 - 2 * f); return s.v[i] + (s.v[i + 1] - s.v[i]) * f; };
    const amplitud = (movil ? 1.9 : 2.6) + (1 - q) * (movil ? 1.6 : 2.6);
    const Y = (x) => nivel(en(((x - L) / (W - L - R)) * (n - 1))), Z = (x, f) => Y(x) + amplitud * (Math.sin(x * 0.021 + t * 1.1 + f) + 0.6 * Math.sin(x * 0.047 - t * 1.6 + f * 2));
    const lienzos = el.querySelectorAll("canvas");
    const limpio = (cv) => { const e = Math.min(1.75, root.devicePixelRatio || 1), w = Math.round(W * e), h = Math.round(H * e); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const g = cv.getContext("2d"); g.setTransform(e, 0, 0, e, 0, 0); g.clearRect(0, 0, W, H); return g; };
    const g = limpio(lienzos[0]);
    // Faro: solo si hay un cobro previsto en la curva.
    const faro = el.querySelector(".esc-faro"), pieFaro = el.querySelector(".es-faro"), fw = movil ? 58 : 104 * ez, fh = fw * 1.577, hayFaro = o.c >= 0;
    const xf = hayFaro ? Math.min(W - fw * 0.6, X(o.c) + (movil ? 16 : 34)) : 0, yf = hayFaro ? Y(Math.min(W - R, X(o.c) + 40)) : 0;
    faro.style.cssText = hayFaro ? `width:${fw}px;transform:translate(${xf - fw / 2}px,${yf - fh * 0.93}px)` : "visibility:hidden";
    if (hayFaro) {
      const lx = xf + fw * 0.06, ly = yf - fh * 0.76, r = fw * 2.3, halo = g.createRadialGradient(lx, ly, 2, lx, ly, r);
      halo.addColorStop(0, "rgba(255,214,130,.55)"); halo.addColorStop(0.25, "rgba(255,199,96,.18)"); halo.addColorStop(1, "rgba(255,199,96,0)");
      g.fillStyle = halo; g.fillRect(lx - r, ly - r, r * 2, r * 2);
      const an = Math.PI + Math.sin(t * 0.32) * 0.16 + 0.02, Q = W * 0.62, haz = g.createLinearGradient(lx, ly, lx + Math.cos(an) * Q, ly + Math.sin(an) * Q);
      haz.addColorStop(0, "rgba(255,222,150,.34)"); haz.addColorStop(0.5, "rgba(255,222,150,.08)"); haz.addColorStop(1, "rgba(255,222,150,0)");
      g.fillStyle = haz; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(an - 0.055) * Q, ly + Math.sin(an - 0.055) * Q); g.lineTo(lx + Math.cos(an + 0.055) * Q, ly + Math.sin(an + 0.055) * Q); g.fill();
    }
    const paso = movil ? 5 : 8, ys = nivel(o.suelo), tope = nivel(mx) - 12;
    const contorno = (f, dy) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + paso; x += paso) g.lineTo(x, Z(x, f) + dy); g.lineTo(W + paso, H); g.closePath(); };
    if (!o.vacio) {
      g.fillStyle = "rgba(96,170,214,.3)"; contorno(2.1, movil ? -5 : -9); g.fill();
      g.fillStyle = "rgba(70,146,196,.55)"; contorno(4.4, movil ? -2 : -4); g.fill();
      const agua = g.createLinearGradient(0, tope, 0, H);
      agua.addColorStop(0, "#3F93C4"); agua.addColorStop(0.16, "#2A74AB"); agua.addColorStop(0.5, "#1D4C80"); agua.addColorStop(1, "#122447");
      g.fillStyle = agua; contorno(0, 0); g.fill();
    }
    g.save();
    if (!o.vacio) {
      contorno(0, 0); g.clip();
      for (let i = 0; i < 6; i += 1) {
        const x0 = W * (0.06 + i * 0.18) + Math.sin(t * 0.2 + i * 1.7) * 26, ancho = 26 + (i % 3) * 22, rayo = g.createLinearGradient(0, tope, 0, H * 0.96);
        rayo.addColorStop(0, `rgba(190,232,255,${0.025 + 0.06 * q})`); rayo.addColorStop(1, "rgba(190,232,255,0)");
        g.fillStyle = rayo; g.beginPath(); g.moveTo(x0, tope); g.lineTo(x0 + ancho, tope); g.lineTo(x0 + ancho * 2.6 - 90, H); g.lineTo(x0 - 130, H); g.fill();
      }
    }
    g.fillStyle = "rgba(9,18,42,.72)"; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, H - 28 + Math.sin(x * 0.013) * 7 + Math.sin(x * 0.041 + 2) * 5 + Math.sin(x * 0.11) * 2);
    g.lineTo(W + 20, H); g.fill(); g.restore();
    g.strokeStyle = "#FF8A70"; g.lineWidth = 2; g.setLineDash([9, 7]); g.beginPath(); g.moveTo(0, ys); g.lineTo(W, ys); g.stroke(); g.setLineDash([]);
    if (!o.vacio) {
      if (q < 0.99) for (let j = 1; j <= 12; j += 1) { // bruma: saldos sin confirmar
        const w = (x) => (0.35 + 0.65 * Math.max(0, x / W)) * (movil ? 2.3 : 3.7) * j * (1 - q * 0.8);
        g.fillStyle = `rgba(214,231,246,${0.036 * (1 - q)})`; g.beginPath();
        for (let x = 0; x <= W + paso; x += paso) g.lineTo(x, Z(x, 0) - w(x));
        for (let x = W + paso; x >= 0; x -= paso) g.lineTo(x, Z(x, 0) + w(x));
        g.fill();
      }
      g.strokeStyle = `rgba(226,246,255,${0.28 + 0.67 * q})`; g.lineWidth = 1.6 + q * 1.2; g.beginPath();
      for (let x = 0; x <= W + paso; x += paso) g.lineTo(x, Z(x, 0));
      g.stroke();
      if (o.m >= 0) { // el día más justo, medido hasta el suelo
        const xm = X(o.m), ym = Y(xm), baja = ym > ys, riesgo = el.dataset.mareaEstado === "riesgo";
        g.strokeStyle = g.fillStyle = riesgo ? "#FFB29C" : "#fff";
        if (estrecho() || Math.abs(ys - ym) < 24) { g.beginPath(); g.arc(xm, ym, riesgo ? 6 : 4.5, 0, 6.3); g.fill(); }
        else { const a = baja ? ys + 3 : ym + 7, b = baja ? ym - 7 : ys - 3; g.lineWidth = riesgo ? 2.5 : 1.5; g.beginPath(); g.moveTo(xm, a); g.lineTo(xm, b); g.moveTo(xm - 7, a); g.lineTo(xm + 7, a); g.moveTo(xm - 7, b); g.lineTo(xm + 7, b); g.stroke(); }
      }
    }
    // Casa, con su nombre y el saldo de su día
    const casa = el.querySelector(".esc-casa"), pie = el.querySelector(".es-casa"), hx = o.vacio ? W * (movil ? 0.5 : 0.68) : X(s.p), hw = movil ? 92 : 178 * ez, hh = hw * 0.83;
    const hy = o.vacio ? ys + 4 : (Z(hx - hw * 0.3, 0) + Z(hx, 0) + Z(hx + hw * 0.3, 0)) / 3;
    const giro = o.vacio ? -0.05 : Math.max(-0.2, Math.min(0.2, Math.atan2(Z(hx + hw * 0.36, 0) - Z(hx - hw * 0.36, 0), hw * 0.72) * 0.55));
    casa.style.cssText = `width:${hw}px;transform:translate(${(hx - hw / 2).toFixed(1)}px,${(hy - hh * 0.9).toFixed(1)}px) rotate(${giro.toFixed(4)}rad)`;
    const wc = pie.offsetWidth, cx = Math.max(8, Math.min(W - wc - 8, hx - wc / 2)), debajo = hy + (movil ? 9 : 12), disp = el.querySelector(".esc-disponible");
    const choca = debajo + 18 > disp.offsetTop - 2 && debajo < disp.offsetTop + disp.offsetHeight && cx < disp.offsetLeft + disp.offsetWidth && cx + wc > disp.offsetLeft;
    pie.style.transform = `translate(${cx.toFixed(1)}px,${debajo.toFixed(1)}px)`;
    pie.style.opacity = choca || debajo + 18 > H - 30 ? 0 : 1;
    pieFaro.style.transform = `translate(${Math.min(W - pieFaro.offsetWidth - 8, xf - pieFaro.offsetWidth / 2).toFixed(1)}px,${(yf + (movil ? 8 : 12)).toFixed(1)}px)`;
    const fx = Math.min(W - pieFaro.offsetWidth - 8, xf - pieFaro.offsetWidth / 2), fy = yf + (movil ? 8 : 12);
    const tapaFaro = fx < disp.offsetLeft + disp.offsetWidth && fy + pieFaro.offsetHeight > disp.offsetTop + 2;
    pieFaro.style.opacity = !hayFaro || tapaFaro || Math.abs(hx - xf) < (wc + pieFaro.offsetWidth) / 2 + 6 ? 0 : 1;
    const rotulo = el.querySelector(".esc-suelo");
    rotulo.style.top = `${ys - rotulo.offsetHeight - 3}px`;
    const sube = estrecho() && !bajo ? Math.ceil(H - ys + rotulo.offsetHeight + 4) : 0; // con la escena alta el suelo sube: la cifra, también
    if (!bajo && el.sube !== sube) { el.sube = sube; disp.style.bottom = sube > 72 ? `${sube}px` : ""; }
    const caja = el.querySelector(".esc-dia"), info = textoDia();
    if (info) {
      const nuevo = `${esc(mayuscula(info.cuando))}<b>${esc(info.saldo)}</b>${esc(info.suelo)}`;
      if (caja.dataset.h !== nuevo) { caja.dataset.h = nuevo; caja.innerHTML = nuevo; }
      caja.style.maxWidth = movil && hayFaro && hx < xf ? `${Math.max(120, xf - fw / 2 - 20)}px` : ""; // con texto grande, en más líneas antes que encima del faro
      const tw = caja.offsetWidth || 120, dx = hx + hw * 0.6, ix = hx - hw * 0.6 - tw;
      const derecha = dx + tw < W - 12 && (!hayFaro || hx > xf + fw * 0.4 || dx + tw < xf - fw * 0.5), izquierda = ix > 12 && (!hayFaro || hx < xf || ix > xf + fw * 0.5);
      const tx = derecha ? dx : izquierda ? ix : Math.max(14, Math.min(W - tw - 14, hx - tw / 2));
      let ty = derecha || izquierda ? hy - hh * (movil ? 0.92 : 0.76) : hy - hh * 0.95 - Math.max(62, caja.offsetHeight + 6);
      const titulo = cabecera.querySelector("h2");
      ty = Math.max(ty, (estrecho() ? cae : cabecera.offsetTop + titulo.offsetTop + titulo.offsetHeight) + 6); // en el móvil, la confirmación ocupa todo el ancho
      // Con números rojos la casa baja hasta la cifra principal: el día elegido se queda encima, sin pisarla.
      if (!bajo && tx < disp.offsetLeft + disp.offsetWidth) ty = Math.min(ty, disp.offsetTop - caja.offsetHeight - 2);
      if (tx < fx + pieFaro.offsetWidth + 10 && tx + tw > fx - 10 && ty < fy + pieFaro.offsetHeight && ty + caja.offsetHeight > fy) pieFaro.style.opacity = 0; // manda el día elegido
      caja.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
      caja.style.textAlign = derecha ? "left" : izquierda ? "right" : "center";
    }
    let hasta = 0;
    el.querySelectorAll(".esc-fecha").forEach((f) => { // con texto grande, la que no cabe no se pinta encima de la anterior
      const x = L + (W - L - R) * f.dataset.f, mitad = f.offsetWidth / 2;
      f.style.left = `${x}px`; f.style.visibility = mitad && (x - mitad < hasta || x + mitad > W) ? "hidden" : "";
      if (mitad && !f.style.visibility) hasta = x + mitad + 4;
    });
    if (!o.vacio) { // el agua que tapa el casco
      const f = limpio(lienzos[1]), frente = f.createLinearGradient(0, hy - 6, 0, hy + 46), x1 = hx - hw * 0.62, x2 = hx + hw * 0.62;
      frente.addColorStop(0, `rgba(63,147,196,${(0.62 * Math.max(0, 1 - Math.abs(giro) * 7)).toFixed(3)})`); frente.addColorStop(1, "rgba(42,116,171,0)");
      f.fillStyle = frente; f.beginPath(); f.moveTo(x1, hy + 50);
      for (let x = x1; x <= x2; x += 6) f.lineTo(x, Z(x, 0.5) + 3);
      f.lineTo(x2, hy + 50); f.fill();
      f.strokeStyle = "rgba(235,249,255,.75)"; f.lineWidth = 1.8; f.beginPath();
      for (let x = hx - hw * 0.5; x <= hx + hw * 0.5; x += 6) f.lineTo(x, Z(x, 0.5) + 3);
      f.stroke();
    }
  }

  const escena = () => doc.getElementById("mareaEscena");
  const quieta = () => pausa || Boolean(reducido?.matches);
  /** Con el agua parada, fuera de la vista o en otra pantalla no queda ningún bucle en marcha. */
  function cuadro(ahora) {
    bucle = 0;
    const mar = escena()?.querySelector(".esc-mar");
    if (!mar || !datos) return;
    const r = mar.getBoundingClientRect(), visible = mar.clientWidth && r.bottom > 0 && r.top < root.innerHeight && !doc.hidden;
    if (visible && ahora - ultimo >= 30) { const dt = Math.min(0.06, (ahora - ultimo) / 1000); ultimo = ahora; pinta(mar, dt, quieta()); }
    if (visible && !quieta()) arranca();
  }
  function arranca() { if (!bucle) bucle = root.requestAnimationFrame(cuadro); }
  function repinta() { const mar = escena()?.querySelector(".esc-mar"); if (mar && datos && mar.clientWidth) pinta(mar, 0, true); }

  function eligeDia(i) {
    if (!datos?.serie.length) return;
    dia = Math.max(0, Math.min(datos.serie.length - 1, Math.round(i)));
    const control = doc.getElementById("mareaDia"), info = textoDia();
    if (control) { control.value = String(dia); control.setAttribute("aria-valuetext", `${info.cuando}: ${ocultas() ? "importe oculto" : `${info.saldo}, ${info.suelo}`}`); }
    if (quieta()) repinta(); else arranca();
  }
  function desdePuntero(mar, x) {
    const r = mar.getBoundingClientRect(), [L, R] = r.width < 560 ? [62, 34] : [128, 104];
    eligeDia(((x - r.left - L) / (r.width - L - R)) * (datos.serie.length - 1));
  }

  /** «Ver los cinco factores»: la tarjeta de siempre, que está en Patrimonio y deuda. */
  function abrirSalud() {
    datos.abrirArea("patrimonio");
    const tarjeta = doc.getElementById("homeHealthScoreCard");
    if (!tarjeta || tarjeta.hidden) return;
    tarjeta.tabIndex = -1;
    tarjeta.scrollIntoView({ block: "center" });
    tarjeta.focus({ preventScroll: true });
  }

  function enlaza(el) {
    el.addEventListener("input", (e) => { if (e.target.id === "mareaDia") eligeDia(Number(e.target.value)); });
    el.addEventListener("pointerdown", (e) => { const mar = e.target.closest("[data-marea-arrastre]"); if (!mar || e.target.closest("button,a")) return; arrastra = true; mar.setPointerCapture?.(e.pointerId); desdePuntero(mar, e.clientX); });
    el.addEventListener("pointermove", (e) => { if (arrastra) desdePuntero(el.querySelector(".esc-mar"), e.clientX); });
    for (const fin of ["pointerup", "pointercancel"]) el.addEventListener(fin, () => { arrastra = false; });
    el.addEventListener("click", (e) => {
      const va = e.target.closest("[data-marea-va]");
      if (va) {
        doc.querySelector(va.dataset.mareaVa)?.click();
        if (va.hasAttribute("aria-expanded")) { va.setAttribute("aria-expanded", String(detalle())); va.textContent = detalle() ? "Ocultar el detalle" : "Ver todo el detalle ›"; }
        return;
      }
      if (e.target.closest("[data-marea-agenda]")) { const agenda = doc.querySelector("#hoyV2 [data-plan-agenda-ver]"); return void (agenda ? agenda.click() : datos.verDia("")); }
      const area = e.target.closest("[data-marea-area]");
      if (area) return void (area.dataset.mareaArea === "salud" ? abrirSalud() : datos.abrirArea(area.dataset.mareaArea));
      if (e.target.closest("[data-marea-ver-dia]")) return void datos.verDia(datos.serie[dia].date);
      if (e.target.closest("[data-marea-coinciden]")) return void datos.confirmar();
      const boton = e.target.closest("[data-marea-pausa]");
      if (!boton) return;
      pausa = !pausa;
      try { if (pausa) root.localStorage.setItem(PAUSA, "1"); else root.localStorage.removeItem(PAUSA); } catch { /* dura lo que la pestaña */ }
      boton.innerHTML = botonPausa(); boton.title = boton.textContent;
      el.firma = html().replace(/value="\d+"/, "");
      if (quieta()) repinta(); else { ultimo = root.performance.now(); arranca(); }
    });
  }

  /** Pinta o quita la escena. `nuevos`: null en las demás áreas de Hoy. Conserva el día elegido y el foco al repintar. */
  function montar(nuevos) {
    const home = doc.getElementById("home");
    if (!home) return;
    let el = escena();
    if (!nuevos) { el?.remove(); datos = null; return; }
    if (!el) { el = doc.createElement("section"); el.id = "mareaEscena"; el.setAttribute("aria-label", "Vuestro dinero hasta cobrar"); el.style.setProperty("display", "block", "important"); /* tema-v2.css oculta los hermanos de #hoyV2 */ home.prepend(el); enlaza(el); alInicio(); }
    const antes = datos?.serie[dia]?.date, foco = el.contains(doc.activeElement) ? doc.activeElement : null;
    const marca = foco && (foco.id ? `#${foco.id}` : [...foco.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}="${a.value}"]`)[0]);
    datos = nuevos;
    dia = Math.max(0, datos.serie.findIndex((p) => p.date === antes));
    // Repintar lo mismo quitaría el botón que se está pulsando: solo se rehace si algo cambia (el día va aparte).
    const nuevo = html(), firma = nuevo.replace(/value="\d+"/, "");
    const cambia = el.firma !== firma;
    if (cambia) { el.innerHTML = nuevo; el.firma = firma; }
    if (cambia && marca) (el.querySelector(marca) || el.querySelector("#mareaDia"))?.focus({ preventScroll: true });
    eligeDia(dia);
    repinta();
  }

  /** La escena llega con la página ya colocada en «#home»: se sube al principio, salvo que alguien se haya movido ya. */
  let movido = false;
  function alInicio() {
    const sube = () => { if (!movido && !doc.getElementById("home")?.hidden) root.scrollTo({ top: 0, behavior: "instant" }); };
    sube(); root.requestAnimationFrame(sube); root.setTimeout(sube, 250);
  }

  /** La barra estrecha enseña los destinos; «Más» abre el menú entero de siempre, con todo lo demás. */
  function menu() {
    const barra = doc.getElementById("primarySidebar");
    if (!barra || doc.getElementById("mareaMas")) return;
    const boton = doc.createElement("button"), raiz = doc.documentElement;
    Object.assign(boton, { type: "button", id: "mareaMas", textContent: "Más" });
    boton.setAttribute("aria-controls", "primarySidebar");
    const abre = (si, foco) => { raiz.toggleAttribute("data-marea-menu", si); boton.setAttribute("aria-expanded", String(si)); boton.textContent = si ? "Cerrar el menú" : "Más"; if (foco) boton.focus(); };
    abre(false);
    boton.onclick = () => abre(!raiz.hasAttribute("data-marea-menu"));
    barra.addEventListener("keydown", (e) => { if (e.key === "Escape" && raiz.hasAttribute("data-marea-menu")) abre(false, true); });
    doc.addEventListener("click", (e) => { if (raiz.hasAttribute("data-marea-menu") && (!barra.contains(e.target) || e.target.closest("a[href^='#']"))) abre(false); });
    barra.append(boton);
    // En el móvil el buscador estaba dentro del menú: aquí, a un toque, como en la maqueta. Abre el lanzador de siempre.
    const buscar = doc.createElement("button");
    Object.assign(buscar, { type: "button", id: "mareaBuscar", title: "Buscar o hacer", innerHTML: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM16 16l4.5 4.5"/></svg>' });
    buscar.setAttribute("aria-label", "Buscar o hacer");
    buscar.dataset.e17Open = "launcher";
    doc.getElementById("ocultarCifrasToggle")?.before(buscar);
  }

  const api = { montar, serieDe, aviso, indicadores };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }
  root.MareaEscena = api;
  for (const suceso of ["wheel", "touchmove", "keydown", "pointerdown"]) root.addEventListener(suceso, () => { movido = true; }, { passive: true, once: true });
  for (const suceso of ["scroll", "resize"]) root.addEventListener(suceso, () => { if (!datos) return; if (suceso === "resize") repinta(); if (!quieta()) arranca(); }, { passive: true });
  doc.addEventListener("visibilitychange", () => { if (!doc.hidden && datos && !quieta()) arranca(); });
  root.addEventListener("hashchange", () => { if (datos) root.setTimeout(() => { repinta(); if (!quieta()) arranca(); }, 60); });
  reducido?.addEventListener?.("change", () => { if (datos) { repinta(); if (!quieta()) arranca(); } });
  // El ojo solo avisa al mostrar: la marca de la raíz cambia en los dos sentidos.
  let tapadas = ocultas();
  new root.MutationObserver(() => { if (tapadas === ocultas()) return; tapadas = ocultas(); if (datos) montar(datos); }).observe(doc.documentElement, { attributes: true, attributeFilter: ["class"] });
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", menu); else menu();
})(typeof globalThis !== "undefined" ? globalThis : this);
