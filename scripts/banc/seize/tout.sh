#!/bin/bash
# Refaire les seize figurines du 27 déc. 2026 (f21 h20 fa8 fi9 gi8 gf7 gm7 b7 fi10 gi9 gf8 gm8 b8 ga7 gf9 gm9), de leurs quatre planches aux fichiers de l'appli.
# Quatre minutes. Le modèle de détourage (ISNet, 178 Mo) n'est pas dans le dépôt : ISNET=chemin/isnet-general-use.onnx
#  « ./tout.sh essai » s'arrête avant d'écrire dans l'appli.
set -e
ICI="$(cd "$(dirname "$0")" && pwd)"; export SEIZE="${SEIZE:-/tmp/decoupes/seize/}"; IDS="f21 h20 fa8 fi9 gi8 gf7 gm7 b7 fi10 gi9 gf8 gm8 b8 ga7 gf9 gm9"
mkdir -p "$SEIZE"/{w/m,petits,out,fermes}; cp "$ICI"/*.json "$SEIZE"; cp "$ICI"/visages/* "$SEIZE/out/"; cd "$SEIZE"
python3 -c "from PIL import Image; [Image.open('$ICI/planche-'+a+'.webp').convert('RGB').save(a+'.png') for a in 'ABCD']"
python3 "$ICI/decoupe.py" && python3 "$ICI/soin.py" && python3 "$ICI/petites.py" && python3 "$ICI/masques.py"
[ "$1" = essai ] && exit 0
python3 "$ICI/ecrire.py" && python3 "$ICI/declare.py" && python3 "$ICI/../decoupes/tout.py" $IDS && python3 "$ICI/calques.py" && python3 "$ICI/visage.py"
