# Encargo a Codex · Marea: una sola verdad y rediseño con prioridad

**Fecha:** 28/12/2026 · **Origen:** conversación de diseño del propietario con Claude (claude.ai) · **Base leída:** `main` en `d398fef4`, #854 y #975 hasta las 15:10 del 28/12

**Estado: propuesta.** No activa nada, no autoriza retirar funciones y no contiene código para fusionar. Donde choque con `AGENTS.md`, `CLAUDE.md`, `docs/COORDINACION_IA.md`, `docs/REPARTO_EQUIPOS.md` o `docs/rediseno/ESTADO.md`, mandan ellos, salvo en las decisiones del propietario de la sección 2. Esta versión sustituye a las anteriores.

---

## 1. Qué se te pide

**Primero, los cuatro objetivos de la V1 que protegen los datos. Después, el rediseño. Lo demás espera** (sección 4). Por este orden:

1. **Cierra lo que protege los datos:** privacidad P0, importación, conflictos G2-c y WebKit sin red. Antes, #986 → #980 → #984, como dice el relevo de #854.
2. **Mientras tanto, prepara el rediseño sin tocar la app:**
   - Contrasta este encargo con el código, con `docs/ESTADO_APP_2027.md` y con #975.
   - Dictamina la fase M0 (sección 6) y conviértela en encargos, uno por PR.
   - Valida o mejora la fórmula de coordinación (sección 5).
   - Redacta el cambio de la norma de diseño (sección 7) en una PR de documentación.
   - Especifica M1 y M2.
3. **Cuando los cuatro objetivos estén cerrados,** empieza el código de M0. Después, M1.
4. **Lleva M1 y M2 al propietario con capturas** antes de programarlas.
5. **Responde en #854** con el dictamen, la fórmula final, el tablero y las decisiones que falten.

No empieces por la parte visual. Un diseño más vistoso sobre cifras que no coinciden solo hace más visible el problema.

---

## 2. Decisiones del propietario

Tomadas en la conversación del 28/12/2026. Regístralas en #854 antes de citarlas.

| Decisión | Alcance |
|---|---|
| **Cuando sobra dinero, manda el colchón** | Amplía D-N42 (25/11): hoy el colchón va primero solo hasta la reserva protegida |
| **Previsión y Agenda parten de vuestro saldo, como ya hace Hoy** | Aprobado el 28/12/2026: «sí, estoy de acuerdo, déjalo por escrito». Ver 6.1 |
| **Se cambia la norma de diseño** | Permite sustituir «una herramienta de cocina, no un escaparate» en `DESIGN.md` por el texto de la sección 7 |
| **El rediseño tiene prioridad sobre todos los desarrollos, salvo lo crítico** | Sección 4. Posterior a la decisión de no pausar las funciones nuevas, y manda sobre ella |
| **Antes del rediseño se cierran los cuatro objetivos de la V1 que protegen datos** | Aprobado el 28/12/2026. N164, N165 y QA1 no frenan el rediseño. Ver «Cómo encaja con la V1», en la sección 4 |
| **La app no puede quedar inutilizada mientras se aplica** | Sección 5. Codex valida o mejora la fórmula |
| **Las funciones nuevas se siguen proponiendo** | Las diez por conversación se registran y esperan su turno (sección 9) |
| **Los gráficos ocupan un 20 % menos de alto en escritorio** | Alturas en la sección 8 |
| **Las barras, las cifras y los gráficos se animan** | Reglas en la sección 8, «Movimiento» |

El propietario delegó dos puntos en Claude («me fío de tu criterio»). Se resolvieron así:

| Punto delegado | Resolución | Motivo |
|---|---|---|
| ¿Hasta cuántos meses se llena el colchón antes de adelantar deuda? | **2 meses**, editable | Ver 6.2 |
| ¿Plan o Decidir en la barra del móvil? | **Los dos.** Se mantiene D2: seis destinos y Añadir | D2 ya estaba aprobada, construida y probada. No hay que elegir |

**Siguen vigentes** D1 a D8 del 19/12, D-N40 (una sola fecha de libre de deuda), D-N42 (la mitad a las deudas por encima del 15 % TAE) y la regla de no eliminar funciones.

**No está autorizado:** activar Marea por defecto. Hace falta una autorización escrita específica.

---

## 3. Qué hay en esta carpeta

| Archivo | Para qué |
|---|---|
| `maqueta-escritorio.html` | 27 pantallas conectadas. Ábrela en un navegador |
| `maqueta-movil/index.html` | 24 pantallas en un teléfono. Necesita `app.html`, que está a su lado |
| `piezas/*.webp` | Casa, faro, flotador, ancla y barco (unos 140 KB en total) |

Las maquetas son la referencia de **aspecto y recorrido**, no de cálculo. Llevan su propio motor simplificado con las cifras de la demo pública. **Si una cifra de la maqueta no coincide con la del motor, manda el motor.** No copies su código a la app: carga Google Fonts, no usa los tokens E19 y no respeta los contratos de `data-*`.

