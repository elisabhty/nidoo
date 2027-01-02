import { ETAPES_1 } from './partie1'
import { ETAPES_2 } from './partie2'
import { ETAPES_3 } from './partie3'
import { ETAPES_4 } from './partie4'
import { ETAPES_5 } from './partie5'
import { ETAPES_6 } from './partie6'
import { ETAPES_7 } from './partie7'
import { attenteAnglaise } from './cuissonCourte'

/** La préparation d'une recette (Elisa, 2 déc. : « il n'y a pas les étapes des recettes »), recoupée avec des
 *  recettes de référence en ligne (750g, sites de cuisine du Maghreb et d'Afrique, Santé publique France pour bébé) :
 *  le temps (préparation et cuisson), la difficulté, le repos à part (au frais, marinade, trempage, pousse, repos de
 *  pâte ; « ~ » devant = facultatif ou conseillé) et les étapes, au tutoiement. */
export type Preparation = { minutes: number; difficulte: 'facile' | 'moyen'; repos: string | null; reposFacultatif: boolean; etapes: string[]; ensemble: boolean[]; attentes: (Attente | null)[]; feux: Feu[][] }

/** Le feu d'une étape (Elisa, 2 déc. : « le feu doux, feu fort, de façon UI UX ») : dit dans le texte (« à feu doux »)
 *  ou sous-entendu par le geste (revenir, dorer : moyen ; mijoter, frémir : doux ; saisir, bouillir : vif). Au plus
 *  deux, dans l'ordre (« moyen, puis doux ») ; rien pour le four (sa température a sa pastille). */
export type Feu = 'tres-doux' | 'doux' | 'moyen' | 'vif'
const FEUX: [Feu, RegExp, boolean][] = [
  ['tres-doux', /feu très doux/g, true],
  ['doux', /feu doux|feu tout doux/g, true],
  ['moyen', /feu moyen/g, true],
  ['vif', /feu vif|feu fort|à vif\b/g, true],
  ['vif', /très chaude|saisis|ébullition|fais bouillir|gros bouillons|fais sauter/g, false],
  ['moyen', /fais(?:-[a-z]+)? (?:revenir|dorer|rissoler)|fais (?:fondre|suer) [^.;]*(?:poêle|cocotte)/g, false],
  ['doux', /mijot|frémi|petits bouillons|bain-marie|fais(?:-[a-z]+)? (?:fondre|suer|confire)|confire/g, false],
]
export function feuxDe(texte: string): Feu[] {
  const t = texte.toLowerCase()
  const four = /four|°c|gril\b|sous le gril|plaque/.test(t)
  const vus: { feu: Feu; i: number; dit: boolean }[] = []
  for (const [feu, re, dit] of FEUX) {
    if (four && !dit) continue
    for (const m of t.matchAll(re)) vus.push({ feu, i: m.index ?? 0, dit })
  }
  // ce qui est dit l'emporte sur ce qui est sous-entendu, dans la même proposition
  const dits = vus.filter((v) => v.dit)
  const garder = vus.filter((v) => v.dit || !dits.some((d) => Math.abs(d.i - v.i) < 60))
  const ordre = garder.sort((a, b) => a.i - b.i).map((v) => v.feu)
  return ordre.filter((f, n) => f !== ordre[n - 1]).slice(0, 2)
}

/** Une étape où l'on attend (Elisa, 2 déc. : la mijotation) : combien de temps (la borne basse : on vérifie tôt), le
 *  libellé tel qu'écrit (« 1h30 à 2h »), le texte sans la durée, et ce qui se passe (ça mijote, au four, au frais…). */
