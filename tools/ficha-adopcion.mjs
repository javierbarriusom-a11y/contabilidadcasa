#!/usr/bin/env node
// N156 (14/12/2026, «sí, ya»): la ficha de adopción del 14/1, generada con los datos de uso.
// Lee el informe de N26 (Ajustes › Uso de la app › «Copiar el informe»; uno o varios, uno por línea o por fichero) y escribe UNA tabla en Markdown:
// por función medida, las vistas y acciones de los meses que trae el informe, el último mes con uso y un veredicto de PARTIDA con la regla escrita.
// NUNCA decide: ordena lo que hay que mirar. El informe solo lleva agregados; esto no lee nada más (ni red, ni datos del hogar).
//
//   node tools/ficha-adopcion.mjs informe.txt [otro.txt]      (o por la entrada estándar:  pbpaste | node tools/ficha-adopcion.mjs)
//
// Límites que la ficha dice en voz alta (no son bugs): el informe guarda los DOS últimos meses y por mes, no por día, así que «última vez» es un mes y
// «30 días» no existe; y las ~120 capacidades de docs/gobierno/capacidades.json no tienen vínculo con el medidor (49 funciones medidas), de modo que
// de las demás la ficha solo puede decir «sin medidor».
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const Informe = require(path.join(raiz, "informe-uso-motor.js"));
const Medidor = require(path.join(raiz, "medidor-utilidad.js"));

export const DIAS_MINIMOS = 14; // menos datos que esto: no se interpreta
export const DIAS_PARA_RETIRAR = 60; // y dos dispositivos, para que «Retirar» pueda salir
export const MIN_VISTAS = Informe.MIN_VISTAS;

/** Texto pegado (una o varias líneas «FINANZAS-INFORME-1 {…}») → { informes, errores }. */
export function leerInformes(texto) {
  const ids = Medidor.FUNCIONES.map((f) => f.id);
  const informes = [];
  const errores = [];
  const lineas = String(texto || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const [i, linea] of lineas.entries()) {
    const lectura = Informe.leerTexto(linea, ids);
    if (lectura.ok) informes.push(lectura.informe);
    else errores.push(`línea ${i + 1}: ${lectura.motivo}`);
  }
  return { informes, errores };
}

const dias = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/** Veredicto de partida de una función. Devuelve { veredicto, regla }. Nunca «Retirar» sin datos suficientes y dos dispositivos. */
export function veredicto({ vistas, acciones, descartes, tieneAccion, diasDatos, dispositivos }) {
  if (diasDatos === null || diasDatos < DIAS_MINIMOS) {
    return { veredicto: "Aún no se puede interpretar", regla: `menos de ${DIAS_MINIMOS} días de datos` };
  }
  if (vistas === 0 && diasDatos >= DIAS_PARA_RETIRAR && dispositivos >= 2) {
    return { veredicto: "Retirar (candidata)", regla: `0 vistas, ≥ ${DIAS_PARA_RETIRAR} días y ≥ 2 dispositivos; el hogar decide` };
  }
  if (vistas < MIN_VISTAS) {
    return { veredicto: "Preguntar", regla: `menos de ${MIN_VISTAS} vistas${dispositivos < 2 || diasDatos < DIAS_PARA_RETIRAR ? "; con un solo dispositivo o poco tiempo no se retira" : ""}` };
  }
  if (descartes > Math.max(acciones, vistas / 2)) return { veredicto: "Preguntar", regla: "se vuelve más al camino de siempre que a esta función" };
  if (tieneAccion && acciones === 0) return { veredicto: "Plegar", regla: "se mira pero no se actúa (0 acciones)" };
  return { veredicto: "Mantener", regla: tieneAccion ? "se abre y se actúa" : "se abre" };
}

