# Propuesta del 17/12/2026 · N181 y auditoría del backlog contra el código

> Regla del 15/12 (`CLAUDE.md`): si el backlog crece más de lo que se construye, la tanda empieza por **recortar**. Hay **62 filas ⏳**. Esta tanda no numera N182-N190: primero se comprueba el backlog contra el código (lo que el propio documento admitía no haber hecho) y se propone qué cerrar. **Los recortes son solo propuesta: ninguno se aplica sin tu decisión explícita** (`docs/COORDINACION_IA.md`).

## 1. Auditoría de las filas ⏳ (grep y lectura, sin ejecutar la app)

| Veredicto | Funciones | Consecuencia |
|---|---|---|
| **Ya existe** | **N76** (Libro de ajustes: es «Ajustes hechos» de N162, `views/prevision-v2.js`), **N110** («Revisar mis datos»: es N171) | Proponer cerrarlas. N76 solo cubre «Ajustar»; el resto de acciones sigue con «Deshacer hasta recargar» |
| **Existe en parte** | N84 (ritmo del mes en `views/hoy-v2.js` y Plan › Mes; el backlog ya propone cerrarla), N79, N48, N52, N62, N88, N89, N93, N45, N50, N51, N63, N30, N108, N112, N148, N154, N155, N157 | Ninguna se construye de nuevo sin decidir qué falta (ver notas) |
| **No existe** | N80, N81, N82, N83, N116, N33, N29, N60, N94, N95, N113, N39, N38 (resto), N64, N47, N49, N53, N54, N111, N92, N91, N138, N139, N142, N147, N150, N152, N153, N166, N169 | Siguen pendientes; varias dependen de una decisión tuya |
| **Proceso, no código** | N40, N41, N42, N43 | Decisiones de D-N68 |

Notas que cambian algo:
- **N54** «Cierre trimestral»: el nombre se parece a `revision-trimestral.js`, pero ese revisa pantallas de la app (D-N38), no las finanzas. No existe.
- **N155** «Hecho · Deshacer» común: el aviso común ya existe (`showUndoToast`, app.js, pila de 5, 10 s); lo que falta es retirar los patrones propios (`data-clas-v2-deshacer`, `data-imp-v2-deshacer`, `data-prevision-v2-ajuste-deshacer`). Eso unifica presentación: **consulta a Codex y al propietario**.
- **N157**: las imágenes de `docs/rediseno/referencias/png` son maquetas de diseño, no capturas de la app; no sirven como línea base de regresión. La única base real es `tests/e18-visual-regression.spec.cjs` (6 flujos, solo darwin, fuera del CI).
- **N166** sigue siendo solo un aviso: el motor parte del saldo de hoy.
- **N169** (tarjetas por titular): ni `canonical-card-cycles.js` ni `canonical-card-purchases.js` tienen titular; mi voto era descartar.

**Propuesta de recorte (solo propuesta):** cerrar N76 y N110 como hechas (N162, N171), y N84 como ya existente. Dejar N83 y N42 como «descartar» tal como ya figuran. No propongo más: el resto tiene huecos reales o depende de ti.

## 2. N181 · «Revisar mis datos»: una cuenta que dejó de traer movimientos

**Qué hueco.** La comprobación 4 («último extracto atrasado») mira el último movimiento de **todas** las cuentas. Con la cuenta corriente al día, una tarjeta o una cuenta cuyo extracto no se cargó queda tapada y lo real de esa cuenta deja de contar sin aviso. **Comprobado en el código:** `revisar-datos.js` calculaba un único `ultimo` global; no existe ninguna comprobación por cuenta.

**Qué hace.** Comprobación 11 de «Revisar mis datos» (`?v3=1`, solo lectura): una cuenta cuyo último movimiento es de hace más de 45 días mientras el global sigue al día aparece como «Solo aviso», con su cuenta y su último día. Lleva a Movimientos.

**Críticas incorporadas al diseño** (una cuenta dormida no es un error):
- Solo si la cuenta estuvo **viva**: ≥ 6 movimientos y movimientos en ≥ 3 meses distintos de los 6 anteriores a su último movimiento. Una cuenta de ahorro con un movimiento al semestre no avisa.
- Solo si la comprobación 4 **no** salta (si todo está atrasado, ya lo dice ella; no se duplica).
- Gravedad «aviso», no «cambia cifras»: la app no sabe si la cuenta se cerró. El texto lo dice («si la cuenta se cerró, no hace falta hacer nada»).
- Filas sin cuenta identificada se ignoran.

**Qué retira o pliega.** Nada. No sustituye la comprobación 4, la completa. Riesgo: falso positivo en cuentas cerradas que tuvieron mucha actividad; el aviso es silenciable en la práctica porque no cambia cifras y no se repite en otra pantalla.

**Pruebas.** 3 unitarias nuevas (avisa; no avisa si todo está atrasado, con pocos movimientos o con cuenta poco regular; ignora filas sin cuenta) y e2e de N171 intacto.

**Voto:** construida (es un 11.º chequeo de algo ya aprobado y ya en prueba, sin escribir nada y sin pantalla nueva).

## 3. Lo que queda abierto

N182-N190 **no se numeran** hasta que decidas qué hacer con la auditoría: añadir diez ideas a un backlog de 62 cuyo contenido real desconocía hasta hoy repetiría el error de la tanda anterior. Decisiones tuyas: recortes de §1; N172, N177-N180 (redundantes, mi voto no construir); N166 (D-N92 d); N155 (unificar deshacer: también de Codex).
