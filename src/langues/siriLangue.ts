// Siri dans la langue de chacun : ce qui est dit est remis dans les mots du cerveau (siri.ts), qui le lit comme en français
// (lib/siriCerveau.ts), et la réponse repart dans la langue de départ, avec le même moteur que l'appli (moteur.ts, dates.ts).
// Lu par l'iPhone sans page : ios/App/Partage/cerveau.js (scripts/siri_cerveau.mjs, qui y met aussi les mots de chaque langue).
import tables from 'virtual:langues-siri'
import { parlerCategories } from '../lib/categoriesLangue'
import { parlerCourses } from '../lib/courses'
import { LES_RECETTES } from '../lib/recettes'
import { lireSiri, type ComprisSiri, type ContexteSiri, type DemandeSiri } from '../lib/siriCerveau'
import { minuscule } from '../lib/siriDire'
import { datesDites, prixLocal } from './dates'
import { lexiqueDe, platsDe } from './lexique'
import { apprendreNoms, sansMajuscule } from './majuscules'
import { parPhrases, traducteur, type Dico, type Langue, type Traducteur } from './moteur'
import { versMotsFrancais } from './motsDuJour'
import { enFrancais, MOMENTS } from './siri'

type Autre = Exclude<Langue, 'fr'>
type Outils = { t: Traducteur; reste: (l: string) => (t: string, heure?: boolean) => string; vers: (nom: string) => string | null; lexique: ReturnType<typeof lexiqueDe> }
const propres = new Set<string>(), dits = new Set<string>()
const prets = new Map<string, Outils>()
const LOCALES: Record<Autre, string> = { en: 'en-GB', es: 'es-ES', pt: 'pt-BR', it: 'it-IT', de: 'de-DE' }

function outils(l: Autre, locale: string): Outils {
  const deja = prets.get(locale)
  if (deja) return deja
  const i = tables.langues.indexOf(l), d: Dico = {}
  for (const x of tables.lignes) if (x[i + 1]) d[x[0]] = x[i + 1]
  if (l === 'de') apprendreNoms(tables.noms)
  const lire = datesDites(locale)
  const t = traducteur(d, () => propres, (x, heure) => lire(x, heure), (x) => sansMajuscule(x, l), () => dits, (x) => (l === 'es' ? `«${x}»` : l === 'de' ? `„${x}“` : `“${x}”`))
  const lexique = lexiqueDe(l, (x) => t.phrase(x))
  const plat = platsDe(l, LES_RECETTES.map((r) => r.nom), (x) => t.phrase(x))
  const o: Outils = { t, reste: datesDites, lexique, vers: (nom) => plat(nom) ?? lexique.vers(nom) }
  prets.set(locale, o)
  return o
}

