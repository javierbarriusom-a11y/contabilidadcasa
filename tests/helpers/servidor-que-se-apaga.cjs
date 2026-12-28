"use strict";
// Un corte de red real para una prueba: sirve la misma app que `origen` desde otro puerto y se puede apagar y volver a encender en ese mismo puerto.
const http = require("node:http");

async function servidorQueSeApaga(origen) {
  const atender = (peticion, respuesta) => {
    const salida = http.request(new URL(peticion.url, origen), { method: peticion.method, headers: { ...peticion.headers, host: new URL(origen).host } }, (llega) => {
      respuesta.writeHead(llega.statusCode, llega.headers);
      llega.pipe(respuesta);
    });
    salida.on("error", () => respuesta.destroy());
    peticion.pipe(salida);
  };
  let servidor, puerto = 0;
  const encender = () => new Promise((listo, fallo) => {
    servidor = http.createServer(atender).once("error", fallo).listen(puerto, "127.0.0.1", () => { puerto = servidor.address().port; listo(); });
  });
  const apagar = () => new Promise((listo) => { servidor.close(listo); servidor.closeAllConnections(); });
  await encender();
  return { url: `http://127.0.0.1:${puerto}`, encender, apagar };
}

module.exports = { servidorQueSeApaga };
