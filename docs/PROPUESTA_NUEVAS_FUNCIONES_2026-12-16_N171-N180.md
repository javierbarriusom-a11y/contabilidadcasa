# Propuesta de funcionalidades nuevas · 16/12/2026 · N171-N180

> Rige `CLAUDE.md` («cada conversación nueva: análisis crítico + diez funcionalidades»). **Reparto desde el 16/12 (decisión del hogar):** yo llevo arquitectura,
> motor, datos, persistencia, integridad y backlog **funcional**; UX/UI, sistema de diseño (Tabler como capa sobre V2), navegación, responsive y accesibilidad
> son de Codex. Por eso esta tanda es **solo funcional**, y empieza recortando.

## 0. Qué retira o pliega esta tanda (antes de añadir nada) — **solo propuesta; nada se retira sin tu decisión explícita**

> Regla del propietario (`docs/COORDINACION_IA.md`): ante cualquier redundancia o discrepancia, **consultar y mantener el comportamiento vigente** hasta su decisión; vale también para recortar el backlog. Lo de abajo son **propuestas de recorte**: hasta que decidas, todas las pendientes siguen en el backlog tal cual, y ninguna idea se descarta. Ninguna decisión de UX puede eliminar funciones.

El backlog tenía **57 pendientes** (⏳). Esta semana se construyeron 11 (N161-N165, N167, N168, N96, N140, N170, N171) y aun así crece. Propuesta de recorte:

| Acción | Cuáles | Por qué |
|---|---|---|
| **Propongo pasar a Codex (UX/UI)** | N29, N38 (pliegue de Partidas), N39, N60, N95, N147, N148, N150, N152, N154, N155, N157, N40 (tema clásico) | Son presentación, navegación, accesibilidad o CSS. Dejan de contar en mi backlog; Codex decide en `docs/COORDINACION_IA.md` |
| **Propongo descartar (tu decisión)** | N83 (calendario de la Agenda), N169, N42, N81, N45/N47 (ya absorbidas por N64) | Votos ya dados como «descartar» o redundantes |
| **Propongo plegar (tu decisión)** | N53 en N64; N49/N62 se miden antes con el informe N26 | No hay datos que justifiquen construirlas |

Resultado **si se aceptase todo**: de 57 → **40**; con las 9 nuevas (N172-N180) → **49**, es decir, **8 menos que al empezar** aunque se añada una tanda. Si la siguiente no recorta otro tanto, no se propone.

## 1. Análisis crítico (con lo que hay en el código hoy)

1. **La app avisa de incoherencias en cada pantalla por separado** y no había un solo sitio donde preguntar «¿están bien mis datos?». N171 lo abre; la mayoría de las nuevas lo **alimentan** en vez de crear pantallas.
2. **La previsión no se evalúa a sí misma.** No guarda qué previó (N167 tuvo que ser «aproximación, no acierto histórico»). Sin memoria no se puede decir «la previsión acertó» ni calibrar la confianza que hoy se declara.
3. **25-26 funciones siguen tras `?v3=1`** y el 22/12 es la primera fecha de graduación con usos medidos. Construir más antes de graduar aumenta la superficie sin evidencia de uso.
4. **Riesgo propio:** varias de estas comprobaciones tendrán falsos positivos. Todas son «solo aviso» y llevan a la pantalla que arregla; ninguna corrige sola.

## 2. Las diez

**N171 · «Revisar mis datos» (N110 recortada)** — ✅ **hecha 16/12 (`?v3=1`).** Seis comprobaciones (fecha no válida, fecha futura, sin importe, extracto atrasado >45 días, cuotas de contratos que el plan no paga, partidas sin contrato), por gravedad, con enlace a la pantalla. Solo lee. **Retira** (aún no): los avisos sueltos por pantalla; falta medir si sobran.

**N172 · Duplicados probables entre extractos** — nueva comprobación de N171. Mismo día, importe y primera palabra del nombre en dos extractos distintos (el banco cambió el texto, así que la identidad no coincide). «Solo aviso». Dependencia: cómo guarda el importador el extracto de origen (**comprobar contra el código**). Riesgo: dos cafés el mismo día. Voto: **media**.

**N173 · Reglas que se contradicen** — comprobación de N171. Dos reglas por palabras cuyas coincidencias se solapan con distinta partida (`FinanceCanonicalPatternRules.collisions` ya calcula choques por regla en Clasificar, N101). Voto: **media**, barata.

**N174 · Transferencia interna sin pareja** — comprobación de N171. Una salida marcada como traspaso entre cuentas (`movementIsInternalTransfer`) sin entrada del mismo importe en ±3 días: o falta un extracto o está mal marcada, y distorsiona ingresos y gasto. «Cambia cifras». Voto: **alta**.

**N175 · Cuadre de saldo** — comprobación de N171. El saldo declarado a una fecha contra el saldo que resulta de sumar los movimientos desde el declarado anterior. **Comprobar** si `views/reconciliation.js` ya lo hace (solo hay invariantes del libro y del motor). Cambia cifras: no se corrige nada. Voto: **alta si no existe**.

