// Une question, une correction (Elisa, 26 déc. : « regarde les points de friction », puis « prends en compte et améliore notre
// système »). Avant, « C'est quand le dentiste ? » et « Supprime le dentiste » partaient dans les courses. Ici, Nidoo les reconnaît,
// répond (l'agenda, le menu, les courses, les tâches) et dit quoi cocher, déplacer ou supprimer. Pur, comme siriCerveau.ts : l'iPhone
// lit ceci sans page.
//
// La règle : ce qu'on ne trouve pas se dit, et rien ne se supprime sans l'avoir demandé.
import { emojiDe, lireArticle, trouverAchat } from './courses'
import { NOM_ENTENDU, sansPolitesse } from './demande'
import { elideDe } from './elision'
import { ailleurs, instantA, lireA, vraiJour } from './fuseau'
import { fuseauDici } from './nuits'
import { plat, presqueMeme } from './orthographe'
import { aplatir, motsCles, type Phrase } from './phrase'
import { aHeure, deISO, ecartJours, heureDite, heureISO, jourDit, jourISO, JOURS, LE_TITRE, liste, majuscule, minuscule, MOIS } from './siriDire'
import type { ComprisSiri, ContexteSiri, EvtSiri, TacheSiri } from './siriCerveau'
import { depenseDite, noterReveil, repondreBudget, repondreGarde, repondreNuits, reveilDit, sourceDe, type ReponseMaison, type SourceSiri } from './siriMaison'
import { nextOccurrence as prochaine, occursOn as aLieu } from './util'

export type Changement =
  | { action: 'cocher' | 'decocher'; sorte: 'tache' | 'course'; id: string; titre: string }
  | { action: 'supprimer'; sorte: 'tache' | 'course' | 'evenement' | 'repas'; id: string; titre: string }
  | { action: 'deplacer'; sorte: 'tache'; id: string; titre: string; echeance: string; heure: string | null; /** le moment où ce téléphone sonne ; null : il ne sonne plus */ rappel: string | null }
  | { action: 'deplacer'; sorte: 'evenement'; id: string; titre: string; starts_at: string; all_day: boolean; ends_on: string | null; fuseau: string | null }
type Lire = (t: string) => Phrase
type Outils = { ctx: ContexteSiri; now: Date; lire: Lire; /** la réponse à « C'est lequel ? » */ quand: string | null; /** la phrase telle qu'elle a été dite */ dite: string }

