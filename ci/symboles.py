# chaque fonction d'iOS demandée par l'extension existe-t-elle dans l'iOS 26 ?
import re,sys,glob,os
sdk=sys.argv[2]; T={}
def charger(nom):
    if nom in T: return T[nom]
    c=set()
    for r in ('System/Library/Frameworks','System/Library/PrivateFrameworks','System/Library/SubFrameworks'):
        for f in glob.glob(f'{sdk}/{r}/{nom}.framework/{nom}.tbd'): c|=lire(f)
    for f in glob.glob(f'{sdk}/usr/lib/**/{nom}.tbd',recursive=True)+glob.glob(f'{sdk}/usr/lib/**/lib{nom}.tbd',recursive=True): c|=lire(f)
    T[nom]=c; return c
def lire(f): return set(re.findall(r"[_$][A-Za-z0-9_$.]+",open(f,errors='ignore').read()))
tout=set()
for f in glob.glob(sdk+'/**/*.tbd',recursive=True): tout|=lire(f)
print(len(tout),'noms dans',sdk); n=0
for l in open(sys.argv[1]):
    m=re.search(r'\(undefined\)( weak)? external (\S+)(?: \(from (\S+)\))?',l)
    if not m: continue
    n+=1
    if m.group(2) not in tout: print('ABSENT',(m.group(1) or ' FORT'),m.group(2),m.group(3))
print(n,'demandes')
