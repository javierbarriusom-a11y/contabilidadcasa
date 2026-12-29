// SIN CONECTAR (28/12/2026, #975): `build-public-site.mjs` todavía no lo usa. Deja la app sin guiones hasta que la puerta de cuenta valide.
//
// Los guiones de negocio van al final del <body>, en tandas. Aquí cada tanda pasa a ser texto dentro de un guion en línea que solo la pone (`document.write`, durante el análisis de la página: mismo
// orden y mismo `defer`) si la puerta ha dicho que sí. Si la puerta falta, falla o es antigua, para el navegador no existen. Ante una estructura que no se espera, falla la construcción.

export const PUERTA = '<script src="puerta-cuenta.js"></script>';
// Decide la primera tanda, una vez: si el sí llegara entre dos, se abriría media app.
const DECIDE = 'globalThis.ARRANQUE_PERMITIDO=!!globalThis.FinancePuertaCuenta&&FinancePuertaCuenta.abierta===true';
const DECIDIDO = 'globalThis.ARRANQUE_PERMITIDO===true';
const ETIQUETA = /<script\b[^>]*>/gi;
const COMENTARIO = /<!--[\s\S]*?-->/g;
const GUION = '<script defer src="[^"<>`\\\\$]+"></script>';
/** Guiones de la app seguidos, con espacios o comentarios entre medias. */
const TANDA = new RegExp(`${GUION}(?:(?:\\s|<!--(?:(?!-->)[\\s\\S])*-->)*${GUION})*`, "g");

/** `enLinea`: cuántos guiones en línea tiene la página. Si aparece otro, hay que mirar qué lee antes de dejarlo pasar. El resto del HTML, incluido el que hay entre dos tandas, no cambia. */
export function condicionar(html, { puerta = PUERTA, enLinea }) {
  const no = (que) => { throw new Error(`Arranque condicionado: ${que}`); };
  const guiones = [];
  const cuerpo = html.indexOf("<body");
  const puesto = html.replace(TANDA, (tanda, donde) => {
    if (donde < cuerpo) no("los guiones de la app tienen que ir en el <body>.");
    const condicion = guiones.length ? DECIDIDO : DECIDE;
    const suyos = tanda.replace(COMENTARIO, "").match(new RegExp(GUION, "g"));
    guiones.push(...suyos);
    const texto = JSON.stringify(suyos.join("\n")).replaceAll("</", "<\\/").replaceAll("<script", "\\u003cscript");
    return `<script>if(${condicion})document.write(${texto})</script>`;
  });
  if (!guiones.length) no("no hay guiones de la app.");
  if (new Set(guiones).size !== guiones.length) no("hay un guion repetido.");
  const fuera = [...html.replace(COMENTARIO, "").replace(new RegExp(GUION, "g"), "").matchAll(ETIQUETA)].map(([etiqueta]) => etiqueta);
  const externo = fuera.find((etiqueta) => /\bsrc\b/i.test(etiqueta));
  if (externo) no(`hay un guion que no se sabe condicionar: ${externo.slice(0, 120)}`);
  if (fuera.length !== enLinea) no(`se esperaban ${enLinea} guiones en línea y hay ${fuera.length}.`);
  const juego = '<meta charset="utf-8" />';
  if (html.split(juego).length !== 2 || html.indexOf(juego) > html.search(/<script\b/i)) no("la puerta tiene que ir la primera, tras el juego de caracteres.");
  return { guiones, html: puesto.replace(juego, () => `${juego}\n    ${puerta}`) };
}

// El simulador clásico tiene manejadores en el HTML y lee el almacenamiento al
// ejecutar su bloque final. Se retiene el cuerpo entero como texto: solo lo pone
// puerta-deuda.js, dentro de la app con su permiso o abierto solo tras validar la cuenta.
export function condicionarDeuda(html) {
  const marca = '<meta charset="utf-8">';
  const partes = html.split("<body>");
  if (partes.length !== 2 || partes[0].split(marca).length !== 2 ||
      /<script\b/i.test(partes[0].replace(COMENTARIO, "")) ||
      partes[1].split("</body>").length !== 2 || !/<\/body>\s*<\/html>\s*$/i.test(partes[1])) {
    throw new Error("Estructura inesperada del simulador de deuda");
  }
  const texto = JSON.stringify(partes[1].split("</body>")[0]).replaceAll("<", "\\u003c");
  return `${partes[0]}<body><script type="application/json" id="cuerpoRetenido">${texto}</script><script src="puerta-deuda.js"></script></body></html>`;
}