/** « qu est ce qu on a demain » : sans accents, sans apostrophes ni tirets, mais avec ses heures (« 15:30 »). */
const doux = (t: string) => aplatir(t).replace(/['-]/g, ' ').replace(/[?!.,;]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim()
/** Le même, rendu lisible par lib/phrase.ts. */
const pourPhrase = (t: string) => t.replace(/\baujourd hui\b/g, 'aujourd\'hui').replace(/\bweek end\b/g, 'weekend').replace(/\bquart d heure\b/g, 'quart d\'heure').replace(/\bquarts d heure\b/g, 'quarts d\'heure')
const NOM = new RegExp(`\\s+(?:(?:dans|sur|avec|a|de)\\s+)?(?:l appli(?:cation)?(?:\\s+(?:${NOM_ENTENDU}))?|${NOM_ENTENDU})$`, 'i')
const net = (t: string) => doux(sansPolitesse(t)).replace(NOM, '').replace(/^(?:alors|bon|euh+|et|ok|dis donc|dis siri)\s+/, '').replace(/\s+(?:s il te plait|stp|merci)$/, '')

/** « reunion parents », retrouvé dans la phrase : « réunion parents ». */
function telQueDit(x: string, dite: string): string {
  const m = new RegExp(x.split(' ').map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\'-]+')).exec(aplatir(dite))
  return m ? dite.slice(m.index, m.index + m[0].length) : x
}

// ───────── Reconnaître ─────────

const DIS_MOI = '(?:(?:(?:me |nous )?(?:dire|dis|lire|lis|montrer|montre|afficher|affiche|donner|donne|rappeler|rappelle|savoir)(?: moi| nous)?|je (?:veux|voudrais|peux|peux tu) savoir|tu sais|sais tu) )?'
const CORPS = [
  'est ce qu', 'qu est ce qu', 'qu est ce que', 'qu y a t il', 'qu a t on', 'qu ai je', 'qu avons nous', 'c est quoi', 'c est quand', 'c est a quelle heure', 'c est quel jour', 'c est ou', 'c est qui', 'c etait (?:quand|a quelle heure|ou|qui|quoi)', '(?:que )?(?:faut il|dois je|devons nous|reste t il|manque t il|fait on|fait t on)(?= )', 'quoi (?:acheter|faire|manger)',
  'quand (?:est|c est|a lieu|sont|commence|on a|y a|doit|part|va|aura|tombe)', 'a quelle heure', 'quelle heure', 'quels? ', 'quelles? ', 'quoi de (?:prevu|neuf|beau)',
  'chez qui ', 'a qui (?:le|est) ', 'qui (?:va|garde|est|a|doit|s occupe|emmene|recupere|cherche|ramene|fait|prend|depose|vient|sera|accompagne|veille|se leve|commence|dort|paye)(?= |$)', 'depuis (?:quand|combien)', 'ou (?:est|c est|a lieu|se trouve|on va)(?= |$)', 'combien ', 'dans combien', 'comment ', 'pourquoi ',
  '(?:on|j|je|tu|il|elle) ?(?:mange|fait|a|ai|fais|reste|y a|doit faire|dois faire) quoi', '(?:il )?(?:y a|reste) quoi', 'a t on ', 'ai je ', 'avons nous ', 'y a t il ', 'reste t il ', 'on a (?:quelque chose|un truc|des trucs|rien)', 'j ai (?:quelque chose|un truc|des trucs)',
  'ce qu(?:e)? (?:on|il|elle|j|je|nous)', 'ce qui (?:est|reste)', 'si (?:on|j|je|il)(?= )',
].join('|')
const MES = '(?:mon|ma|mes|notre|nos|le|la|les|l)'
/** « Mon programme de demain », « lis la liste de courses », « le menu de la semaine » : une question sans en avoir l'air. */
const LISTES = 'programme|planning|agenda|calendrier|journee|semaine|emploi du temps|menus?|liste(?: de| des)? courses|courses|liste|taches|choses a faire|rendez vous|rdv'
const QUESTION = new RegExp(`^${DIS_MOI}(?:${CORPS})`)
const LIS = new RegExp(`^(?:(?:me |nous )?(?:lire|lis|montrer|montre|afficher|affiche|donner|donne|voir|consulter|ouvre|ouvrir)(?: moi| nous)? )${MES} ?(?:${LISTES})(?= |$)`)
const TOUT_SEUL = new RegExp(`^${MES} ?(?:programme|planning|agenda|calendrier|journee|emploi du temps|menus?)(?: (?:de |du |d |des |pour )?(?:la |le |l |ce |cette )?(?:journee|semaine|jour|soir|midi|week end|aujourd hui|demain.*|apres demain|${JOURS.join('|')}).*)?$`)
/** « Tom dort où ce week-end ? », « le dentiste, c'est quand ? » : la question est à la fin. */
const A_LA_FIN = new RegExp(`.+ (?:c est |est |sont )?(?:ou|quand|a quelle heure|chez qui|combien)(?: (?:deja|exactement|ce soir|ce midi|ce week end|cette semaine|la semaine prochaine|cette nuit|demain(?: soir)?|aujourd hui|${JOURS.join('|')}))*$`)
const PROCHAIN = /^(?:mon |le |notre )?prochain (?:rendez vous|rdv|evenement)$/

const PEUX = /^(?:est[- ]ce qu(?:e\s+|’))?(?:tu|vous|on)\s+(?:peux|pourrais|pouvez|pourriez)|^(?:peux|pourrais)[- ]tu|^(?:j’aimerais|je voudrais|je veux)/i
const CA = '(?:ca|cela|tout ca|la derniere(?: chose)?|le dernier(?: truc)?|ce que (?:je viens|j ai|tu viens) .*|les derniers?.*)'
const SUPPRIMER = /^(?:supprimer?|efface[r]?|enleve|retire|annule|vire|raye|decommande)(?: moi)?(?= |$)/
/** « Annuler le dentiste », « retirer un colis » restent à faire, sauf demandés à Siri (« tu peux annuler… »). */
const SUPPRIMER_DEMANDE = /^(?:enlever|retirer|annuler|virer|rayer|decommander)(?= )/
const DEPLACER = /^(?:deplacer?|decaler?|reporter?|repousser?|recule|avance)(?: moi)?(?= )/
const DEPLACER_DEMANDE = /^(?:reculer|avancer)(?= )/
const CHANGER = /^(?:change[r]?|modifie[r]?|corrige[r]?) (?:l heure|la date|le jour|l horaire) (?:du |de la |de l |des |de |d |pour (?:le |la |l )?)/
const COCHER = /^(?:cocher?|valide|barre|marque[rz]?(?= .* (?:comme |en )?(?:faite?s?|terminee?s?|finie?s?|achetee?s?)$))(?: moi)?(?= )/
/** « Mets le dentiste à jeudi » : s'il y est déjà, on le déplace. */
const METS_A = new RegExp(`^mets (?=(?:le |la |l |mon |ma |les )?.+ (?:a|au|plutot) (?:${JOURS.join('|')}|demain|apres demain|\\d))`)
const VIDER = /^vide[rz]? (?:la |ma |notre |les |le |mon )?(?:liste|courses|panier|agenda|menu|taches)/
const FAIT = /^(?:c est (?:bon|fait|ok|regle|fini|termine) pour|j ai (?:deja )?(?:fait|fini|termine)|on a (?:deja )?(?:fait|fini|termine)|c est fait) (?:de |d )?/
const EST_FAIT = /^(.+?) (?:c est|est|sont|ont ete|a ete) (?:deja )?(?:bon|ok|regle|faite?s?|finie?s?|terminee?s?|achetee?s?|prise?s?|sortie?s?|payee?s?|rangee?s?|lavee?s?|videe?s?|envoyee?s?|rendue?s?|vue?s?)$/
/** « J'ai acheté le lait », « on a sorti les poubelles ». */
const J_AI = /^(?:j ai|on a|nous avons) (?:deja )?([a-z]{2,}(?:e|i|is|it|u|us|ert|aint)) (?:(?:le|la|les|l|du|des|de la|de l|un|une|mon|ma|mes|deux|trois|\d+) )(.+)$/
const PAS_PARTICIPES = new Set(['une', 'le', 'de', 'la', 'dentiste', 'piscine', 'danse', 'musique', 'gym', 'visite', 'reservation'])
const PLUTOT = /^(?:(?:en fait|plutot|non|pardon|finalement|enfin non|euh)[ ,]*)+(?:(?:mets le|mets la|mets les|c est|c etait|pour|plutot|mets|le|la) )*/

export type Intention =
  | { sorte: 'question' }
  | { sorte: 'vider' }
  | { sorte: 'supprimer' | 'deplacer' | 'cocher' | 'decocher'; reste: string; /** « j'ai acheté… » : seulement si on trouve de quoi il s'agit */ siTrouve?: boolean; verbe?: string }
  | { sorte: 'annuler' }
  | { sorte: 'plutot'; reste: string }

/** Une question, une correction, ou rien de tout ça (null : c'est une chose à noter). */
export function intentionDe(entendu: string): Intention | null {
  const demande = PEUX.test(entendu.trim())
  // « finalement, annule » (« en fait mardi » se lit plus bas : c'est une correction)
  let t = net(entendu)
  t = t.replace(/^(?:(?:finalement|en fait|non|bon|euh|ah|oh|pardon) )+(?=(?:annule|laisse tomber|oublie|efface|supprime|enleve|retire|decale|deplace|coche)\b)/, '')
  if (!t) return null
  if (new RegExp(`^(?:non )?(?:annule[rz]?|laisse tomber|oublie(?: ca)?|efface|supprime|enleve)(?: ${CA})?$`).test(t) || new RegExp(`^(?:enleve[rz]?|supprime[rz]?|retire[rz]?|efface[rz]?|annule[rz]?) ${CA}$`).test(t)) return { sorte: 'annuler' }
  if (VIDER.test(t)) return { sorte: 'vider' }
  // « il ne faut plus de beurre », « plus besoin de lait » : à enlever de la liste (« on n'a plus de lait » : à racheter)
  const inutile = /^(?:il (?:ne |n )?faut plus|(?:on |j |je )?(?:n |ne )?(?:a |ai |avons )?plus besoin|pas besoin) (?:de la |de l |du |des |de |d )(.+)$/.exec(t)
  if (inutile) return { sorte: 'supprimer', reste: `${inutile[1]} des courses` }
  // (« en fait », « non » : la politesse les enlève déjà)
  const brut = doux(entendu).replace(NOM, ''), p = PLUTOT.exec(brut)
  if (p && brut.length > p[0].length && !SUPPRIMER.test(t) && !DEPLACER.test(t) && !QUESTION.test(t)) return { sorte: 'plutot', reste: brut.slice(p[0].length) }
  let m = CHANGER.exec(t)
  if (m) return { sorte: 'deplacer', reste: t.slice(m[0].length), verbe: 'deplace' }
  m = DEPLACER.exec(t) ?? (demande ? DEPLACER_DEMANDE.exec(t) : null)
  if (m) return { sorte: 'deplacer', reste: t.slice(m[0].length).trim(), verbe: m[0].trim() }
  m = METS_A.exec(t)
  if (m) return { sorte: 'deplacer', reste: t.slice(m[0].length), verbe: 'mets', siTrouve: true }
  m = SUPPRIMER.exec(t) ?? (demande ? SUPPRIMER_DEMANDE.exec(t) : null)
  // « supprime uniquement le lait »
  if (m) return { sorte: 'supprimer', reste: t.slice(m[0].length).trim().replace(/^(?:uniquement|seulement|juste|que) /, '').replace(/ (?:uniquement|seulement)$/, '') }
  m = /^decocher?(?: moi)?(?= )/.exec(t)
  if (m) return { sorte: 'decocher', reste: t.slice(m[0].length).trim() }
  m = COCHER.exec(t)
  if (m) return { sorte: 'cocher', reste: t.slice(m[0].length).replace(/ (?:comme |en )?(?:fait|faite|faits|faites|termine|terminee|fini|finie|achete|achetee)s?$/, '').trim() }
  if (QUESTION.test(t) || LIS.test(t) || TOUT_SEUL.test(t) || PROCHAIN.test(t) || A_LA_FIN.test(t)) return { sorte: 'question' }
  m = FAIT.exec(t)
  if (m && t.length > m[0].length) return { sorte: 'cocher', reste: t.slice(m[0].length), siTrouve: !/^c est/.test(m[0]) }
  m = EST_FAIT.exec(t)
  if (m) return { sorte: 'cocher', reste: m[1] }
  m = J_AI.exec(t)
  if (m && !PAS_PARTICIPES.has(m[1])) return { sorte: 'cocher', reste: `${m[1]} ${m[2]}`, siTrouve: true }
  return null
}

// ───────── Retrouver ─────────

const DU_TEMPS = new Set([...JOURS, 'aujourd', 'hui', 'demain', 'apres', 'matin', 'midi', 'soir', 'prochain', 'prochaine', 'semaine', 'weekend', 'week', 'end', 'ce', 'cet', 'cette', 'dernier', 'derniere', 'heure', 'heures', 'h',
  'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'])
const VAGUES = new Set(['rendez', 'vous', 'rdv', 'evenement', 'tache', 'taches', 'liste', 'courses', 'agenda', 'calendrier', 'menu', 'repas', 'wishlist', 'nidoo', 'notre', 'nos', 'mon', 'ma', 'mes', 'dans', 'sur', 'est', 'il', 'elle', 'on', 'qu', 'que', 'sont', 'c', 'y', 't', 'j', 'ai', 'pour', 'chez'])
const mots = (t: string) => motsCles(t).filter((w) => !DU_TEMPS.has(w) && !VAGUES.has(w) && !/^\d+h?\d*$/.test(w))
const pareil = (a: string, b: string) => a === b || presqueMeme(a, b) || (a.length >= 5 && b.length >= 5 && a.slice(0, 5) === b.slice(0, 5) && Math.abs(a.length - b.length) <= 2)
/** Ceux dont le nom porte tous les mots dits ; sinon, un seul qui en porte la plupart. */
function trouver<T>(dit: string, tous: readonly T[], nom: (x: T) => string, sansVerbe = false): T[] {
  const q = mots(dit)
  if (!q.length) return []
  const notes = tous.map((x) => { const c = mots(nom(x)); return { x, c, n: q.filter((w) => c.some((v) => pareil(v, w))).length } })
  const pleins = notes.filter((y) => y.n === q.length)
  if (pleins.length) {
    // « le lait » : le lait, pas le « lait de coco », s'il y est aussi
    const court = Math.min(...pleins.map((y) => y.c.length))
    return pleins.filter((y) => y.c.length === court).map((y) => y.x)
  }
  if (sansVerbe && q.length > 1) {
    const verbe = mots(dit.split(' ')[0])
    const reste = q.filter((w) => !verbe.includes(w))
    const r = notes.filter((y) => reste.length > 0 && reste.every((w) => y.c.some((v) => pareil(v, w))))
    if (r.length) return r.map((y) => y.x)
  }
  return []
}
const nomEvt = (e: EvtSiri) => (e.kind === 'anniversaire' && !/anniv/i.test(e.title) ? `anniversaire de ${e.title}` : e.title)
/** Comme on le dit dans une phrase : « dentiste de Léa », « l'anniversaire de Mamie ». */
const evtDit = (e: EvtSiri) => (e.kind === 'anniversaire' ? (/anniv/i.test(e.title) ? minuscule(e.title) : `l’anniversaire de ${e.title}`) : minuscule(e.title))

const horloge = (e: EvtSiri, ctx: ContexteSiri): EvtSiri => ({ ...e, ...(e.all_day ? {} : { fuseau: e.fuseau ?? ctx.maison ?? null }) })
/** (une journée entière garde son jour, d'où qu'on la lise) */
const lisible = (e: EvtSiri, ctx: ContexteSiri): EvtSiri => {
  if (!e.all_day) return horloge(e, ctx)
  const { a, m, j } = vraiJour(e.starts_at)
  return Number.isNaN(a) ? e : { ...e, starts_at: new Date(a, m, j, 9).toISOString() }
}
type Fois = { e: EvtSiri; at: Date }
const enQuand = (e: EvtSiri) => ({ ...e, yearly: e.repete === 'annee' })
const occursOn = (e: EvtSiri, d: Date) => aLieu(enQuand(e), d)
const nextOccurrence = (e: EvtSiri, _: false, d: Date) => prochaine(enQuand(e), false, d)
const avec = (f: Fois) => f.e.members ?? []
function duJour(ctx: ContexteSiri, jour: string): Fois[] {
  const d = deISO(jour)
  return (ctx.evenements ?? []).map((x) => { const e = lisible(x as EvtSiri, ctx), at = occursOn(e, d); return at ? { e, at } : null })
    .filter((x): x is Fois => !!x).sort((a, b) => Number(b.e.all_day) - Number(a.e.all_day) || a.at.getTime() - b.at.getTime())
}
const heureEvt = ({ e, at }: Fois, ctx: ContexteSiri) => (e.all_day ? '' : ` ${aHeure(heureISO(at), at, null, fuseauDici(), ctx.maison ?? null)}`)

// ───────── Répondre ─────────

const reponse = (emoji: string, titre: string, detail: string, dit: string): ComprisSiri => ({ lignes: [], manque: null, question: '', emoji, titre, detail, dit, court: '', reponse: true })
/** « Lait, œufs, pommes et 4 autres » : ce qui s'écoute sans se perdre. */
const enumerer = (l: string[], max = 7) => (l.length <= max ? liste(l) : `${l.slice(0, max).join(', ')} et ${l.length - max} autre${l.length - max > 1 ? 's' : ''}`)

type Periode = { jours: string[]; dite: string; de?: number; a?: number }
function periodeDe(t: string, o: Outils): Periode | null {
  const jour = (n: number) => jourISO(new Date(o.now.getFullYear(), o.now.getMonth(), o.now.getDate() + n))
  const j = (o.now.getDay() + 6) % 7 // lundi : 0
  const suite = (a: number, b: number) => Array.from({ length: Math.max(1, b - a + 1) }, (_, i) => jour(a + i))
  if (/week end prochain|prochain week end/.test(t)) { const s = j >= 5 ? 12 - j : 12 - j; return { jours: suite(s, s + 1), dite: 'le week-end prochain' } }
  if (/week end/.test(t)) return { jours: j === 6 ? [jour(0)] : suite(j === 5 ? 0 : 5 - j, 6 - j), dite: 'ce week-end' }
  if (/semaine prochaine|prochaine semaine/.test(t) && !JOURS.some((x) => t.includes(x))) return { jours: suite(7 - j, 13 - j), dite: 'la semaine prochaine' }
  if (/(?:cette|la|de la|ma) semaine|prochains jours/.test(t)) return { jours: suite(0, /prochains/.test(t) || j === 6 ? 6 : 6 - j), dite: /prochains/.test(t) || j === 6 ? 'les prochains jours' : 'cette semaine' }
  const p = o.lire(pourPhrase(t))
  if (!p.jour) return null
  const moment = /\bmatin\b/.test(t) ? [0, 12] : /apres midi|aprem/.test(t) ? [12, 18] : /\bsoir\b/.test(t) ? [17, 24] : /\bmidi\b/.test(t) ? [11, 15] : null
  const nom = jourDit(p.jour, o.now)
  const dite = !moment ? nom : nom === 'aujourd’hui' ? (moment[0] === 0 ? 'ce matin' : moment[0] === 12 ? 'cet après-midi' : moment[0] === 17 ? 'ce soir' : 'ce midi') : `${nom} ${moment[0] === 0 ? 'matin' : moment[0] === 12 ? 'après-midi' : moment[0] === 17 ? 'soir' : 'midi'}`
  return { jours: [p.jour], dite, ...(moment ? { de: moment[0], a: moment[1] } : {}) }
}

const quiDit = (t: string, ctx: ContexteSiri): string | null => {
  const m = ctx.membres.find((x) => x.id !== ctx.moi && new RegExp(`(?:^| )${doux(x.nom)}(?: |$)`).test(t))
  return m?.id ?? (/(?:^| )(?:j|je|moi|mes|mon|ma)(?: |$)/.test(t) ? ctx.moi : null)
}
const nomDe = (id: string | null | undefined, ctx: ContexteSiri) => (id === ctx.moi ? 'toi' : ctx.membres.find((m) => m.id === id)?.nom ?? null)
const tacheDite = (t: TacheSiri, ctx: ContexteSiri, jour = '', qui = true) => {
  const autres = (t.qui ?? []).filter((x) => x !== ctx.moi).map((x) => nomDe(x, ctx)).filter((x): x is string => !!x)
  return `${minuscule(t.titre)}${jour}${t.heure ? ` à ${heureDite(t.heure)}` : ''}${qui && autres.length && !(t.qui ?? []).includes(ctx.moi) ? ` pour ${liste(autres)}` : ''}`
}

function agenda(t: string, o: Outils): ComprisSiri {
  const { ctx, now } = o
  const dit = periodeDe(t, o), p = dit ?? { jours: [jourISO(now)], dite: 'aujourd’hui' }
  const qui = quiDit(t, ctx), nom = qui && qui !== ctx.moi ? nomDe(qui, ctx) : null
  const pourLui = (f: Fois) => !qui || (qui === ctx.moi ? !avec(f).length || avec(f).includes(qui) : avec(f).includes(qui) || mots(f.e.title).includes(plat(nom!)))
  const dedans = (f: Fois) => p.de === undefined || (f.e.all_day ? p.de === 0 : f.at.getHours() >= p.de && f.at.getHours() < p.a!)
  // aujourd'hui, ce qui est passé n'est plus à dire
  const aVenir = (f: Fois) => f.e.all_day || jourISO(f.at) !== jourISO(now) || f.at.getTime() > now.getTime() - 30 * 6e4
  const libre = /\b(?:libre|dispo|disponible)s?\b/.test(t)
  const parJour = p.jours.map((j) => ({ j, l: duJour(ctx, j).filter((f) => pourLui(f) && dedans(f) && aVenir(f)) }))
  const nb = parJour.reduce((s, x) => s + x.l.length, 0)
  const dire = (f: Fois) => `${evtDit(f.e)}${heureEvt(f, ctx)}`
  const aFaire = p.de === undefined || p.jours.length === 1 ? (ctx.taches ?? []).filter((x) => x.echeance && p.jours.includes(x.echeance) && (!qui || (x.qui ?? []).includes(qui) || (qui === ctx.moi && !(x.qui ?? []).length))
    && (p.de === undefined || (!!x.heure && Number(x.heure.slice(0, 2)) >= p.de && Number(x.heure.slice(0, 2)) < p.a!))) : []
  const taches = aFaire.length && p.jours.length === 1 ? ` À faire : ${enumerer(aFaire.map((x) => tacheDite(x, ctx)), 4)}.` : ''
  const tete = `${majuscule(p.dite)}${nom ? ` pour ${nom}` : ''}`
  if (!nb) {
    const rien = `${libre ? 'Oui : rien' : 'Rien'} de prévu ${p.dite}${nom ? ` pour ${nom}` : ''}.`
    // rien aujourd'hui, et on n'a pas dit quand : ce qui vient ensuite
    const suivant = dit ? null : prochains(o, 1)[0]
    return reponse('🗓️', tete, taches ? majuscule(liste(aFaire.map((x) => x.titre))) : 'Rien de prévu', `${rien}${taches}${suivant ? ` Ensuite, ${jourDit(jourISO(suivant.at), now)} : ${dire(suivant)}.` : ''}`)
  }
  if (p.jours.length === 1) return reponse('🗓️', tete, majuscule(parJour[0].l.map((f) => `${f.e.title}${heureEvt(f, ctx)}`).join(' · ')), `${tete} : ${enumerer(parJour[0].l.map(dire), 6)}.${taches}`)
  const pleins = parJour.filter((x) => x.l.length)
  const jourCourt = (j: string) => (ecartJours(j, now) < 2 ? jourDit(j, now) : JOURS[deISO(j).getDay()])
  return reponse('🗓️', tete, pleins.map((x) => `${majuscule(jourCourt(x.j))} : ${x.l.map((f) => f.e.title).join(', ')}`).join(' · '), `${tete} : ${pleins.map((x) => `${jourCourt(x.j)}, ${enumerer(x.l.map(dire), 4)}`).join(' ; ')}.`)
}
function prochains(o: Outils, n: number): Fois[] {
  return (o.ctx.evenements ?? []).map((x) => { const e = lisible(x as EvtSiri, o.ctx); return { e, at: nextOccurrence(e, false, o.now) } })
    .filter((f) => (f.e.all_day ? jourISO(f.at) >= jourISO(o.now) : f.at > o.now)).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, n)
}

