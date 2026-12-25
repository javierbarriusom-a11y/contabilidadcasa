# Decisiones del propietario · propuesta de rediseño del 19/12/2026

**Estado:** aprobadas las recomendaciones de Codex D1–D8 (19/12/2026). Implementación progresiva por fases, cada una en su PR y con revisión de Codex. **El rediseño no se activa por defecto:** hace falta una autorización escrita específica.

## Texto literal

> «Apruebo las recomendaciones de Codex D1 a D8, incluidas las agrupaciones D5a–D5i, conservando todas las funcionalidades y Control financiero independiente. Autorizo el desarrollo progresivo según el roadmap propuesto.»

Se transmitió en [#854](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-7873554771), en respuesta a [las preguntas de Codex](https://github.com/javierbarriusom-a11y/contabilidadcasa/issues/854#issuecomment-7873142287).

## Qué queda aprobado (la opción que recomendó Codex)

| Código | Decisión |
|---|---|
| D1 | Marino y coral en un **piloto aislado** sobre Tabler/E19. No es un cambio global. |
| D2 | **Seis destinos** con Control y Decidir directos, más **Añadir independiente**. |
| D3 | **Resumen plegable** de los cinco indicadores. No es una franja fija en todas las rutas. Construido en #951, solo en el piloto marino; diseño y publicación aprobados con capturas el 25/12. |
| D4 | **«Disponible hasta cobrar»**, con base, fecha, suelo y reserva diferenciados. |
| D5a–i | Agrupaciones **como accesos**, conservando las rutas originales:<br>a) asesores en Hoy, con Control separado;<br>b) Previsión con Agenda, horizonte y flujo;<br>c) tres entradas de deuda, tras verificar los contratos;<br>d) catálogo en Decidir, sin unir motores;<br>e) cuadro y mapa accesibles en Análisis;<br>f) preferencias en Ajustes, con las herramientas especializadas accesibles;<br>g) Añadir como lanzador, sin mezclar firma y captura;<br>h) Plan con series, ahorro y presupuesto;<br>i) Patrimonio con enlaces especializados.<br>El manual sin conexión se queda en Ayuda. |
| D6 | **Cuenta en Ajustes**, con estado y acceso directo visible. |
| D7 | **Detalle en móvil** con edición rápida y lotes conservados. El escritorio conserva la tabla. |
| D8 | **Verificar las cifras antes del piloto**: F1 va primero. |

## Condiciones que acompañan la aprobación

- **Se conservan todas las funcionalidades.** Una agrupación sin equivalencia demostrada mantiene el acceso actual (F7).
- **Control financiero sigue siendo un acceso independiente** (#870).
- El orden de trabajo es el de [`PROMPTS.md`](PROMPTS.md): F1 → F0 → F2 → … → F7. Cada PR cita esta decisión y sus códigos D.
- Pendiente de Codex: la regla de la barra inferior entre 375 y 429 px con seis destinos y Añadir. Es la misma que bloquea #872 y se decide una sola vez para las dos.
- **Estado (20/12, revisión de Codex en #891):** la regla de la barra está implementada en #869 y #872 y probada a 375, 390, 429 y 430 px con dos fuentes (3407553d). Se mantiene la barra vigente. Los seis destinos y «Añadir» en el piloto marino, comprobados el 25/12 en Chromium, a 390 y 1440 px, en claro y en oscuro: paridad de D2 cerrada. D3 (resumen plegable) queda pendiente de evidencia específica.