export type Attente = { minutes: number; libelle: string; sans: string; genre: 'mijote' | 'four' | 'cuit' | 'frais' | 'leve' | 'repos' }
const RE_DUREE = /(\d+(?:h(?:\d{2})?|\smin)\sà\s\d+h(?:\d{2})?|\d+(?:\sà\s\d+)?(?:h(?:\d{2})?|\smin)\b)/
const RE_VERBE = /(laisse (?:encore )?(?:mijoter|cuire|frémir|lever|reposer|gonfler|réduire)|mets(?:-la|-le|-les)? au frais|au frais|poursuis|fais (?:cuire|gratiner|rôtir|précuire|mijoter)|fais-(?:le|la|les) (?:cuire|rôtir|précuire))/i
// la borne basse, avec son unité (« 45 min à 1h15 » : 45 ; « 3 à 6h » : 180 ; « 1h30 à 2h » : 90)
const minutesDe = (libelle: string) => {
  const m = /^(\d+)(h(\d{2})?|\smin)?/.exec(libelle)!
  if (m[2]?.startsWith('h')) return Number(m[1]) * 60 + Number(m[3] ?? 0)
  if (m[2]) return Number(m[1])
  return /h(?:\d{2})?$/.test(libelle) ? Number(m[1]) * 60 : Number(m[1])
}
export function attenteDe(texte: string, four = false): Attente | null {
  const en = attenteAnglaise(texte)
  if (en && en.minutes >= 5) return en
  const v = RE_VERBE.exec(texte)
  if (!v) return null
  const apres = texte.slice(v.index)
  const d = RE_DUREE.exec(apres)
  // « fais-le rôtir 15 min par livre », « louche par louche » : du temps actif, pas une attente
  if (!d || /par livre|louche/.test(apres.slice(0, d.index + d[0].length + 12))) return null
  const minutes = minutesDe(d[1])
  if (minutes < 5) return null
  // ce qui se passe, lu dans la proposition de l'attente seulement (« fais cuire 30 min ; laisse reposer 5 min »)
  const t = (apres.slice(0, d.index + d[0].length) + apres.slice(d.index + d[0].length).split(/[;:.,(]/)[0]).toLowerCase()
  const genre = /au frais|réfrigérateur/.test(t)
    ? 'frais'
    : /laisse (?:encore )?lever/.test(t)
      ? 'leve'
      : /reposer|gonfler/.test(t)
        ? 'repos'
        : /four|gratiner|rôtir|à blanc|°c/.test(t) || (four && /^fais(?:-[a-z]+)? cuire/.test(t) && !/riz|pâtes|pommes de terre|œufs|eau|vapeur|poêle|cocotte|casserole|faitout|couvert|feu/.test(t))
          ? 'four'
          : /mijot|frémir|réduire|couvert|feu (?:très )?doux|poursuis|cocotte/.test(t)
            ? 'mijote'
            : 'cuit'
  const sans = texte
    .replace(new RegExp(`\\s(?:environ |au moins |encore )?${d[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), '')
    .replace(/\s+([,.])/g, '$1')
    .replace(/\s+([;:])/g, '\u00a0$1')
  return { minutes, libelle: d[1], sans, genre }
}

// des espaces insécables : « : », « ; », « 20 min » ne partent jamais seuls à la ligne
export const net = (t: string) =>
  t
    .replace(/ ([:;!?»])/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    // les heures sans espace (Elisa, 2 déc. : « 2h30 plutôt ») : « 2h30 », « 1h », « 3 à 6h »
    .replace(/(\d) h (\d{2})\b/g, '$1h$2')
    .replace(/(\d) h\b/g, '$1h')
    .replace(/(\d) (min|°C|cl|l|g|ml)\b/g, '$1\u00a0$2')

const PREPARATIONS = new Map<string, Preparation>()
for (const bloc of [ETAPES_1, ETAPES_2, ETAPES_3, ETAPES_4, ETAPES_5, ETAPES_6, ETAPES_7].join('\n').split(/^# /m).slice(1)) {
  const [tete, ...lignes] = bloc.trim().split('\n')
  const [id, minutes, difficulte, repos = ''] = tete.split('|').map((x) => x.trim())
  PREPARATIONS.set(id, {
    minutes: Number(minutes),
    difficulte: difficulte === 'moyen' ? 'moyen' : 'facile',
    repos: repos ? net(repos.replace(/^~/, '')) : null,
    reposFacultatif: repos.startsWith('~'),
    etapes: lignes.map((l) => net(l.trim().replace(/^& /, ''))).filter(Boolean),
    // « & » devant une étape : elle se fait en même temps que la précédente
    ensemble: lignes.map((l) => l.trim()).filter(Boolean).map((l) => l.startsWith('& ')),
    attentes: [],
    feux: [],
  })
  const p = PREPARATIONS.get(id)!
  p.attentes = p.etapes.map((e, i) => attenteDe(e, p.etapes.slice(0, i + 1).some((x) => /four|°C/.test(x))))
  p.feux = p.etapes.map((e, i) => (p.attentes[i]?.genre === 'four' || p.attentes[i]?.genre === 'frais' ? [] : feuxDe(e)))
}

export const preparationDe = (id: string): Preparation | null => PREPARATIONS.get(id) ?? null

/** La préparation d'une recette ajoutée par la famille : ses étapes, lues comme les nôtres (les durées dites deviennent
 *  des minuteurs, « à feu doux » sa jauge). */
export function inscrirePreparation(id: string, p: { minutes: number; difficulte: 'facile' | 'moyen'; etapes: string[] }) {
  const etapes = p.etapes.map((e) => net(e.trim())).filter(Boolean)
  const attentes = etapes.map((e, i) => attenteDe(e, etapes.slice(0, i + 1).some((x) => /four|°C/.test(x))))
  PREPARATIONS.set(id, {
    minutes: p.minutes,
    difficulte: p.difficulte,
    repos: null,
    reposFacultatif: false,
    etapes,
    ensemble: etapes.map(() => false),
    attentes,
    feux: etapes.map((e, i) => (attentes[i]?.genre === 'four' || attentes[i]?.genre === 'frais' ? [] : feuxDe(e))),
  })
}
export const oublierPreparation = (id: string) => PREPARATIONS.delete(id)

/** Le temps d'une recette, en deux : « aux fourneaux » et ce qui cuit tout seul (mijoter, four, cuisson à l'eau). Le
 *  repos (au frais, pousse) est à part, dans sa pastille ; deux attentes en même temps ne comptent qu'une fois. */
export function tempsDe(p: Preparation): { actif: number; passif: number; genre: 'mijote' | 'four' | 'cuit' | null } {
  let passif = 0
  const parGenre: Record<string, number> = {}
  let bloc = 0
  p.etapes.forEach((_, i) => {
    const a = p.attentes[i]
    const m = a && ['mijote', 'four', 'cuit'].includes(a.genre) ? a.minutes : 0
    if (a && m) parGenre[a.genre] = (parGenre[a.genre] ?? 0) + m
    if (p.ensemble[i]) bloc = Math.max(bloc, m)
    else {
      passif += bloc
      bloc = m
    }
  })
  passif = Math.min(passif + bloc, Math.max(0, p.minutes - 5))
  const genre = (Object.entries(parGenre).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null) as 'mijote' | 'four' | 'cuit' | null
  return { actif: Math.max(5, p.minutes - passif), passif, genre: passif ? genre : null }
}
export const fourDe = (p: Preparation): number | null => {
  const m = /(\d+)\s°C/.exec(p.etapes.join(' '))
  return m ? Number(m[1]) : null
}

/** Pas pour tout le monde (le rapport du 2 déc. : œufs crus, poisson cru, huîtres, foie gras, mayonnaise maison) :
 *  une ligne discrète dans la fiche. */
const GROSSESSE = 'pas pour les tout-petits ni pendant la grossesse'
// les tout-petits (Santé publique France : rien de cru ou peu cuit avant 3 ans ; fruits à coque entiers à partir de
// 5 ans) et l'alcool, qui ne s'évapore pas tout à fait à la cuisson (le catalogue relu, 5 déc.)
const OEUFS = `Pour les tout-petits et pendant la grossesse : fais bien cuire les œufs, jaune compris.`
const COQUE = (n: string) => `${n} : pas entières ni en gros morceaux avant 5 ans, concasse-les finement pour les petits.`
const VIN = `Le vin ne s’évapore pas tout à fait à la cuisson : pour une version sans alcool, remplace-le par du bouillon.`
const ATTENTION: Record<string, string> = {
  D08: `Œufs crus et amaretto : ${GROSSESSE}.`,
  D09: `Œufs crus : ${GROSSESSE}.`,
  SG01: `Poisson cru : ${GROSSESSE}.`,
  SG02: `Poisson cru : ${GROSSESSE}.`,
  E02: `Huîtres crues : ${GROSSESSE}.`,
  E01: `Foie gras : ${GROSSESSE}.`,
  D24: `Cœur coulant (œuf peu cuit) : ${GROSSESSE}.`,
  Q02: `Œufs à peine cuits : ${GROSSESSE}.`,
  Q07: OEUFS, Q29: OEUFS, MA3: OEUFS, TN1: OEUFS, TN2: OEUFS, TN3: OEUFS,
  Q23: `Pour les enfants, fais cuire les steaks hachés à cœur, sans les laisser rosés.`,
  E03: `Saumon fumé : ${GROSSESSE}.`,
  E05: `Saumon fumé et tarama : ${GROSSESSE}.`,
  VN2: COQUE('Cacahuètes'), TH1: COQUE('Cacahuètes'), MA2: COQUE('Amandes'), EQ04: COQUE('Amandes'),
  E10: COQUE('Noix'), US2: COQUE('Noix'),
  F05: `Pour les petits, coupe les tomates cerises en quatre.`,
  F06: `Pour les petits, coupe les grains de raisin en quatre et évite les bonbons durs.`,
  D13: `Les cerises gardent leur noyau : préviens les enfants, ou dénoyaute-les pour les plus petits. Le kirsch est facultatif.`,
  CD2: `Feuilles de manioc : jamais crues. Prends-les vendues pour la cuisine et respecte bien la cuisson.`,
  F13: `Huile très chaude : les enfants restent loin du caquelon. Mayonnaise maison (œufs crus) : ${GROSSESSE}.`,
  W04: VIN, W06: VIN, W07: VIN, W10: VIN, W11: VIN, W16: VIN, W18: VIN, FR1: VIN, Q12: VIN, F11: VIN, F12: VIN,
  W09: `Le vin et le kirsch restent alcoolisés : pour les enfants, prépare la fondue avec du bouillon, sans kirsch.`,
  BE1: `La bière ne s’évapore pas tout à fait à la cuisson : pour une version sans alcool, prends une bière sans alcool.`,
  UK1: `Pour une pâte sans alcool, remplace la bière par de l’eau pétillante bien froide.`,
  F14: `Le cidre ne s’évapore pas tout à fait à la cuisson : pour une version sans alcool, prends du jus de pomme.`,
  D01: `Le rhum est facultatif : laisse-le de côté pour les enfants.`,
  D12: `Le rhum est facultatif : laisse-le de côté pour les enfants. Pour les tout-petits, retire la fève de leur part.`,
}
const MAYO = `Mayonnaise maison (œufs crus) : ${GROSSESSE} ; celle du commerce convient.`
export const attentionDe = (r: { id: string; ingredients: { nom: string }[] }): string | null =>
  net(ATTENTION[r.id] ?? (r.ingredients.some((i) => i.nom === 'Mayonnaise') ? MAYO : '')) || null
export const idsAvecEtapes = () => [...PREPARATIONS.keys()]

/** « 45 min », « 1h », « 1h30 » */
export function duree(min: number): string {
  if (min < 60) return `${min}\u00a0min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}
/** Ce que dit la notification d'un minuteur fini : la durée, ou la borne basse d'une fourchette (« 1h30 à 2h »), et ce qui reste à regarder. */
export function annonceDe(a: Pick<Attente, 'minutes' | 'libelle' | 'genre'>): string {
  const max = a.libelle.replace(/\s/g, ' ').split(' à ')[1]
  if (!max) return `Ton minuteur de ${duree(a.minutes)} est terminé.`
  const quoi = a.genre === 'four' || a.genre === 'cuit' || a.genre === 'mijote' ? 'Vérifie la cuisson' : 'Regarde où ça en est'
  return `Ça fait ${duree(a.minutes)}. ${quoi} (durée prévue de ${duree(a.minutes)} à ${max.replace(' min', '\u00a0min')}).`
}

/** « 4:05 », « 1:02:30 » */
export function chrono(ms: number): string {
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Ce qui cuit, pour nommer un minuteur (une relecture du mode cuisine, 5 déc. : il « ne précise pas ce qui est en
 *  train de cuire ») : « Cuisson des pommes de terre » (et « Pommes de terre », en court) quand l'étape le dit ;
 *  sinon selon l'attente : « Cuisson au four », « Ça mijote »… */
const QUOI: Record<Attente['genre'], [string, string]> = {
  four: ['Cuisson au four', 'Four'],
  mijote: ['Ça mijote', 'Mijote'],
  cuit: ['Cuisson', 'Cuisson'],
  frais: ['Au frais', 'Au frais'],
  leve: ['La pâte lève', 'Pâte'],
  repos: ['Repos', 'Repos'],
}
const RE_OBJET = /\bcuire\s+(les|le|la|l['’])\s*([^\d,;:.()]+?)(?=\s+(?:épluchée?s?|environ|dans|à|au|aux|en|pendant|sur|avec|ensemble|jusqu|côté|et)\b|\s*\d|[,;:.(]|$)/i
const DE_ARTICLE: Record<string, string> = { les: 'des ', le: 'du ', la: 'de la ' }
export function ceQuiCuit(p: Preparation, i: number): { titre: string; court: string } | null {
  const a = p.attentes[i]
  if (!a) return null
  if (a.genre === 'cuit') {
    const m = RE_OBJET.exec(p.etapes[i])
    if (m) {
      const objet = m[2].trim()
      const art = m[1].toLowerCase()
      return { titre: `Cuisson ${DE_ARTICLE[art] ?? 'de l’'}${objet}`, court: objet.charAt(0).toUpperCase() + objet.slice(1) }
    }
  }
  const [titre, court] = QUOI[a.genre]
  return { titre, court }
}

/** Les ustensiles à sortir à la mise en place (la même relecture : « liste des ustensiles pendant la mise en place »),
 *  lus dans les étapes : le four et sa température, la poêle, la cocotte, le cuit-vapeur… */
const USTENSILES: [RegExp, string][] = [
  [/cuit-vapeur/i, 'Cuit-vapeur'],
  [/\bpoêle\b/i, 'Poêle'],
  [/\bcasserole\b/i, 'Casserole'],
  [/\bcocotte\b/i, 'Cocotte'],
  [/\bmarmite\b|\bfaitout\b/i, 'Marmite'],
  [/\bwok\b/i, 'Wok'],
  [/\bsaladier\b/i, 'Saladier'],
  [/\bplat\b/i, 'Plat'],
  [/\b(?:un|le|du|au|ton) moule\b|\bmoule à\b|\bdémoule/i, 'Moule'],
  [/\bramequins?\b/i, 'Ramequins'],
  [/\bplaque\b/i, 'Plaque du four'],
  [/papier cuisson/i, 'Papier cuisson'],
  [/\bfouet\b|\bfouette/i, 'Fouet'],
  [/\bbatteur\b|en neige/i, 'Batteur'],
  [/\bmixe\b|\bmixeur\b|\bblender\b|\bmixe-/i, 'Mixeur'],
  [/\brâpe\b|\brâpe-/i, 'Râpe'],
  [/\bpassoire\b|(?:^|[\s,;'’])égoutte/i, 'Passoire'],
  [/rouleau à pâtisserie|\babaisse\b/i, 'Rouleau à pâtisserie'],
  [/\bthermomètre\b/i, 'Thermomètre'],
  [/\bcaquelon\b/i, 'Caquelon'],
  [/\bfriteuse\b/i, 'Friteuse'],
  [/\bbarbecue\b|\bplancha\b/i, 'Barbecue ou plancha'],
  [/\bcuit-?œufs?\b/i, 'Cuit-œufs'],
  [/\bpoche à douille\b/i, 'Poche à douille'],
  [/\bmoulin à légumes\b|presse-purée/i, 'Presse-purée'],
]
export function ustensilesDe(p: Preparation): string[] {
  const tout = p.etapes.join(' ')
  const liste: string[] = []
  const four = fourDe(p)
  if (four || /\bfour\b|enfourne|gratine|fais rôtir/i.test(tout)) liste.push(four ? `Four ${four} °C` : 'Four')
  for (const [re, nom] of USTENSILES) if (re.test(tout) && !liste.includes(nom)) liste.push(nom)
  return liste
}