const PAS_LU = (quoi: string) => reponse('✨', 'Pas de réseau', '', `Je n’arrive pas à lire ${quoi} sans réseau.`)
function menu(t: string, o: Outils): ComprisSiri {
  if (!o.ctx.menus) return PAS_LU('le menu')
  const p = periodeDe(t, o) ?? { jours: [jourISO(o.now)], dite: '' }
  const midi = /\bmidi\b|dejeuner/.test(t), soir = /\bsoir\b|diner/.test(t) || (!midi && !p.dite)
  const plats = (j: string, r?: 'midi' | 'soir') => (o.ctx.menus ?? []).filter((m) => m.jour === j && !m.bebe && (!r || m.repas === r)).map((m) => m.nom ?? '').filter(Boolean)
  if (p.jours.length > 1) {
    const l = p.jours.map((j) => ({ j, n: plats(j) })).filter((x) => x.n.length)
    const jour = (j: string) => (ecartJours(j, o.now) < 2 ? jourDit(j, o.now) : JOURS[deISO(j).getDay()])
    return l.length ? reponse('🍲', `Au menu ${p.dite}`, l.map((x) => `${majuscule(jour(x.j))} : ${x.n.join(', ')}`).join(' · '), `Au menu ${p.dite} : ${l.map((x) => `${jour(x.j)}, ${liste(x.n.map(minuscule))}`).join(' ; ')}.`)
      : reponse('🍲', 'Au menu', 'Rien de prévu', `Rien au menu ${p.dite}.`)
  }
  const j = p.jours[0], quel = midi ? 'midi' as const : soir ? 'soir' as const : undefined
  const jd = jourDit(j, o.now), quand = jd === 'aujourd’hui' ? (quel === 'midi' ? 'ce midi' : quel === 'soir' ? 'ce soir' : jd) : `${jd}${quel ? ` ${quel}` : ''}`
  if (quel) {
    const l = plats(j, quel)
    return l.length ? reponse('🍲', majuscule(quand), liste(l), `${majuscule(quand)} : ${liste(l.map(minuscule))}.`) : reponse('🍲', majuscule(quand), 'Rien au menu', `Rien au menu ${quand}.`)
  }
  const a = plats(j, 'midi'), b = plats(j, 'soir')
  if (!a.length && !b.length) return reponse('🍲', majuscule(quand), 'Rien au menu', `Rien au menu ${quand}.`)
  const l = [a.length ? `${liste(a.map(minuscule))} à midi` : '', b.length ? `${liste(b.map(minuscule))} le soir` : ''].filter(Boolean)
  return reponse('🍲', majuscule(quand), majuscule(liste(l)), `${majuscule(quand)} : ${liste(l)}.`)
}