Cada maqueta incluye siete recorridos guiados. Los más útiles para revisar son «Empezar el día», «Que mande el colchón» y «Mover un pago molesto».

---

## 4. Prioridad

**El rediseño va por delante de cualquier otro desarrollo, salvo que quede algo crítico** (propietario, 28/12/2026). M0 forma parte del rediseño: es su cimiento.

**Orden:** cuatro objetivos de datos de la V1 → M0 → M1 → M2 → M3 → M4 → M5 → V1.5 y todo lo demás. Si aparece algo crítico, interrumpe en cualquier punto.

### Cómo encaja con la V1

`docs/ESTADO_APP_2027.md` da prioridad a cerrar la V1, con siete objetivos abiertos en #975. El propietario ha decidido repartirlos así:

| Objetivo abierto | ¿Antes del rediseño? | Motivo |
|---|---|---|
| Privacidad P0 | **Sí** | Mezcla datos de dos cuentas |
| Importación | **Sí** | Un fallo a medias puede dejar movimientos sueltos o repetidos |
| Conflictos G2-c | **Sí** | Dos ediciones a la vez pueden descuadrar saldos, deuda y cierres |
| WebKit sin red | **Sí** | Es la recuperación de una copia sin conexión |
| QA1 | No lo frena | Es una comprobación. Si se reproduce el fallo y afecta a los datos, pasa a crítico |
| N164 · Por revisar | No lo frena | Es una comprobación de algo en pruebas |
| N165 · Tipo de partida sugerido | No lo frena | Es una comprobación de algo en pruebas |

**Qué falta para cerrar los cuatro,** según #975 y el relevo de #854:

| Objetivo | Qué falta | Qué se puede avanzar en el relevo |
|---|---|---|
| Privacidad P0 | #980, la pantalla de cambio de cuenta, la puerta en `debt-roadmap.html`, justificantes, versiones antiguas en caché y pestañas abiertas. **Y la autorización del propietario para activarlo** | Integrar #980. Dejar preparada la petición de autorización, con capturas y pruebas |
| Importación | #984 y contrastar las pruebas de totales y conciliación | Casi todo |
| Conflictos G2-c | Tu diseño de las unidades de decisión y después las pruebas de edición simultánea | El diseño, que es tuyo |
| WebKit sin red | Restaurar una copia en un perfil limpio sin conexión, con trazas | La prueba |

**El punto que puede frenarlo todo es el P0.** La autorización para activar el bloqueo la da el propietario, y sin ella el objetivo no se cierra y M0 no empieza. Pídesela en cuanto las pruebas estén en verde.

**Control propuesto para que la espera no sea indefinida:** si el **15/01/2027** sigue abierto alguno de los cuatro, lleva al propietario qué falta, cuánto queda y si M0 puede empezar en paralelo. La fecha es una propuesta de Claude; el propietario no la ha confirmado.

- **El alcance de la V1 no cambia.** Siguen siendo 16 objetivos y las mismas condiciones de cierre. Las tres comprobaciones se hacen cuando no resten tiempo a lo demás.
- **La V1 no se declara cerrada** hasta completar los 16. Que el rediseño empiece antes no la da por terminada.
- **Los permisos no cambian.** Activar o publicar el bloqueo de cuentas sigue sin estar autorizado.
- **La V1.5 espera a M5.** Al especificar cada pantalla, mira sus fichas marcadas como «Integrar»: puede salir más barato resolverlas entonces.

### Qué es crítico

| Es crítico | No lo es |
|---|---|
| Datos que se pierden, se mezclan o se corrompen | Una función nueva, aunque sea pequeña |
| La app no abre, no guarda, no importa, no sincroniza o no recupera una copia | Pulir una pantalla que Marea va a sustituir |
| Una cifra equivocada que puede llevar a una mala decisión | Reordenar código sin un fallo detrás |
| Un dato privado expuesto o un problema de seguridad | Un aviso o un texto mejorable |
| La publicación o las pruebas automáticas están rotas | Una propuesta del backlog, sea cual sea su número |
| Una fecha externa que no se puede mover, como un plazo fiscal | |

**Quién decide.** Quien lo encuentra lo propone como crítico en #854, con la prueba. Codex decide. Si afecta a los datos y hay duda, se trata como crítico hasta aclararlo. Si no hay acuerdo, decide el propietario.

### Qué pasa con lo que ya está en marcha

Situación de las PR abiertas el 28/12 a las 15:10. Compruébala antes de actuar.

| PR | Qué es | Qué hacer |
|---|---|---|
| #986 | Recuperar la contraseña | Se termina. Primera del orden autorizado |
| #980 | De qué cuenta parte cada copia (P0) | Se termina. Segunda |
| #984 | Aviso al deshacer importaciones antiguas | Se termina. Tercera |
| Rama `claude/puerta-cuenta`, sin PR | Bloqueo al cambiar de cuenta (P0) | Crítica. Seguir el relevo de #854 |
| #987 | Este encargo y las maquetas | Solo documentación. Después de las tres anteriores |
| #849 | Prueba de N164 | No frena el rediseño. No tocar, según el relevo |
| #831 | Separa lo funcional y lo visual de V3 | No tocar. **Resuélvela con el propietario antes de M1:** cambia los interruptores de los que también depende Marea |
| #784 | Traspaso del 9/12 | No tocar, según el relevo |

