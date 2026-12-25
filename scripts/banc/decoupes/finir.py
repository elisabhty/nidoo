"""finir.py : au bout de la chaîne (CHAINE=1), chaque figurine et chaque planche retouchée est comprimée, une seule fois."""
from chemins import *
import sys
from fraicheur import *
from banc import IDS
import subprocess
A=DEPOT+'public/art/persos/hd/'; n=0
for i in IDS:
    for s in ('','-c'):
        p=A+f'{i}{s}.webp'; r=open(p,'rb').read(60)
        if b'VP8L' in r: a=lis(p); garde(p,a); n+=1
print(n,'images comprimées')
