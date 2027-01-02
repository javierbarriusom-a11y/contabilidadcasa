"""Genera dos demos locales y contrasta las secciones estáticas con el mapa de las maquetas."""
import re
from pathlib import Path
from html.parser import HTMLParser

dest = Path(__file__).resolve().parent
ref = dest.parent / "propuesta-marea-2026-12-28"
class Secciones(HTMLParser):
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "view-section" in a.get("class", "").split() and a.get("id"):
            rutas.add(a["id"])


PRIVACIDAD = [
    ("oculto:false,precio", "oculto:leeOculto(),precio"),
    ("const v=SLUG[location.hash.slice(1)]||S.v;", "S.oculto=S.oculto||leeOculto();const v=SLUG[location.hash.slice(1)]||S.v;"),
    ("if(MOVIL)trasM();anima()}", "if(MOVIL)trasM();privacidad(S.oculto);anima()}"),
    # El interruptor puede estar en la barra lateral, fuera de la vista.
    ("(da&&$(`#vista [data-a=\"${CSS.escape(da)}\"]`));",
     "(da&&$(`${a.closest('.nav')?'.nav':'#vista'} [data-a=\"${CSS.escape(da)}\"]`));"),
    # Safari no enfoca un botón al pulsarlo: el foco se pone a propósito.
    ("ocultar(){S.oculto=!S.oculto},",
     "ocultar(_,el){const zona=el?.closest('.nav')?'.nav':'#vista';S.oculto=!S.oculto;re();if(el)$(zona+' [data-a=\"ocultar\"]')?.focus({preventScroll:true});return 1},"),
    ("aj(k,el){S[k]=el.checked;re()},",
     "aj(k,el){S[k]=el.checked;re();document.getElementById('aj-'+k)?.focus({preventScroll:true})},"),
    ("()=>{S.oculto=true;re()}]",
     "()=>{S.oculto=true;re();($('#vista [data-a=\"busca\"]')||$('.nav [data-a=\"busca\"]'))?.focus({preventScroll:true})}]"),
    # El historial se guarda con la cifra; ocultarla es cosa de la pantalla.
    ("const E=(n,s)=>S.oculto?'•••• €':(", "const E=(n,s)=>S.oculto?'•••• €':eur(n,s),eur=(n,s)=>("),
    ("`recibida, ${E(S.cimp[j])}`:S.cidx", "`recibida, ${eur(S.cimp[j])}`:S.cidx"),
]

