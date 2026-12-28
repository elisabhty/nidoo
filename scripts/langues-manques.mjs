// « npm run langues » : les textes français du code que les dictionnaires ne connaissent pas encore (ils s'afficheraient en
// français au milieu d'un écran anglais). À lancer après avoir écrit un nouvel écran ; les lignes se traduisent dans
// src/langues/textes/complements.tsv (français, en, es, pt, it, de, séparés par des tabulations). Quelques fausses pistes
// restent possibles (un nom de police, un mot que l'appli comprend sans le dire).
import '../tests/langueNode.mjs'
import { dictionnaire } from './langues-dico.mjs'
import { normal, tout } from './langues-extraire.mjs'
const { traducteur } = await import('../src/langues/moteur.ts')
const { datesDites } = await import('../src/langues/dates.ts')

const T = traducteur(dictionnaire('en'), () => new Set(['Léa']), datesDites('en-GB'), (t) => t, () => new Set(), (t) => `“${t}”`)
const FRANCAIS = /[àâçéèêëîïôùûœ’«]|\b(?:le|la|les|un|une|des|du|de|et|ton|ta|tes|dans|avec|sur|ce|pour|est|pas|en|au|rien|jours?|nuit|maison|demain|hier|ouvre|ajouter?|touche|modifier|retour|voir|son|sa|mon|ma|mes|tu|je|il|elle|on|nous|vous|qui|que|plus|tout|toute|tous)\b/i
/** Des listes de mots compris, jamais affichées. */
const MUETS = /^lib\/(lirePeriodes|besoin|categories|categoriesTaches|fuseauDit|courses|accents|demande|calendrier|adresses|ticket|ponctuation|exportAgenda|humeurDite|classeur|garde|emballages|ciel|dictee|recettesLien|nomsLieux|normaliser|cuisine|regimes|reperesRecettes|prixIngredients|elision|coursesLien|cerveau|budget|vacances|pays|scenesVivantes|share|tirageJeux)/
/** Un mot resté tel quel dans la phrase anglaise, qu'aucune ligne anglaise ne connaît : du français à moitié traduit. */
const DICO = dictionnaire('en'), decouper = (t) => t.replace(/[\ue100-\ue1ff]/g, ' ').match(/[a-zA-ZÀ-ÿœŒ]+/g) ?? []
const anglais = new Set(Object.values(DICO).flatMap((y) => decouper(y).map((x) => x.toLowerCase())))
const RESTE = /«|\b(?:le|la|les|une|des|du|de|et|ta|tes|dans|avec|sur|ce|est|au|je|il|elle|nous|vous|qui|que)\b/i
const propre = (y) => y !== null && decouper(y.replace(/“[^”]*”/g, ' ')).every((x) => x === 'Léa' || anglais.has(x.toLowerCase())) && !RESTE.test(y.replace(/“[^”]*”/g, ' '))
const essais = [(s) => s.replace(/\{\d+\}/g, '\ue100'), (s) => s.replace(/\{\d+\}/g, '3'), (s) => s.replace(/\{\d+\}/g, 'Léa'), (s) => s.replace(/\{\d+\}/g, 'demain'),
  (s) => s.replace(/^\{\d+\}/, '').replace(/\{\d+\}$/, '').trim(), (s) => s.replace(/^\{\d+\}/, '\ue100').replace(/\{\d+\}$/, '\ue101').replace(/\{\d+\}/g, 'Léa')]
/** Des bouts de phrase que l'appli assemble (la phrase entière est traduite), et ce qui n'est pas du texte. */
const BOUTS = new Set(['MA-EH', 'IL-PS', 'AU-KI-NR-TV', 'l’autre', 'ajoute', 'sur', 'pas', 'qui', 'les', 'Retirer ton cœur de', 'Le {0}', 'À{0}', 't’appelle', 'réseau', 'n’ont', 'connaît', '{0} est', 'nous', 'Par {0}, le', 'Le', 'ton', 'ouvre', 'est', 'à la f{0}', 'en-CA', 'en-GB', 'l’enfant', '1er {0} à {1} h {2}', 'usqu’au {0}', 'fusée', 'et te rejoint le {0}', 'scénarios', 'Tous les {0}s', 'Tous les ans, le 1er {0}', 'Semaine du 1er {0}', 'arrivé le 1er {0}', 'Ce soir, à 19{0}h', 'Aé’', '{0}Écrite par toi · modifiée {1}', '{0}Écrite par {1} · modifiée {2}', '{0} article{1}, en PDF', '{0} tâche{1} à cocher, en PDF', '{0} événement{1} à venir, d’un seul coup', 'Tadam… jolie récompense !', 'Failed to fetch (settings)', 'Store manquant'])
const PAS_DU_TEXTE = /sans-serif|^\[data-|^precision |^nuit\/porte|Plus Jakarta|^Dis Siri, .*\|/
/** « Longue barbe noire » : ni accent ni petit mot, mais une phrase d'écran, avec un mot que l'anglais ne connaît pas. */
const ecran = (t) => /^(?:\{\d+\} ?)?[A-ZÀ-Ý][a-zà-ÿœ]+(?:[ ,’'(-][\wÀ-ÿœ{}()’,.!?: -]*)$/.test(t) && decouper(t).some((x) => x.length > 2 && !anglais.has(x.toLowerCase()))
/** Une phrase composée (`${nom} réfléchit…`) n'a pas d'élément à côté de quoi traduire le reste : il faut sa ligne entière. */
const entieres = [['3', '3'], ['Léa', 'Léa'], ['demain', 'demain'], ['Léa', '3'], ['3', 'Léa'], ['Léa', 'demain'], ['demain', 'Léa'], ['Léa', '18 h'], ['demain', '18 h'], ['lait', 'lait']].map(([a, b]) => (s) => s.replace('{0}', a).replace(/\{\d+\}/g, b))
entieres.push((s) => s.replace(/(\S)\{\d+\}$/, '$1'))   // (« … un instant.{0} » : une phrase de plus, ou rien)
const dite = (x) => (x.genre !== 'écran' && /\{\d/.test(x.t) ? entieres : essais).some((f) => propre(T.phrase(normal(f(x.t)))))
const l = tout().filter((x) => !MUETS.test(x.f[0]) && !BOUTS.has(x.t.trim()) && !PAS_DU_TEXTE.test(x.t) && (FRANCAIS.test(x.t.replace(/\{\d+\}/g, ' ')) || ecran(x.t)) && !dite(x))
for (const x of l) console.log(`${x.f[0]}\t${x.t.replace(/\n/g, '\\n').slice(0, 220)}`)
console.log(`${l.length} textes à traduire`)
