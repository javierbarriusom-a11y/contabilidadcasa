(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FinanceRemoteSaveQueue = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function createRemoteSaveQueue(options = {}) {
    if (typeof options.write !== "function") throw new TypeError("write debe ser una función");
    const capture = typeof options.capture === "function" ? options.capture : () => undefined;
    const onChange = typeof options.onChange === "function" ? options.onChange : () => {};
    const schedule = typeof options.schedule === "function" ? options.schedule : setTimeout;
    const cancel = typeof options.cancel === "function" ? options.cancel : clearTimeout;
    const shouldRetry = typeof options.shouldRetry === "function"
      ? options.shouldRetry
      : (error) => error?.retryable !== false;
    const retryDelays = Array.isArray(options.retryDelays) ? options.retryDelays : [1500, 4000, 10000];
    let generacion = 0; // sube al vaciar la cola: lo que estuviera en marcha ya no cuenta
    let requestedRevision = 0;
    let persistedRevision = 0;
    let inFlightRevision = 0;
    let retryAttempt = 0;
    let retryTimer = null;
    let retryScheduled = false;
    let running = false;
    let activeDrain = null;
    let lastError = null;
    let lastPersistedAt = null;

    function snapshot() {
      return {
        requestedRevision,
        persistedRevision,
        inFlightRevision,
        pending: requestedRevision > persistedRevision,
        running,
        retryAttempt,
        retryScheduled,
        lastError,
        lastPersistedAt,
      };
    }

    function notify() {
      onChange(snapshot());
    }

    function clearRetry() {
      if (retryTimer !== null) cancel(retryTimer);
      retryTimer = null;
    }

    async function runDrain() {
      clearRetry();
      running = true;
      inFlightRevision = requestedRevision;
      const revision = inFlightRevision;
      const payload = capture();
      const mia = generacion;
      const vigente = () => mia === generacion;
      notify();
      let fallo = null;
      try {
        await options.write(payload, revision, vigente);
      } catch (error) {
        fallo = error || new Error("La escritura falló.");
      }
      if (!vigente()) return snapshot();
      if (!fallo) {
        persistedRevision = Math.max(persistedRevision, revision);
        retryAttempt = 0;
        retryScheduled = false;
        lastError = null;
        lastPersistedAt = new Date().toISOString();
      } else {
        lastError = fallo;
        retryAttempt += 1;
        retryScheduled = Boolean(shouldRetry(fallo, retryAttempt));
      }
      running = false;
      inFlightRevision = 0;
      notify();
      if (lastError) {
        if (retryScheduled) {
          const delay = retryDelays[Math.min(retryAttempt - 1, retryDelays.length - 1)];
          if (Number.isFinite(delay) && delay >= 0) retryTimer = schedule(() => drain(), delay);
        }
      } else if (requestedRevision > persistedRevision) {
        return drain();
      }
      return snapshot();
    }

    function drain() {
      if (running) return activeDrain;
      if (requestedRevision <= persistedRevision) return Promise.resolve(snapshot());
      const este = runDrain().finally(() => {
        if (activeDrain === este) activeDrain = null;
      });
      activeDrain = este;
      return este;
    }

    function request(options = {}) {
      requestedRevision += 1;
      lastError = null;
      retryScheduled = false;
      clearRetry();
      notify();
      if (options.immediate) void drain();
      return requestedRevision;
    }

    function flush() {
      return drain();
    }

    function reset() {
      generacion += 1;
      clearRetry();
      requestedRevision = 0;
      persistedRevision = 0;
      inFlightRevision = 0;
      retryAttempt = 0;
      retryScheduled = false;
      running = false;
      activeDrain = null;
      lastError = null;
      lastPersistedAt = null;
      notify();
    }

    function hydrate(state = {}) {
      if (running) throw new Error("No se puede recuperar la cola durante una escritura.");
      clearRetry();
      requestedRevision = Math.max(0, Number(state.requestedRevision || 0));
      persistedRevision = Math.min(requestedRevision, Math.max(0, Number(state.persistedRevision || 0)));
      inFlightRevision = 0;
      retryAttempt = Math.max(0, Number(state.retryAttempt || 0));
      retryScheduled = false;
      lastError = state.lastError || null;
      lastPersistedAt = state.lastPersistedAt || null;
      notify();
      return snapshot();
    }

    function acknowledge(at = new Date().toISOString()) {
      if (running) throw new Error("No se puede confirmar una revisión durante una escritura.");
      clearRetry();
      requestedRevision += 1;
      persistedRevision = requestedRevision;
      inFlightRevision = 0;
      retryAttempt = 0;
      retryScheduled = false;
      lastError = null;
      lastPersistedAt = at;
      notify();
      return snapshot();
    }

    // Bug reportado por el usuario (25/09/2026): un arranque que llama a hydrate() mientras una
    // escritura anterior sigue en vuelo (running === true, p. ej. tras reanudar una recuperación
    // de la sesión pasada) lanzaba el error de arriba — y ese error, sin capturar en la app, tumba
    // el arranque entero. hydrate() sigue lanzando a propósito (nunca reescribir la cola a medias
    // de un guardado): esto solo espera a que esa escritura termine antes de llamarlo. drain()
    // deja running en false antes de resolver, así que al volver de este await no hace falta
    // comprobarlo — y nada más puede colarse entre el await y la llamada síncrona que sigue.
    async function hydrateWhenIdle(state = {}) {
      const mia = generacion;
      await drain();
      return mia === generacion ? hydrate(state) : snapshot(); // vaciada mientras esperaba: lo que se iba a poner ya no vale
    }

    return { request, flush, snapshot, reset, hydrate, hydrateWhenIdle, acknowledge };
  }

  return { createRemoteSaveQueue };
});