**N176 · Cuotas fuera del plan: arreglo con vista previa** — de N171 a la acción: «Añadir al plan» con la vista previa N75/N128 antes de guardar. Escribe en el plan: **solo con tu «sí»** (cambia cifras). Depende de N171 en uso. Voto: **media**.

**N177 · Copia verificada** — probar una copia sin restaurarla: esquema, versión, recuentos por almacén y suma de control, sin escribir. **Comprobar** contra `tests/arq6-copia-completa` y la copia actual. Voto: **media-alta** (integridad).

**N178 · Qué se sobrescribió al sincronizar (Supabase)** — cuando la nube y el dispositivo difieren, lista qué almacén ganó y qué se perdió, y permite volver a la versión de este dispositivo. Persistencia; depende de `canonical-supabase-store.js`. Riesgo alto, mejor tras ver si N98 cubre lo local. Voto: **media**.

**N179 · Sensibilidad de la previsión** — «¿y si los ingresos bajan un 10 %?» / «¿y si la inflación sube dos puntos?» sobre el punto más bajo (`lowRow`), sin cambiar el plan. Motor de cálculo, solo lectura. **Comprobar** que no choca con «Qué pasará con el suelo» y con N62 (una sola respuesta a «¿cuánto puedo gastar?»). Voto: **media**.

**N180 · Memoria de la previsión (back-test)** — guardar cada mes una foto pequeña de lo previsto (punto más bajo, saldo a fin de mes, fechas de las partidas grandes) para decir, pasados tres meses, **cuánto acertó**. Es lo que N167 no pudo ser. Persistencia nueva en un almacén propio, con migración y copia; no toca cifras. Voto: **alta, y la más importante de la tanda**: sin ella la «confianza» sigue siendo declarativa.

## 3. Orden propuesto

N171 (hecha) → N174 → N173 → N172 → N175 (si no existe) → N180 → N177 → N176 (con tu «sí») → N179 → N178.

## 4. Lo que necesita al hogar

Solo N176 (escribe en el plan) y N178 (toca la nube) piden tu criterio antes de construir; N166 sigue esperando D-N92 (d).

## 5. Comprobado contra el código el 16/12 (corrección de esta propuesta)

> `CLAUDE.md` exige comprobar contra el código antes de reproponer. Lo anoté como «comprobar» en cada una, pero **propuse varias sin hacerlo** y la comprobación posterior las desmonta. Corrijo aquí en vez de construir duplicados.

| N | Premisa de la propuesta | Lo que hay en el código | Veredicto |
|---|---|---|---|
| N172 | «No hay duplicados entre extractos» | El libro marca duplicados por identidad (`duplicateOf`, invariante «Sin duplicados») | **Ya existe**; solo faltaría el parecido difuso. Consulta al propietario; mi voto: no |
| N175 | «Cuadre de saldo: comprobar si existe» | `cierreAccountReconciliation` (Cierre) y `balanceGapCount` (libro) | **Existía**; construida solo como enlace desde «Revisar mis datos» |
| N177 | «Copia verificada sin restaurar» | `state-contract.js` `validateBackupEnvelope` (esquema + checksum fnv1a32) y la copia se **valida en reserva antes de aplicarse** (`pendingStateRestore`, `app.js` 1858-2018) | **Ya existe**; quedaría, como mucho, un botón «comprobar copia» sin restaurar: no construir sin tu decisión |
| N178 | «Qué se sobrescribió al sincronizar» | Vista «Recuperar, exportar y resolver conflictos» con la versión de la nube, su huella y confirmación antes de cargarla (`app.js` ~1790-1846, 4698) | **Ya existe en gran parte**; lo único nuevo sería listar qué almacenes difieren |
| N179 | «Sensibilidad de la previsión» | `canonical-forecast-sensitivity.js` (PV6: qué previsión cambiaría el veredicto) y `canonical-stress-scenarios.js` | **Ya existe** |
| N180 | «La app no guarda lo previsto; sin memoria no hay back-test» | **`canonical-liquidity-backtest.js` (WP-12)**: foto de solo añadir los días 1-3 y 15-17, comparada al firmar el cierre; sin error con menos de 3 cierres comparables. Se ve en Previsión, Cierre y la carta del mes | **Ya existe; mi premisa era falsa para la liquidez a fin de mes.** Lo que sí no se guarda son las **fechas** de las partidas grandes (el caso de N167) |

**Consecuencia honesta:** de las diez, **N171, N173, N174 y N175 aportan** (todas dentro de «Revisar mis datos»); N172, N177, N178, N179 y N180 son total o casi totalmente redundantes, y N176 (arreglo con vista previa) es la única acción nueva y pide tu «sí». La corrección de rumbo sobre N180: **esperar a que el backtest de liquidez junte sus tres primeros cierres** antes de decidir si hace falta ampliar su foto con las fechas de las partidas grandes (cambiar el esquema de un almacén de solo añadir es delicado y, hoy, no hay datos que lo justifiquen).
