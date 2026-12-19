# Instrucciones para el agente que implemente esta propuesta

Subordinadas a `AGENTS.md`, `CLAUDE.md`, `docs/COORDINACION_IA.md` y `docs/rediseno/ESTADO.md`. Si algo de aquí choca con ellos, mandan ellos.

## Antes de nada
- **No implementes nada de esta carpeta** si Codex no ha publicado en #854 la especificación de la fase y el propietario no la ha aprobado.
- Lee `LEEME_CODEX.md`, `PROPUESTA_DISENO.md` y, para la fase que te toque, las pantallas de `reference/screens/`.

## Reglas
- Rama `claude/*`, PR en borrador con reserva de los bloques compartidos, revisión de Codex sobre el último SHA, CI verde (`npm run verify`). Nunca push directo a `main`.
- **Ninguna función se elimina.** Antes de reorganizar una pantalla, inventaría sus acciones, opciones, datos y accesos; en la PR registra el acceso anterior, el nuevo y la prueba en móvil y escritorio.
- Cualquier redundancia o discrepancia se consulta al propietario y se mantiene el comportamiento vigente hasta su decisión.
- Colores, tipos y espacios: los que Codex haya decidido (tokens E19, `--fc-*` de esta propuesta o un mapeo entre ambos). No inventes valores.
- Preserva identificadores, `data-*`, nombres accesibles, orden de foco y clases usadas por código o pruebas.
- Nada se activa por defecto sin autorización escrita específica; el piloto se mantiene opcional.
- No muestres cifras de ejemplo: las barras grises o turquesas de las referencias son huecos para valores del motor.
- Accesibilidad: objetivos de 44 px, contraste 4.5:1, controles nativos, `aria-label` en iconos y gráficos.

## Verificación por PR
- Compara con la referencia a 390 px y 1440 px (y 1280 px, como pide el protocolo del piloto). Las pantallas sin referencia de escritorio siguen `PROPUESTA_DISENO.md §6B.1`.
- Claro y oscuro, teclado, sin errores de consola, `tests/tema-tabler.spec.cjs` en verde si afecta al acceso del hogar.
- Capturas antes/después en la PR.
