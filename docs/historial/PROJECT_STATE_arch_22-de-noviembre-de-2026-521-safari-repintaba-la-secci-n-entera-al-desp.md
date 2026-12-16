# Archivo verbatim (movido el 16/12/2026 desde PROJECT_STATE.md por el tope de 120 entradas)

## Cierre de sesión — 22 de noviembre de 2026 (521): Safari repintaba la sección entera al desplazarse (despliegues 1518 y 1521 en rojo)

- **Publicado de antes:** #662 (lo que dejó #658 y el primer arreglo del 1518) con su CI en verde, Safari incluido. Fusionado comprobada la cabeza 352183cc: main dfa50159. #658 se cerró sin fusionar, con un comentario.
- **«Verify and deploy Pages» 1521 en rojo, otra vez en Safari a 390 px: no publicó.** Ni #661 ni #662 están en el sitio todavía. Dos pruebas distintas de las del 1518:
  - FX-01 (Previsión): el resumen de la banda no se quedaba quieto en 60 s;
  - la de D-N27 (Contratos): el plegable «dar de alta varios» se cerraba solo y el cuadro de texto nunca llegaba a verse.
  La misma cabeza había pasado en el CI del PR una hora antes.
- **Causa raíz** (el arreglo del 1518 trataba solo un síntoma): `app.js` repintaba entera la sección activa en cada `resize` de la ventana. En el móvil, Safari lanza `resize` cuando su barra se esconde o aparece al desplazarse, y solo cambia el alto. Cada desplazamiento rehacía la pantalla: los plegables se volvían a crear cerrados y lo que se iba a tocar se movía. Tres pantallas distintas con el mismo síntoma, y solo en WebKit. **Para el hogar, en un iPhone, era un fallo real:** al desplazarse se cerraban los plegables abiertos y la pantalla daba saltos.
- **Arreglo:** solo se repinta si cambia el **ancho** (`resizeChangesLayout`/`handleWindowResize`). Lo que depende del tamaño (gráficos, tablas, el menú del móvil) depende del ancho. La e2e de D-N27 pasa a 60 s: dos recargas y el alta de tres contratos superan 30 s en Safari. `app.js` a `20261122resize`. **No se relanzó para conseguir el verde.**
- **El arreglo del 1518 sigue:** el `scroll-margin-top` evita que el foco quede bajo la cabecera fija (WCAG 2.4.11), y la activación por teclado de la e2e sigue siendo válida.
- **Pruebas:** `tests/resize-solo-ancho.test.cjs` (2), nueva.
- **Validación:** `npm test` **6.866/6.866** (+2) y lint en verde. Batería en navegador en local (e2e, a11y y perf-screens en Chromium, con servidor y `dist` recién construidos): **503/503** en 26,7 min. En Chromium no se reproduce (no esconde barra al desplazarse); la lectura en Safari es la de este CI.

