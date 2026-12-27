// Les cas de ci/langues/cas.json : ce que le moteur de l'appli (src/langues/moteur.ts) répond avec les dictionnaires des widgets
// (ios/App/Partage/langue-*.json), pour vérifier que celui de l'iPhone (Langue.swift) répond la même chose. À relancer après
// `node scripts/langues-swift.mjs` :
//   node ci/langues/fabriquer.mjs           (`--voir de` : les lire)
// tests/langues.test.mjs vérifie qu'il est à jour ; .github/workflows/ios.yml, que le Swift dit pareil.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadTs } from '../../tests/loadTs.mjs'
import { dictionnaire } from '../../scripts/langues-dico.mjs'
import { textesSwift } from '../../scripts/langues-swift.mjs'

export const FICHIER = fileURLToPath(new URL('./cas.json', import.meta.url))
const LOCALES = { en: 'en-GB', es: 'es-ES', pt: 'pt-BR', it: 'it-IT', de: 'de-DE' }
/** La maison des essais : ses prénoms ne se traduisent pas. */
const NOMS = ['Léa', 'Noé', 'Tom', 'Papa', 'Mamie Jo', 'Elisa', 'Cannelle', 'Marie-Christine', 'Les Martin']

/** Ce que les widgets composent eux-mêmes. */
const COMPOSEES = `
5 jours · Anniversaire de Léa
Auj. · Piscine de Léa
Demain · Dentiste
Bravo !
Joyeux anniversaire !
Qui allaite ?
Terminé !
Avec qui ?
Papa a gagné !
Coucou Léa !
Retirer Léa ?
Dans 8 jours
Dans 12 jours · Repas chez Mamie
Mamie Jo : Nostalgie
Léa : Au top · Papa : Fatigue
Mamie Jo · contact principal
Papa + ma position
Jeune · encore 26 ♥ pour être adulte
Bébé · encore 3 ♥ pour grandir
encore 1 ♥ pour être adulte
Papa · pour toi · il y a 3 h
Mamie Jo · il y a 12 min
Tom · il y a 2 h
Papa · hier
Un dessin pour toi
Une photo pour nous
Une photo pour toi
Un dessin de Tom
Dessin de Tom. Voir la suivante
Photo de Mamie Jo
te fait un câlin
t’a écrit
Toi et Léa
Toi et Marie-Christine
Allez Elisa !
Envoyé à Mamie Jo
Voir les 5 autres dans NIDOO
Voir les 2 autres choix dans NIDOO
2 votes
1 vote
0 vote
Anniversaire de Léa
Anniversaire de Mamie Joséphine
Anniversaire de Marie-Christine
Dentiste de Léa
Dentiste Tom
Piscine de Léa
Dîner tous ensemble chez Papa
Repas chez Mamie
Vacances à la mer
Réunion parents-profs
Appeler Mamie
Appeler le plombier
Appeler Papa
Sortir les poubelles
Ranger la chambre
Arroser les plantes
Réserver le train
Nourrir Cannelle
Vider le lave-vaisselle
Plier le linge
Payer la cantine
Acheter le cadeau de Papa
Préparer la surprise de Mamie
Je pense à toi pour ton examen, ça va aller !
On mange à 19 h 30 : MAMAN a fait un GRAND gâteau MAGNIFIQUE
Tu as oublié ton écharpe ici, je te la garde bien au chaud !
Je t’aime fort mon cœur
Notre fou rire
On arrive !
On part où cet été ?
On mange quoi ce soir ?
La mer
Chez Mamie
Salade de lentilles
Pâtes bolognaise
Gratin de courgettes
Poulet curry
Rôti de bœuf et pommes grenailles
Escalope panée façon schnitzel
Lait
Lait demi-écrémé
Pain
Pommes · 1,5 kg
Bougies d’anniversaire
Noé arrive chez toi aujourd’hui
Noé rejoint Papa aujourd’hui
Léa et Tom rejoignent Papa aujourd’hui
Noé dort chez Papa ce soir
Noé dort chez toi ce soir
Léa et Tom dorment chez toi ce soir
Chez toi ce soir
Chez Papa ce soir
À 16 h 30, à l’école
Départ vendredi à 16 h 30, à l’école
Départ demain à 18 h
Départ le 13 février à 18 h, chez Papa
Retour demain à 18 h 30
De retour vendredi
De retour vendredi à 18 h, chez Papa
De retour le 13 février à 18 h, chez toi
De retour demain à 9 h
À 18 h, chez Papa
À 18 h, chez toi
Jusqu’au 13 février
Jusqu’à vendredi
jusqu’à demain
jusqu’au 13 février
retour vendredi
retour demain
Aucun relais prévu
Vers Papa
Arrive
à 16 h 30
Aujourd’hui à 16 h 30
Papa attend ta réponse
Papa propose un planning
Papa propose un autre planning
Papa propose un changement
Papa propose deux changements
Ton invitation attend Papa
Pour partager le planning de Noé
Pour partager le planning de Léa et Tom
En attente de la réponse de Papa
Le planning de Noé
Il reste à le choisir avec Papa
Le planning reste à choisir avec Papa
Rien de noté
depuis 12 h
À l’instant
un biberon
une tétée
une tétée, côté gauche
depuis le biberon
depuis la tétée
depuis la tétée, côté droit
1 réveil
3 réveils
Cette nuit : 2 réveils
Cette nuit : 1 réveil
Les nuits de Léa
Les nuits de Léa et Tom
Tu veilles sur Léa
Tu veilles sur Léa et Tom
jusqu’à 3 h
jusqu’à minuit
2 cette nuit
Biberon à 22 h 30
Couche notée à 3 h 05
à 22 h 30
dans 12 min
Papa veille sur Léa jusqu’à 3 h
Papa veille sur Léa et Tom jusqu’à 3 h 30
Papa prend le relais
La nuit est passée
Léa pense à toi
Mamie Jo t’envoie un gros câlin
Anniversaire de Léa · Dans 5 jours
Pas encore de vote : sois le premier
Voir la liste dans NIDOO
Demain midi
Demain soir
Lui envoyer : Câlin
Voir le geste suivant, 2 en attente
Capturer un instant pour Léa
Partager avec Léa
Léa, choisi
2 sur 5
Bonjour !
Lou, biberon
Lou, tétée
Lou, rien de noté
Mariage de Léa et Tom
Dessin pour toi
Photo pour toi
Ce que tu vois par ta fenêtre
Ton petit-déjeuner du jour
vendredi
vendredi 22
le 13 février
1er mars
samedi 13 février
jours
dans
autres
Les Martin
Cabinet du Dr Martin
3 rue des Lilas
Urgences : qui appeler ?
`.trim().split('\n')

