#!/bin/bash
# Refaire les quatre barbus du 27 déc. 2026 (h21 h22 gm10 h23), de leur planche aux fichiers de l'appli. Une minute et demie.
# Le modèle de détourage (ISNet, 178 Mo) n'est pas dans le dépôt : ISNET=chemin/isnet-general-use.onnx
#  « ./tout.sh essai » s'arrête avant d'écrire dans l'appli.
set -e
ICI="$(cd "$(dirname "$0")" && pwd)"; export BARBES="${BARBES:-/tmp/decoupes/barbes/}"; IDS="h21 h22 gm10 h23"
mkdir -p "$BARBES"/{w/m,petits,out,fermes}; cp "$ICI"/*.json "$BARBES"; cp "$ICI"/visages/* "$BARBES/out/"; cd "$BARBES"
python3 -c "from PIL import Image; Image.open('$ICI/planche-E.webp').convert('RGB').save('E.png')"
python3 "$ICI/decoupe.py" && python3 "$ICI/soin.py" && python3 "$ICI/petites.py" && python3 "$ICI/masques.py"
[ "$1" = essai ] && exit 0
python3 "$ICI/ecrire.py" && python3 "$ICI/declare.py" && python3 "$ICI/../decoupes/tout.py" $IDS && python3 "$ICI/calques.py" && python3 "$ICI/visage.py"
