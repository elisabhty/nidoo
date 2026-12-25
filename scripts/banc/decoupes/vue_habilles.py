"""vue_habilles.py nom habit[,habit…] [ids=…] : tout le monde avec cet habit, en grand (out/<nom>.png + .ids)."""
from chemins import *
import sys
from essai import *
from banc import IDS
nom=sys.argv[1]; bas=tuple(a for a in sys.argv[2].split(',') if a); seuls=[a[4:].split(',') for a in sys.argv[3:] if a.startswith('ids=')]; ids=[i for i in IDS if not seuls or i in seuls[0]]
open(O+nom+'.ids','w').write(','.join(ids)); prep(); e=E(2); e.b.rendre([{'a':banc.avatar(i,porte=bas),'n':''} for i in ids],O+nom+'.png',w=300,cols=8,marge=.12,fond='#6FA98A',attente=280000,noms=False); print(e.b.errs); e.fin()
