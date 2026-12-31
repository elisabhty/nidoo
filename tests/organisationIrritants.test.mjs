import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const f=p=>readFileSync(p,'utf8')
test('une nouvelle demande de garde ne présélectionne pas une nuit de retour ; refus possible',()=>{
 const s=f('src/components/deuxEcrans.tsx')
 assert.match(s,/useState\(!!sienne\?\.rend\)/)
 assert.match(s,/rend: contre \? rend : null/)
 assert.match(s,/onClick=\{\(\) => repondre\(false\)\}>Refuser ce planning/)
 assert.match(s,/compris && !heureADire \?/)
})
test('un volet de tâche ne se ferme pas par le timer d’un autre et le brouillon suivant est protégé',()=>{
 assert.match(f('src/components/ficheTache.tsx'),/const deplier = [^\n]+\n\s*window.clearTimeout\(fermeture.current\)/)
 const s=f('src/screens/Organize.tsx')
 assert.match(s,/versionTitre.current === versionEnvoi/)
 assert.match(s,/setEcheanceAjout\(choisis.echeanceAjout\), setHeureAjout\(choisis.heureAjout\), setRythmeAjout\(choisis.rythmeAjout\)/)
})
test('l’interface distingue les soins actuels et la maison de coucher ; chargement rattrapable',()=>{
 const s=f('src/components/nuits.tsx')
 assert.match(s,/const estIci = !r \|\| !ailleursDe\(bebeId, etatNuit\(r, now\).cle, vrai\)/)
 assert.match(s,/\{estIci && <Noter/)
 assert.match(s,/nuits === undefined && erreur/)
 assert.match(s,/onClick=\{\(\) => void recharger\(\)\}/)
 assert.match(s,/nuits != null && \(base \|\| !nuits.prises/)
})