/** Lista de informes → tabla de funciones. Suma el uso de todos los informes y cuenta los dispositivos. */
export function construirFicha(informes, { capacidades = null } = {}) {
  const dispositivos = informes.reduce((t, inf) => t + inf.dispositivos.length, 0);
  const desdes = informes.flatMap((inf) => inf.dispositivos.map((d) => d.desde)).filter(Boolean).sort();
  const generados = informes.map((inf) => inf.generado).filter(Boolean).sort();
  const diasDatos = desdes.length && generados.length ? dias(desdes[0], generados[generados.length - 1]) : null;
  const filas = Medidor.FUNCIONES.map((f) => {
    let vistas = 0;
    let acciones = 0;
    let descartes = 0;
    let ultimo = "";
    for (const inf of informes) {
      for (const [mes, fila] of Object.entries(inf.uso)) {
        const v = fila[f.id];
        if (!v) continue;
        vistas += v[0];
        acciones += v[1];
        descartes += v[3];
        if (v[0] > 0 && mes > ultimo) ultimo = mes;
      }
    }
    const tieneAccion = Boolean(f.accion);
    return { id: f.id, nombre: f.nombre, vistas, acciones, descartes, ultimo, tieneAccion, ...veredicto({ vistas, acciones, descartes, tieneAccion, diasDatos, dispositivos }) };
  });
  return { dispositivos, diasDatos, filas, medidas: Medidor.FUNCIONES.length, capacidades };
}

const ORDEN = ["Retirar (candidata)", "Preguntar", "Plegar", "Mantener", "Aún no se puede interpretar"];

export function aMarkdown(ficha, { fecha = "" } = {}) {
  const l = [];
  l.push(`## Ficha de adopción${fecha ? ` · ${fecha}` : ""}`);
  l.push("");
  l.push(`${ficha.dispositivos} ${ficha.dispositivos === 1 ? "dispositivo" : "dispositivos"} · ${ficha.diasDatos === null ? "días de datos desconocidos" : `${ficha.diasDatos} días de datos`} · ${ficha.medidas} funciones medidas.`);
  if (ficha.diasDatos === null || ficha.diasDatos < DIAS_MINIMOS) {
    l.push("");
    l.push(`> **Aún no se puede interpretar**: hay menos de ${DIAS_MINIMOS} días de datos. La tabla se muestra por orden, pero ningún veredicto vale todavía.`);
  } else if (ficha.dispositivos < 2) {
    l.push("");
    l.push("> Un solo dispositivo: la ficha no propone retirar nada. Para que «Retirar» pueda salir hacen falta dos dispositivos (usad «Sumar el del otro dispositivo» o pegad los dos informes).");
  }
  l.push("");
  l.push("| Función | Vistas | Acciones | Último mes con uso | Veredicto de partida | Regla |");
  l.push("|---|---:|---:|---|---|---|");
  const filas = [...ficha.filas].sort((a, b) => ORDEN.indexOf(a.veredicto.startsWith("Retirar") ? "Retirar (candidata)" : a.veredicto) - ORDEN.indexOf(b.veredicto.startsWith("Retirar") ? "Retirar (candidata)" : b.veredicto) || a.vistas - b.vistas || a.nombre.localeCompare(b.nombre, "es"));
  for (const f of filas) l.push(`| ${f.nombre} | ${f.vistas} | ${f.tieneAccion ? f.acciones : "—"} | ${f.ultimo || "—"} | **${f.veredicto}** | ${f.regla} |`);
  l.push("");
  l.push("**Cómo leerla.** Es un orden de lo que mirar, no una decisión: decide el hogar. «Retirar» solo sale con datos suficientes, dos dispositivos y 0 vistas; «Preguntar» es la pregunta «¿lo echaríais de menos?».");
  l.push(`**Límites.** El informe guarda los dos últimos meses y cuenta por mes, no por día: «último mes con uso» es lo más fino que hay y «30 días» no se puede calcular.${ficha.capacidades ? ` Las ${ficha.capacidades} capacidades de \`docs/gobierno/capacidades.json\` no tienen vínculo con el medidor: de las ${ficha.capacidades - ficha.medidas} que no son una función medida no se sabe nada.` : ""}`);
  return l.join("\n") + "\n";
}

function leerEntrada(args) {
  if (args.length) return args.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  return fs.readFileSync(0, "utf8");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { informes, errores } = leerInformes(leerEntrada(process.argv.slice(2)));
  errores.forEach((e) => console.error(`Aviso · ${e}`));
  if (!informes.length) {
    console.error("No hay ningún informe válido. Copiadlo en Ajustes › Uso de la app › «Copiar el informe» y pasadlo a este script.");
    process.exit(1);
  }
  let capacidades = null;
  try {
    capacidades = JSON.parse(fs.readFileSync(path.join(raiz, "docs/gobierno/capacidades.json"), "utf8")).capacidades.length;
  } catch {
    capacidades = null;
  }
  const generados = informes.map((i) => i.generado).filter(Boolean).sort();
  process.stdout.write(aMarkdown(construirFicha(informes, { capacidades }), { fecha: generados[generados.length - 1] || "" }));
}
