# (essai seulement) le vrai Nidoo avec une famille de démo, et son widget « Ma famille » qui montre la même
import json
e=json.load(open('ci/retour/etat.json')); I=e['ids']
p='index.html'; s=open(p).read(); i=s.index('<head>')+6
s=s[:i]+"<script>try{var ok=(localStorage.getItem('nidoo.demo.v2')||'').indexOf('Mamie Jo')>0;if(!ok){localStorage.setItem('essai.semis',(+localStorage.getItem('essai.semis')||0)+1);var d="+json.dumps(e['d'],ensure_ascii=True).replace('</','<\\/')+";for(var k in d)localStorage.setItem(k,d[k])}}catch(x){}</script>"+s[i:]
open(p,'w').write(s)
p='ios/App/NidooWidgets/Donnees.swift'; s=open(p).read()
i=s.index('    static func entree() async -> Entree {'); j=s.index('    /// La suite des instants',i)
s=s[:i]+"""    static func entree() async -> Entree { Entree(date: Date(), etat: .exemple, local: Memoire.local) }
    static func etat() async -> Etat? { .exemple }

"""+s[j:]
for a,b in (('"mamie"',I['Mamie Jo']),('"papa"',I['Papa']),('"lea"',I['Léa'])): s=s.replace('Membre(id: '+a,'Membre(id: "'+b+'"')
open(p,'w').write(s)
p='ios/App/App/NidooPlugin.swift'; s=open(p).read()
a='        guard !chemin.isEmpty else { return }\n'; assert a in s
s=s.replace(a,a+'        NSLog("NIDOOESSAI ouvrir %@ actif %d", chemin, actif == nil ? 0 : 1)\n',1); open(p,'w').write(s)

p='ios/App/App/NidooPlugin.swift'; s=open(p).read()
a='        NidooPlugin.enAttente = nil\n        call.resolve(r)'; assert a in s
s=s.replace(a,'        NSLog("NIDOOESSAI depart rend %@", NidooPlugin.enAttente ?? "-")\n'+a,1); open(p,'w').write(s)
p='ios/App/App/NidooViewController.swift'; s=open(p).read()
a='        switch message.body as? String {\n        case "peint"'; assert a in s
s=s.replace(a,'        NSLog("NIDOOESSAI page %@", (message.body as? String) ?? "?")\n'+a,1); open(p,'w').write(s)