rutas = set()
Secciones().feed((dest.parents[2] / "index.html").read_text())
mapas = []
for nombre, archivo in [("escritorio", "maqueta-escritorio.html"), ("movil", "maqueta-movil/app.html")]:
    html = (ref / archivo).read_text()
    html = html.replace("if(MOVIL)arrancaM();", "if(MOVIL)arranca();").replace("function avisa(){", "function avisa(){return;")
    html = html.replace("</head>", "<style>.pb{display:none!important}#detalle-hoy details{border-top:1px solid var(--lin);padding:6px 0}#detalle-hoy details summary{cursor:pointer;font-weight:650;padding:12px 0}#detalle-hoy details p{margin:8px 0}#detalle-hoy .chips{flex-wrap:wrap}</style></head>")
    tabla = html.split("const RUT=`")[1].split("`")[0].splitlines()
    mapas.append({fila.split("|")[0]: fila.split("|")[2] for fila in tabla})
    # La Agenda tiene 45 días y Hoy solo 18. Volver conserva la fecha original.
    entrada = "function go(v,atras){"
    salida = "ev('ver:'+v)}"
    assert html.count(entrada) == html.count(salida) == 1
    html = html.replace(entrada, """let desdeHoy=false;
function go(v,atras){
  const volverAlDia=desdeHoy && S.v==='Agenda' && v==='Hoy';
  desdeHoy=S.v==='Hoy' && v==='Agenda';
  if(desdeHoy) S.dag=S.dia;
""").replace(salida, """ev('ver:'+v);
  if(desdeHoy || volverAlDia){
    const fecha=document.getElementById(desdeHoy?'dag':'dia');
    if(fecha){fecha.focus({preventScroll:true});fecha.scrollIntoView({block:'center',behavior:'instant'})}
  }
}""")
    # El panel se inserta en la última sección de Hoy. Conserva los eventos de la referencia.
    inicio = html.rindex("V.Hoy=()=>")
    pos = html.index("</section></div>`};", inicio)
    panel = """<details id="detalle-hoy" class="hoja" style="margin-top:16px;text-align:left">
    <summary style="cursor:pointer;font-weight:700;padding:8px 0">Ver todo el detalle</summary>
    <p class="s">Datos de ejemplo · 28 de diciembre</p>
    <details open><summary>Hoy · Origen del disponible</summary>
    <p>Saldo de partida <b>${E(tot())}</b></p>
    <p>Mínimo previsto el ${fC(hoy().m)} <b>${E(hoy().min)}</b></p>
    <p>Suelo protegido <b>${E(S.suelo)}</b></p>
    <p>Disponible hasta cobrar <b>${E(hoy().disp)}</b></p>
    ${ir('Abrir agenda','Agenda')}</details>
    <details><summary>Mes</summary>
    <p>Gasto previsto en diciembre <b>${E(G)}</b></p>
    <p>${S.imp?'Extracto importado en la demo':'Falta el extracto de diciembre'}</p>
    <div class="chips">${ir('Plan del mes','Plan')}${ir('Importar extracto','Importar')}</div></details>
    <details><summary>Caja</summary>
    <p>Reserva protegida <b>${E(RES)}</b></p>
    <p>Margen sobre el suelo en el día más justo <b>${E(hoy().disp)}</b></p>
    <div class="chips">${ir('Previsión','Prevision')}${ir('Agenda','Agenda')}</div></details>
    <details><summary>Patrimonio y deuda</summary>
    <p>Consulta los activos, los préstamos y sus condiciones.</p>
    <div class="chips">${ir('Patrimonio','Patrimonio')}${ir('Deuda','Deuda')}${ir('Contratos','Contratos')}</div></details>
    <details><summary>Seguimiento</summary>
    <p>${S.reglaOk?'Regla de ahorro confirmada':'Pendiente decidir el destino del ahorro'}</p>
    <p>Ingresos pendientes de respuesta <b>${S.cob.filter(x=>!x).length}</b></p>
    <p>Movimientos por clasificar <b>${dudas().length}</b></p>
    <div class="chips">${ir('Revisar decisión','Decidir')}${ir('Abrir bandeja','Bandeja')}</div></details>
    </details>"""
    html = html[:pos] + panel + html[pos:]
    # La revisión Marea 2 amplía las funciones de vista antes del arranque.
    inicio_app = "function arranca(d)"
    assert html.count(inicio_app) == 1
    vistas = [(dest / "fragmentos" / (f + ".js.txt")).read_text()
              for f in ("agenda", "control", "kpi", "privacidad")]
    html = html.replace(inicio_app, "\n".join([*vistas, inicio_app]))
    # Cifras ocultas: estado persistente, revisión del documento y foco en el control usado.
    for antes, despues in PRIVACIDAD:
        assert html.count(antes) == 1, antes
        html = html.replace(antes, despues)
    (dest / (nombre + ".html")).write_text(html.replace("<title>", "<title>DEMO · ", 1))

filas = ["# Cobertura inicial de rutas", "", "Secciones estáticas y rutas declaradas en cada maqueta. Una coincidencia de nombre aún requiere verificar acciones, estados y resultados. Las rutas adicionales pueden ser alias o accesos dinámicos.", "", "|Ruta|Sección en index.html|Escritorio|Móvil|", "|---|---|---|---|"]
for ruta in sorted(rutas.union(*mapas)):
    filas.append("|" + "|".join([ruta, "Sí" if ruta in rutas else "Revisar", *[m.get(ruta, "Sin asignar") for m in mapas]]) + "|")
(dest / "RUTAS.md").write_text("\n".join(filas) + "\n")
print(len(rutas), [len(m) for m in mapas], sorted(rutas.difference(*mapas)))