function courses(t: string, o: Outils): ComprisSiri {
  if (!o.ctx.courses) return PAS_LU('les courses')
  const l = (o.ctx.courses ?? []).map((c) => c.titre)
  const dits = l.map((x) => { const a = lireArticle(x), n = minuscule(a.nom); return !a.qte ? n : /^\d+$/.test(a.qte) ? `${a.qte} ${n}` : `${a.qte} ${elideDe(n)}` })
  // « est-ce qu'il y a du lait sur la liste ? », « il faut du lait ? »
  const m = /(?:est ce qu (?:il |on )?|^il |^)(?:y a(?: t il)?|on a (?:mis|note)|a t on (?:mis|note)|faut (?:acheter|prendre)?|a (?:mis|note)) ?(?:du|de la|de l|des|un|une|le|la|les|l|d) (.+?)(?: (?:dans|sur|a) (?:la|ma|notre) liste.*| dans les courses| a acheter)?$/.exec(t.replace(/^(?:me )?(?:dire|dis moi) si /, 'est ce qu '))
  if (m && !/^(?:courses|liste|choses|trucs)/.test(m[1])) {
    const x = trouverAchat(o.ctx.courses ?? [], m[1], (c) => lireArticle(c.titre).nom) ?? trouver(m[1], o.ctx.courses ?? [], (c) => c.titre)[0]
    return x ? reponse(emojiDe(lireArticle(x.titre).nom), lireArticle(x.titre).nom, lireArticle(x.titre).qte || 'Sur la liste', `Oui, ${LE_TITRE(lireArticle(x.titre).nom)} est sur la liste.`) : reponse('🛒', majuscule(m[1]), 'Pas sur la liste', `Non, ${LE_TITRE(telQueDit(m[1], o.dite))} n’est pas sur la liste.`)
  }
  if (!l.length) return reponse('🛒', 'Les courses', 'La liste est vide', 'Il n’y a rien à acheter : la liste est vide.')
  return reponse('🛒', `${l.length} article${l.length > 1 ? 's' : ''} à acheter`, majuscule(l.map((x) => lireArticle(x).nom).join(', ')), l.length === 1 ? `Il reste une chose à acheter : ${dits[0]}.` : `Il reste ${l.length} articles à acheter : ${enumerer(dits, 8)}.`)
}

function taches(t: string, o: Outils): ComprisSiri {
  if (!o.ctx.taches) return PAS_LU('les tâches')
  const { ctx, now } = o, auj = jourISO(now)
  const p = periodeDe(t, o), qui = quiDit(t, ctx), nom = qui && qui !== ctx.moi ? nomDe(qui, ctx) : null
  const siennes = (ctx.taches ?? []).filter((x) => (nom ? (x.qui ?? []).includes(qui!) : !(x.qui ?? []).length || (x.qui ?? []).includes(ctx.moi) || !qui))
  if (/\ben retard\b/.test(t)) {
    const l = siennes.filter((x) => x.echeance && x.echeance < auj)
    return l.length ? reponse('✅', 'En retard', majuscule(l.slice(0, 8).map((x) => x.titre).join(' · ')), `En retard : ${enumerer(l.map((x) => tacheDite(x, ctx, ` ${jourDit(x.echeance!, now)}`, !nom)), 6)}.`)
      : reponse('✅', 'En retard', 'Rien en retard', `Rien en retard${nom ? ` pour ${nom}` : ''}.`)
  }
  const jour = siennes.filter((x) => x.echeance && (p ? (p.jours.includes(x.echeance) || (p.jours[0] === auj && x.echeance < auj)) : x.echeance <= auj))
  const l = p ? jour : [...jour, ...siennes.filter((x) => !jour.includes(x))]
  const tete = `À faire${p ? ` ${p.dite}` : ''}${nom ? ` pour ${nom}` : ''}`
  if (!l.length) {
    const reste = siennes.length
    return reponse('✅', tete, 'Rien à faire', `Rien à faire${p ? ` ${p.dite}` : ''}${nom ? ` pour ${nom}` : ''}.${p && reste ? ` Il reste ${reste} tâche${reste > 1 ? 's' : ''} pour un autre jour ou sans date.` : ''}`)
  }
  const retard = l.filter((x) => x.echeance && x.echeance < auj), suite = l.filter((x) => !retard.includes(x))
  const dire = (x: TacheSiri) => tacheDite(x, ctx, x.echeance && x.echeance > auj && (!p || p.jours.length > 1) ? ` ${jourDit(x.echeance, now)}` : '', !nom)
  return reponse('✅', tete, majuscule(l.slice(0, 8).map((x) => x.titre).join(' · ')), [suite.length ? `${tete} : ${enumerer(suite.map(dire), 6)}.` : '', retard.length ? `En retard : ${enumerer(retard.map(dire), 4)}.` : ''].filter(Boolean).join(' '))
}

