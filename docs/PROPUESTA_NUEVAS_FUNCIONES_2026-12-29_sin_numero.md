# Diez propuestas · 29/12/2026 · sin número

Procedencia: Claude Code, al terminar el P0 de cuentas. Contrastadas con el código de la rama y el backlog. **Sin número N** hasta resolver A1–A4 y B1–B10. Ninguna se construye sin el «sí» del propietario; Codex decide orden y UX.

## Análisis crítico

- **La V1 está a 9 de 16 objetivos.** Añadir pantallas ahora no la acerca. Cinco de estas diez cierran riesgos de la propia V1 y ninguna añade una sección.
- **La app falla en los bordes.** Los fallos de hoy salen con mala cobertura, dos pestañas o el servidor lento: justo cuando se usa el móvil.
- **El backlog no baja.** El 20/12 había 78 filas N abiertas, 9 piezas PV y 10 sin numerar, y las tandas del 20/12 y el 22/12 siguen sin decidir. Recomiendo **no abrir otra tanda** hasta decidir los recortes del 20/12.

## Propuestas

En todas: 390 px primero, objetivos táctiles de 44 px, teclado y foco visible, estado en texto anunciado y nunca solo por color.

| # | Propuesta y sección | Problema | Recorrido y estados | Aceptación | Voto |
|---|---|---|---|---|---|
| 1 | **Formularios que nunca pierden lo escrito** · Deuda, Escenarios | Enviar antes de que cargue la pantalla borra el contrato sin avisar (reproducido). | El botón dice «Guardando…», espera la descarga y guarda. Si falla: «No se ha guardado. Reintentar», con lo escrito intacto. | Con descarga de 6 s o cortada, cero envíos perdidos y uno solo guardado. | **P0**, corrección |
| 2 | **Salir solo de este dispositivo** · Ajustes › Nube | «Salir» cierra también el otro teléfono y, con el servidor colgado, no responde. | «Salir» actúa al momento. Aparte, «Cerrar en todos los dispositivos», con confirmación. Sin red: sale aquí y lo dice. | Salir en A no afecta a B. Con el servidor parado, menos de 1 s. | **P0**, con la puerta |
| 3 | **¿Está listo este dispositivo?** · Ajustes › Uso de la app | Activar la separación a ciegas puede dejar datos sin dueño. | Comprobación de solo lectura: dueño, cambios sin subir, justificantes sin titular y espacio. Resultado: «Listo» o qué falta. Se retira tras activar. | No escribe nada. Detecta cada caso en un dispositivo preparado. | **P0**, previa a activar |
| 4 | **Copia obligatoria antes de separar** · entrada | Hay aviso de copia antigua, pero no se exige antes de un cambio así. | «Descargar copia y continuar» y «Ahora no», que deja todo como estaba. | Sin copia comprobada no se separa. La copia se restaura en un perfil limpio. | **P1** |
| 5 | **Lo que se queda sin subir, antes de salir** · Ajustes › Nube | Al salir no se dice qué queda pendiente en el dispositivo. | «Hay cambios sin subir. Se guardan aquí para cuando vuelvas.» Botones: Subir y salir, Salir, Cancelar. Sin pendientes no aparece. | La frase coincide con la bandeja. Volver a entrar los conserva. | **P1** |
| 6 | **Cuentas en este dispositivo** · Ajustes | Lo apartado ocupa sitio y nadie lo ve. | Lista: esta cuenta, otras apartadas (sin cifras ni nombres) y datos sin titular, con su tamaño. Borrar pide entrar en esa cuenta. Vacío: no se muestra. | Desde B no se lee ni se borra nada de A. | **P2**, tras activar |
| 7 | **Recuperar justificantes antiguos** · Registrar › Bandeja | Quedarán ocultos al separar. | «3 justificantes de antes. 2 son de este libro.» Recuperar esos; el resto sigue guardado. Deshacer. | Solo se recupera si el identificador está en el libro acreditado. | **P1**, antes de conectar |
| 8 | **Abrir sin esperar al servidor** · arranque | La puerta suma unos 0,46 s en local, más la red. | Con permiso reciente se abre y se valida detrás. Si el servidor rechaza, se cierra. | Hoy no tarda más que ahora. Un rechazo cierra sin subir nada. | **P2**, **cambia lo decidido**: requiere al propietario |
| 9 | **Modo de prueba de mala cobertura** · CI | Los fallos de hoy no los veía ninguna prueba. | Un repaso con descargas lentas, cortes y dos pestañas sobre los recorridos de la V1. | Detecta el fallo de la propuesta 1 si se reintroduce. Menos de 5 min. | **P1** |
| 10 | **Prueba guiada en el iPhone** · Ajustes › Uso de la app | iPhone real sigue «sin comprobar» en varias entregas. | Lista de seis pasos con «Bien / Mal» y copiar resultado, sin importes. Se puede dejar y seguir. | El propietario la completa en 5 min sin ayuda. | **P2** |

## Dependencias y riesgos

- 3, 4 y 7 van **antes** de activar el P0; 6, después. 2 depende de la decisión sobre «Salir».
- 8 contradice «si el servidor la rechaza, se bloquea» durante un instante. Mi voto es medir primero con red real y descartarla si la espera no molesta.

## Qué retira o pliega

- La 9 absorbe «Prueba de la carrera al abrir desplegables» (22/12).
- La 1 cierra la fila QA1 si se aprueba.
- La 10 se pliega en el informe de N26, sin tarjeta nueva.
- Siguen esperando los recortes del 20/12: plegar N74, N88, N153 y N150; cerrar N76 y N114; descartar N80 y N127.
