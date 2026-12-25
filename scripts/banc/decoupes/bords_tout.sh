#!/bin/bash
# bords_tout.sh [id…] : les bords de tout le monde (ou d'eux seuls), dans l'ordre. Repart des images d'avant (le commit DEPART), sans perte ; une seule compression à la fin.
set -e
export CHAINE=1 SEULS="$*"
DEPART="${DEPART:?le commit des images avant ces retouches}"
cd "$(dirname "$0")/../../.."
for i in ${*:-$(git ls-tree --name-only $DEPART public/art/persos/hd/ | grep -v -- '-[a-z]*.webp' | xargs -n1 basename -s .webp)}; do git checkout -q $DEPART -- public/art/persos/hd/$i.webp public/art/persos/hd/$i-c.webp; done; git reset -q
cd scripts/banc/decoupes
for e in bords_mentons bords_calques eclats_reparer bords_hauts restes_blancs bords_pieds liseres_fins ourlets flancs bords_troues; do python3 $e.py ecrire > /tmp/etape.txt; echo "$e : $(tail -1 /tmp/etape.txt | cut -c1-90)"; done
CHAINE= python3 finir.py
