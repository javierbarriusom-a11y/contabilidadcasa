#!/usr/bin/env node
/**
 * N35 · genera los iconos PNG de instalación a partir de `icon.svg` (la fuente de verdad). Determinista en lo que importa (tamaños, colores, fondo
 * opaco); la tipografía del «€» depende de la fuente del sistema que lo pinta. Uso: `node tools/build-icons.mjs` (usa Chromium de Playwright;
 * en el contenedor, PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium). Los PNG van al repositorio: no se generan en el build público.
 *
 *  - icons/apple-touch-icon.png (180): fondo OPACO y sin esquinas (iOS pone las suyas; con transparencia las pinta en negro).
 *  - icons/icon-192.png y icons/icon-512.png: «any», con las esquinas redondeadas de icon.svg.
 *  - icons/icon-maskable-512.png: «maskable», a sangre; el contenido cabe en el 80 % central (zona segura).
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const svg = await readFile(join(raiz, "icon.svg"), "utf8");
const aSangre = svg.replace('rx="96"', 'rx="0"');
if (aSangre === svg) throw new Error("icon.svg ya no tiene rx=\"96\": revisa tools/build-icons.mjs");

const SALIDAS = [
  { fichero: "icons/apple-touch-icon.png", lado: 180, fuente: aSangre },
  { fichero: "icons/icon-192.png", lado: 192, fuente: svg },
  { fichero: "icons/icon-512.png", lado: 512, fuente: svg },
  { fichero: "icons/icon-maskable-512.png", lado: 512, fuente: aSangre },
];

await mkdir(join(raiz, "icons"), { recursive: true });
const navegador = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
try {
  for (const { fichero, lado, fuente } of SALIDAS) {
    const pagina = await navegador.newPage({ viewport: { width: lado, height: lado }, deviceScaleFactor: 1 });
    const html = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}svg{display:block;width:${lado}px;height:${lado}px}</style>${fuente}`;
    await pagina.setContent(html);
    const png = await pagina.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: lado, height: lado } });
    await writeFile(join(raiz, fichero), png);
    await pagina.close();
    console.log(`${fichero} ${lado}x${lado} ${png.length} bytes`);
  }
} finally {
  await navegador.close();
}