const APRES_QUAND = new RegExp(`^${DIS_MOI}(?:c est quand|c est a quelle heure|c est quel jour|c est ou|quand (?:est(?: ce qu(?:e|on| on)?(?: a)?)?|c est|a lieu|sont|commence|on a|y a|tombe|part|va|doit|aura)|a quelle heure (?:est|c est|commence|a lieu|y a|on a|est ce qu(?:e| on)?(?: a)?|on va|part|tombe|finit)?|quel jour (?:est|c est|tombe|a lieu|on a)?|quelle est (?:la date|l heure|l adresse)|dans combien de (?:jours|temps)(?: (?:est|a lieu|c est))?|combien de jours (?:avant|jusqu a|d ici)|ou (?:est|c est|a lieu|se trouve|on va)|a quel endroit(?: est| a lieu)?)\\s*(?:que |qu |du |de la |de l |des |de |d |a |au )?(?:le |la |les |l |mon |ma |mes |notre |nos |un |une )?(?:prochaine? )?`)
function quandEst(t: string, o: Outils): ComprisSiri | null {
  const nom = t.replace(APRES_QUAND, '').trim()
  if (!nom || nom === t) return null
  const tous = (o.ctx.evenements ?? []).map((x) => lisible(x as EvtSiri, o.ctx))
  const p = o.lire(pourPhrase(nom))
  const fois = trouver(nom, tous, nomEvt).map((e) => ({ e, at: nextOccurrence(e, false, p.jour ? deISO(p.jour) : o.now) }))
  const ou = /(?:^| )(?:ou|adresse|endroit)(?: |$)/.test(t.slice(0, t.length - nom.length))
  const futurs = fois.filter((f) => jourISO(f.at) >= jourISO(o.now)).sort((a, b) => a.at.getTime() - b.at.getTime())
  const f = futurs[0] ?? fois.sort((a, b) => b.at.getTime() - a.at.getTime())[0]
  if (!f) {
    const tache = trouver(nom, o.ctx.taches ?? [], (x) => x.titre, true)[0]
    if (tache?.echeance) return reponse('✅', tache.titre, majuscule(jourDit(tache.echeance, o.now)), `${tache.titre} : ${jourDit(tache.echeance, o.now)}${tache.heure ? ` à ${heureDite(tache.heure)}` : ''}.`)
    const dit = telQueDit(nom, o.dite)
    return reponse('🗓️', majuscule(dit), 'Pas dans l’agenda', `Je ne trouve pas ${LE_TITRE(dit)} dans l’agenda.`)
  }
  const j = jourISO(f.at), quand = `${jourDit(j, o.now)}${heureEvt(f, o.ctx)}`, n = ecartJours(j, o.now)
  if (ou) return f.e.lieu ? reponse('📍', f.e.title, f.e.lieu, `${majuscule(evtDit(f.e))}, c’est à cette adresse : ${f.e.lieu}.`) : reponse('📍', f.e.title, 'Pas d’adresse notée', `Aucune adresse n’est notée pour ${LE_TITRE(f.e.title)}. C’est ${quand}.`)
  const suite = n > 6 ? `, dans ${n} jours` : ''
  const encore = futurs.slice(1, 3).filter((x) => x.e.id !== f.e.id)
  return reponse('🗓️', nomEvt(f.e), majuscule(quand), n < 0 ? `${majuscule(evtDit(f.e))}, c’était ${quand}.` : `${majuscule(evtDit(f.e))}, c’est ${quand}${suite}.${encore.length ? ` Il y en a un autre ${jourDit(jourISO(encore[0].at), o.now)}.` : ''}`)
}

/** « Qui va chercher Tom mardi ? » : ce qui est noté, et à qui. */
function qui(t: string, o: Outils): ComprisSiri {
  const nom = t.replace(new RegExp(`^${DIS_MOI}(?:c est )?qui (?:est ce qui |qui )?(?:doit |va |s occupe (?:de |du |des |d )?|a |est |fait )?`), '')
  const p = periodeDe(t, o)
  const l = trouver(nom, (o.ctx.taches ?? []).filter((x) => !p || !x.echeance || p.jours.includes(x.echeance)), (x) => x.titre, true)
  const noms = l[0] ? (l[0].qui ?? []).map((x) => nomDe(x, o.ctx)).filter((x): x is string => !!x) : []
  if (noms.length) return reponse('✅', l[0].titre, majuscule(liste(noms)), `${l[0].titre}${l[0].echeance ? ` ${jourDit(l[0].echeance, o.now)}` : ''} : c’est ${liste(noms)}.`)
  const f = (p ? p.jours.flatMap((j) => duJour(o.ctx, j)) : prochains(o, 40)).filter((x) => trouver(nom, [x], (y) => nomEvt(y.e), true).length)[0]
  const membres = f ? avec(f).map((x) => nomDe(x, o.ctx)).filter((x): x is string => !!x) : []
  if (f && membres.length) return reponse('🗓️', f.e.title, majuscule(liste(membres)), `${f.e.title}, ${jourDit(jourISO(f.at), o.now)}${heureEvt(f, o.ctx)} : avec ${liste(membres)}.`)
  return reponse('✨', 'Pas noté', '', l[0] || f ? `${LE_TITRE(l[0]?.titre ?? f!.e.title)} est noté, mais personne n’est nommé.` : 'Ce n’est pas noté dans Nidoo.')
}

const DU_MENU = /\b(?:mange|manger|menus?|diner|dejeuner|repas|cuisine|plat)\b/, DES_COURSES = /\b(?:courses|acheter|achats)\b|\bliste\b(?!.*\btaches\b)|\bfaut (?:du|de la|de l|des|un|une) /
/** Ce que l'iPhone fait même verrouillé : dire les courses et le menu, cocher, corriger ce qu'on vient d'ajouter. L'agenda, les tâches,
 *  déplacer et supprimer attendent qu'il soit déverrouillé : n'importe qui peut parler à un téléphone posé sur la table. */
export function secret(i: Intention, entendu: string): boolean {
  if (i.sorte !== 'question') return i.sorte === 'supprimer' || i.sorte === 'deplacer'
  const t = net(entendu)
  if (sourceDe(t, [])) return true
  return new RegExp(`^${DIS_MOI}(?:c est )?qui `).test(t) || /\bquand\b/.test(t) || !(DU_MENU.test(t) || (DES_COURSES.test(t) && !APRES_QUAND.test(t)))
}

/** Ce qu'il faut relire en plus pour cette phrase : la garde, les nuits, le budget. null : la maison suffit. */
export function sourcePour(entendu: string, ctx: ContexteSiri): SourceSiri | null {
  const t = net(entendu)
  if (reveilDit(t)) return 'widget_nuits'
  // (« qu'est-ce qu'il y a au menu » d'abord : « on mange chez qui » n'est pas la garde)
  return sourceDe(t, ctx.membres.map((m) => m.nom))
}
const enSiri = (x: ReponseMaison): ComprisSiri => ({ ...reponse(x.emoji, x.titre, x.detail, x.dit), ...(x.appels ? { appels: x.appels } : {}) })
const pourMaison = (o: Outils) => ({ now: o.now, moi: o.ctx.moi, nom: (id: string) => nomDe(id, o.ctx), periode: (t: string) => periodeDe(t, o), heure: (t: string) => o.lire(pourPhrase(t)).heure })
/** « Note un biberon de 120 ml » : noté dans les nuits du bébé. */
export const noterNuit = (entendu: string, o: Outils): ComprisSiri | null => { const t = net(entendu), x = reveilDit(t); return x && enSiri(noterReveil(x, t, o.ctx.widget_nuits, pourMaison(o))) }
export { depenseDite }

const DES_LIEUX = /\b(?:restos?|restaurants?|sorties?|adresses|endroits)\b/
function lieux(t: string, o: Outils): ComprisSiri {
  if (!o.ctx.lieux) return reponse('🍕', 'Dans Nidoo', '', 'Je ne sais pas encore lire vos adresses ici : elles sont dans Nidoo, avec vos envies.')
  const restos = /\bresto|\brestaurant/.test(t), sorties = /\bsortie/.test(t), l = o.ctx.lieux.filter((x) => (restos ? x.sorte === 'resto' : sorties ? x.sorte === 'lieu' : true)).map((x) => x.titre)
  const quoi = restos ? 'restos à tester' : sorties ? 'sorties à faire' : 'adresses à essayer'
  return l.length ? reponse('🍕', majuscule(quoi), majuscule(l.slice(0, 8).join(' · ')), `Vos ${quoi} : ${enumerer(l, 6)}.`) : reponse('🍕', majuscule(quoi), 'Rien de noté', 'Vous n’avez encore rien noté.')
}

const DES_ENVIES = /\bwish ?list\b|\benvies?\b(?! de)|\bidees? (?:de )?cadeaux?\b|\bliste (?:de noel|d anniversaire|de cadeaux)\b|\bferait plaisir\b|\bqu(?:e)? (?:veut|voudrait)\b.*\b(?:cadeau|noel|anniversaire)\b/
function envies(t: string, o: Outils): ComprisSiri {
  if (/\bresto|\brestaurant|\bsortie|\badresse/.test(t)) return lieux(t, o)
  if (!o.ctx.envies) return reponse('🎁', 'Dans Nidoo', '', 'Je ne sais pas encore lire les envies ici : elles sont dans Nidoo.')
  const m = o.ctx.membres.find((x) => x.id !== o.ctx.moi && new RegExp(`(?:^| )${doux(x.nom)}(?: |$)`).test(t)), qui = m?.id ?? o.ctx.moi
  const l = o.ctx.envies.filter((x) => x.pour === qui).map((x) => x.titre), tete = m ? `Ce qui ferait plaisir à ${m.nom}` : 'Ta wishlist'
  return l.length ? reponse('🎁', tete, majuscule(l.slice(0, 8).join(' · ')), `${tete} : ${enumerer(l.map(minuscule), 6)}.`) : reponse('🎁', tete, 'Rien de noté', m ? `${m.nom} n’a encore rien noté dans sa wishlist.` : 'Ta wishlist est vide.')
}

export const JE_NE_SAIS_PAS = reponse('✨', 'Je ne sais pas encore', '', 'Je ne sais pas encore répondre à ça. Demande-moi ce qui est prévu, le menu, les courses ou les tâches.')
/** Ce que Nidoo ne sait pas : mieux vaut le dire que lire l'agenda à la place. */
const AILLEURS = /\bquel temps\b|\bmeteo\b|\b(?:pleut|pleuvoir|pleuvra|neige|temperature)\b|\b(?:frigo|frigidaire|placards?|congelateur)\b|\bcombien coutent?\b/

