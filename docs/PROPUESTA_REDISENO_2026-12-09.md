# Propuesta de rediseño · «De la cifra al veredicto» (R6-R12) · 9/12/2026

> **Es una propuesta, no una construcción.** La congelación D-N74 sigue en pie (regla E1): **nada de esto se construye sin el «sí» del hogar** y,
> si se aprueba, va a «Después de enseñarla» y **tras `?v3=1`**. Alcance elegido por el hogar el 9/12: **evolucionar el diseño actual** (tema v2 +
> v3), no sustituir su mundo visual; formato: este documento más una maqueta estática
> (`docs/rediseno/propuesta/hoy-veredicto.html`, **cifras de EJEMPLO**, las de `referencias/`).
> **Qué no he podido hacer:** capturar la app publicada (la ejecución del servidor local se denegó en esta sesión). El diagnóstico se apoya en
> las referencias `docs/rediseno/referencias/png/` (Hoy y Previsión, móvil y escritorio), `DESIGN.md`, `docs/rediseno/ESTADO.md` y el código. **Antes
> de construir nada, hay que repetirlo sobre capturas de la app real a 390 y 1440 px.** Falta también `PRODUCT.md` (Impeccable lo pide antes de un
> rediseño; es una entrevista con el hogar y no se ha hecho).

## 0. Diagnóstico crítico: qué no funciona hoy

La identidad es buena y no se toca: «sobrio, numérico, honesto con lo que no sabe», verde solo para lo que se pulsa, azul para lo previsto, rojo
solo para una regla rota. El problema no es el aspecto, es **la jerarquía de lo que se dice**:

1. **Hoy da una cifra, no una respuesta.** El hogar entra a Hoy con una pregunta («¿vamos bien?», dice la propia barra lateral) y la pantalla le
   contesta con **tres cifras a la vez** (disponible hasta cobrar, fin de octubre, reserva protegida) y dos adjetivos sueltos («justa», «ALTO»).
   Hay que calcular mentalmente qué significan juntas. La frase que lo resume («sin bajar del suelo de 1.500 €») va en cuerpo de texto pequeño,
   debajo de la cifra, cuando es lo único que decide si hay que hacer algo.
2. **Todo lo que pide acción pesa lo mismo.** «Decidir esta semana» son tres filas iguales con una etiqueta «ALTO / MEDIO» en monoespaciada de
   color pardo. Cuesta ver cuál es *la* acción. Un solo botón primario por pantalla es regla de `DESIGN.md`; Hoy en móvil no tiene ninguno
   (las filas no llevan botón, solo una flecha).
3. **Los avisos y los vacíos compiten con la cifra.** En la referencia de Hoy hay un banner ámbar arriba («Saldos estimados…»), un recuadro de
   rayas («Sin gasto real todavía. Importa el extracto»), otro («3 funciones esperan datos»). Tres bloques de «te falta algo» ocupan más que la
   decisión. Con datos reales y completos desaparecen, pero **el hogar está hoy justo en esa fase** (B1-B4 de la lista D-N74 sin cerrar).
4. **El gráfico de la previsión no se puede leer sin pensarlo.** Sin eje con cifras, el punto más bajo solo se identifica en la pantalla de
   Previsión; en Hoy el pico del 31 de oct no dice cuánto ni cuándo sin tocar. La banda dice «sin calibrar» en pequeño: honesto, pero escondido.
5. **Previsión apila cuatro tarjetas con tres bordes distintos** (la del día seleccionado con borde negro, «De verdad libre», el peor caso en
   ámbar): son cuatro respuestas a cuatro preguntas, sin un orden que diga cuál leer primero. N61 ya las agrupó en tres preguntas; falta el orden
   visual.
6. **Una tensión de reglas que hay que decidir:** las referencias usan **antetítulos en monoespaciada y mayúsculas** («DISPONIBLE HASTA COBRAR»,
   «DE VERDAD LIBRE»), y `DESIGN.md` prohíbe «antetítulos decorativos en mayúsculas encima de los títulos». Si el antetítulo *contiene el dato* es
   una etiqueta; si repite el título, es decoración. Propongo mantener solo los primeros (ver R11).
7. **Superficie.** 188 titulares, Ajustes con 59 tarjetas, 120 capacidades. Un rediseño que solo *añade* pantallas empeora esto. **Cada pieza de
   esta propuesta dice qué retira o pliega.**

## 1. Un límite honesto antes de proponer (la crítica a mi propia idea)

La idea central es un **veredicto en una frase** («Vais bien: llegáis al cobro sin bajar del suelo»). Es la mejora de mayor impacto y también la de
mayor riesgo: **una frase tranquilizadora sobre una previsión poco fiable es peor que una cifra suelta.** El diagnóstico del 8/12
(`docs/DIAGNOSTICO_PREVISION_2026-12-08.md`) concluye que la previsión es optimista por construcción (el plan no recoge el gasto con tarjeta y
cuenta un cobro inflado). Por eso el veredicto **no puede salir de la previsión a secas**: solo puede decir «vais bien» si «¿Me fío?» (N55) da
confianza alta; con confianza media dice «parece que sí, con reservas» y con baja o sin datos dice «aún no lo sabemos», y enseña lo que falta.
**Si no se puede cumplir eso, no se construye.** La maqueta enseña solo el estado «firme».

