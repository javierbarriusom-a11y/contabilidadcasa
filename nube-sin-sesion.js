"use strict";
// Lo que se cambia sin sesión (23/12/2026): antes de que la app la reconozca al abrir, o con la sesión caducada o cerrada. Se guardaba en el equipo, pero al
// volver la sesión la nube lo sustituía sin avisar. Se recuerda qué había aquí antes del primer cambio; loadRemoteStateOnce lo usa como punto de partida:
// si la nube sigue igual, se guarda encima; si otro equipo publicó, se pregunta. Sin cambios, se aplica la nube como siempre.
// La clave no lleva el nombre del libro (storageKey): importar otro sin sesión también es un cambio.
const NUBE_SIN_SESION = "nube-sin-sesion";
let nubeSinSesion = null; // { datos, cambios, visita }: `datos`, la clave de lo que había (inputsKey); `visita`, qué pestaña hizo el primer cambio

function nubeSinSesionClave() {
  return window.FinanceCanonicalSupabaseStore?.inputsKey(appStatePayload()) || "";
}

function nubeSinSesionLeer() {
  try {
    const previo = JSON.parse(storageGet(NUBE_SIN_SESION, "null"));
    return previo && typeof previo.datos === "string" ? { datos: previo.datos, cambios: previo.cambios === true, visita: String(previo.visita || "") } : null;
  } catch { return null; } // ilegible: se empieza de nuevo
}

function nubeSinSesionGuardar() {
  if (nubeSinSesion) storageSet(NUBE_SIN_SESION, JSON.stringify(nubeSinSesion));
}

/**
 * Al abrir o al quedarse sin sesión: lo que hay ahora es el punto de partida, salvo que ya hubiera uno.
 * Con algo pendiente de subir (`pendiente`), lo anterior ya va en lo pendiente: se parte de lo que hay ahora.
 */
function nubeSinSesionEmpezar(pendiente = false) {
  if (pendiente) nubeSinSesion = { datos: nubeSinSesionClave(), cambios: false, visita: "" };
  nubeSinSesion ||= nubeSinSesionLeer() || { datos: nubeSinSesionClave(), cambios: false, visita: "" };
}

/** Se pidió guardar y no hay sesión. */
function nubeSinSesionCambio() {
  if (!nubeSinSesion || nubeSinSesion.cambios) return;
  nubeSinSesion.cambios = true;
  nubeSinSesion.visita = `${Date.now()}-${Math.random()}`;
  nubeSinSesionGuardar();
}

/** Algo que la app rellena sola: si no había ningún cambio, sigue sin haberlo. */
function nubeSinSesionSola(rellenar) {
  const intacto = nubeSinSesion && nubeSinSesion.datos === nubeSinSesionClave();
  rellenar();
  if (!intacto || !nubeSinSesion) return;
  nubeSinSesion.datos = nubeSinSesionClave();
  nubeSinSesionGuardar();
}

/** Otra pestaña cambió algo sin sesión y esta no (o solo lo que rellena sola al pintar): lo guardado en el equipo es más nuevo que lo que hay en pantalla. Tras recargar, la visita ya coincide. */
function nubeSinSesionOtraPestana() {
  const guardado = nubeSinSesion && nubeSinSesionLeer();
  return Boolean(guardado?.cambios) && guardado.visita !== nubeSinSesion.visita && (!nubeSinSesion.cambios || nubeSinSesion.datos === nubeSinSesionClave()); // la clave sola no basta: los almacenes son comunes a las pestañas
}

/** Lo de aquí y lo de la nube ya se han juntado, o lo de aquí está en lo pendiente de subir. */
function nubeSinSesionResuelta() {
  nubeSinSesion = null;
  try { window.localStorage.removeItem(NUBE_SIN_SESION); } catch { /* sin almacén no había nada que quitar */ }
}