export function repondre(entendu: string, o: Outils): ComprisSiri {
  const t = net(entendu), source = sourceDe(t, o.ctx.membres.map((m) => m.nom))
  if (source === 'widget_deux') return enSiri(repondreGarde(t, o.ctx.widget_deux, pourMaison(o)))
  if (source === 'widget_nuits') return enSiri(repondreNuits(t, o.ctx.widget_nuits, pourMaison(o)))
  if (source === 'widget_budgets') return enSiri(repondreBudget(t, o.ctx.widget_budgets, pourMaison(o)))
  if (AILLEURS.test(t)) return JE_NE_SAIS_PAS
  if (DES_ENVIES.test(t)) return envies(t, o)
  if (new RegExp(`^${DIS_MOI}(?:c est )?qui `).test(t) && !/\bqui est ce qu on\b/.test(t)) return qui(t, o)
  if (DU_MENU.test(t) && !/\bquand\b/.test(t)) return menu(t, o)
  // (« c'est quand mon prochain rendez-vous » : le prochain de tous, pas un rendez-vous qui s'appellerait ainsi)
  if (PROCHAIN.test(t.replace(new RegExp(`^${DIS_MOI}(?:c est quoi|quel est|c est quand) `), '')) || /prochain (?:rendez vous|rdv|evenement)$/.test(t)) {
    const l = prochains(o, 1)
    return l[0] ? reponse('🗓️', l[0].e.title, majuscule(`${jourDit(jourISO(l[0].at), o.now)}${heureEvt(l[0], o.ctx)}`), `Le prochain, c’est ${evtDit(l[0].e)}, ${jourDit(jourISO(l[0].at), o.now)}${heureEvt(l[0], o.ctx)}.`) : reponse('🗓️', 'Agenda', 'Rien de prévu', 'Rien de prévu dans l’agenda.')
  }
  const q = APRES_QUAND.test(t) ? quandEst(t, o) : null
  if (q) return q
  if (DES_COURSES.test(t)) return courses(t, o)
  if (DES_LIEUX.test(t) && !periodeDe(t, o) && /\b(?:quels?|quelles?|liste|enregistre|note|garde|envies?|tester|essayer|a t on|avons nous|on a)\b/.test(t)) return lieux(t, o)
  if (/\ba faire\b|\btaches?\b|\b(?:dois|doit|doivent|devons|faut|reste a) faire\b/.test(t)) return taches(t, o)
  if (/\b(?:prevu|programme|planning|agenda|calendrier|journee|semaine|rendez vous|rdv|quelque chose|un truc|des trucs|evenements?|neuf|emploi du temps|libres?|dispos?|disponibles?)\b|\bon fait\b|\bfait on\b|\bqu(?:e)? (?:j ai|on a|nous avons|tu as|vous avez)\b|\bon a quoi\b|\bj ai quoi\b|\b(?:ai je|a t on|avons nous|y a t il|est ce qu il y a|il y a quoi|y a quoi)\b/.test(t)
    || (/\bqu(?:e)? /.test(t) && / a(?: |$)/.test(t) && !!quiDit(t, o.ctx)) || (!!periodeDe(t, o) && /\b(?:fait|fais|a|ai)\b/.test(t))) return agenda(t, o)
  return JE_NE_SAIS_PAS
}

// ───────── Changer ─────────

const pasFait = (dit: string, titre = 'Rien n’a changé') => reponse('✨', titre, '', dit)
const changer = (emoji: string, titre: string, detail: string, dit: string, changements: Changement[], confirmer: string | null = null): ComprisSiri => ({ ...reponse(emoji, titre, detail, dit), changements, ...(confirmer ? { confirmer } : {}) })
const pasATOi = (titre: string, par: string | null | undefined, ctx: ContexteSiri) => {
  const nom = nomDe(par, ctx)
  return pasFait(nom && nom !== 'toi' ? `${LE_TITRE(titre)} a été noté par ${nom} : demande-lui de le changer.` : `Tu ne peux pas changer ${LE_TITRE(titre)}. Regarde dans Nidoo.`)
}
const quandFois = (f: Fois, o: Outils) => `${jourDit(jourISO(f.at), o.now)}${heureEvt(f, o.ctx)}`

const UN_RDV = /\b(?:rendez vous|rdv|evenement)\b/, UNE_TACHE = /\btache\b/
/** « mon rendez-vous de jeudi », « ma tâche » : on ne dit pas laquelle. */
const sansNom = (dit: string, quoi: RegExp) => quoi.test(dit) && !mots(dit).length
/** « ma tâche » : celle du jour ou en retard ; sinon la seule qu'il y ait. Plusieurs : on demande. */
function tacheSansNom(o: Outils): { x?: TacheSiri; lesquelles?: TacheSiri[] } {
  const miennes = (o.ctx.taches ?? []).filter((x) => x.modifiable !== false && (!(x.qui ?? []).length || x.qui!.includes(o.ctx.moi)))
  const dites = o.quand && mots(doux(o.quand)).length ? trouver(doux(o.quand), miennes, (x) => x.titre, true) : []
  if (dites.length) return { x: dites[0] }
  const auj = miennes.filter((x) => x.echeance && x.echeance <= jourISO(o.now)), l = auj.length ? auj : miennes
  return l.length > 1 ? { lesquelles: l } : { x: l[0] }
}
const laquelle = (l: TacheSiri[]): ComprisSiri => ({ ...reponse('✅', 'Quelle tâche ?', '', ''), manque: 'quand', reponse: false, question: `Il y en a plusieurs : ${enumerer(l.map((x) => minuscule(x.titre)), 4)}. C’est laquelle ?` })
/** L'événement dont on parle, et sa prochaine fois ; plusieurs : `lesquels`. */
function evenementDit(dit: string, o: Outils): { f?: Fois; lesquels?: Fois[] } {
  const p = o.lire(pourPhrase(dit)), q = o.quand ? o.lire(pourPhrase(doux(o.quand))) : null, jour = q?.jour ?? p.jour
  const tous = (o.ctx.evenements ?? []).map((x) => lisible(x as EvtSiri, o.ctx))
  // « mon rendez-vous de jeudi », sans dire lequel : ceux de ce jour-là, sinon ceux du mois qui vient (et on demande s'il y en a plusieurs)
  const vague = sansNom(dit, UN_RDV)
  const l = (vague ? tous.filter((e) => e.modifiable !== false && !e.repete) : trouver(dit, tous, nomEvt)).map((e) => ({ e, at: nextOccurrence(e, false, jour ? deISO(jour) : o.now) })).filter((f) => jourISO(f.at) >= jourISO(o.now)).sort((a, b) => a.at.getTime() - b.at.getTime())
  const ceJour = jour ? l.filter((f) => jourISO(f.at) === jour || occursOn(f.e, deISO(jour))) : vague ? l.filter((f) => ecartJours(jourISO(f.at), o.now) <= 31) : l
  // « C'est lequel ? » → « le dentiste »
  if (vague && o.quand && mots(doux(o.quand)).length) {
    const e = trouver(doux(o.quand), ceJour.map((f) => f.e), nomEvt)[0]
    if (e) return { f: ceJour.find((f) => f.e === e) }
  }
  if (vague) return ceJour.length > 1 ? { lesquels: ceJour } : { f: ceJour[0] }
  // « le premier », « le dernier », « celui de 10 h »
  if (o.quand && !q?.jour && l.length > 1) {
    const r = plat(o.quand), n = /\b(?:premier|1er|prochain)\b/.test(r) ? 0 : /\b(?:deuxieme|second|2e)\b/.test(r) ? 1 : /\b(?:troisieme|3e)\b/.test(r) ? 2 : /\bdernier\b/.test(r) ? l.length - 1 : -1
    const f = n >= 0 ? l[n] : q?.heure ? l.find((x) => heureISO(x.at) === q.heure) : l.find((x) => MOIS.some((m, i) => r.includes(plat(m)) && x.at.getMonth() === i))
    if (f) return { f }
  }
  if (jour && !ceJour.length) return l.length === 1 && !q ? { f: l[0] } : {}
  return ceJour.length > 1 ? { lesquels: ceJour } : { f: ceJour[0] }
}
const memeNom = (a: EvtSiri, b: EvtSiri) => nomEvt(a) === nomEvt(b)
const lequel = (l: Fois[], o: Outils): ComprisSiri => ({ ...reponse('🗓️', l[0].e.title, '', ''), manque: 'quand', reponse: false, question: `Il y en a plusieurs : ${liste(l.slice(0, 4).map((f) => (l.every((x) => memeNom(x.e, l[0].e)) ? '' : `${evtDit(f.e)} `) + quandFois(f, o)))}. C’est lequel ?` })

