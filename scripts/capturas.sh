#!/usr/bin/env bash
# Capturas de la app con Chrome headless (requiere `next start -p 3457` corriendo)
# Uso: bash scripts/capturas.sh <carpeta destino>
OUT="$1"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
U=http://localhost:3457
cap() { # archivo ruta [ancho alto]
  local perfil; perfil=$(mktemp -d)
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-prefers-reduced-motion --user-data-dir="$perfil" \
    --force-device-scale-factor=2 --window-size="${3:-1440},${4:-900}" \
    --virtual-time-budget=30000 --screenshot="$OUT/$1" "$U$2" >/dev/null 2>&1
  rm -rf "$perfil"; echo "$1"
}
cap 01_resumen.png "/?p=0"
cap 02_simulacion.png "/simulacion?p=0"
cap 03_sim_dividendos.png "/simulacion?p=2"
cap 04_sim_sin_clientes.png "/simulacion?p=3"
cap 05_sim_voluntario.png "/simulacion?p=4"
cap 06_escenarios.png "/escenarios?p=0"
cap 07_conviene.png "/conviene?p=0"
cap 08_riesgo.png "/riesgo?p=0"
cap 09_van_tir.png "/proyecto?p=0"
cap 10_supuestos.png "/supuestos?p=0"
cap 11_panel.png "/simulacion?p=0" 1440 2700
