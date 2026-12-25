"""tout.py [id…] : refaire les masques HD (public/art/persos/hd/<id>-m.webp) d'après sources/masques et les figurines. Quatre minutes pour les 82.
Sans rien changer d'autre, il redonne exactement ceux de l'appli (« git diff » reste vide)."""
import subprocess, sys
from chemins import *
ids = sys.argv[1:]
for c in (['matte_tous.py'], ['parts_ecrire.py'], ['peau_parts.py', 'ecrire'], ['chevilles.py']):
    subprocess.run([sys.executable, str(ICI / c[0]), *c[1:], *ids], check=True)