const VIDE = pasFait('Pour vider une liste, ouvre Nidoo : ici, je supprime une chose à la fois.')
const OU_CA = / (?:de|des|dans|sur|du|a) (?:la |ma |notre |mon |l |le |les |mes )?(?:liste(?: de| des)? courses|courses|liste|agenda|calendrier|taches|menu|planning)$/
/** « Enlève le beurre et le lait » : chacun des deux, et Siri dit celui qui n'y est pas. null : un seul, ou aucun n'y est. */
function plusieursAchats(dit: string, o: Outils): ComprisSiri | null {
  const { ctx } = o
  const lots = dit.split(/ et | puis |, /).map((x) => x.replace(/^(?:le |la |les |l |du |de la |de l |des |un |une )/, '').trim()).filter(Boolean)
  if (lots.length > 1) {
    const vus = lots.map((n) => ({ n, c: trouverAchat(ctx.courses ?? [], n, (x) => lireArticle(x.titre).nom) })), la = vus.filter((x) => x.c), pas = vus.filter((x) => !x.c)
    if (la.length) {
      const noms = la.map((x) => lireArticle(x.c!.titre).nom), manque = pas.length ? ` ${pas.map((x) => LE_TITRE(telQueDit(x.n, o.dite))).join(' et ')} n’${pas.length > 1 ? 'y sont' : 'y est'} pas.` : ''
      return changer('🛒', majuscule(liste(noms.map(minuscule))), 'Enlevé des courses', `C’est enlevé : ${liste(noms.map(minuscule))}.${manque}`, la.map((x) => ({ action: 'supprimer' as const, sorte: 'course' as const, id: x.c!.id, titre: lireArticle(x.c!.titre).nom })), `Enlever ${liste(noms.map(LE_TITRE))} des courses ?${manque}`)
    }
  }
  return null
}
function supprimer(reste: string, o: Outils): ComprisSiri {
  const { ctx } = o
  const ou = OU_CA.exec(` ${reste}`)?.[0] ?? '', dit = ` ${reste}`.replace(OU_CA, '').trim().replace(/^(?:le |la |les |l |du |des |un |une |mon |ma |mes |notre )/, '')
  if (!dit || /^(?:tout|toute la liste|la liste|liste|courses|toutes les courses)$/.test(dit)) return VIDE
  if (!/agenda|calendrier|planning|taches|menu/.test(ou)) {
    const c = trouverAchat(ctx.courses ?? [], dit, (x) => lireArticle(x.titre).nom) ?? (/courses|liste/.test(ou) ? trouver(dit, ctx.courses ?? [], (x) => x.titre)[0] : undefined)
    if (c) { const n = lireArticle(c.titre).nom; return changer(emojiDe(n), n, 'Enlevé des courses', `C’est enlevé : ${minuscule(n)}.`, [{ action: 'supprimer', sorte: 'course', id: c.id, titre: n }], `Enlever ${LE_TITRE(n)} des courses ?`) }
    if (/courses|liste/.test(ou)) return plusieursAchats(dit, o) ?? pasFait(`${LE_TITRE(telQueDit(dit, o.dite))} n’est pas dans la liste de courses.`)
  }
  if (!/taches|menu/.test(ou)) {
    const { f, lesquels } = evenementDit(dit, o)
    if (lesquels) return lequel(lesquels, o)
    if (f) {
      if (f.e.modifiable === false) return pasATOi(f.e.title, f.e.par, ctx)
      const quand = f.e.repete ? 'toutes ses dates' : quandFois(f, o)
      return changer('🗓️', nomEvt(f.e), 'Supprimé de l’agenda', `C’est supprimé : ${evtDit(f.e)}.`, [{ action: 'supprimer', sorte: 'evenement', id: f.e.id, titre: f.e.title }], `Supprimer ${LE_TITRE(nomEvt(f.e))}, ${quand} ?`)
    }
  }
  if (sansNom(dit, UNE_TACHE)) {
    const { x, lesquelles } = tacheSansNom(o)
    if (lesquelles) return laquelle(lesquelles)
    if (x) return changer('✅', x.titre, 'Supprimée des tâches', `C’est supprimé : ${minuscule(x.titre)}.`, [{ action: 'supprimer', sorte: 'tache', id: x.id, titre: x.titre }], `Supprimer la tâche ${LE_TITRE(x.titre)} ?`)
  }
  if (!/agenda|calendrier|planning|menu/.test(ou)) {
    const l = trouver(dit, ctx.taches ?? [], (x) => x.titre, true)
    if (l[0]) return l[0].modifiable === false ? pasATOi(l[0].titre, l[0].par, ctx) : changer('✅', l[0].titre, 'Supprimée des tâches', `C’est supprimé : ${minuscule(l[0].titre)}.`, [{ action: 'supprimer', sorte: 'tache', id: l[0].id, titre: l[0].titre }], `Supprimer la tâche ${LE_TITRE(l[0].titre)} ?`)
  }
  const p = o.lire(pourPhrase(dit)), jour = p.jour
  const plats = trouver(dit, (ctx.menus ?? []).filter((m) => m.jour >= jourISO(o.now) && (!jour || m.jour === jour)), (m) => m.nom ?? '')
  if (plats[0]) return changer('🍲', plats[0].nom ?? 'Le plat', 'Enlevé du menu', `C’est enlevé du menu : ${minuscule(plats[0].nom ?? 'le plat')}.`, [{ action: 'supprimer', sorte: 'repas', id: plats[0].id, titre: plats[0].nom ?? 'Le plat' }], `Enlever ${LE_TITRE(plats[0].nom ?? 'ce plat')} du menu, ${jourDit(plats[0].jour, o.now)} ?`)
  const deux = plusieursAchats(dit, o)
  if (deux) return deux
  if (sansNom(dit, UN_RDV)) return pasFait('Je ne vois pas de rendez-vous à supprimer.')
  return pasFait(`Je ne trouve pas ${LE_TITRE(telQueDit(dit, o.dite))} dans Nidoo.`)
}

function cocher(i: { sorte: 'cocher' | 'decocher'; reste: string; siTrouve?: boolean }, o: Outils): ComprisSiri | null {
  const { ctx } = o, dit = ` ${i.reste}`.replace(OU_CA, '').trim(), nom = dit.replace(/^(?:achete|achetees?|pris|repris) /, '').replace(/^(?:le |la |les |l |du |de la |de l |des |un |une |mon |ma |mes )/, '')
  if (i.sorte === 'decocher') return pasFait('Pour décocher, ouvre Nidoo : c’est dans « Terminées ».')
  const achat = /^(?:achete|achetees?|pris|repris) /.test(dit)
  const t = achat ? [] : trouver(dit, ctx.taches ?? [], (x) => x.titre, true)
  if (t.length) {
    // la même, plusieurs jours : la plus proche
    const x = t[0]
    return changer('✅', x.titre, 'Fait', `C’est coché : ${minuscule(x.titre)}.`, [{ action: 'cocher', sorte: 'tache', id: x.id, titre: x.titre }])
  }
  const lots = nom.split(/ et | ,|, /).map((x) => x.replace(/^(?:le |la |les |l |du |de la |de l |des |un |une )/, '').trim()).filter(Boolean)
  const c = lots.map((n) => trouverAchat(ctx.courses ?? [], n, (x) => lireArticle(x.titre).nom)).filter((x): x is NonNullable<typeof x> => !!x)
  if (c.length) {
    const noms = c.map((x) => lireArticle(x.titre).nom)
    return changer('🛒', liste(noms), 'Dans le panier', `C’est coché : ${liste(noms.map(minuscule))}.`, c.map((x) => ({ action: 'cocher', sorte: 'course', id: x.id, titre: lireArticle(x.titre).nom })))
  }
  // « on a invité Mamie samedi à midi » : une date, donc une chose à noter
  const p = o.lire(pourPhrase(i.reste))
  if (i.siTrouve && !achat && (p.jour || p.heure)) return null
  return pasFait(achat ? `${LE_TITRE(telQueDit(nom, o.dite))} n’est pas sur la liste de courses.` : `Je ne trouve pas ${LE_TITRE(telQueDit(nom || dit, o.dite))} dans les tâches ni dans les courses.`)
}

const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, dix: 10, quinze: 15, vingt: 20, trente: 30 }
/** « d'une heure et demie », « de deux jours » → minutes. */
function dureeDite(t: string): { mn: number; avant: string } | null {
  const m = /^(.+?) d(?:e)? (une demi heure|un quart d heure|trois quarts d heure|(\d+|[a-z]+) (minutes?|heures?|h|jours?|semaines?)(?: et (demie?|quart))?)$/.exec(t)
  if (!m) return null
  if (!m[3]) return { avant: m[1], mn: /demi/.test(m[2]) ? 30 : /^un /.test(m[2]) ? 15 : 45 }
  const n = NOMBRES[m[3]] ?? Number(m[3])
  if (!Number.isFinite(n)) return null
  return { avant: m[1], mn: n * (/^m/.test(m[4]) ? 1 : /^h/.test(m[4]) ? 60 : /^j/.test(m[4]) ? 1440 : 10080) + (m[5] ? (/^d/.test(m[5]) ? 30 : 15) : 0) }
}
/** « le dentiste de mardi | à jeudi 15 h » : ce qu'on déplace, et où. */
function versQuand(t: string, o: Outils): { quoi: string; jour: string | null; heure: string | null } | null {
  for (const m of t.matchAll(/ (?:a la |a |au |pour (?:le |la )?|sur |vers )/g)) {
    const quoi = t.slice(0, m.index).trim(), ou = t.slice(m.index! + 1)
    if (!mots(quoi).length && !sansNom(quoi, UN_RDV) && !sansNom(quoi, UNE_TACHE)) continue
    if (/^(?:a |pour )?la semaine prochaine$/.test(ou)) return { quoi, jour: '+7', heure: null }
    for (const essai of [ou.replace(/^(?:a|au|pour|sur|vers) (?:la )?/, ''), ou]) {
      const p = o.lire(pourPhrase(essai))
      if ((p.jour || p.heure) && !mots(p.titre).length) return { quoi, jour: p.jour, heure: p.heure }
    }
  }
  return null
}

