# Marea · comprobaciones de partida

El 29/12 el propietario pidió iniciar Marea en paralelo con privacidad, edición simultánea y las validaciones de GitHub. Este borrador adelanta las pruebas de M0. La publicación y el cambio de aspecto siguen pendientes. No cambia cálculos ni datos de la aplicación.

## Reproducción local

Partir de la demo pública en 898eb99a, instalar los navegadores de Playwright y ejecutar desde la raíz. Se admite PLAYWRIGHT_CHROMIUM_PATH para indicar el ejecutable de Chromium.

```sh
npm run build:site
node tools/probar-marea-cuatro-vistas.cjs
node tools/probar-marea-cuatro-vistas.cjs --webkit
node tools/probar-marea-identidad.cjs
```

La primera prueba fija el 28 de diciembre de 2026 a mediodía en Madrid. Desde Hoy abre el origen del importe y sigue los enlaces a Previsión y Control. Lee el mínimo de Agenda y el cierre de Previsión del 7 de enero, justo antes del cobro del día 8. Usa dos cuentas, sin efectivo, y un suelo de 1.500 €. Los escenarios manuales solo sustituyen la declaración en memoria y mantienen fijo el calendario para aislar la causa. No prueban el guardado del formulario.

|Origen|Control, suma bancaria|Apertura del motor|Cierre del 7 de enero|Agenda sobre el suelo|Disponible de Hoy|Diferencia|
|---|---:|---:|---:|---:|---:|---:|
|Estimado|10.350 €|13.244 €|12.621 €|11.121 €|8.227 €|2.894 €|
|Declarado|10.350 €|13.244 €|12.621 €|11.121 €|8.227 €|2.894 €|
|Declarado igual a la apertura|13.244 €|13.244 €|12.621 €|11.121 €|11.121 €|0 €|

Control señala «sin fecha» para el estimado. En el caso manual consta el 28 de diciembre. Previsión redondea el cierre a 12.620 € por el horizonte de diez días. La comparación usa los 12.621 € de la serie. Este redondeo se comprueba por separado.

La prueba de paridad futura se reproduce con `node tools/probar-marea-cuatro-vistas.cjs --exigir-paridad`. Debe fallar en la base actual. El saldo inicial del motor menos el saldo conocido explica íntegramente el desfase de esta demo. En M0-c, al partir de 10.350 €, se esperan 9.727 € de cierre y 8.227 € sobre el suelo. Si queda un residuo, detener la corrección. No inferir esta igualdad para un mínimo intradía distinto del cierre.

## Identidad de la deuda

Tras compilar con `npm run build:site`, `node tools/probar-marea-identidad.cjs` abre la demo aislada en móvil y escritorio. Desde la tarjeta de Entidad A (DEMO-A), «Ver Plan reunificado» conduce a la Ruta. El agregado de 6.000 € conserva el id histórico y el número interno para resolver referencias anteriores. La demo carece de una entidad declarada para el plan. La etiqueta anterior «Cetelem» procedía del código y no permite identificar deudas reales del hogar.

La prueba contrasta uno y varios componentes, igualdad de capital sin vínculo y ausencia de plan. Comprueba el total de 12.000 € en Hoy y en los objetivos vigentes de Escenarios, sin contar dos veces el capital reunificado. El caso de igualdad sin vínculo aumenta el capital de otra deuda y exige 14.500 € en ambos lugares.

Decisión del propietario del 29/12. La ficha conserva la cuota original o indica «Sin dato». La cabecera muestra una sola vez la cuota vigente del plan vinculado (185 € al mes en la demo) y distingue las demás cuotas activas. Si falta el enlace, la cuota del plan queda sin confirmar. Los cálculos y los datos guardados permanecen intactos.
