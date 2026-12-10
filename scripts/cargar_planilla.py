#!/usr/bin/env python3
"""Del Excel a la base de datos: sube una planilla CSV a Supabase (tabla registros).

Uso: SUPABASE_URL=... SUPABASE_KEY=<publishable key> python3 scripts/cargar_planilla.py [planilla.csv]
CSV: equipo,tipo,fecha_intervencion  (fecha YYYY-MM-DD, o HOY / AYER / HACE_N para la demo).
"""
import csv, datetime, json, os, sys, urllib.request
from zoneinfo import ZoneInfo

URL, KEY = os.environ["SUPABASE_URL"].rstrip("/"), os.environ["SUPABASE_KEY"]
HEADERS = {"apikey": KEY, "Authorization": f"Bearer {KEY}", "Content-Type": "application/json"}


def pedir(metodo, ruta, cuerpo=None):
    req = urllib.request.Request(f"{URL}/rest/v1/{ruta}", method=metodo, headers=HEADERS,
                                 data=json.dumps(cuerpo).encode() if cuerpo is not None else None)
    with urllib.request.urlopen(req) as r:
        return json.loads(r.read() or "null")


def fecha(valor, hoy):
    v = valor.strip().upper()
    if v == "HOY":
        return hoy.isoformat()
    if v == "AYER":
        return (hoy - datetime.timedelta(days=1)).isoformat()
    if v.startswith("HACE_"):
        return (hoy - datetime.timedelta(days=int(v[5:]))).isoformat()
    return datetime.date.fromisoformat(valor.strip()).isoformat()


def filas(ruta, equipos, hoy):
    with open(ruta, newline="", encoding="utf-8") as f:
        for fila in csv.DictReader(f):
            yield {"equipo_id": equipos[fila["equipo"].strip()], "tipo": fila["tipo"].strip(),
                   "fecha_intervencion": fecha(fila["fecha_intervencion"], hoy)}


if __name__ == "__main__":
    ruta = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "planilla-ejemplo.csv")
    hoy = datetime.datetime.now(ZoneInfo("America/Santiago")).date()
    equipos = {e["nombre"]: e["id"] for e in pedir("GET", "equipos?select=id,nombre")}
    datos = list(filas(ruta, equipos, hoy))
    pedir("POST", "registros", datos)  # un solo POST con todas las filas; el trigger calcula días y puntos
    print(f"{len(datos)} registros cargados desde {ruta}")
    for r in pedir("GET", "resumen_equipos?select=nombre,registros_mes,puntos_mes,salud&order=equipo_id"):
        print(f"  {r['nombre']}: {r['registros_mes']} registros, {r['puntos_mes']} 💧, salud {r['salud']} %")