const LE_JOUR: Record<Autre, [RegExp, string][]> = {
  en: [[/\b(is|was) (?=(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day)/g, '$1 on ']],
  es: [[/(^|\s)(es|fue) (?=(?:lunes|martes|miércoles|jueves|viernes|sábado|domingo))/gi, '$1$2 el ']],
  pt: [[/(^|\s)(é|foi) (?=(?:segunda|terça|quarta|quinta|sexta)-feira)/gi, '$1$2 na '], [/(^|\s)(é|foi) (?=(?:sábado|domingo))/gi, '$1$2 no ']],
  it: [], de: [[/\b(ist|war) (?=(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag))/g, '$1 am ']],
}
/** Ce que les gens ont écrit (un rendez-vous, une tâche) se redit tel quel. */
function garder(ctx: ContexteSiri, r: ComprisSiri, l: Autre) {
  propres.clear(); dits.clear()
  for (const m of ctx.membres) propres.add(m.nom)
  const met = (t: string | null | undefined) => { const x = t?.replace(/[\s\u00a0\u202f]+/g, ' ').replace(/'/g, '’').trim(); if (x) for (const y of [x, minuscule(x), x.charAt(0).toUpperCase() + x.slice(1), sansMajuscule(x, l)]) dits.add(y) }
  for (const x of ctx.evenements ?? []) { met(x.title); met(x.lieu) }
  for (const x of ctx.taches ?? []) met(x.titre)
  for (const x of ctx.menus ?? []) met(x.nom)
  for (const x of r.lignes) { if (x.genre !== 'course' && x.genre !== 'repas') met(x.titre); if (x.genre === 'evenement') met(x.lieu); if (x.genre === 'lieu') met(x.adresse) }
  // (un plat que l'appli ne connaît pas garde ses mots)
  for (const x of r.lignes) if (x.genre === 'repas' && !x.recette) met(x.titre)
  for (const x of r.changements ?? []) met(x.titre)
  // (« Demain », « Au menu » : la tête d'une réponse est à l'appli)
  if (r.manque || (r.lignes.length === 1 && r.lignes[0].genre !== 'course' && r.lignes[0].genre !== 'repas')) met(r.titre)
}

/** « es martes » : « es el martes » ; « 06–13 marzo » : « 6–13 marzo » ; une phrase commence par sa majuscule. */
function phrases(t: string, l: Autre, o: Outils): string {
  if (!t) return t
  const lie = (x: string) => LE_JOUR[l].reduce((y, [de, vers]) => y.replace(de, vers), x).replace(/(^|\s)0(\d)(?=[–-]\d)/g, '$1$2')
  const maj = (fr: string, x: string) => (/^[«“„¿¡\s]*[A-ZÀ-Ý]/.test(fr) ? x.replace(/(^|[.!?…]["”»“]? )([«“„¿¡]*)(\p{Ll})/gu, (_, a: string, b: string, c: string) => `${a}${b}${c.toUpperCase()}`) : x)
  // (phrase par phrase : « C'est noté : … » n'avale pas « Je te préviens à ce moment-là. »)
  // (« Demain soir, c'est 2. » : combien à table, pas une liste)
  return parPhrases(t).map((x) => lie(maj(x, o.t.tr(x.replace(/^(.+), c’est (\d+)\.$/, '$1 : $2 à table.'))))).join(' ').replace(/ ;/g, ';').replace(/(\d+)[.,](\d{2})[\s\u00a0]€/g, (_, a: string, b: string) => prixLocal(`${a},${b}\u00a0€`))
}
const regle = (d: { langue?: string; locale?: string }): [Autre, string] | null => {
  const l = (d.langue ?? 'fr') as Autre
  return l in LOCALES ? [l, d.locale?.toLowerCase().startsWith(l) && d.locale.length > 2 ? d.locale.replace('_', '-') : LOCALES[l]] : null
}
/** Une phrase que l'iPhone a composée en français (« C'est noté : mangue et pommes. »), dans la langue de Siri. `ecrits` : ce que
 *  quelqu'un a écrit, et les prénoms. */
export function direEn(t: string, d: { langue?: string; locale?: string; ecrits?: string[] }): string {
  const r = regle(d)
  if (!r) return t
  const o = outils(...r)
  propres.clear(); dits.clear()
  for (const x of d.ecrits ?? []) if (x) { propres.add(x); dits.add(minuscule(x)) }
  o.reste(r[1])
  o.t.oublier()
  const x = phrases(t, r[0], o)
  datesDites(null)
  return x
}

/** `langue` : celle de Siri (« en »), `locale` : la façon d'y écrire l'heure (« en-US »). Sans elles, c'est en français.
 *  `traduit` : la phrase est déjà en français (l'iPhone l'a composée), seule la réponse change de langue. */
export function lireSiriEn(d: DemandeSiri & { langue?: string; locale?: string; traduit?: boolean }, ctx: ContexteSiri): ComprisSiri {
  const x = regle(d)
  if (!x) { parlerCourses(null); parlerCategories(null); datesDites(null); return lireSiri(d, ctx) }
  const [l, locale] = x
  // la phrase se lit en français : les dates, les heures et les courses y sont écrites comme le cerveau les attend
  datesDites(null); parlerCourses(null)
  const o = outils(l, locale)
  datesDites(null)
  parlerCategories((t) => versMotsFrancais(t, l))
  const lu = (t: string | null | undefined, genre: string) => (t && d.traduit ? t.replace(/^(coche|supprime) (.+?)( de la liste de courses|)$/, (_, v: string, y: string, ou: string) => `${v} ${o.vers(y)?.toLowerCase() ?? y}${ou}`) : t ? enFrancais(t, l, genre, { vers: o.vers, preparer: o.lexique.preparer, prenoms }) : t)
  // « judo for Tom », « Léa’s dentist » : quelqu'un de la maison
  const noms = ctx.membres.map((m) => m.nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean).join('|')
  const prenoms = (t: string) => (!noms ? t : t.replace(new RegExp(`(^|\\s)(${noms})’s (?!birthday)(\\S+)`, 'gi'), '$1$3 de $2').replace(new RegExp(`\\s(?:for|para|per|für)\\s+(${noms})(?=\\s|$)`, 'gi'), ' pour $1'))
  // (« six », « tomorrow at 3 » : les réponses se lisent comme le reste)
  const q = { ...d, texte: lu(d.texte, d.genre)!, quand: lu(d.quand, 'quand'), heure: lu(d.heure, 'heure'), combien: lu(d.combien, 'combien') }
  const r = lireSiri(q, ctx)
  // « take out the trash tonight » : le moment resté dans le nom d'une tâche reprend sa langue
  const DE = { en: 'for', es: 'de', pt: 'de', it: 'di', de: 'für' }[l], POUR = { en: 'for', es: 'para', pt: 'para', it: 'per', de: 'für' }[l]
  const nom = (x: string) => x.replace(MOMENTS, (y) => { const z = o.t.phrase(y.toLowerCase()) ?? y; return /^[A-Z]/.test(y) ? z.charAt(0).toUpperCase() + z.slice(1) : z }).replace(new RegExp(` (de |d’|pour )(${noms || '§'})(?=\\s|$)`, 'g'), (_, y: string, z: string) => ` ${y === 'pour ' ? POUR : DE} ${z}`)
  for (let c: ComprisSiri | undefined = r; c; c = c.puis) for (const x of c.lignes) if (x.genre === 'tache' || x.genre === 'evenement' || x.genre === 'envie' || x.genre === 'lieu') x.titre = nom(x.titre)
  const rendu = traduire(r)
  datesDites(null)
  return rendu

  // (« ajoute du pain et supprime le lait » : la suite aussi)
  function traduire(r: ComprisSiri): ComprisSiri {
    const avant = r.titre
    if (r.lignes.length && !/^Anniversaire d/.test(avant)) r.titre = nom(r.titre)
    // le même nom dans ce qui se dit ; en allemand, ses majuscules (« Notiert: Zahnarzt »)
    const noms2 = l === 'de' ? [...(ctx.evenements ?? []).map((x) => x.title), ...(ctx.taches ?? []).map((x) => x.titre), ...r.lignes.filter((x) => x.genre !== 'course' && x.genre !== 'repas').map((x) => x.titre), ...r.lignes.filter((x) => x.genre === 'repas' && !x.recette).map((x) => x.titre)] : []
    const redire = (x: string) => {
      let y = avant && avant !== r.titre ? x.replace(minuscule(avant), minuscule(r.titre)).replace(avant, r.titre) : x
      for (const z of noms2) if (z && minuscule(z) !== z) y = y.replace(minuscule(z), z)
      return y
    }
    r.dit = redire(r.dit); r.court = redire(r.court); r.detail = redire(r.detail)
    garder(ctx, r, l)
    o.reste(locale)
    o.t.oublier()
    const tr = (t: string) => phrases(t, l, o)
    return { ...r, question: tr(r.question), titre: tr(r.titre), detail: tr(r.detail), dit: tr(r.dit), court: tr(r.court), ...(r.confirmer ? { confirmer: tr(r.confirmer) } : {}), ...(r.suite ? { suite: { ...r.suite, question: tr(r.suite.question), dit: tr(r.suite.dit) } } : {}), ...(r.puis ? { puis: traduire(r.puis) } : {}) }
  }
}
