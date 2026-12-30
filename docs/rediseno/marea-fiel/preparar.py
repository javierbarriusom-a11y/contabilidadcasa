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

rutas = set()
Secciones().feed((dest.parents[2] / "index.html").read_text())
mapas = []
for nombre, archivo in [("escritorio", "maqueta-escritorio.html"), ("movil", "maqueta-movil/app.html")]:
    html = (ref / archivo).read_text()
    html = html.replace("if(MOVIL)arrancaM();", "if(MOVIL)arranca();").replace("function avisa(){", "function avisa(){return;")
    html = html.replace("</head>", "<style>.pb{display:none!important}</style></head>")
    tabla = html.split("const RUT=`")[1].split("`")[0].splitlines()
    mapas.append({fila.split("|")[0]: fila.split("|")[2] for fila in tabla})
    # El panel se inserta en la última sección de Hoy. Conserva los eventos de la referencia.
    inicio = html.rindex("V.Hoy=()=>")
    pos = html.index("</section></div>`};", inicio)
    panel = """<details class="hoja" style="margin-top:16px;text-align:left">
    <summary style="cursor:pointer;font-weight:700;padding:8px 0">Ver todo el detalle</summary>
    <p class="s">Origen del disponible · Datos de ejemplo</p>
    <p>Saldo de partida <b>${E(tot())}</b></p>
    <p>Mínimo previsto el ${fC(hoy().m)} <b>${E(hoy().min)}</b></p>
    <p>Suelo protegido <b>${E(S.suelo)}</b></p>
    <p>Disponible hasta cobrar <b>${E(hoy().disp)}</b></p>
    <div class="chips">${ir('Mes','Plan')}${ir('Caja y previsión','Prevision')}${ir('Agenda','Agenda')}${ir('Patrimonio','Patrimonio')}${ir('Deuda','Deuda')}${ir('Seguimiento','Bandeja')}</div>
    </details>"""
    html = html[:pos] + panel + html[pos:]
    (dest / (nombre + ".html")).write_text(html.replace("<title>", "<title>DEMO · ", 1))

filas = ["# Cobertura inicial de rutas", "", "Secciones estáticas y rutas declaradas en cada maqueta. Una coincidencia de nombre aún requiere verificar acciones, estados y resultados. Las rutas adicionales pueden ser alias o accesos dinámicos.", "", "|Ruta|Sección en index.html|Escritorio|Móvil|", "|---|---|---|---|"]
for ruta in sorted(rutas.union(*mapas)):
    filas.append("|" + "|".join([ruta, "Sí" if ruta in rutas else "Revisar", *[m.get(ruta, "Sin asignar") for m in mapas]]) + "|")
(dest / "RUTAS.md").write_text("\n".join(filas) + "\n")
print(len(rutas), [len(m) for m in mapas], sorted(rutas.difference(*mapas)))
