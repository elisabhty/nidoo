import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
const f=(name)=>readFileSync(new URL('../src/components/'+name+'.tsx',import.meta.url),'utf8')
test('la variante texte conserve une vraie cible de 44px et ne change pas les boutons principaux',()=>{
 const s=f('ui')
 assert.match(s,/texte: 'bg-transparent text-teinte-fonce'/)
 assert.match(s,/kind === 'texte' \? 'min-h-11 h-full rounded-xl px-2 py-2 text-sous font-semibold \[overflow-wrap:anywhere\]' : 'min-h-\[52px\] rounded-full px-5 py-3 text-corps font-bold'/)
 assert.match(s,/disabled=\{disabled\}/)
})
test('la sortie de jeu garde trois décisions distinctes et un abandon signalé en rouge',()=>{
 const s=f('sortieJeu');assert.match(s,/onClick=\{rester\}>Continuer à jouer/)
 assert.match(s,/sortie.garder && sortie.quitter \? 'grid-cols-2 divide-x/)
 assert.match(s,/partir\(true\)\}>Reprendre plus tard/)
 assert.match(s,/text-\[#ad3035\][^\n]+partir\(false\)/)
 assert.match(s,/if \(!sortie \|\| verrou.current \|\| sortie.occupe\) return/)
})
test('les réponses aux attentions restent distinctes sans envoyer un geste par défaut',()=>{
 const s=f('sheets');assert.match(s,/onClose \? 'grid-cols-2 divide-x divide-trait'/)
 assert.match(s,/<Btn kind="texte" disabled=\{enCours\} onClick=\{\(\) => void avancer\(\)\}>/)
 assert.match(s,/<Btn kind="texte" onClick=\{onClose\} disabled=\{enCours\}>Revoir plus tard/)
 assert.match(s,/onClick=\{\(\) => void avancer\(true\)\}/)
})
test('l’envoi de la question reste dominant et garder le brouillon est toujours possible',()=>{
 const s=f('defis');assert.match(s,/<Btn type="submit" className="mt-3" disabled=\{!pret/)
 assert.match(s,/<Btn type="button" kind="texte" className="mt-1" onClick=\{\(\) => void fermer\(true\)\}/)
 assert.match(s,/Le brouillon reste sur cet appareil\./)
})
test('la supérette garde le prix et le chemin de retour sans deux gros boutons concurrents',()=>{
 const s=f('centre');assert.match(s,/Acheter · \$\{cout\} étoiles/)
 assert.match(s,/reserve \? 'grid-cols-1' : 'grid-cols-2 divide-x divide-trait'/)
 assert.match(s,/<Btn kind="texte" onClick=\{onBrowse\} disabled=\{enCours\}>Voir toute la supérette/)
 assert.match(s,/!reserve && <Btn kind="texte" onClick=\{onClose\} disabled=\{enCours\}>\{achat.retour\}/)
})
