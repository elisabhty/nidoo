// Ce que l'iPhone a entendu, rangé par l'appli : une tâche, un événement, des courses, un message.
import { readFileSync } from 'node:fs'
import { loadTs } from '../../tests/loadTs.mjs'
const P = await loadTs('src/lib/phrase.ts'), C = await loadTs('src/lib/courses.ts'), T = await loadTs('src/lib/ponctuation.ts')
const membres = [{ id: 'e', display_name: 'Elisa' }, { id: 'l', display_name: 'Léa' }, { id: 'n', display_name: 'Noé' }]
for (const l of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const m = /ESSAI ENTENDU (\S+) \| (.*)/.exec(l); if (!m) continue
  const net = T.texteDicte([{ texte: m[2].trim(), fini: true }]), nom = net.replace(/\.$/, ''); console.log(`\n${m[1]} entendu « ${m[2].trim()} »\n   écrit « ${net} »`)
  for (const genre of ['evenement', 'tache']) { try { const x = P.lirePhrase(nom, { maintenant: new Date(), membres, moi: 'e', repete: true, heures: 'dites' }, genre); console.log(`   ${genre} :`, JSON.stringify({ titre: x.titre, jour: x.jour, heure: x.heure, repete: x.repete, qui: x.qui, kind: x.kind }), P.phraseComprise(x, (id) => membres.find((q) => q.id === id)?.display_name ?? id, genre)) } catch (e) { console.log(`   ${genre} raté`, e.message) } }
  console.log('   courses :', C.decouperListe(nom).map((x) => C.ecrireArticle(C.comprendre(x))).join(' | '))
}