export async function fabriquer() {
  const ici = process.env.TZ
  process.env.TZ = 'Europe/Paris'
  const M = await loadTs('src/langues/moteur.ts'), D = await loadTs('src/langues/dates.ts'), J = await loadTs('src/langues/majuscules.ts')
  const textes = [...new Set([...COMPOSEES, ...[...textesSwift().keys()].filter((t) => !/[{}\\|]/.test(t) && /[a-zà-ÿ] [a-zà-ÿ]/.test(t))])], attendu = {}
  for (const l of Object.keys(LOCALES)) {
    const d = Object.fromEntries(Object.entries(JSON.parse(readFileSync(new URL(`../../ios/App/Partage/langue-${l}.json`, import.meta.url), 'utf8'))).filter(([k]) => k[0] !== '#').map(([k, v]) => [k, v.replace(/^‡/, '')]))
    if (l === 'de') J.apprendreNoms(dictionnaire('de')['#noms'])
    const noms = new Set(NOMS), t = M.traducteur(d, () => noms, D.datesDites(LOCALES[l]), (x) => J.sansMajuscule(x, l), () => new Set(), (x) => (l === 'es' ? `«${x}»` : l === 'de' ? `„${x}“` : `“${x}”`))
    attendu[l] = textes.map((x) => t.tr(x).replace(/[\u00a0\u202f]/g, ' '))
  }
  D.datesDites(null)
  if (ici === undefined) delete process.env.TZ; else process.env.TZ = ici
  return JSON.stringify({ noms: NOMS, textes, attendu }, null, 1) + '\n'
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = await fabriquer(), v = process.argv.indexOf('--voir')
  if (v > 0) { const x = JSON.parse(t); x.textes.slice(0, COMPOSEES.length).forEach((y, i) => console.log(`${y}  →  ${process.argv[v + 1].split(',').map((l) => x.attendu[l][i]).join('  |  ')}`)) }
  else { writeFileSync(FICHIER, t); console.log(`${JSON.parse(t).textes.length} textes`) }
}