Cualquier otra PR sigue esta regla: si está casi terminada y no toca una pantalla en migración, se termina; si la toca, se aparca con su SHA, pruebas y pendientes; si no ha empezado, espera.

### Qué documentos hay que cambiar

Hoy hay tres prioridades escritas y no coinciden:

- `docs/ESTADO_APP_2027.md`: cerrar la V1.
- `AGENTS.md` y `CLAUDE.md`: el control accionable de cuentas y previsión. `CLAUDE.md` añade «continuar las funcionalidades autorizadas sin esperar al rediseño».
- Este encargo.

Deja una sola en una PR de documentación que cambie esos tres archivos, `docs/ROADMAP_CONTROL.md`, `docs/COORDINACION_IA.md`, `docs/ESTADO_VIVO.md` y la cabecera de #975. Si no, cada conversación nueva volverá a la prioridad anterior.

---

## 5. Coordinarse y publicar sin dejar la app inutilizada

El propietario pide una fórmula para trabajar los dos equipos a la vez y aplicar el rediseño sin que la app deje de servir ni un día. Esta es la propuesta. **Valídala o mejórala, y publica la versión final en #854 antes de M1.**

### 5.1 · La fórmula: un motor, dos diseños y una pantalla cada vez

La app actual sigue publicada y funcionando. Marea crece a su lado, apagada, con los mismos datos y los mismos cálculos. Las pantallas se cambian de una en una y se vuelve atrás con un toque.

| Alternativa | Dictamen |
|---|---|
| **Misma web, con interruptor por dispositivo y por pantalla** | **Recomendada.** Aprovecha lo que ya hay: `?variante=marino`, apagada por defecto |
| Una rama larga y un cambio total al final | Descartada. `main` cambia a diario: la rama se queda vieja y el día del cambio falla todo a la vez |
| Una segunda dirección web | Descartada para el uso diario. `CLAUDE.md` no permite copias sin permiso y los datos guardados quedarían separados |

### 5.2 · Siete reglas para que nada se rompa

1. **Un solo motor.** Marea lee y guarda con las funciones actuales. No tiene almacén ni formato propios.
2. **Ninguna PR visual cambia datos.** Si hace falta otro formato, va en una PR aparte, y la versión anterior tiene que poder leerlo.
3. **Apagada, no existe.** Sin el interruptor, no cambia el aspecto, las cifras, el peso ni el tiempo de arranque.
4. **Pantalla sin migrar, pantalla actual.** Con Marea encendida, lo que aún no está hecho usa la pantalla de siempre con los colores nuevos. Nunca hay un hueco ni un «próximamente».
5. **Si Marea falla, aparece la pantalla actual.** Un error al cargar o al dibujar la escena devuelve esa pantalla al diseño de siempre y deja un aviso. El usuario nunca se queda sin ver su saldo.
6. **Salir siempre es posible.** El interruptor está en Ajustes y en `?variante=0`, y se decide en el arranque, antes de cargar nada de Marea. Así funciona aunque Marea esté rota.
7. **Cada PR se puede deshacer sola,** sin arrastrar a las demás y sin perder lo que el hogar haya guardado mientras tanto.

La regla 6 importa más de lo que parece. Deshacer una publicación exige pasar otra vez todas las pruebas, y eso lleva tiempo. El interruptor del dispositivo es inmediato.

### 5.3 · Los recorridos que no pueden fallar

Una prueba automática los hace **con Marea apagada y con Marea encendida**. Si uno falla, no se publica.

1. Abrir la app y ver el saldo y lo disponible hasta cobrar.
2. Confirmar o corregir los saldos.
3. Añadir un gasto y deshacerlo.
4. Importar un extracto y clasificar un cargo.
5. Mover un pago y devolverlo a su día.
6. Cerrar un mes y reabrirlo.
7. Hacer una copia, restaurarla y comprobar que no falta nada.
8. Abrir la app sin conexión.
9. Encender Marea, guardar un cambio, apagarla y encontrar el cambio.

Añade una **prueba de cifras gemelas**: con los mismos datos y la misma fecha, los dos diseños enseñan las mismas cifras al céntimo.

### 5.4 · Cómo se reparten el trabajo

Se mantiene `docs/REPARTO_EQUIPOS.md`. Cada pantalla recorre estos pasos:

| Paso | Quién | Qué deja hecho |
|---|---|---|
| 1. Especificar | Codex | Inventario de acciones, datos que lee, estados y criterios |
| 2. Aprobar | Propietario | Sí o no, con capturas en móvil y escritorio |
| 3. Construir | Claude Code | PR pequeña, apagada, con pruebas |
| 4. Revisar | Codex | Dictamen sobre el último SHA |
| 5. Publicar apagada | Claude Code | Comprobada en la web, con y sin Marea |
| 6. Usar en casa | Propietario | «Me sirve» o lo que falla |
| 7. Dar por hecha | Codex | Pantalla cerrada en el tablero |

