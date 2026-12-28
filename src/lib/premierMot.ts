// La toute première notification (Elisa, 26 déc.) : « C'est noté ! Je te rappellerai d'appeler le dentiste demain. » Elle ne promet que
// ce que l'iPhone fera vraiment : à l'heure dite, sinon le matin du jour, à 9 h (lib/rappelsRegles.ts). Sans jour, ou confiée à un proche, elle dit où
// retrouver la tâche. Sans le téléphone : testé à part.
import { aplatir, JOUR_DIT, SONT_INFINITIFS, verbeJe } from './phrase'

/** Les verbes par lesquels une chose à faire commence souvent, en plus de ceux de la maison. Un mot inconnu n'est pas pris pour un
 *  verbe (« Goûter de Léa », « Courrier ») : il se dit entre guillemets, et c'est toujours juste. */
const AUTRES = new Set('aller venir voir revoir lire relire dire redire tenir obtenir penser songer oublier essayer tester jouer nager courir marcher partir rentrer revenir passer repondre relancer telephoner ecrire recopier classer archiver scanner photocopier declarer remplir payer regler rembourser virer transferer resilier annuler reporter deplacer decaler creer fabriquer construire coudre tricoter dessiner colorier peindre vendre donner offrir souhaiter feter preparer rechauffer decongeler congeler mijoter rotir griller petrir melanger eplucher hacher servir manger boire racheter echanger retourner comparer mesurer visiter rencontrer retrouver rejoindre raccompagner deposer attendre reveiller lever border changer vacciner soigner masser moucher brosser peigner coiffer couper raser maquiller parfumer deguiser aspirer balayer epousseter depoussierer frotter rincer essorer etendre desherber semer rempoter ratisser bouturer deneiger deboucher percer visser devisser accrocher decrocher brancher debrancher allumer eteindre charger recharger sauvegarder supprimer mettre remettre enlever prevoir planifier programmer noter ajouter inscrire desinscrire valider envoyer renvoyer rendre reprendre rapporter emprunter preter louer assurer immatriculer controler purger isoler ramoner entretenir suivre apprendre reviser reciter entrainer etudier corriger relier expliquer discuter parler demander savoir faire refaire defaire'.split(' '))
const estVerbe = (mot: string) => SONT_INFINITIFS.has(aplatir(mot)) || AUTRES.has(aplatir(mot))
/** Devant une voyelle ou un h muet : « d'habiller », mais « de hacher ». */
const ELIDE = /^(?:[aeiouyœæ]|h(?!ach|iss|eurt|url|a[iï]|auss|arcel|arnach|al))/i
/** C'est à elle qu'on parle : « ma mère » devient « ta mère ». */
const aToi = (t: string) =>
  t.replace(/(^|[\s’'])(mon|ma|mes|moi|notre|nos)(?![a-zà-ÿ])/gi, (_, a: string, m: string) => a + ({ mon: 'ton', ma: 'ta', mes: 'tes', moi: 'toi', notre: 'votre', nos: 'vos' } as Record<string, string>)[m.toLowerCase()])

/** « 18 h », « 18 h 30 » */
export const heureDe = (h: string) => `${Number(h.slice(0, 2))}\u00a0h${h.slice(3) === '00' ? '' : `\u00a0${h.slice(3)}`}`

export function premierMot(dite: { titre: string; jour: string | null; heure?: string; autre?: boolean }, maintenant = new Date()): { titre: string; texte: string } {
  const titre = 'C’est noté\u00a0!', dit0 = dite.titre.trim().replace(/[\s.!?…]+$/, '')
  const jour = dite.jour?.slice(0, 10)
  if (!jour || dite.autre || new Date(`${jour}T${dite.heure ?? '09:00'}:00`) <= maintenant) return { titre, texte: `Tu retrouveras «\u00a0${dit0}\u00a0» dans ${dite.autre ? 'les tâches de la maison' : 'tes tâches'}.` }
  const quand = `${JOUR_DIT(jour, maintenant)}${dite.heure ? ` à ${heureDe(dite.heure)}` : ''}`
  // « Appelle le dentiste », dit à voix haute : un ordre, si un « le », un « ma »… suit (« Commande Drive » reste ses mots)
  const ordre = /^([a-zà-ÿœ]+)(?= (?:l[’']|(?:le|la|les|un|une|des|du|mon|ma|mes|notre|nos)\s))/i.exec(dit0)
  const dit = ordre && verbeJe(aplatir(ordre[1])) ? verbeJe(aplatir(ordre[1])) + dit0.slice(ordre[1].length) : dit0
  // « Me couper les cheveux », « S'occuper du jardin », « Ne pas oublier le pain »
  const m = /^(ne (?:pas|plus) )?(?:(me|se) |(m|s)[’'])?([a-zà-ÿœ]+)(?=\s|$)/i.exec(dit)
  // (« s'occuper », « me renseigner » : après un « me » ou un « se », c'est toujours un verbe)
  const verbe = m && (estVerbe(m[4]) || (!!(m[2] ?? m[3]) && /(?:er|ir|re)$/.test(aplatir(m[4]))))
  // (« chaque mardi » resté dans ses mots : entre guillemets, le jour ne se lit pas deux fois de suite)
  if (!m || !verbe || /(?:^|\s)(?:chaque|tou(?:te)?s les)\s/i.test(dit)) return { titre, texte: `Je te rappellerai «\u00a0${dit0}\u00a0» ${quand}.` }
  const pronom = m[2] ? 'te ' : m[3] ? 't’' : ''
  const suite = `${(m[1] ?? '').toLowerCase()}${pronom}${m[4].toLowerCase()}${aToi(dit.slice(m[0].length))}`
  return { titre, texte: `Je te rappellerai ${ELIDE.test(aplatir(suite)) ? 'd’' : 'de '}${suite} ${quand}.` }
}