## 2. Las siete piezas (R6-R12)

### R6 · Hoy: «El veredicto» (la pieza principal)
- **Sección:** Hoy (móvil y escritorio). Mejora de `hoy-v2` (A3), no pantalla nueva.
- **Qué se ve (orden de arriba abajo):** (1) cabecera con la fecha y un chip «Saldos estimados · confirmar» (sustituye al banner ámbar, mismo
  destino); (2) **tarjeta del veredicto**: frase en 21 px («Vais bien: llegáis al cobro del 8 de noviembre sin bajar del suelo»), una línea de
  porqué («Quedan 22 días. El punto más justo es el 31 oct, con 600 € de margen sobre el suelo»), la cifra protagonista (56 px, con su etiqueta),
  el gráfico **con el punto más bajo marcado y con su cifra y fecha escritas**, y debajo, en dos celdas fijas, «Fin de octubre» y «Reserva
  protegida»; (3) **«Lo que toca esta semana»**: la primera decisión como tarjeta con borde de acento y **un único botón primario**, las otras
  dos en una lista compacta con botón secundario; (4) el mes en una barra; (5) una sola fila de progreso («3 de 5 datos listos · Completar»).
- **Estados:** *firme* (frase en tinta, cifra en tinta), *con reservas* (frase en pardo, el porqué dice qué dato falta, la cifra lleva «≈»),
  *sin datos* (la frase es «Aún no podemos decir si llegáis», sin cifra protagonista, y el único botón es completar datos), *error de carga*
  (el chip lo dice y se conserva la última cifra con su fecha), *carga* (esqueleto de la tarjeta; N97 mide cuánto tarda).
- **Color con significado:** el veredicto nunca se pinta de rojo salvo que **se rompa el suelo** (regla «Red Is a Broken Rule»); entonces la frase
  es «Con lo previsto, el 31 oct os quedáis a 320 € del suelo» y el botón primario es el primer paso del plan B.
- **Retira o pliega:** el banner ámbar (pasa a chip), los recuadros de rayas de Hoy (pasan a la fila de progreso), la etiqueta «ALTO/MEDIO» en
  monoespaciada (el orden ya dice la prioridad; la urgencia se dice en palabras: «vence el 16 nov»).
- **Dependencias:** N55 (confianza), N61 (preguntas de Previsión), el motor de decisiones de Hoy. **Riesgo:** el de §1. **Voto: alta, con la
  condición de §1.**

### R7 · Previsión: un orden de lectura
- **Sección:** Plan › Previsión (N61). Mismo contenido, otra jerarquía.
- **Qué se ve:** la pregunta «¿Llego?» arriba con su veredicto (el mismo componente que R6, compartido), el gráfico con el eje en euros y el
  mínimo anotado; **una sola tarjeta abierta a la vez** por defecto (la de la pregunta que haya fallado, si alguna falla). El borde negro de la
  tarjeta del día se sustituye por el de acento y solo lo lleva la que está seleccionada. «Banda sin calibrar» sube a una línea bajo el gráfico con
  su porqué y «se calibra con 3 cierres».
- **Retira o pliega:** el peor caso en ámbar deja de ser una tarjeta permanente: aparece solo si el mínimo queda a menos de un margen del suelo.
- **Voto: media.** Depende de R6 (componente compartido).

### R8 · Un componente de «lo que falta» en toda la app
- **Sección:** transversal (Hoy, Movimientos, Plan, Patrimonio).
- **Problema:** cada pantalla inventa su recuadro de rayas («esperan datos», «sin gasto real», «sin cierres aún»).
- **Diseño:** una fila de 48 px con progreso («3 de 5 datos listos · Completar · 4 min») que abre una **hoja con la lista** de lo que falta y
  qué desbloquea cada cosa. Reutiliza el patrón de hoja de CAT-11. Estados: sin faltantes, la fila desaparece; con faltantes bloqueantes del
  veredicto, pasa a ser el botón primario de Hoy (R6).
- **Retira:** los recuadros de rayas de cada pantalla. **Voto: media-alta** (reduce superficie).

### R9 · Cifras: la jerarquía tipográfica de los números
- **Problema:** hay cuatro tamaños de cifra con roles poco claros y los pesos de título discrepan (650 frente a 700, anotado en `DESIGN.md`).
- **Diseño:** tres roles y nada más. **Protagonista** (56-64 px, una por pantalla), **titular de tarjeta** (20 px, peso 650) y **dato de fila**
  (15-17 px, peso 600). `font-variant-numeric: tabular-nums` en todas las cifras (ya está en 23 reglas del tema v2; se completa el resto). Sin
  fuentes externas (NTC-06): se queda la pila del sistema.
