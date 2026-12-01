// N35 (1/12/2026) · instalar bien en el iPhone: iOS no usa el SVG del manifest para la pantalla de inicio, necesita un PNG opaco enlazado con
// apple-touch-icon. Esta prueba falla si el manifest se queda sin PNG, si el icono de Apple tiene transparencia o si algo no se precachea.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.resolve(__dirname, "..");
const leer = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const manifest = JSON.parse(leer("manifest.webmanifest"));
const html = leer("index.html");

function cabeceraPng(fichero) {
  const b = fs.readFileSync(path.join(raiz, fichero));
  assert.equal(b.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", `${fichero} no es un PNG`);
  return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), tipoColor: b[25] }; // 2 = RGB (opaco), 6 = RGBA
}

test("el manifest declara PNG de 192 y 512 px y uno «maskable», además del SVG", () => {
  const png = manifest.icons.filter((i) => i.type === "image/png");
  assert.ok(png.some((i) => i.sizes === "192x192"), "falta un PNG de 192");
  assert.ok(png.some((i) => i.sizes === "512x512" && /\bany\b/.test(i.purpose)), "falta un PNG de 512");
  assert.ok(png.some((i) => i.purpose === "maskable"), "falta el icono maskable");
  assert.ok(manifest.icons.some((i) => i.type === "image/svg+xml"));
  for (const i of png) {
    const { ancho, alto } = cabeceraPng(i.src.replace(/^\.\//, ""));
    assert.equal(`${ancho}x${alto}`, i.sizes, `${i.src}: el tamaño real no es el declarado`);
  }
});

test("index.html enlaza un apple-touch-icon PNG de 180 px y OPACO (con transparencia, iOS pinta las esquinas en negro)", () => {
  const m = html.match(/<link rel="apple-touch-icon" href="([^"?]+)"/);
  assert.ok(m, "falta <link rel=\"apple-touch-icon\">");
  const { ancho, alto, tipoColor } = cabeceraPng(m[1]);
  assert.deepEqual([ancho, alto], [180, 180]);
  assert.equal(tipoColor, 2, "el icono de Apple debe ser RGB sin canal alfa");
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="Finanzas" \/>/);
});

test("el maskable es a sangre (sin canal alfa) y todos los PNG se precachean y se publican", () => {
  assert.equal(cabeceraPng("icons/icon-maskable-512.png").tipoColor, 2);
  const sw = leer("service-worker.js");
  const build = leer("tools/build-public-site.mjs");
  for (const f of ["apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"]) {
    assert.ok(sw.includes(`"./icons/${f}"`), `el service worker no precachea ${f}`);
    assert.ok(build.includes(`"icons/${f}"`), `el build público no copia ${f}`);
  }
});

test("el generador parte de icon.svg y el repositorio no depende de un binario hecho a mano", () => {
  const script = leer("tools/build-icons.mjs");
  assert.match(script, /readFile\(join\(raiz, "icon\.svg"\)/);
  assert.match(script, /apple-touch-icon\.png/);
  assert.ok(/rx="96"/.test(leer("icon.svg")), "icon.svg cambió: revisa tools/build-icons.mjs");
});
