#!/bin/bash
# Refaire les trois figurines « Deux tresses » (fi8, fa7, f20), de leur planche aux fichiers de l'appli. Une minute et demie.
set -e
cd "$(dirname "$0")"
python3 decoupe.py && python3 petites.py && python3 ecrire.py && python3 ../decoupes/tout.py fi8 fa7 f20 && python3 calques.py && python3 visage.py