function deplacerEvt(f: Fois, vers: { jour: string | null; heure: string | null; mn?: number }, o: Outils): ComprisSiri {
  const { ctx } = o, ici = fuseauDici(), maison = ctx.maison ?? null, e = f.e
  if (e.modifiable === false) return pasATOi(e.title, e.par, ctx)
  if (e.repete) return pasFait(`${LE_TITRE(nomEvt(e))} revient régulièrement : change-le dans Nidoo, pour ne pas déplacer toutes ses dates.`)
  let at = f.at, tout = e.all_day
  if (vers.mn) at = new Date(at.getTime() + vers.mn * 6e4)
  else {
    // l'heure d'avant se garde là où elle a été dite (le dentiste de 10 h à Paris reste à 10 h à Paris) ; une nouvelle heure est d'ici
    const la = e.all_day ? null : e.fuseau ?? null, avant = lireA(at, la)
    const jour = vers.jour === '+7' ? jourISO(new Date(avant.getFullYear(), avant.getMonth(), avant.getDate() + 7)) : vers.jour ?? jourISO(vers.heure ? at : avant)
    if (vers.heure) (at = new Date(deISO(jour).getFullYear(), deISO(jour).getMonth(), deISO(jour).getDate(), Number(vers.heure.slice(0, 2)), Number(vers.heure.slice(3))), tout = false)
    else at = la && la !== ici ? instantA(jour, heureISO(avant), la) : new Date(deISO(jour).getFullYear(), deISO(jour).getMonth(), deISO(jour).getDate(), avant.getHours(), avant.getMinutes())
  }
  const ecart = Math.round((deISO(jourISO(at)).getTime() - deISO(jourISO(f.at)).getTime()) / 864e5)
  const fin = e.ends_on ? jourISO(new Date(deISO(e.ends_on).getFullYear(), deISO(e.ends_on).getMonth(), deISO(e.ends_on).getDate() + ecart)) : null
  const quand = `${jourDit(jourISO(at), o.now)}${tout ? '' : ` ${aHeure(heureISO(at), at, null, ici, ailleurs(at, ici, maison) ? maison : null)}`}`
  return changer('🗓️', nomEvt(e), majuscule(quand), `C’est déplacé : ${evtDit(e)}, ${quand}.`, [{ action: 'deplacer', sorte: 'evenement', id: e.id, titre: e.title, starts_at: at.toISOString(), all_day: tout, ends_on: fin, fuseau: tout ? null : vers.heure ? ici : e.fuseau ?? null }])
}
function deplacerTache(x: TacheSiri, vers: { jour: string | null; heure: string | null; mn?: number }, o: Outils): ComprisSiri {
  if (x.modifiable === false) return pasATOi(x.titre, x.par, o.ctx)
  let jour = vers.jour === '+7' ? jourISO(new Date(deISO(x.echeance ?? jourISO(o.now)).getTime() + 7 * 864e5 + 36e5)) : vers.jour ?? x.echeance ?? jourISO(o.now), heure = vers.heure ?? x.heure ?? null
  if (vers.mn) {
    const d = x.echeance ? deISO(x.echeance) : new Date(o.now)
    if (x.heure) d.setHours(Number(x.heure.slice(0, 2)), Number(x.heure.slice(3)))
    const n = new Date(d.getTime() + vers.mn * 6e4)
    jour = jourISO(n)
    heure = x.heure ? heureISO(n) : null
  }
  const quand = `${jourDit(jour, o.now)}${heure ? ` à ${heureDite(heure)}` : ''}`
  const at = heure ? new Date(deISO(jour).getFullYear(), deISO(jour).getMonth(), deISO(jour).getDate(), Number(heure.slice(0, 2)), Number(heure.slice(3))) : null
  const sienne = !(x.qui ?? []).length ? !x.par || x.par === o.ctx.moi : x.qui!.includes(o.ctx.moi)
  const rappel = at && at.getTime() > o.now.getTime() && sienne && o.ctx.rappels !== false ? at.toISOString() : null
  return changer('✅', x.titre, majuscule(quand), `C’est déplacé : ${minuscule(x.titre)}, ${quand}.`, [{ action: 'deplacer', sorte: 'tache', id: x.id, titre: x.titre, echeance: jour, heure, rappel }])
}
function deplacer(reste: string, verbe: string, o: Outils, siTrouve = false): ComprisSiri | null {
  const duree = dureeDite(reste), v = duree ? null : versQuand(reste, o)
  const quoi = duree?.avant ?? v?.quoi ?? reste
  const vers = duree ? { jour: null, heure: null, mn: /^avance/.test(verbe) ? -duree.mn : duree.mn } : v ? { jour: v.jour, heure: v.heure } : null
  if (vers && sansNom(quoi, UNE_TACHE)) {
    const { x, lesquelles } = tacheSansNom(o)
    if (lesquelles) return laquelle(lesquelles)
    if (x) return deplacerTache(x, vers, o)
  }
  const { f, lesquels } = evenementDit(quoi, o)
  const t = f || lesquels ? [] : trouver(quoi, o.ctx.taches ?? [], (x) => x.titre, true)
  if (!f && !lesquels && !t.length) return siTrouve ? null : pasFait(sansNom(quoi, UN_RDV) ? 'Je ne vois pas de rendez-vous ce jour-là.' : sansNom(quoi, UNE_TACHE) ? 'Je ne vois pas de tâche à déplacer.' : mots(quoi).length ? `Je ne trouve pas ${LE_TITRE(telQueDit(quoi.replace(/^(?:le |la |les |l |mon |ma |mes )/, ''), o.dite))} dans Nidoo.` : 'Je n’ai pas compris quoi déplacer.')
  if (lesquels) return lequel(lesquels, o)
  if (!vers) return siTrouve ? null : pasFait(`Redis-le avec le jour ou l’heure, par exemple : « déplace le dentiste à jeudi 15${'\u00a0'}h ».`)
  return f ? deplacerEvt(f, vers, o) : deplacerTache(t[0], vers, o)
}

/** « Annule » : ce qu'on vient d'ajouter (tout ce qui a été dit d'une traite). */
function annuler(o: Outils): ComprisSiri {
  const l = o.ctx.derniers ?? []
  if (!l.length) return pasFait('Il n’y a rien à annuler : je n’ai rien ajouté ces dernières minutes.')
  const tous = l.filter((x) => Math.abs(new Date(x.le).getTime() - new Date(l[0].le).getTime()) < 2000)
  const noms = tous.map((x) => (x.sorte === 'course' ? lireArticle(x.titre).nom : x.titre))
  return changer('↩️', liste(noms), 'Annulé', `C’est annulé : ${liste(noms.map(minuscule))}.`, tous.map((x) => ({ action: 'supprimer', sorte: x.sorte, id: x.id, titre: x.titre })), `Enlever ${liste(noms.map(LE_TITRE))}, ajouté${noms.length > 1 ? 's' : ''} à l’instant ?`)
}
/** « En fait mardi », « non, plutôt à 15 h » : le dernier ajouté change de jour ou d'heure. */
function plutot(reste: string, o: Outils): ComprisSiri | null {
  const p = o.lire(pourPhrase(reste)), d = (o.ctx.derniers ?? []).find((x) => x.sorte === 'evenement' || x.sorte === 'tache')
  if ((!p.jour && !p.heure) || mots(p.titre).length) return null
  if (!d) return pasFait('Il n’y a rien à corriger : je n’ai rien ajouté ces dernières minutes.')
  const vers = { jour: p.jour, heure: p.heure }
  if (d.sorte === 'tache') { const t = (o.ctx.taches ?? []).find((x) => x.id === d.id); return t ? deplacerTache(t, vers, o) : null }
  const e = (o.ctx.evenements ?? []).find((x) => x.id === d.id)
  return e ? deplacerEvt({ e: lisible(e as EvtSiri, o.ctx), at: nextOccurrence(lisible(e as EvtSiri, o.ctx), false, o.now) }, vers, o) : null
}

/** null : finalement, ce n'était pas une correction (« j'ai pris rendez-vous… »). */
export function changerCe(i: Exclude<Intention, { sorte: 'question' }>, o: Outils): ComprisSiri | null {
  switch (i.sorte) {
    case 'supprimer': return supprimer(i.reste, o)
    case 'cocher': case 'decocher': return cocher({ ...i, sorte: i.sorte }, o)
    case 'deplacer': return deplacer(i.reste, i.verbe ?? '', o, i.siTrouve)
    case 'vider': return VIDE
    case 'annuler': return annuler(o)
    case 'plutot': return plutot(i.reste, o)
  }
}

