# Plan → Previsión en el piloto Tabler

Sobre la versión 1cbe7e1c, la demo de 390 × 844 muestra el gráfico a partir de 591 px. El suelo y las marcas de cobros quedan bajo el borde superior de la navegación inferior (785 px) al entrar. La meta es que se vea el gráfico completo con sus referencias en esa pantalla sin reducir el tamaño táctil de los controles.

## Inventario antes de editar

| Acceso o dato | Dónde se mantiene | Comprobación |
|---|---|---|
| 3 m, 12 m, 24 m y hasta 2036 | Grupo de horizontes sobre «¿Llego?» | Cambiar de horizonte y volver, comprobar el estado activo |
| Mínimo del plan, fecha, margen y saldo a fin de año | Cabecera de la tarjeta | Comparar el mismo periodo con V2 |
| Confianza, explicación y ajuste del suelo, alertas | Cabecera y sus controles | Abrir y cerrar la hoja, verificar el acceso al ajuste |
| Curva del plan, rango, hitos y suelo | Gráfico de Previsión | Comparar trazado y posiciones, recorrer con teclado y puntero |
| Saldo de partida y tabla | Bajo la curva | Abrir y cerrar la tabla, ocultar los importes |
| Día seleccionado, movimientos y atajos | Junto al gráfico en escritorio y debajo en móvil | Cambiar de día y comprobar que el panel lo sigue |
| Total, Por cuenta y comparación de escenarios | Controles de la propia tarjeta | Alternar curvas y verificar la leyenda y el acceso a comparar |
| Semana, Agenda y herramientas de Previsión | Sus secciones actuales | Conservar el acceso y los estados abiertos y cerrados |

Solo se aplica con `?tema=tabler`. Se sale con `?tema=v2`, `?tema=clasico` o al cerrar la pestaña.

## Decisión aprobada y resultado en el piloto · PR #839

El propietario eligió conservar las tres lecturas. El titular mantiene el mínimo del periodo. Bajo el gráfico se lee el valor del día seleccionado y el panel desglosa los movimientos de ese día. En «Total», un punto fijo representa el mínimo del plan, y la línea móvil sigue la selección. Se identifican con una leyenda de dos formas. «Por cuenta» sigue mostrando el ahorro y la cuenta corriente con su propia referencia, sin la marca del total.

La vista consulta la misma fila mínima del contrato de previsión que la cabecera. La serie ya incluye ese día en los cuatro periodos. ChartKit coloca el punto en las coordenadas del plan con su escala habitual, también al comparar un escenario. El marcador es decorativo y deja pasar los toques. Los datos, las teclas de navegación, la tabla, los nombres accesibles y la selección se conservan.

Con la demo del 16 de diciembre a 390 × 844, el dibujo termina a 742 px y la leyenda se ve por encima del inicio de la barra a 785 px. En pantallas más pequeñas o con avisos adicionales puede seguir haciendo falta desplazarse. Los cuatro botones del periodo y el de confianza tienen al menos 44 px de alto.

## Comprobaciones locales con datos ficticios

- `npm run verify` sobre b35bfdf0 con Node 22, 7.512 pruebas superadas.
- En Chromium, comparación de la línea original con Tabler, posición del mínimo en los cuatro horizontes, selección por teclado, cambio de cuenta, hoja de confianza, tabla y escenario imprevisto a 390 y 1280 px.
- Pantalla táctil emulada con Agenda activa y recarga sin conexión. Tras elegir el 14 de febrero, el mínimo del plan permanece el 7 de enero. El control de privacidad oculta las cifras.
- Sin desbordamiento de página a 320, 375, 390, 768, 1280 y 1440 px. Axe sin infracciones en el grupo de periodos y en la tarjeta de Previsión a 390 y 1280 px en claro y oscuro.
- Capturas de la aplicación a 390, 1280 y 1440 px y muestra interactiva independiente de la vista Total para el propietario. Falta la comprobación en un iPhone físico.
