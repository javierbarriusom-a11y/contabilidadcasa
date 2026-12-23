"use strict";
// Lo que se cambia sin sesión (23/12/2026): antes de que la app la reconozca al abrir, o con la sesión caducada o cerrada. Se guardaba en el equipo, pero al
// volver la sesión la nube lo sustituía sin avisar. Se recuerda qué había aquí antes del primer cambio; loadRemoteStateOnce lo usa como punto de partida:
// si la nube sigue igual, se guarda encima; si otro equipo publicó, se pregunta. Sin cambios, se aplica la nube como siempre.
const NUBE_SIN_SESION = "nube-sin-sesion";
let nubeSinSesion = null; // { datos, cambios }: `datos`, la clave de lo que había (inputsKey)

function nubeSinSesionGuardar() {
  if (nubeSinSesion) storageSet(storageKey(NUBE_SIN_SESION), JSON.stringify(nubeSinSesion));
}

/** Al abrir o al quedarse sin sesión: lo que hay ahora es el punto de partida, salvo que ya hubiera uno de una visita anterior. */
function nubeSinSesionEmpezar() {
  if (nubeSinSesion) return;
  try {
    const previo = JSON.parse(storageGet(storageKey(NUBE_SIN_SESION), "null"));
    if (previo && typeof previo.datos === "string") nubeSinSesion = { datos: previo.datos, cambios: previo.cambios === true };
  } catch { /* ilegible: se empieza de nuevo */ }
  nubeSinSesion ||= { datos: window.FinanceCanonicalSupabaseStore?.inputsKey(appStatePayload()) || "", cambios: false };
}

/** Se pidió guardar y no hay sesión. */
function nubeSinSesionCambio() {
  if (!nubeSinSesion || nubeSinSesion.cambios) return;
  nubeSinSesion.cambios = true;
  nubeSinSesionGuardar();
}

/** Lo de aquí y lo de la nube ya se han juntado, o lo de aquí está en lo pendiente de subir. */
function nubeSinSesionResuelta() {
  nubeSinSesion = null;
  try { window.localStorage.removeItem(storageKey(NUBE_SIN_SESION)); } catch { /* sin almacén no había nada que quitar */ }
}
