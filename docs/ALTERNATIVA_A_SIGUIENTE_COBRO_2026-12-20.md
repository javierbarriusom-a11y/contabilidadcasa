# Alternativa A: «el siguiente cobro es el que restablece el margen» (20/12/2026)

Documento aparte pedido por Codex al decidir la opción B (aviso de ventana corta, [`docs/rediseno/F2_HOY_AVISO_VENTANA_CORTA.md`](rediseno/F2_HOY_AVISO_VENTANA_CORTA.md))
sobre la discrepancia de [`docs/DISCREPANCIA_HASTA_COBRAR_2026-12-20.md`](DISCREPANCIA_HASTA_COBRAR_2026-12-20.md). **No se construye**: queda registrada con
sus criterios posibles, sus contraejemplos y por qué no se infiere la nómina por importe. Ejemplos con cifras sintéticas.

## Qué sería

Hoy, «Disponible hasta cobrar» mide hasta justo antes del **primer** ingreso posterior (`coverageUntilNextIncome`). La alternativa A cambiaría ese límite por
el **primer ingreso tras el cual el margen se restablece**, de modo que un cobro pequeño intermedio no acorte la ventana. En el caso de la discrepancia (demo,
cobro sintético de 500 € movido al 23/12) daría 8.279 € con el mínimo el 7/01 (+500 € exactos respecto de no moverlo), en lugar de 8.682 € con el mínimo el 22/12.

Tocaría `coverageUntilNextIncome` o la llamada de `hoyV2Hero`, la frase («Cobráis en N días, el …») y la ficha «Período», que tendría que decir qué cobro se tomó
y por qué los anteriores no cuentan.

## Criterios posibles

| # | Criterio | Qué decide | Ventaja | Problema |
|---|---|---|---|---|
| A1 | **Importe**: el primer ingreso ≥ X € (o ≥ X % de los ingresos del mes) | La nómina es «lo grande» | Simple | Es inferir la nómina por importe: lo que Codex descarta. El umbral no vale para hogares con ingresos repartidos |
| A2 | **Etiqueta o rol**: el primer ingreso marcado como nómina (campo `role` del evento o categoría) | Lo declara el hogar | Explícito, sin adivinar | Exige un dato que hoy no se pide; sin él, vuelve el comportamiento actual |
| A3 | **Recurrencia**: el primer ingreso de una serie mensual con fecha estable | Lo aprendido del extracto | Sin umbrales | Una paga mensual pequeña (alquiler cobrado, pensión) también es recurrente; los autónomos no tienen serie estable |
| A4 | **Restablecimiento**: el primer ingreso tras el cual el saldo previsto ya no baja de su mínimo antes del ingreso siguiente | La forma de la curva | No mira el importe ni la etiqueta | Depende de toda la serie futura (de su calidad); puede saltar a meses vista; se explica mal en una línea |
| A5 | **Cobertura**: el primer ingreso que cubre los gastos previstos hasta el ingreso siguiente | Que el cobro «pague su tramo» | Entendible | Igual que A4 con otra forma; con varios cobros pequeños que juntos cubren, ninguno cubre solo |
| A6 | **Fecha fijada**: «nuestro día de cobro» en Ajustes (ya existe `override.nextIncomeDate`) | El hogar | Ya está en el motor | Es manual y se queda vieja; no resuelve los meses irregulares |

## Contraejemplos de ingresos irregulares

Todos sintéticos, con un suelo de 1.500 € y gasto variable constante.

1. **Autónomo con facturas de importe y fecha variables.** Cobra 1.200 € el 5, 2.800 € el 19 y 600 € el 27, distinto cada mes. A1 elige la de 2.800 € y
   descarta la del 5, que en otro mes es la grande; A3 no encuentra serie; A4 puede saltar al 19 del mes siguiente si el 27 no repone. La cifra cambia de
   ventana de un mes a otro sin que el hogar haya hecho nada.
2. **Varias nóminas pequeñas** (dos trabajos a media jornada, 900 € el 1 y 900 € el 15). Ninguna es «la nómina»: con A1, si el umbral es 1.000 €, no hay
   siguiente cobro y se pierde la cifra; con A5, ninguna cubre sola su tramo y la ventana se va al mes siguiente, que tampoco.
3. **Pagas extra** (junio y diciembre, el doble). A1 con umbral relativo («el mayor del mes») tomaría la extra y, el mes siguiente, ninguna nómina normal
   llegaría al umbral aprendido; A3 vería una serie semestral aparte.
4. **Devoluciones** (Hacienda, un reembolso de 400 €). Son ingresos de una vez, antes de la nómina: es exactamente el caso de la discrepancia. A4 y A5 las
   descartan si no reponen; A1 las descarta por pequeñas, pero una devolución grande (3.000 €) la tomaría por nómina.
5. **Cobros partidos** (la empresa paga 2.000 € el 28 y 1.500 € el 2 por un cambio de banco, o una nómina en dos cuentas que llegan en días distintos). A1
   puede quedarse con la parte menor por debajo del umbral y saltar al mes siguiente; A4 pide que la segunda parte llegue a tiempo.
6. **Ingresos entre cuentas propias** (traspasos): no cuentan como cobro en ningún criterio (el motor diario ya los separa), pero un «ingreso» mal clasificado
   desde otra cuenta del hogar sería un cobro falso con cualquier criterio basado en importe.
7. **Desempleo o baja** (prestación menor que la nómina habitual): A1 con umbral aprendido no reconocería la prestación como cobro y diría que no hay cobro en
   semanas, justo cuando más importa la cifra.

## Por qué no se infiere la nómina por importe

- **No es un dato, es una suposición**, y la cifra del titular es una promesa («podéis gastar esto sin bajar del suelo»): una suposición equivocada la hace
  falsa sin avisar. La opción B no supone nada: dice lo que pasaría con el calendario que hay.
- **Los contraejemplos 1, 2, 3, 5 y 7 rompen cualquier umbral**, absoluto o relativo, y son hogares reales (autónomos, varios empleos, pagas extra).
- **Se explica peor:** «hasta el cobro del 8/01, porque el del 23/12 es pequeño» obliga a definir «pequeño» en pantalla.
- **Privacidad y pruebas:** un umbral aprendido de los importes del hogar no se puede fijar en pruebas con datos sintéticos sin que dependa de ellos.

## Si algún día se quisiera A

Lo menos arriesgado sería **A2 + A6** (que el hogar diga cuál es su cobro principal, por serie, en Ajustes o al confirmar un cobro), con el comportamiento actual
y el aviso de la opción B como respaldo cuando no lo haya dicho. A4 sería el único criterio automático defendible, y solo con la frase diciendo qué cobro se
tomó y por qué. Requiere decisión del hogar (CLAUDE.md: ante una discrepancia, consultar) y no tiene número N.