- **Riesgo:** toca muchas pantallas; se hace por tokens, no pantalla a pantalla. **Voto: media**, tras R6.

### R10 · Móvil: una acción primaria y diana de 44 px siempre
- **Sección:** todas las pantallas a 390 px.
- **Diseño:** regla comprobable (un botón primario por pantalla; ninguna diana de menos de 44 px salvo enlaces dentro de frase). El botón
  flotante «+ Añadir» (N23) se mantiene, pero **cede el protagonismo** a la acción primaria de la pantalla cuando exista una (Hoy en estado
  «sin datos»). La barra de destinos conserva sus cinco entradas; **«Decidir» cambia de icono** (la brújula no dice nada) por una tarjeta de
  balanza o un cruce de caminos, y se prueba con el hogar.
- **Voto: media.** Es un arreglo con prueba (axe ya vigila `target-size`).

### R11 · Etiquetas: dato sí, decoración no
- **Diseño:** los antetítulos en monoespaciada se quedan **solo cuando llevan el dato** («Disponible hasta cobrar» sobre la cifra) y **en
  minúscula con tamaño de etiqueta** (12,5 px), no en mayúsculas; los que repiten el título («Plan», «Movimientos») desaparecen. Se
  actualiza `DESIGN.md` para que referencia y regla coincidan.
- **Pide una decisión al hogar** porque se aparta de las referencias de Claude Design, que mandan (`ESTADO.md` §1). **Voto: baja.** Estético, no
  funcional.

### R12 · Ajustes: el rediseño que sí es una resta
- **Sección:** Ajustes (59 tarjetas; N18, decisión del 14/12 de bajar a ~25).
- **Diseño:** el submenú de R5 (ya tras `?v3=1`) con **tres grupos** (Mi hogar, Mis datos, Cómo funciona la app) y el buscador N102. Se acepta que
  el rediseño visual de Ajustes **espere a N18**: no tiene sentido pulir 59 tarjetas que pueden ser 25.
- **Voto:** **hacer N18 primero**; esta pieza se reduce a «aplicar los componentes de R8 y R10 a lo que quede».

## 3. Orden, y qué se retira del total

| Fase | Qué | Cuándo | Bandera | Prueba que la vigila |
|---|---|---|---|---|
| 0 | Capturas reales a 390 y 1440 px de Hoy y Previsión; `PRODUCT.md` (entrevista); pasar el diagnóstico de §0 por datos | antes de decidir | — | — |
| 1 | R6 en estados «firme», «con reservas» y «sin datos», con el componente de confianza de N55 | tras el 22/12 | `?v3=1` | e2e a 390/1440 px; axe sin fallos; el veredicto **nunca** dice «vais bien» con confianza baja |
| 2 | R8 y R10 (componente de faltantes y regla de 44 px) | tras R6 | `?v3=1` | superficie: debe **bajar** (XGO-01) |
| 3 | R7 | tras R6 | `?v3=1` | N61 intacto |
| 4 | R9, R11 | después | por tokens | contraste 4,5:1 (N115), «Eleven Pixel Floor» |
| 5 | R12 | tras N18 | `?v3=1` | N102 |

**Saldo de superficie esperado (a verificar en la fase 1):** R6 retira 1 banner, 2 recuadros de rayas y las etiquetas «ALTO/MEDIO»; R8 sustituye
~4 recuadros por 1 componente; R7 pliega el peor caso. Ninguna pieza añade un titular nuevo.

## 4. Lo que NO propongo, y por qué
- **Un mundo visual nuevo** (otra paleta, otra tipografía): descartado por el hogar y, además, las referencias de Claude Design mandan.
- **Más gráficos en Hoy.** Hoy ya tiene uno; el problema es que no se lee, no que falten.
- **Animaciones.** `OPT-9` deja los cambios instantáneos; el movimiento no resuelve ningún problema de §0.
- **Modo oscuro nuevo:** ya existe y N115 lo vigila.
- **Cambiar los nombres de las cinco secciones.** Funcionan (se entienden con su pregunta debajo); lo único dudoso es el icono de Decidir (R10).

## 5. Preguntas para el hogar (D-N89)
> **Respondida en parte el 9/12:** **(1) sí, con la condición** (el veredicto solo dice «vais bien» con confianza alta y, si no, «aún no lo sabemos»). **(2) y (3) siguen sin respuesta.** Sigue sin construirse: congelación D-N74 y fase 0 (capturas reales y `PRODUCT.md`) pendientes.

1. **R6**: ¿aceptáis que Hoy abra con una frase («Vais bien…») **a condición de** que diga «aún no lo sabemos» cuando la previsión no sea fiable?
2. **R11**: ¿mayúsculas y monoespaciada para los antetítulos, como las referencias, o minúscula?
3. **Cuándo**: ¿tras el 22/12, o después del 14/1 (con la medida de uso de N26 de las dos semanas)? Mi voto: **fase 0 ya; R6 tras el 22/12**.
