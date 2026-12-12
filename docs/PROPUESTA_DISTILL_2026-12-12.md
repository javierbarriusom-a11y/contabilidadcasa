# Destilar la app: propuesta con datos (12/12/2026)

Petición: «distill en toda la app». Esto es el diagnóstico y el orden de ataque; **no se ha tocado ninguna pantalla**.

## Por qué no se hace «en toda la app» de golpe

1. **Se enseña hoy a la segunda persona** (D-N77: no tocar muchas pantallas justo antes). Un recorte masivo hoy invalida lo que el hogar ya ha mirado.
2. **Ya hay un calendario**: `APP_CERRADA_D-N74.md` C3 fija «Ajustes de 59 (41 tras la tanda A del 12/12) a unos 25 titulares» con decisión el **14/12** (N18). Hacerlo hoy salta esa decisión.
3. **Retirar una pantalla en uso se consulta** (CLAUDE.md). Destilar de verdad es, en parte, retirar.
4. **La regla «uno entra, uno sale» (XGO-01)**: 178 base + 10 excepciones = 188 titulares. La superficie ya está medida; el recorte tiene que salir de ahí, no de la intuición.

## Dónde está el peso (medido en navegador, 1280 px, demo)

| Ruta | Titulares visibles | Plegados | Veredicto |
|---|---|---|---|
| `#ajustes` | **59** (comprobado hoy: 59 `h2/h3` visibles, solo 5 `<details>` abiertos al cargar) | 7 | El 31 % de toda la superficie. Prioridad 1 |
| `#deuda-contratos` | 13 | — | Prioridad 2 |
| `#inversion-cartera` | 11 | — | Prioridad 3 |
| `#registrar › batch` | 9 | — | Plegar lo avanzado |
| `#plan › planificacion-partidas` | 9 | — | Plegar |
| `#deuda-ruta` | 9 | — | Plegar |
| `#cierre` | 8 | — | Mantener |
| resto | ≤5 | | Dejar |

## Lo que muestra `#ajustes` hoy

Cada grupo (Hogar, Reserva, Seguros, Fiscal, Patrimonio, Uso, Presupuesto, Datos) repite el mismo esqueleto «Configuración / Herramientas», y los grupos mezclan **ajustes** (se tocan una vez) con **herramientas de trabajo** (Saldo continuo, Liquidación, Escalas de IRPF, Calendario financiero, Paquete para asesor, Laboratorio) que no son ajustes. Tres conclusiones:

- **Hay que separar «ajustar» de «hacer»**: las herramientas a su pantalla natural (Hogar, Fiscal, Cierre) o a un único «Más herramientas».
- **Duplicados de títulos**: «Configuración» ×7, «Herramientas» ×6, «Uso de la app» ×2 → 15 titulares que no informan.
- **Cosas mías recientes que sobran de cara al uso diario**: Panel de uso, Medidor de utilidad, Prueba de 30 s, «Lo que la app te pide» y Funciones en prueba son maquinaria de medición del propio proyecto. Pasarlas a un único «Medición del proyecto» plegado quita ~5 titulares sin quitar función.

## Plan por tandas (de menos a más arriesgada)

**Tanda A (hecha el 12/12: Ajustes 59→41; Registrar, Plan › partidas y Deuda › ruta plegados, total 170→159) — sin consulta (plegar/nombrar, no retira nada), ejecutable cuando se decida:**
1. Ajustes: quitar los 13 titulares «Configuración»/«Herramientas» repetidos (el contenido sube un nivel); agrupar medición del proyecto en un solo bloque plegado. 59 → ~42.
2. Registrar › batch, Plan › partidas, Deuda › ruta: lo avanzado tras «Más opciones» (un `<details>` por pantalla).

**Tanda B — requiere el «sí» del hogar el 14/12 (C3):**
3. Ajustes ~42 → ~25: mover herramientas a su pantalla natural; retirar las que el medidor muestre sin uso (dato de N26).
4. Deuda › Contratos (13) e Inversión › Cartera (11): decidir cuáles son consulta puntual y no ficha permanente.

**Tanda C — después del 22/12:** revisar Previsión (mis secciones nuevas: Lo que más pesa, Movimiento previsto, Cargos) con el dato del medidor; si una no se usa, se retira.

## Reglas para ejecutar

- Ninguna función desaparece en la tanda A: solo cambia dónde está. Tests de las rutas, `npm run test:mobile-overflow` y la regla XGO-01 (el recuento baja, el ratchet se actualiza a la baja).
- Cada retirada de la tanda B se anota en `docs/gobierno/capacidades.json` y en PROJECT_STATE con lo que se quitó y por qué.
- Sin datos de uso (N26 aún sin pegar), no se retira nada «por feo»: se pliega.

## Crítica a la propia petición

«Destilar» sin criterio de uso es adivinar. El único dato que tenemos de uso real es el medidor, y aún no se ha pegado el informe. Con 59 titulares, el problema de Ajustes es **estructura** (mezcla ajustes y herramientas), no falta de recorte; por eso la tanda A ordena antes de borrar.