**Un tablero único en #854.** Un solo comentario que se edita, con una fila por pantalla: paso, responsable, PR, SHA, qué la bloquea y cómo se vuelve atrás. Si algo no está en el tablero, no está en marcha.

**Límites de trabajo a la vez:**

- Una pantalla en construcción y otra en revisión. No más.
- M0 y M1 pueden ir en paralelo, porque no tocan los mismos archivos. M2 espera a M0-c.
- Mientras una pantalla está en migración, nadie más la toca. La excepción es algo crítico.

**Si aparece algo crítico durante la migración:** se corrige primero en la app actual y se publica. Después Marea incorpora la corrección, con una prueba que la cubre en los dos diseños. Nunca al revés.

**Archivos compartidos** (`index.html`, `service-worker.js`, `app.js`, navegación y `docs/gobierno/`): se reservan en la PR antes de editarlos, como ya manda el protocolo. Marea va en archivos propios para que casi nunca haga falta.

**Si un equipo no está disponible,** el otro sigue con lo que no dependa de él y deja un punto de reanudación.

**Relevo hasta el viernes 1/01/2027 a las 16:05.** Claude Code no programa y te encargas tú, por decisión del propietario (#854). Mientras dure:

- **Integra solo lo que ya tiene autorización y dictamen:** #986, #980 y #984, una a una y comprobando la web entre ellas.
- **Prepara el rediseño sin tocar la app:** dictamen, especificaciones, norma de diseño y tablero.
- **Nadie se aprueba a sí mismo.** Lo que programes tú queda en borrador hasta que Claude Code lo revise a su vuelta. Si algo crítico no puede esperar, decide el propietario.
- **Deja el primer encargo de M0 listo** para que Claude Code empiece el día 1 sin preguntar, si para entonces están cerrados los cuatro objetivos.

### 5.5 · Cómo llega a casa

| Etapa | Quién la ve | Para pasar a la siguiente |
|---|---|---|
| **A. Apagada** | Nadie, salvo con el enlace | Los nueve recorridos en verde |
| **B. Un dispositivo** | El propietario | Una semana sin nada crítico |
| **C. Los dos** | Las dos personas, cada una en su dispositivo | Una semana más, y «me sirve» de ambos |
| **D. Por defecto, con salida** | Todos. El diseño anterior sigue en Ajustes | 30 días y **autorización escrita del propietario para entrar en esta etapa** |
| **E. Retirada del anterior** | Todos | Otra autorización escrita, con las 65 rutas comprobadas |

- **No hace falta esperar a M5 para empezar B.** Con Hoy terminado (M2), el propietario ya puede usarla.
- **Antes de B y de D se hace una copia de seguridad** y se comprueba que se restaura.
- **Hasta cerrar el P0 de cuentas,** una sola cuenta por navegador.
- **Se vuelve a la etapa anterior el mismo día** si falla uno de los nueve recorridos, si una cifra no coincide o si alguien no puede hacer algo que antes sí podía.

### 5.6 · Se acepta cuando

- Codex ha publicado la fórmula final, el tablero y el reparto de las PR abiertas.
- Una prueba provoca un fallo en la escena y comprueba que aparece la pantalla actual con el saldo.
- Apagar Marea desde Ajustes y con `?variante=0` funciona sin conexión y con la hoja de Marea dañada.
- Con Marea apagada, el peso de arranque no cambia (`tests/n151-peso-arranque.spec.cjs`).

---

## 6. Fase M0 · Una sola verdad

**Objetivo:** la misma fecha da el mismo saldo en todas las pantallas, y lo que sobra tiene un solo destino.

Casi todo lo que sigue ya lo diagnosticó F1 (`docs/rediseno/F1_CONCILIACION_A-E.md`). M0 consiste en cerrar lo que F1 dejó elevado, no en volver a estudiarlo.

### 6.1 · El mismo punto de partida para Hoy, Agenda y Previsión

**Qué pasa.** En la demo publicada, el 28/12, para el 7 de enero:

| Pantalla | Cifra sobre el suelo |
|---|---|
| Hoy, «Disponible hasta cobrar» | 8.227 € |
| Previsión › Agenda, «El momento más justo» | 11.121 € |

La diferencia es de 2.894 €.

**Por qué, según F1 (caso A).** `marginUntilIncome` (`canonical-forecast-contract.js`) desplaza la serie al saldo conocido. `previsionV2VeredictoHoy`, `previsionV2AgendaDatos` y `lowPoint` leen la apertura del motor, sin desplazar. F1 lo dictaminó como fallo de presentación. **Comprueba primero** que los 2.894 € son exactamente el desfase que Hoy enseña en «Frente a Plan». Si no lo son, hay otra causa y hay que parar aquí.

**Propuesta.** Aplicar el mismo desfase (`saldo conocido − apertura del motor en la fecha del saldo`) en las lecturas de Agenda, Previsión, «Fin de mes» y la fecha en que se llega al colchón (6.3). Una sola función en `canonical-forecast-contract.js` que devuelva la serie anclada, y que todas las pantallas lean de ella.

**No es N166 ni PV-4.** No cambia de qué saldo parte el motor. Cambia que unas pantallas apliquen el desfase y otras no.

> **Aprobado por el propietario el 28/12/2026.** Sabe que cambia cifras visibles en Previsión y Agenda. La aprobación cubre este desfase y nada más: no autoriza N166 ni PV-4. Si la comprobación de arriba falla y los 2.894 € tienen otra causa, para y vuelve a preguntarle.

**Avísalo en la app.** La primera vez que cambien las cifras, Previsión y Agenda explican en una línea por qué son distintas a las de ayer, con acceso al detalle.

**Se acepta cuando:**

- Una prueba compara la misma fecha en Hoy, Agenda, Previsión y Control y da la misma cifra al céntimo, con saldo automático y manual.
- Con desfase cero, ninguna pantalla cambia respecto a `main`.
- El mínimo dentro del día y el de cierre siguen distinguidos (F1, contraejemplo 2).
- Mover un cobro sigue dando los resultados de `tests/hasta-cobrar-discrepancia.test.cjs`.
- Se entrega una tabla de antes y después con datos sintéticos.

### 6.2 · El colchón manda hasta N meses

**Qué pasa.** `colchonPrimero` (`canonical-debt-optimal-plan.js`) solo actúa por debajo de la reserva protegida. Cubierta la reserva, todo lo de más va a la deuda. `views/deuda-plan-v2.js` lo dice así: el colchón en meses que se ve en Hoy no cambia esa ruta. Eso contradice la decisión del propietario.

**Propuesta: ampliar esa función, no crear otra regla.**

- Nuevo ajuste `mesesAntesDeDeuda`, junto a `activo` y `umbral` en `plan-optimo-colchon`. Valor inicial: 2. Rango: de 0 a `emergencyBufferMonths`.
- El objetivo de cada mes pasa a ser `cushionReserveAt(rows, i, suelo) + mesesAntesDeDeuda × monthlyObligations(rows)`. Las dos funciones ya existen en `canonical-forecast-contract.js` y son la medida única de N118.
- `emergencyBufferMonths` no cambia de significado: sigue siendo el objetivo final.
- La regla completa queda así: **colchón hasta 2 meses, después la deuda y, sin deuda, colchón hasta el objetivo final.**
- Se conserva el reparto a medias con las deudas por encima del 15 % TAE (D-N42).

**Por qué 2 meses.** Orden de magnitud con la demo y un modelo simplificado (6.000 € al 6,9 %, sobran 270 € al mes y 2.670 € cada diciembre):

| Colchón antes de la deuda | Fin de la deuda con plan | Intereses pendientes | Llegada a 4 meses |
|---|---|---|---|
| 0 | julio de 2027 | 62 € | diciembre de 2029 |
| 1 mes | enero de 2028 | 332 € | diciembre de 2029 |
| **2 meses** | **noviembre de 2028** | **516 €** | **diciembre de 2029** |
| 3 meses | mayo de 2029 | 609 € | diciembre de 2029 |
| 4 meses | diciembre de 2029 | 660 € | diciembre de 2029 |

Dos meses respetan la prioridad del colchón y dejan efectivo para negociar las dos deudas con pagos suspendidos, que hoy no tienen ni cuota ni fecha. Es un valor de partida, no una recomendación financiera. El hogar lo cambia con sus datos.

**Se acepta cuando:**

- Con `mesesAntesDeDeuda = 0`, los resultados son idénticos a los de `main` (`tests/tre-d3-colchon-primero.test.cjs` en verde sin tocarla).
- Cambiar el ajuste mueve a la vez Hoy, Plan, Deuda › Plan, Ahorro y la fecha única de libre de deuda (D-N40).
- Nunca se baja del suelo ni se paga más que el plan de partida.
- Un plan guardado con «Este es…» no cambia solo: se avisa de que se calculó con otra regla.
- El texto de `views/deuda-plan-v2.js` y `planOptimoColchonFrase` dicen la regla nueva.
- La escalera del próximo euro (`canonical-next-euro.js`) usa el mismo objetivo, o explica por qué no.
- El ajuste viaja en la copia, en la nube y en «Deshacer».

### 6.3 · La fecha en que se llega al colchón

`planColchonModel` (`views/plan-v2.js`) busca el primer mes en que `totalLiquidity` de la serie mensual supera el objetivo. Esa serie tampoco aplica el desfase (F1, caso B). La demo dice julio de 2029. Con el saldo conocido como punto de partida, mi cálculo da diciembre de 2029.

**Hipótesis que hay que comprobar:** es la misma causa que en 4.1. Los 2.670 € de más coinciden con lo que sobra en diciembre, un mes que el saldo de hoy ya incluye en parte.

**Se acepta cuando** la fecha sale de la serie anclada de 6.1 y una prueba lo fija con un mes en curso a medias.

### 6.4 · Lo que se ahorra no se cuenta dos veces

Plan asigna 800 € al ahorro (`recommendedSavings`) y deja otra parte «sin destino». Deuda › Plan calcula lo que puede poner de más a partir de `totalLiquidity`, que suma las dos cuentas. El traspaso a la cuenta de ahorro no sale de ese total, así que el mismo dinero puede figurar como ahorro en Plan y como pago extra en Deuda.

**Se acepta cuando** una prueba suma ahorro, extra a deuda y sin destino de cada mes y nunca supera lo que sobra ese mes.

### 6.5 · El mismo contrato, con el mismo nombre y el mismo tipo

En la demo, Contratos enseña «Entidad A», 6.000 €, sin TAE y con cuota 0 €. Deuda › Plan enseña «Cetelem, plan reunificado», 6.000 €, 6,9 % y 185 €. Todo apunta a que son la misma deuda, vista antes y después de reunificarse.

El 6,9 % no parece un dato declarado. Coincide con el tipo que sale de 6.000 € en 36 cuotas de 185 € (`rateSource: "implied"`).

**Se acepta cuando:**

- Las dos pantallas enseñan el mismo nombre para el mismo `id`.
- Un tipo calculado se rotula «tipo estimado», nunca como TAE.
- El contrato original aparece como reunificado y enlaza con el que lo sustituye.
- No se completa un contrato real a partir de una simulación (F1, D-c).

Añadir versión a los contratos (F1, D-a) cambia el modelo de datos. Tráelo como propuesta aparte.

### Orden de M0

| PR | Contenido | Depende de |
|---|---|---|
| M0-a | Prueba que compara la misma fecha en todas las pantallas. Falla y documenta el estado actual | Nada |
| M0-b | 6.5, nombre y tipo del contrato | Nada |
| M0-c | 6.1, serie anclada, y 6.3, fecha del colchón | M0-a. Ya aprobado por el propietario |
| M0-d | 6.2, colchón hasta N meses, y 6.4, sin doble cuenta | M0-c |

**Pruebas que deben seguir en verde:** `f1-conciliacion-a-e`, `tre-d3-colchon-primero`, `plan-colchon`, `n118-colchon-unico` y `hasta-cobrar-discrepancia`. Las 43 pasan en `d398fef4`.

---

## 7. Cambio de la norma de diseño

Sustituye en `DESIGN.md` la idea central y las reglas afectadas. Lo que no aparece aquí se mantiene.

| Tema | Hoy | Pasa a ser |
|---|---|---|
| Idea central | Sobrio, numérico, honesto con lo que no sabe. Una herramienta de cocina, no un escaparate | **Honesto y vivo.** La app enseña el dinero como agua: se ve cuánto hay, hasta dónde baja y cuánto os podéis fiar |
| Movimiento | Cambios instantáneos | Siete movimientos, cada uno unido a un dato. Se ven la primera vez y cuando el dato cambia. Siempre se pueden parar |
| Profundidad | Plano hasta que algo flota | Escena con profundidad en Hoy, Decidir y Patrimonio. Tablas, contratos y ajustes siguen planos |
| Color de marca | Verde bosque | Marino, agua y coral. El verde queda para el ahorro |
| Azul | Lo previsto | El dinero que hay o habrá. Lo dudoso se dice con bruma y con el signo ≈, no con otro color |
| Rojo | Solo cuando se rompe una regla del hogar | Se mantiene |
| Letra | La del sistema, sin peticiones a terceros | Red Hat Display y Red Hat Text, alojadas en la app. Sigue sin haber peticiones a terceros |

**Significado fijo de las piezas.** Si una pieza no significa esto, no se pone:

| Pieza | Significa | Nombre que se lee debajo |
|---|---|---|
| Casa | El saldo en la fecha elegida | «Vuestro saldo» |
| Faro | Una fecha a la que os acercáis | La fecha de que se trate: «Próximo cobro», «Fin de la deuda», «Colchón de 4 meses», «Cierre de diciembre» |
| Flotador | El colchón | «Colchón» |
| Ancla | La deuda | «Deuda» |
| Barco de papel | Lo que llega: movimientos y cobros | «Cobro pendiente», «Cargo sin clasificar», «Extracto del banco» o «Movimientos» |

**Ninguna pieza ni botón se queda sin nombre visible** (petición del propietario, 28/12). El nombre va debajo. Si ahí taparía una cifra o la línea del suelo, sube encima del tejado. Cuando el nombre ya está escrito justo al lado, como en «Cómo está la casa», no se repite. Vale también para los botones de icono: «Añadir» y «Buscar» en el móvil llevan su texto.

**Colores:** noche `#0F1B3A`, marino `#1B2B4B`, agua `#2A74AB`, coral `#F0785C`, luz `#FFC760`, verde `#1B7A59`, mesa `#F4F5F8`. Conviértelos en tokens a partir de `tema-marino.css`, que ya mapea marino y coral sobre E19. El coral no sirve para texto pequeño sobre blanco: ahí se usa `#9A3A25`.

---

## 8. Fases visuales

Marea **evoluciona el piloto marino (D1)**, no es una capa nueva. Propuesta: `?variante=marea`, sobre Tabler, voluntaria y reversible, cargada solo cuando se pide.

| Fase | Contenido | Fase oficial | Se acepta cuando |
|---|---|---|---|
| **M1** | Tokens, letra alojada, cinco piezas, botones y el módulo de movimiento | F0 | Con la variante apagada no cambia nada, ni el peso de arranque |
| **M2** | Hoy con la escena del agua y sus cinco estados | F2 | Ver la lista de abajo |
| **M3** | Regla del colchón, ¿Me lo puedo permitir?, Plan en vasos, Agenda | F4 y F6 | Cambiar la regla cambia Hoy, Plan, Deuda y Ahorro a la vez |
| **M4** | Bandeja, Movimientos, Importar, Añadir, Control, Cierre y Carta | F2 (Control) y F3 | La bandeja se vacía sin volver a la lista y todo se puede deshacer |
| **M5** | Patrimonio, Deuda, Inversión, Ajustes, modo noche y equivalencia de las 65 rutas | F5, F6 y F7 | Una fila sin equivalencia demostrada conserva su acceso |

### La escena de Hoy

**Datos.** El agua es la serie diaria anclada de 4.1. La casa está en la fecha elegida, el faro en el próximo cobro y la línea coral en el suelo. El eje empieza siempre en 0 €.

**Cinco estados:**

| Estado | Cuándo | Qué se ve |
|---|---|---|
| Con margen | Saldos confirmados y sin riesgo | Agua clara y poco oleaje |
| Sin confirmar | Falta confirmar algún saldo | Bruma que crece con los días. Cifra con ≈. La frase empieza por «Si los saldos son correctos» |
| Justo | Margen bajo antes del cobro | La casa baja. El botón principal propone mover un pago. El umbral lo fijas tú; la maqueta usa 700 € |
| Bajo el suelo | Se rompe la regla | «El 7 de enero faltan 773 € para el suelo» |
| Sin datos | No hay saldos | Sin agua, sin cifra y sin veredicto |

**Alturas:**

| Elemento | Escritorio | Móvil |
|---|---|---|
| Escena de Hoy | De 496 a 608 px, según el alto de la ventana | Alto de la ventana menos 226 px, entre 400 y 590 |
| Agenda | 344 px | 430 px |
| ¿Me lo puedo permitir? | 496 px | 620 px |
| Vaso del colchón | 344 px | 430 px |
| Curvas de meses | De 189 a 240 px | De 236 a 300 px |
| Plan en vasos | 240 px | Vasos tumbados de 78 px |

**Se acepta cuando:**

- Con saldos sin confirmar, la frase nunca afirma.
- El nombre de cada pieza se lee entero y no tapa ninguna cifra, con el agua alta, baja y al arrastrar la casa. Si la casa llega al faro, se oculta el nombre del faro.
- A 1440 × 900 se ve el título «Para esta semana» sin desplazarse.
- Se maneja entera con el teclado y la fecha tiene una barra deslizante equivalente al arrastre.
- El gráfico tiene descripción con el punto más bajo, su fecha y el suelo, y «Ver como tabla» (`chart-kit.js`).
- Con movimiento reducido, el agua queda quieta. También hay un botón para parar el agua, y en Ajustes, todo el movimiento.
- Con las cifras ocultas no se lee ningún importe, tampoco en la descripción.
- La animación se detiene fuera de pantalla y en segundo plano.
- Funciona sin conexión y en Safari.

### Movimiento

**La regla.** Un dato se mueve la primera vez que se ve en la visita y cada vez que cambia. Si vuelves a una pantalla y todo sigue igual, no se repite. Es una app de uso diario: lo que gusta el primer día cansa el décimo.

| Movimiento | Duración | Dónde | Qué hace |
|---|---|---|---|
| Pulsar | 120 ms | Botones | Se encogen un poco al apretar |
| Cambiar | 260 ms | Bandeja | Entra la siguiente pregunta |
| Navegar | 350 ms | Casa y línea del colchón | Van a la fecha o al valor elegido |
| Subir de nivel | 550 ms | Agua, barras y bloques al cambiar un dato | Van del valor anterior al nuevo |
| **Contar** | 650 ms | Cifras grandes, y celdas de tabla que cambian | La cifra va del último valor que viste al nuevo. La celda se ilumina un momento |
| **Llenar** | De 500 a 900 ms | Barras, vasos, bloques de Patrimonio, curvas y mapa de calor, la primera vez | Las barras crecen, los vasos suben, las curvas se dibujan de izquierda a derecha |
| Aclarar | 900 ms | Bruma | Se abre al confirmar los saldos |

**Cómo se comporta:**

- **Una curva que cambia se deforma hasta la nueva** y el faro se desplaza con ella. Así se ve la diferencia, que es lo que importa al mover la regla del colchón.
- **Las fechas también cuentan:** «dic 2029» pasa por los meses hasta «nov 2028».
- **Los elementos de un grupo entran escalonados**, con un retraso máximo de 350 ms.
- **No se animan** los títulos, las listas de movimientos, el teclado de Añadir ni el importe que se está escribiendo.

**Se acepta cuando:**

- El valor final es idéntico al del motor. La animación nunca redondea, recalcula ni guarda nada.
- El valor real está disponible al instante para el lector de pantalla, sin anunciar los intermedios.
- Con movimiento reducido o con «Parar el movimiento», todo aparece ya en su valor.
- Con las cifras ocultas, no se cuenta nada.
- Si la pestaña pasa a segundo plano, el dato termina en su valor.
- Cada animación se identifica por **el nombre del dato, no por su posición**. En la maqueta, al añadir la vivienda, la deuda empezó a contar desde la cifra de otro bloque. Una prueba debe cubrir ese caso.
- Mover una barra deslizante deprisa no acumula animaciones: la nueva sustituye a la anterior.
- Una captura de las pruebas visuales espera al final o desactiva el movimiento.

La maqueta lo resuelve en un módulo propio, sin librerías, dentro del bloque «Movimiento de cifras, barras, vasos y curvas» de `maqueta-escritorio.html`. Sirve para ver el comportamiento, no para copiarlo: allí el lector de pantalla todavía puede leer valores intermedios.

### Barra del móvil

Se mantiene D2: Hoy, Control, Movimientos, Plan, Patrimonio y Decidir. La maqueta pone Añadir en el centro para que no tape contenido. Compruébalo a 375, 390, 429 y 430 px con las dos fuentes, como en #869 y #872, y con el texto ampliado. Si no cabe, manda la barra publicada.

Buscar y Ajustes se abren desde la lupa de Hoy. **Conserva además los accesos actuales** hasta demostrar que equivalen.

### Control en el móvil

La tabla abre con Previsto y Real. Original y Diferencia salen con un toque. No se pierde ninguna columna.

---

## 9. Funciones nuevas mientras dura el rediseño

**Se proponen, pero no se construyen** hasta cerrar M5, salvo que sean críticas o que el propietario adelante alguna por escrito. Así se cumplen sus dos decisiones: las ideas no se pausan y el rediseño va delante.

Cada propuesta añade tres líneas:

1. **En qué pantalla vive**, de las que ya existen.
2. **Qué pieza usa**, si usa alguna.
3. **Qué pliega o sustituye**, con el acceso que se conserva. Encaja con XGO-01, «uno entra, uno sale».

Si una propuesta mejora una pantalla que aún no se ha migrado, se estudia al especificar esa pantalla. Es más barato hacerlo una vez que dos.

---

## 10. Límites que ya tiene el repositorio

| Límite | Consecuencia |
|---|---|
| `app.js` está al borde de su techo (`tests/arq4-techo-app-js.test.cjs`) | La escena va en archivos propios |
| Peso de arranque, 5 % de margen (`docs/gobierno/peso.json`) | Letra, piezas y escena se cargan solo con la variante |
| Tiempo de carga: 5.000 ms como máximo (`npm run test:load-budget`). El 28/12, entre 3.061 y 3.864 ms, con un pico de 5.186 que se achaca a una máquina lenta | Medir antes y después de M2. Con el margen actual, la escena no puede retrasar el arranque |
| Alturas a 390 px (`docs/gobierno/alturas.json`) | Medir Hoy antes y después |
| Titulares por pantalla (`docs/gobierno/superficie.json`) | Entra algo si sale algo |
| `docs/gobierno/cifras-gemelas.json` | Actualizarla en M0-c y M0-d |
| Repositorio público | Solo datos sintéticos en pruebas, capturas y documentos |

---

## 11. Lo que falta por decidir

| Pregunta para el propietario | Recomendación | Si no contesta |
|---|---|---|
| ¿La «Entidad A» de Contratos y Cetelem son la misma deuda en vuestros datos? (6.5) | Comprobarlo con la copia privada, fuera del repositorio | Se muestran las dos con su estado |
| ¿Se activa el bloqueo al cambiar de cuenta (P0)? | Sí, cuando pasen las pruebas y #986 funcione en la web. Sin él no se cierra el P0 | No se activa y el rediseño espera |
| ¿Se revisa el 15/01/2027 si los cuatro objetivos están cerrados? (sección 4) | Sí | Codex avisa ese día igualmente |
| ¿Qué se hace con #831? | Codex propone y el propietario decide antes de M1 | #831 no se toca y M1 no empieza |
| ¿Se activa Marea por defecto? | No antes de cerrar M4 y pasar las etapas B y C (5.5) | Sigue voluntaria |

---

## 12. Lo que no se ha comprobado

- El contenido de las PR abiertas. He leído sus títulos y los archivos que tocan, y los comentarios de #854 del 28/12, no su código.
- Los datos reales del hogar. Todo sale de la demo pública y de la lectura del código.
- La causa exacta de los 2.894 € (6.1) y de julio de 2029 (6.3). Son hipótesis apoyadas en F1.
- La doble cuenta de los 800 € (6.4). Se deduce del código, no se ha reproducido con una prueba.
- El rendimiento de las animaciones en un móvil modesto.
- Las maquetas en un iPhone físico, con lector de pantalla o con el texto ampliado.
- Que la agrupación de rutas conserve todas las acciones. Sigue vigente el dictamen fila a fila de `docs/ROADMAP_CONTROL.md`.
