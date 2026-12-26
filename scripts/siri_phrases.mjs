// Un échantillon des phrases dites à Siri, et ce que Nidoo doit répondre : le Mac de GitHub les relit avec le vrai moteur de
// l'iPhone (ci/siri/essais.swift, JavaScriptCore), qui n'est pas celui de nos tests. À relancer quand le cerveau change :
//     node scripts/siri_phrases.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
process.env.TZ = 'Europe/Paris'
const RACINE = new URL('..', import.meta.url)
export const FICHIER = fileURLToPath(new URL('ci/siri/phrases.json', RACINE))
const DITES = [
  ...['plat de pâtes carbonara demain soir', 'demain soir c’est carbonara', 'des tagliatelles à la carbonara dimanche midi', 'une assiette de lasagnes samedi soir', 'un plat de saumon demain', 'carbonara et tiramisu demain soir', 'tartiflette pour quatre personnes lundi', 'des huîtres au réveillon', 'plat de pâtes carbonara', 'ajoute une raclette à mon menu de samedi soir', 'soirée crêpes mercredi'].map((x) => ['repas', x]),
  ...['du fromage râpé', 'et aussi du fromage râpé', 'trois avocats et du lait', 'n’oublie pas des œufs', 'une douzaine d’œufs', '2 kg de pommes', 'ajoute une mangue dans ma liste de courses Nidou', 'il n’y a plus de beurre', 'pâtes carbonara demain soir'].map((x) => ['course', x]),
  ...['rappelle-moi que j’ai dentiste demain à 14 heures 30', 'dentiste demain à midi et demi', 'réunion demain à dix-sept heures trente', 'à 15 heures mercredi j’ai coiffeur', 'un rappel dentiste demain à 9h', 'demain il faut sortir les poubelles', 'rappelle-moi lundi de payer la cantine', 'demande à Léa de ranger sa chambre', 'il faut un avocat', 'casque à ma wishlist', 'Chez Marcel à mes restos dans Niloo', 'pâtes carbonara demain soir', 'on mange chez Mamie dimanche à 12h', 'publie je rentre tard dans le fil', 'judo de Tom', 'un casque', 'dentiste à mon calendrier le 3 janvier à 11h dans Niloo', 's’il te plaît ajoute du pain merci'].map((x) => ['auto', x]),
  ['repas', 'Pâtes carbonara', 'demain soir'], ['repas', 'Plat de pâtes carbonara', 'le 27 décembre 2026'], ['repas', 'Lasagnes', 'euh je sais pas'], ['evenement', 'dentiste', 'demain', '14 heures 30'], ['evenement', 'dentiste', 'demain', 'je sais pas'], ['evenement', 'dentiste', 'lundi', 'quatorze heures'],
  // l'heure d'un autre endroit, et ce qui y ressemble
  ...['dentiste le 5 janvier à 10 h heure de Bangkok', 'dentiste le 5 janvier à 10 heures heure de Paris', 'visio lundi à 9 h heure de New York', 'rappelle-moi le dentiste le 5 janvier à 10 h heure thaïlandaise', 'l’heure du conte mercredi à 10 h', 'week-end à une heure de Paris samedi à 10 h'].map((x) => ['auto', x]),
  ['repas', 'carbonara demain soir', null, null, null, true], ['repas', 'carbonara demain soir', null, null, 'on sera six', true], ['repas', 'carbonara demain soir', null, null, 'comme d’habitude', true], ['repas', 'carbonara demain soir pour 2 adultes et un enfant', null, null, null, true], ['repas', 'plat de pâtes carbonara', 'demain soir', null, 'quatre', true],
]
export function fabriquer() {
  const c = vm.createContext({ console })
  vm.runInContext(readFileSync(new URL('ios/App/Partage/cerveau.js', RACINE), 'utf8'), c)
  const maison = JSON.stringify({ moi: 'e', membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 'l', nom: 'Léa', compte: true }], personnes: 2 })
  return JSON.stringify({ le: '2026-12-26T14:37:00Z', maison, phrases: DITES.map(([genre, texte, quand = null, heure = null, combien = null, demander = false]) => {
    const r = JSON.parse(c.lire(JSON.stringify({ genre, texte, quand, heure, combien, demander, le: '2026-12-26T14:37:00Z' }), maison))
    return { genre, texte, quand, heure, combien, demander, attendu: r.manque ? `?${r.question}` : r.dit }
  }) }, null, 1) + '\n'
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(FICHIER, fabriquer())
