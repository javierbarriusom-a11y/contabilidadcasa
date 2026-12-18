# Decidir → Simular · piloto Tabler

Solo en `?tema=tabler#escenario-simular`. La vista habitual conserva su presentación. La demo usa datos sintéticos.

| Función antes del piloto | Acceso en el piloto |
|---|---|
| Título y explicación larga encima del formulario | «Simular una decisión» y «Cómo funciona» con el texto completo. Aviso de simulación siempre visible. |
| Vista familiar y técnica | Mismo botón de cabecera y mismas tarjetas. |
| Simular, Guardados, Asesor y Segunda opinión | Cuatro pestañas antes del formulario. |
| Liquidez, reserva, deuda, fecha libre de deuda y colchón, con el estado del plan | Misma tira de estado tras los resultados de la simulación. |
| Selector, ayuda, tipo propio, campos específicos y validación | En «Qué cambias» con el mismo formulario. |
| Añadir, saldo mínimo opcional y lista de decisiones | Siguen juntos, con los controles originales de cada decisión. |
| Comparación, validación, veredicto, vista familiar y cuentas | En el panel de resultados, junto al formulario en escritorio y debajo en móvil. |
| Gráfico inicial con dos series iguales | Mismo título y curvas, con una aclaración mientras la lista está vacía. |
| Avisos, ajuste automático, aplicación y guardado de aviso | Mismas condiciones y acciones tras la comparación. |

El propietario ha elegido el título breve, el aviso visible y la explicación desplegable. También ha pedido conservar el título del gráfico y explicar por qué coinciden las dos líneas al empezar. En las tablas de comparación, la vista previa y la revisión antes de aplicar, «Liquidez final» identifica el saldo de cierre del horizonte. La reserva protegida del plan conserva su importe y su nombre. El 18/12 el propietario aprobó «Saldo mínimo indicado» para la validación del límite opcional en la simulación y la revisión. El tema habitual conserva su texto.

## Comprobaciones de la PR #840

- Con la demo a 390 × 844 px y el desplazamiento al inicio, el selector pasa de 627 a 358 px. El botón de añadir termina a 747 px, por encima de la navegación inferior que comienza a 785 px. A 320 px o con avisos adicionales puede seguir siendo necesario desplazarse.
- Los 13 tipos originales, el botón de crear un tipo, el saldo mínimo y las cinco cifras patrimoniales siguen disponibles. A 390 y 1280 px se comparan las celdas con V2 tras añadir un imprevisto de 1.200 €. Se prueba el despliegue de la explicación, el cambio de vista familiar, el acceso a la revisión sin confirmar, quitar la decisión y volver desde Guardados.
- Node 22, `npm run verify` con 7.519 pruebas superadas y 11 casos de Chromium del piloto sobre la base de #839. Sin desbordamiento de página en 320, 375, 390, 768, 1280 y 1440 px. Axe sin infracciones en Simular antes y después de añadir una decisión a 390 y 1280 px, en claro y oscuro.
- Integración local con [#841](https://github.com/javierbarriusom-a11y/contabilidadcasa/pull/841), separada de esta PR visual. Con fecha 16/12/2026, diciembre es el peor cierre mensual y pasa de 13.020 € a 11.820 €. La diferencia es −1.200 €. La prueba usó datos ficticios. Demo local sin conexión y capturas de móvil y escritorio. Falta la comprobación en un iPhone físico.
- El 18/12 se comprobó la integración con los cambios de Claude Code hasta #847 y la corrección #841. Los importes de «Peor mes» se conservan al ir a Guardados, comparar con el plan, añadir la prueba de estrés y volver a cargar el escenario a 390, 1280 y 1440 px. Tras cambiar el rótulo, se comprobaron V2 y Tabler en Simular y el acceso a la revisión sin confirmar a 390 y 1280 px.

El propietario autorizó publicar primero #841 y después #840 en cuanto pasen las pruebas, sin activar Tabler por defecto. La corrección funcional se integró en ea0e6a86. Con un límite de 12.000 € y un mínimo de 11.820 €, la aplicación queda bloqueada y se puede ajustar la simulación o guardar un aviso. Al borrar el límite vuelve a habilitarse la revisión. La salida del piloto sigue siendo `?tema=v2`, `?tema=clasico` o cerrar la pestaña.
