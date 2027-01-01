// L'appli comprend une phrase entière (Elisa, 21 déc. : « améliore l'intelligence de l'application »). On écrit ou on
// dicte « Dentiste Léa mardi 14h30 » ou « Papa doit sortir les poubelles demain » : le jour, l'heure, la personne, le
// lieu, la répétition se rangent tout seuls, et le nom reste court (« Dentiste Léa », « Sortir les poubelles »).
// Tout se passe sur le téléphone : rien n'est envoyé, c'est immédiat, et ça marche sans réseau.
//
// La règle : dans le doute, on ne devine pas. « 2h de ménage » n'est pas une heure, « un cadeau pour Papa » ne confie
// rien à Papa, « la semaine prochaine » ne choisit pas un jour. Ce qui est compris se lit sous le champ, et s'annule.
import { feriesDuNom } from './phraseFetes'
import { suggererCategorie } from './categories'
import { ecart, plat, presqueMeme } from './orthographe'
import type { Endroit, FamEvent, Repete } from './types'

export type Phrase = {
  /** le nom, sans ce qui a été compris */
  titre: string
  /** AAAA-MM-JJ */
  jour: string | null
  /** HH:MM */
  heure: string | null
  /** la fin d'un créneau (« de 14h à 16h ») : l'agenda n'a pas d'heure de fin, elle va dans les notes */
  jusqua: string | null
  /** le dernier jour (« du 12 au 18 juillet »), AAAA-MM-JJ */
  fin: string | null
  repete: Repete | null
  /** « le mercredi » : plutôt une habitude ; « mercredi », « demain » : une seule fois */
  habituel: boolean
  /** « samedi 20 juin » quand le 20 juin est un dimanche : le jour écrit, qui ne va pas avec la date */
  pasLe?: string
  qui: string[]
  lieu: Endroit | null
}

type Proche = { id: string; display_name: string }
export type Contexte = {
  maintenant?: Date; membres: readonly Proche[]; moi: string; endroits?: readonly Endroit[]
  /** Les tâches savent revenir (Elisa, 22 déc.) : « tous les lundis » quitte leur nom et devient leur rythme. Sinon le nom
   *  le garde, et la tâche prend seulement la prochaine date. */
  repete?: boolean
  /** Une tâche a une heure (Elisa, 26 déc. : « rappelle-moi à 18 h » doit sonner à 18 h) : elle quitte son nom. « dites » :
   *  seulement une heure dite ; « moments » : « ce soir » en est une aussi (19 h), quand on demande un rappel. */
  heures?: 'dites' | 'moments'
  /** La phrase vient d'une autre langue (Siri) : son nom n'est pas un « RDV ». */
  enFrancais?: boolean
}

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const J = '(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)'
const MOIS_FORMES: [string, number][] = [
  ['janvier', 0], ['janv', 0], ['fevrier', 1], ['fevr', 1], ['fev', 1], ['mars', 2], ['avril', 3], ['avr', 3], ['mai', 4], ['juin', 5],
  ['juillet', 6], ['juil', 6], ['aout', 7], ['septembre', 8], ['sept', 8], ['octobre', 9], ['oct', 9], ['novembre', 10], ['nov', 10], ['decembre', 11], ['dec', 11],
]
const M = `(${MOIS_FORMES.map(([m]) => m).join('|')})\\.?(?![a-z])`
const NOMBRES: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, quinze: 15 }
const N = `(\\d{1,3}|${Object.keys(NOMBRES).join('|')})`
const nombre = (x: string) => NOMBRES[x] ?? Number(x)
const moisDe = (x: string) => MOIS_FORMES.find(([m]) => m === x)![1]

/** La même phrase, sans accents ni majuscules, lettre pour lettre : une place trouvée ici est la même dans l'original. */
export const aplatir = (t: string) =>
  [...t].map((c) => {
    if (c === '’' || c === 'ʼ') return "'"
    if (/\s/.test(c)) return ' '
    const x = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    return x.length === c.length ? x : c
  }).join('')

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
/** Un vrai jour du calendrier (le 31 février n'existe pas). */
const vrai = (a: number, m: number, j: number) => {
  const d = new Date(a, m, j)
  return d.getMonth() === m && d.getDate() === j ? d : null
}

/** Des prénoms qui sont aussi des mots de tous les jours : ils ne comptent qu'écrits avec leur majuscule. */
const MOTS_COURANTS = new Set(['rose', 'marine', 'olive', 'prune', 'violette', 'pierre', 'jade', 'ambre', 'clementine', 'melodie', 'noel', 'victoire', 'aurore', 'parfait', 'juste', 'celeste', 'ange', 'soleil', 'iris', 'capucine', 'marguerite', 'cerise', 'lune', 'jean', 'avril', 'mai', 'pat', 'colombe', 'april', 'eden', 'lou', 'tom', 'max'])
const PAS_UN_NOM = new Set(['bebe', 'petit', 'petite', 'grand', 'grande', 'les', 'des', 'mon', 'mes', 'de', 'du', 'la', 'le'])

/** Les façons d'appeler chacun : son nom, et chaque mot de son nom qui n'est qu'à lui (« Mamie » pour « Mamie Jo »). */
function appels(membres: readonly Proche[]): { id: string; nom: string }[] {
  const tous = membres.map((m) => ({ id: m.id, nom: aplatir(m.display_name).trim() })).filter((x) => x.nom.length >= 2)
  const mots = tous.flatMap((x) => x.nom.split(/\s+/).filter((w) => w !== x.nom && w.length >= 3 && !PAS_UN_NOM.has(w)).map((nom) => ({ id: x.id, nom })))
  const seuls = mots.filter((w) => !tous.some((t) => t.nom === w.nom) && mots.filter((v) => v.nom === w.nom && v.id !== w.id).length === 0)
  // deux proches du même nom : on ne sait pas lequel
  return [...tous.filter((x) => tous.filter((y) => y.nom === x.nom).length === 1), ...seuls].sort((a, b) => b.nom.length - a.nom.length)
}
const echappe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** « Papa sort les poubelles » : la tâche se dit à l'infinitif. Les verbes de la maison, pas plus. */
const INFINITIFS: Record<string, string> = {
  sort: 'Sortir', fait: 'Faire', prend: 'Prendre', met: 'Mettre', va: 'Aller', achete: 'Acheter', appelle: 'Appeler', range: 'Ranger', lave: 'Laver', nettoie: 'Nettoyer',
  prepare: 'Préparer', emmene: 'Emmener', amene: 'Amener', recupere: 'Récupérer', ramene: 'Ramener', paie: 'Payer', paye: 'Payer', repare: 'Réparer', commande: 'Commander',
  reserve: 'Réserver', arrose: 'Arroser', passe: 'Passer', vide: 'Vider', remplit: 'Remplir', depose: 'Déposer', cherche: 'Chercher', envoie: 'Envoyer', cuisine: 'Cuisiner', repasse: 'Repasser', tond: 'Tondre', garde: 'Garder', promene: 'Promener', rappelle: 'Rappeler', plie: 'Plier', change: 'Changer', apporte: 'Apporter', organise: 'Organiser', signe: 'Signer', nourrit: 'Nourrir',
  imprime: 'Imprimer', emballe: 'Emballer', choisit: 'Choisir', verifie: 'Vérifier', installe: 'Installer', descend: 'Descendre', monte: 'Monter', debarrasse: 'Débarrasser', charge: 'Charger', gonfle: 'Gonfler', trouve: 'Trouver',
  bricole: 'Bricoler', taille: 'Tailler', pose: 'Poser', finit: 'Finir', termine: 'Terminer', contacte: 'Contacter', ferme: 'Fermer', ouvre: 'Ouvrir', accompagne: 'Accompagner', conduit: 'Conduire', aide: 'Aider', surveille: 'Surveiller', couche: 'Coucher', habille: 'Habiller', douche: 'Doucher', balaie: 'Balayer', essuie: 'Essuyer', plante: 'Planter', inscrit: 'Inscrire', renvoie: 'Renvoyer', renouvelle: 'Renouveler', remplace: 'Remplacer', apprend: 'Apprendre', revise: 'Réviser', regle: 'Régler', recolte: 'Récolter', demonte: 'Démonter', assemble: 'Assembler', peint: 'Peindre', rachete: 'Racheter', etend: 'Étendre', demande: 'Demander', previent: 'Prévenir', loue: 'Louer', baigne: 'Baigner', seche: 'Sécher', recoud: 'Recoudre', gere: 'Gérer',
  invite: 'Inviter', decore: 'Décorer', telecharge: 'Télécharger', confirme: 'Confirmer', retire: 'Retirer', rapporte: 'Rapporter', rend: 'Rendre', coupe: 'Couper', jette: 'Jeter', trie: 'Trier', poste: 'Poster', ecrit: 'Écrire',
}
/** « Papa et Léa rangent », « J'appelle » : les mêmes verbes, à plusieurs ou à la première personne. */
const PLURIELS: Record<string, string> = { sortent: 'Sortir', font: 'Faire', prennent: 'Prendre', mettent: 'Mettre', vont: 'Aller', remplissent: 'Remplir', choisissent: 'Choisir', finissent: 'Finir', descendent: 'Descendre', rendent: 'Rendre', ecrivent: 'Écrire', conduisent: 'Conduire', apprennent: 'Apprendre', peignent: 'Peindre', inscrivent: 'Inscrire', etendent: 'Étendre' }
const PREMIERE: Record<string, string> = { sors: 'Sortir', fais: 'Faire', prends: 'Prendre', mets: 'Mettre', vais: 'Aller', remplis: 'Remplir', choisis: 'Choisir', finis: 'Finir', descends: 'Descendre', rends: 'Rendre', ecris: 'Écrire', conduis: 'Conduire', apprends: 'Apprendre', peins: 'Peindre', inscris: 'Inscrire', etends: 'Étendre' }
const enER = (v: string) => (v.endsWith('e') && /er$/.test(aplatir(INFINITIFS[v] ?? '')) ? INFINITIFS[v] : undefined)
const verbePluriel = (v: string) => PLURIELS[v] ?? (v.endsWith('ent') ? enER(v.slice(0, -2)) : undefined)
export const verbeJe = (v: string) => PREMIERE[v] ?? enER(v)
/** « Papa acheter le pain » : un infinitif de la maison, pas un nom qui finit pareil (« Noé cahier de maths »). */
export const SONT_INFINITIFS = new Set(Object.values(INFINITIFS).map((v) => aplatir(v)))
/** Réserver, commander, trouver… « pour samedi » : c'est le jour de la fête, pas celui où il faut s'en occuper. */
const RE_POUR_CE_JOUR = /(?:^|[^a-z])(?:reserver?|louer?|commander?|prevoir|organiser?|inviter?|trouver?|chercher?|prendre (?:un )?(?:rdv|rendez[- ]vous))(?![a-z])/

/** Un jour mal tapé (« demin », « mecredi ») se lit quand même. Les mots courts seulement en toutes lettres : « mari »
 *  n'est pas « mardi », « jedi » n'est pas « jeudi ». */
const JOURS_MAL_TAPES: Record<string, string> = { lunid: 'lundi', ludni: 'lundi', lundie: 'lundi', lundy: 'lundi', madri: 'mardi', marid: 'mardi', mrdi: 'mardi', mardie: 'mardi', mardy: 'mardi', jeuid: 'jeudi', jedui: 'jeudi', jeudie: 'jeudi', juedi: 'jeudi', jeudy: 'jeudi', aujourdhui: 'aujourd’hui', aujourdui: 'aujourd’hui' }
const LONGS = ['demain', 'samedi', 'mercredi', 'vendredi', 'dimanche']
const corrigerJours = (t: string) =>
  t.replace(/[A-Za-zÀ-ÿ]{4,}/g, (mot) => {
    const k = aplatir(mot)
    // (« domain », « dédain » et la ville de Denain existent)
    if (k.length !== mot.length || JOURS.includes(k) || LONGS.includes(k) || ['domain', 'dedain', 'denain'].includes(k)) return mot
    return JOURS_MAL_TAPES[k] ?? LONGS.find((j) => k[0] === j[0] && !k.startsWith(j) && ecart(k, j, 1) === 1) ?? mot
  })

const RE_INFINITIF = /^(?:se |s'|s’)?[a-z]+(?:er|ir|re|oir)(?![a-z])/

/** Chaque endroit de `p` où `motif` se lit sans être collé derrière un caractère de `colle`. (Un « (?<!…) » le dirait plus
 *  court, mais un iPhone d'avant iOS 16.4 ne le connaît pas : l'appli entière restait blanche.) */
function* lectures(motif: string, colle: string, p: string): Generator<RegExpExecArray> {
  const re = new RegExp(`(^|[^${colle}])(?:${motif})`, 'g')
  for (let m = re.exec(p); m; m = re.exec(p)) {
    const n = m[1].length, fin = m.index + m[0].length
    const x = [m[0].slice(n), ...m.slice(2)] as unknown as RegExpExecArray
    x.index = m.index + n
    x.input = p
    re.lastIndex = Math.max(m.index + 1, fin - 1)
    yield x
  }
}

type Piece = { de: number; a: number; /** ce qui reste à la place, dans le nom d'une tâche */ par?: string }

/**
 * Lit une phrase. `genre` : un événement prend l'heure (elle quitte le nom) ; une tâche aussi si `ctx.heures` le dit, sinon elle
 * reste dans son nom (« Appeler le médecin à 18h »).
 */
/** Dans une autre langue (src/langues/comprendre.ts) : « Dentist Tuesday at 3 pm » passe d'abord en « Dentist mardi à 15 h », et
 *  ce qui reste dans le nom reprend sa langue. */
type AutreLangue = { lire: (t: string) => string; rendre: (titre: string) => string }
let autre: AutreLangue | null = null
export const parlerPhrases = (a: AutreLangue | null) => { autre = a }
export function lirePhrase(texte: string, ctx: Contexte, genre: 'evenement' | 'tache'): Phrase {
  if (!autre) return lireEnFrancais(texte, ctx, genre)
  const p = lireEnFrancais(autre.lire(texte), ctx, genre)
  return { ...p, titre: autre.rendre(p.titre) }
}
function lireEnFrancais(texte: string, ctx: Contexte, genre: 'evenement' | 'tache'): Phrase {
  const brut = corrigerJours(texte.normalize('NFC').replace(/\s+/g, ' '))
  const p = aplatir(brut)
  const now = ctx.maintenant ?? new Date()
  const auj = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const tache = genre === 'tache'
  const r: Phrase = { titre: '', jour: null, heure: null, jusqua: null, fin: null, repete: null, habituel: false, qui: [], lieu: null }
  const pieces: Piece[] = []
  // une tâche : ses mots « ce soir », « le soir » ne partent que si elle prend une heure
  const tacheHeure = tache && !!ctx.heures
  let motsDuMoment: RegExpExecArray | null = null
  const prise = (de: number, a: number) => pieces.some((x) => de < x.a && a > x.de)
  /** Le premier morceau qui correspond, entier (pas au milieu d'un mot) et pas déjà lu. */
  const chercher = (motif: string): RegExpExecArray | null => {
    for (const m of lectures(`(?:${motif})(?![a-z0-9])`, 'a-z0-9', p)) if (!prise(m.index, m.index + m[0].length)) return m
    return null
  }
  const lu = (m: RegExpExecArray, par?: string) => pieces.push({ de: m.index, a: m.index + m[0].length, par })
  const prochain = (jour: string, compris = false) => {
    const n = (JOURS.indexOf(jour) - auj.getDay() + 7) % 7
    return plus(auj, n || (compris ? 0 : 7))
  }
  /** Le jour et le mois sans l'année : cette année, ou la prochaine si c'est passé. */
  const bientot = (m: number, j: number, a?: number) => {
    if (a) return vrai(a < 100 ? 2000 + a : a, m, j)
    const d = vrai(auj.getFullYear(), m, j)
    return d && d >= auj ? d : vrai(auj.getFullYear() + 1, m, j) ?? d
  }
  let moment: 'matin' | 'midi' | 'aprem' | 'soir' | null = null
  const momentDe = (x: string | undefined): typeof moment => (!x ? null : /matin/.test(x) ? 'matin' : /midi$/.test(x) && !/apres/.test(x) ? 'midi' : /apres|aprem/.test(x) ? 'aprem' : /soir/.test(x) ? 'soir' : null)
  const MOMENT = '(matin|midi|apres[- ]midi|aprem|soir)'
  const LE_MOMENT = { matin: 'le matin', midi: 'à midi', aprem: 'l’après-midi', soir: 'le soir' }

  // ───── plusieurs jours : « du 12 au 18 juillet », « du 28 décembre au 3 janvier », « du 12/07 au 18/07 » ─────
  let m = chercher(`du (?:${J} )?(\\d{1,2})(?:er)?(?: ${M})?(?: (\\d{4}))? au (?:${J} )?(\\d{1,2})(?:er)? ${M}(?: (\\d{4}))?`)
  if (m && !tache) {
    const [, , j1, m1, a1, , j2, m2, a2] = m
    const mFin = moisDe(m2)
    const mDebut = m1 ? moisDe(m1) : mFin
    const fin = a2 ? vrai(Number(a2), mFin, Number(j2)) : bientot(mFin, Number(j2))
    // (un séjour déjà commencé garde son début passé)
    const debut = fin && vrai(a1 ? Number(a1) : fin.getFullYear() - (mDebut > mFin ? 1 : 0), mDebut, Number(j1))
    if (debut && fin && fin > debut) {
      r.jour = iso(debut)
      r.fin = iso(fin)
      lu(m)
    }
  }
  if (!r.jour && !tache && (m = chercher('du (\\d{1,2})/(\\d{1,2}) au (\\d{1,2})/(\\d{1,2})'))) {
    const fin = bientot(Number(m[4]) - 1, Number(m[3]))
    const debut = fin && vrai(fin.getFullYear() - (Number(m[2]) > Number(m[4]) ? 1 : 0), Number(m[2]) - 1, Number(m[1]))
    if (debut && fin && fin > debut) {
      r.jour = iso(debut)
      r.fin = iso(fin)
      lu(m)
    }
  }
  if (!r.jour && !tache && (m = chercher(`du ${J} au ${J}`))) {
    const debut = prochain(m[1], true)
    const n = (JOURS.indexOf(m[2]) - JOURS.indexOf(m[1]) + 7) % 7
    if (n) {
      r.jour = iso(debut)
      r.fin = iso(plus(debut, n))
      lu(m)
    }
  }

  // ───── ce qui revient : « tous les mardis », « chaque semaine », « un mercredi sur deux » ─────
  if (!r.fin) {
    const JS = '(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)s?'
    // « tous les lundis et jeudis » : deux rythmes, l'agenda n'en garde qu'un — on laisse la phrase telle quelle
    const deux = chercher(`(?:(?:tous les|chaque|le|les) )?${JS}(?:,| et| ou) ?(?:le |les )?${JS}`)
    if (deux) return { ...r, titre: propre(brut) }
    const dit: [string, Repete][] = [
      [`(?:un|une) ${JS} sur deux(?: (?:au )?${MOMENT})?|(?:tous|toutes) les (?:deux|2) ${JS}`, '2semaines'],
      ['(?:une semaine sur (?:deux|2)|toutes les (?:deux|2) semaines|tous les (?:quinze|15) jours)', '2semaines'],
      // « tous les samedis matin », « chaque lundi soir » : le moment donne l'heure
      [`(?:tous les|chaque) ${JS}(?: (?:au )?${MOMENT})?`, 'semaine'],
      ['(?:tous les jours|chaque jour|quotidien(?:nement)?)', 'jour'],
      // « tous les soirs », « chaque matin » : chaque jour, à ce moment-là
      [`(?:tous les|toutes les|chaque) ${MOMENT}s?`, 'jour'],
      ['(?:tous les|chaque) week-?ends?', 'semaine'],
      ['(?:toutes les semaines|chaque semaine)', 'semaine'],
      ['(?:tous les mois|chaque mois)', 'mois'],
      ['(?:tous les ans|chaque annee|toutes les annees)', 'annee'],
    ]
    // « tous les 5 du mois », « le 1er de chaque mois » : ce jour-là, chaque mois
    m = chercher('(?:(?:tous les|chaque) (\\d{1,2}|1er|premiers?) (?:du|de chaque) mois|le (\\d{1,2}|1er|premier) de chaque mois)')
    if (m) {
      const n = Number.parseInt(m[1] ?? m[2], 10) || 1
      // (un mois sans 31 : le prochain qui en a un)
      let d: Date | null = null
      for (let k = 0; k < 3 && !d; k++) {
        const x = new Date(auj.getFullYear(), auj.getMonth() + k, 1)
        const y = n <= 31 ? vrai(x.getFullYear(), x.getMonth(), n) : null
        if (y && y >= auj) d = y
      }
      if (d) {
        r.repete = 'mois'
        r.jour = iso(d)
        if (!tache || ctx.repete) lu(m)
      }
    }
    for (const [motif, repete] of r.repete ? [] : dit) {
      m = chercher(motif)
      if (!m) continue
      r.repete = repete
      const jour = m.slice(1).find((x) => x && JOURS.includes(x))
      if (jour) r.jour = iso(prochain(jour, true))
      else if (/week/.test(m[0])) r.jour = iso(auj.getDay() === 0 ? auj : prochain('samedi', true))
      const quand = momentDe(m.slice(1).find((x) => x && !JOURS.includes(x)))
      if (!tache) moment = quand
      // une tâche n'a pas d'heure : « tous les soirs » lui laisse « le soir » ; sans les rythmes (la base ne les connaît pas
      // encore), son nom garde tout
      if (tacheHeure && quand) moment = quand
      if (tacheHeure && quand) motsDuMoment = m
      if (!tache || ctx.repete) lu(m, tache && quand ? LE_MOMENT[quand] : undefined)
      break
    }
    if (tache && !ctx.repete) r.repete = null
  }

  // ───── un jour ─────
  const AVANT = "(?:(?:pour|avant|d'ici|des) )?"
  let pourCeJour = false
  const jourLu = (x: RegExpExecArray, d: Date | null, quand?: string) => {
    if (!d || r.jour || pourCeJour) return
    r.jour = iso(d)
    moment = momentDe(quand)
    // « le repas de dimanche » : le jour fait partie du nom, il y reste
    if (/(?:^|[^a-z])(?:de |du |d')$/.test(p.slice(0, x.index))) return
    // « Réserver le resto pour samedi » : à faire avant ; ni le samedi, ni un nom qui l'oublierait
    if (tache && /^pour /.test(x[0]) && RE_POUR_CE_JOUR.test(p.slice(0, x.index))) {
      r.jour = null
      moment = null
      pourCeJour = true
      return
    }
    if (tacheHeure && moment) motsDuMoment = x
    // « acheter du pain ce soir » : pour aujourd'hui, une tâche garde ses mots ; « demain soir » devient « le soir »
    if (tache && moment && iso(d) === iso(auj)) return
    lu(x, tache && moment ? LE_MOMENT[moment] : undefined)
  }
  // « dans deux heures », « dans 20 minutes », « dans une demi-heure » : le jour et l'heure ensemble
  if (!r.jour && (!tache || tacheHeure) && (m = chercher(`dans (?:(une demi[- ]heure)|(un quart d'heure)|(trois quarts d'heure)|(\\d{1,2}) ?h ?(\\d{2})|${N} ?(heures?|h|minutes?|min|mn)(?: et (demie?|quart))?)`))) {
    const n = m[6] ? nombre(m[6]) : 0
    const mn = m[1] ? 30 : m[2] ? 15 : m[3] ? 45 : m[4] ? Number(m[4]) * 60 + Number(m[5]) : (/^m/.test(m[7]) ? n : n * 60) + (m[8] ? (/^d/.test(m[8]) ? 30 : 15) : 0)
    if (mn > 0 && mn <= 24 * 60) {
      const d = new Date(now.getTime() + mn * 60000)
      r.jour = iso(d)
      r.heure = `${pad(d.getHours())}:${pad(d.getMinutes())}`
      lu(m)
    }
  }
  // « samedi 26 décembre 2026 », « le 26 décembre », « 1er mars »
  if (!r.jour && (m = chercher(`${AVANT}(?:le )?(?:${J} )?(?:le )?(\\d{1,2}|1er|premier) ${M}(?: (\\d{4}))?(?: (?:au )?${MOMENT})?`))) {
    const d = bientot(moisDe(m[3]), /^(?:1er|premier)$/.test(m[2]) ? 1 : Number(m[2]), m[4] ? Number(m[4]) : undefined)
    jourLu(m, d, m[5])
    // « samedi 20 juin », et c'est un dimanche : la date l'emporte, et on le dit
    if (d && m[1] && JOURS[d.getDay()] !== m[1]) r.pasLe = m[1]
  }
  // « 26/12 », « le 5/1 » (« 1/2 » tout seul est une moitié)
  if (!r.jour && (m = chercher(`${AVANT}(?:(le) |${J} |le ${J} )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?`)) && (m[1] || m[2] || m[3] || m[5].length === 2) && Number(m[5]) >= 1 && Number(m[5]) <= 12) {
    jourLu(m, bientot(Number(m[5]) - 1, Number(m[4]), m[6] ? Number(m[6]) : undefined))
  }
  // « samedi 26 » : le prochain 26 qui tombe un samedi
  if (!r.jour && (m = chercher(`${AVANT}(?:le )?${J} (\\d{1,2}|1er)(?! ?(?:h|:|/|\\d|heure))(?: (?:au )?${MOMENT})?`))) {
    const j = m[2] === '1er' ? 1 : Number(m[2])
    let d: Date | null = null
    for (let k = 0; k < 370 && !d; k++) {
      const x = plus(auj, k)
      if (x.getDate() === j && JOURS[x.getDay()] === m[1]) d = x
    }
    // un 26 qui n'est pas un samedi : une étourderie sur le jour ou sur la date, on ne choisit que si c'est bientôt
    if (d && d.getTime() - auj.getTime() < 190 * 86400000) jourLu(m, d, m[3])
  }
  // « le 26 », suivi de rien ou d'un petit mot (« le 2 pièces » n'est pas une date)
  if (!r.jour && (m = chercher(`${AVANT}le (\\d{1,2}|1er)(?= *(?:$|,|a |a$|vers |chez |avec |pour |au |aux |de \\d|-|\\d{1,2} ?h))(?! ?(?:h|:|/|heure))`))) {
    const j = m[1] === '1er' ? 1 : Number(m[1])
    if (j >= 1 && j <= 31) {
      let d = vrai(auj.getFullYear(), auj.getMonth(), j)
      for (let k = 1; (!d || d < auj) && k < 4; k++) d = vrai(auj.getFullYear(), auj.getMonth() + k > 11 ? auj.getMonth() + k - 12 : auj.getMonth() + k, j) && new Date(auj.getFullYear(), auj.getMonth() + k, j)
      jourLu(m, d)
    }
  }
  if (!r.jour && (m = chercher(`${AVANT}(?:apres[- ]demain)(?: (?:a )?${MOMENT})?`))) jourLu(m, plus(auj, 2), m[1])
  if (!r.jour && (m = chercher(`${AVANT}demain(?: (?:a )?${MOMENT})?`))) jourLu(m, plus(auj, 1), m[1])
  if (!r.jour && (m = chercher(`${AVANT}(?:aujourd'?hui|auj)(?: (?:a )?${MOMENT})?`))) jourLu(m, auj, m[1])
  if (!r.jour && (m = chercher("(?:ce (matin|midi|soir)|cet(?:te)? (apres[- ]midi|aprem))"))) jourLu(m, auj, m[1] ?? m[2])
  if (!r.jour && (m = chercher(`dans ${N} (jours?|semaines?|mois)`))) {
    // « dans quinze jours » : dans deux semaines ; « dans huit jours » : dans une semaine
    const n = /^j/.test(m[2]) && (nombre(m[1]) === 15 || nombre(m[1]) === 8) ? nombre(m[1]) - 1 : nombre(m[1])
    const d = /^j/.test(m[2]) ? plus(auj, n) : /^s/.test(m[2]) ? plus(auj, 7 * n) : (() => {
      const x = new Date(auj.getFullYear(), auj.getMonth() + n, 1)
      return new Date(x.getFullYear(), x.getMonth(), Math.min(auj.getDate(), new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()))
    })()
    if (n > 0 && n <= 400) jourLu(m, d)
  }
  if (!r.jour && (m = chercher(`${AVANT}(?:(?:le |ce )?week-?end prochain|(?:le )?prochain week-?end)`))) jourLu(m, plus(auj, (auj.getDay() === 0 ? 6 : 6 - auj.getDay()) + (auj.getDay() === 0 ? 0 : 7)))
  if (!r.jour && (m = chercher(`${AVANT}ce week-?end`))) jourLu(m, auj.getDay() === 0 || auj.getDay() === 6 ? auj : plus(auj, 6 - auj.getDay()))
  // « lundi », « lundi prochain », « lundi en huit », « lundi soir », « lundi de la semaine prochaine »
  if (!r.jour && (m = chercher(`${AVANT}(?:(ce|le) )?${J}(?![- ]gras)(?: (prochain|qui vient|en huit|de la semaine prochaine))?(?: (?:a )?${MOMENT})?`))) {
    const semaineProchaine = plus(auj, 7 - ((auj.getDay() + 6) % 7))
    const d = m[3] === 'en huit' ? plus(prochain(m[2]), 7)
      : m[3] === 'de la semaine prochaine' ? plus(semaineProchaine, (JOURS.indexOf(m[2]) + 6) % 7)
        : prochain(m[2], m[1] === 'ce')
    r.habituel = m[1] === 'le' && !m[3]
    jourLu(m, d, m[4])
  }

  // ───── l'heure ─────
  const heures = (h: number, mn: number, quand: typeof moment): string | null => {
    if (h > 23 || mn > 59) return null
    // « 8h du soir », « demain après-midi 3h »
    const x = (quand === 'soir' || quand === 'aprem') && h >= 1 && h < 12 ? h + 12 : h
    return `${pad(x)}:${pad(mn)}`
  }
  const H = '(\\d{1,2}) ?(?:h|heures?|:) ?(\\d{2})?'
  const DU = "(?: (?:du |de l'|l')?(matin|soir|apres[- ]midi|aprem))?"
  // un créneau : « de 14h à 16h », « 14h-16h », « entre 14h et 16h »
  m = r.heure ? null : chercher(`(?:de |entre )?${H} ?(?:a|-|et|jusqu'a) ?${H}`)
  if (m && !prise(m.index, m.index + m[0].length)) {
    const a = heures(Number(m[1]), Number(m[2] ?? 0), moment)
    const b = heures(Number(m[3]), Number(m[4] ?? 0), moment)
    if (a && b && b > a) {
      r.heure = a
      r.jusqua = b
      if (!tache) lu(m)
    }
  }
  // une heure : « 14h30 », « à 8h », « 14:30 », « 8 heures et demie » ; une durée (« 2h de ménage ») n'en est pas une
  if (!r.heure) {
    const motif = `((?:a|vers|pour|des|a partir de) )?(\\d{1,2}|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze)(?: ?h|(?: heures?)|:(?=\\d)) ?(\\d{2}(?!\\d)|et demie?|et quart|moins le quart)?${DU}(?![a-z0-9])`
    for (const x of lectures(motif, 'a-z0-9:', p)) {
      if (prise(x.index, x.index + x[0].length)) continue
      const avant = p.slice(0, x.index)
      const apres = p.slice(x.index + x[0].length)
      // (un mot entier : « sortir le chien à 18 h » finit aussi par « en », et perdait son heure ; 28 déc.)
      if (/(?:^|[^a-z0-9])(?:pendant|duree|dure|durant|dans|toutes les|en|environ|moins de|plus de)\s*$/.test(avant) || /^ (?:de|d'|par|avant|apres)(?![a-z])|^ d'/.test(apres)) continue
      // le nom d'une tâche garde « avant 18h », « le train de 18h », « réserver une table pour 20h » : ce n'est pas l'heure de la faire
      if (tacheHeure && (/(?:avant|jusqu'|\bde|\bdu|\ble|\bla)\s*$/.test(avant) || (/^(?:pour|a) /.test(x[1] ?? '') && RE_POUR_CE_JOUR.test(avant)))) continue
      // « une heure », « 2h » sans « à » : plutôt une durée (« vélo 2h »)
      if (!x[1] && !x[4] && (!/^\d/.test(x[2]) || (Number(x[2]) < 7 && !x[3]))) continue
      let h = /^\d/.test(x[2]) ? Number(x[2]) : NOMBRES[x[2]]
      let mn = 0
      if (x[3] === 'et quart') mn = 15
      else if (x[3]?.startsWith('et demi')) mn = 30
      else if (x[3] === 'moins le quart') { h -= 1; mn = 45 }
      else if (x[3]) mn = Number(x[3])
      const quand = momentDe(x[4]) ?? moment
      const lue = heures(h, mn, quand)
      if (!lue) continue
      r.heure = lue
      if (!tache || tacheHeure) lu(x)
      break
    }
  }
  if (!r.heure && (m = chercher('(?:a |vers |pour )(midi|minuit)( et demie?)?'))) {
    r.heure = m[1] === 'midi' ? (m[2] ? '12:30' : '12:00') : (m[2] ? '00:30' : '00:00')
    if (!tache || tacheHeure) lu(m)
  }
  // un moment sans heure (« demain soir ») : une heure ronde, que l'on change d'un toucher
  if (!r.heure && moment && (!tache || ctx.heures === 'moments')) {
    const h = { matin: 9, midi: 12, aprem: 15, soir: 19 }[moment as 'matin']
    // « ce soir », écrit à 21 h 30 : la prochaine heure ronde
    r.heure = `${pad(r.jour === iso(auj) && h <= now.getHours() ? Math.min(23, now.getHours() + 1) : h)}:00`
  }

  // une tâche qui a son heure : « ce soir » n'est plus dans son nom ; un créneau (« de 14h à 16h ») y reste, sans sonner
  if (tacheHeure && r.jusqua) r.heure = null
  if (tacheHeure && r.heure && motsDuMoment) {
    const x = motsDuMoment, deja = pieces.findIndex((y) => y.de === x.index)
    if (deja >= 0) pieces.splice(deja, 1)
    lu(x)
  }

  // ───── une fête qui a sa date : « Noël chez Mamie », « Halloween » (« Marché de Noël » n'est pas le 25) ─────
  if (!r.jour && !tache) {
    const d = feriesDuNom(p, auj)
    if (d) r.jour = iso(d)
  }

  // ───── le lieu : un de nos lieux, écrit avec « à », « au », « chez »… ─────
  const occupes: Piece[] = []
  if (!tache) {
    for (const e of [...(ctx.endroits ?? [])].sort((a, b) => b.nom.length - a.nom.length)) {
      const nom = aplatir(e.nom).trim()
      if (nom.length < 3) continue
      const cibleRdv = nom.replace(/^(?:chez|a|au|aux) /, '').replace(/^(?:le |la |les |l')/, '')
      const x = chercher(/^(?:chez|a|au|a la) /.test(nom) ? echappe(nom) : `(?:a la|a l'|a|au|aux|chez|dans) ?${echappe(nom)}`)
        ?? (/^(?:un |mon )?(?:rendez[- ]vous|rdv) /.test(p) ? chercher(`(?:rendez[- ]vous|rdv) ${echappe(cibleRdv)}`) : null)
      if (!x) continue
      r.lieu = e
      occupes.push({ de: x.index, a: x.index + x[0].length })
      break
    }
  }

  // ───── qui ─────
  const noms = appels(ctx.membres)
  const unNom = `(${noms.map((n) => echappe(n.nom)).join('|')}|moi)`
  const idDe = (x: string) => (x === 'moi' ? ctx.moi : noms.find((n) => n.nom === x)?.id)
  const majuscule = (place: number, nom: string) => !MOTS_COURANTS.has(nom) || brut[place] !== p[place]
  let debut = 0
  let devant = ''
  if (tache) {
    // seulement quand la phrase confie la tâche : « Papa : … », « Papa doit … », « Papa sort … », « … (Papa) », « … par Papa »
    const liste = `${unNom}(?:(?:, ?| et )${unNom})?`
    let x = new RegExp(`^ ?@?${liste}(?: ?: ?| doi(?:t|s|vent) | devra(?:it)? | peu(?:t|x) |, ?| va )`).exec(p)
    if (x && majuscule(0, x[1])) {
      const reste = p.slice(x[0].length)
      const inf = RE_INFINITIF.test(reste)
      const va = / va $/.test(x[0])
      if (/: ?$/.test(x[0]) || inf || va) {
        r.qui = [x[1], x[2]].filter(Boolean).map((n) => idDe(n)!).filter(Boolean)
        debut = x[0].length
        if (va && !inf) devant = 'Aller '
      }
    }
    const confier = (noms: (string | undefined)[], lu: RegExpExecArray, verbe = '') => {
      r.qui = noms.filter((n): n is string => !!n).map((n) => idDe(n)!).filter(Boolean)
      debut = lu[0].length
      devant = verbe
    }
    if (!debut && (x = new RegExp(`^ ?${unNom} ([a-z]+) (?=[a-z])`).exec(p)) && INFINITIFS[x[2]] && x[1] !== 'moi' && majuscule(0, x[1])) confier([x[1]], x, `${INFINITIFS[x[2]]} `)
    // « @Papa sortir les poubelles » : l'arobase confie, quoi qu'on écrive derrière
    if (!debut && (x = new RegExp(`^ ?@${liste} (?=[a-z])`).exec(p))) confier([x[1], x[2]], x)
    // « Papa, tu peux acheter du pain ? »
    if (!debut && (x = new RegExp(`^ ?${unNom},? (?:est[- ]ce que )?(?:tu (?:peux|pourrais|dois|devrais|veux bien)|(?:peux|pourrais)[- ]tu) (?=[a-z])`).exec(p)) && x[1] !== 'moi' && RE_INFINITIF.test(p.slice(x[0].length))) confier([x[1]], x)
    // « Papa et Léa rangent le garage »
    if (!debut && (x = new RegExp(`^ ?${unNom}(?:, ?| et )${unNom} ([a-z]+) (?=[a-z])`).exec(p)) && verbePluriel(x[3])) confier([x[1], x[2]], x, `${verbePluriel(x[3])} `)
    // « Papa acheter le pain » : noté vite, à l'infinitif
    if (!debut && (x = new RegExp(`^ ?${liste} (?=([a-z]+) [a-z])`).exec(p)) && x[1] !== 'moi' && SONT_INFINITIFS.has(x[3]) && majuscule(0, x[1])) confier([x[1], x[2]], x)
    // « Papa s'occupe des courses », « Léa doit pas oublier son sac »
    if (!debut && (x = new RegExp(`^ ?${unNom} s'occupe (?=(?:de|du|des) |d')`).exec(p)) && majuscule(0, x[1])) confier([x[1]], x, 'S’occuper ')
    if (!debut && (x = new RegExp(`^ ?${unNom} (?:ne )?(?:doit|dois) pas (?=[a-z]+(?:er|ir|re) )`).exec(p)) && majuscule(0, x[1])) confier([x[1]], x, 'Ne pas ')
    // « Il faut que j'aille chez le médecin », « Il faut qu'on fasse les valises » (Siri n'en garde parfois que « j'aille… »)
    const IL_FAUT = "(?:(?:il )?fau(?:t|drait|dra) (?:que |qu'))"
    if (!debut && (x = new RegExp(`^ ?${IL_FAUT}?(je |j'|on )([a-z]+) (?=[a-z])`).exec(p)) && (SUBJONCTIFS[x[2]] || (/^ ?(?:il )?fau/.test(p) && verbeJe(x[2])))) {
      confier(x[1] === 'on ' ? [] : ['moi'], x, `${SUBJONCTIFS[x[2]] ?? verbeJe(x[2])} `)
    }
    // « Il faut que Papa aille chercher Tom » : pour Papa
    if (!debut && (x = new RegExp(`^ ?${IL_FAUT}?${unNom} ([a-z]+) (?=[a-z])`).exec(p)) && x[1] !== 'moi' && majuscule(p.indexOf(x[1]), x[1]) && (SUBJONCTIFS[x[2]] || (/^ ?(?:il )?fau/.test(p) && INFINITIFS[x[2]]))) confier([x[1]], x, `${SUBJONCTIFS[x[2]] ?? INFINITIFS[x[2]]} `)
    if (!debut && (x = /^ ?(aille|fasse|prenne|mette|rende|reprenne) (?=[a-z])/.exec(p))) confier([], x, `${SUBJONCTIFS[x[1]]} `)
    if (!debut && (x = /^ ?on va (?=(?:chez|a|au|aux) )/.exec(p))) confier([], x, 'Aller ')
    // « J'appelle la mutuelle demain », « Je m'occupe du dîner » : pour moi
    if (!debut && (x = /^ ?(?:je |j')([a-z]+) (?=[a-z])/.exec(p)) && verbeJe(x[1])) confier(['moi'], x, `${verbeJe(x[1])} `)
    if (!debut && (x = /^ ?je m'occupe (?=(?:de|du|des) |d')/.exec(p))) confier(['moi'], x, 'S’occuper ')
    if (!debut && (x = /^ ?(?:je dois|j'ai a|j'ai besoin (?:de |d')|je (?:vais devoir|devrais)|rappelle[- ]moi (?:de |d')) ?/.exec(p)) && RE_INFINITIF.test(p.slice(x[0].length))) {
      r.qui = [ctx.moi]
      debut = x[0].length
    } else if (!debut && (x = /^ ?(?:il faudrait|il faudra|il faut|faudrait|faut|on doit|on devrait|on va devoir|nous devons|on a besoin (?:de |d')|nous avons besoin (?:de |d')|besoin (?:de |d')|(?:est[- ]ce que )?(?:tu|on) (?:peux|peut|pourrais|pourrait)|(?:peux|pourrais)[- ]tu|(?:ajoute|note|cree)(?:[- ]moi)? (?:une )?(?:nouvelle )?tache ?:?(?: pour| de)?|(?:ne )?(?:pas )?oublier (?:de |d')|n'oubli(?:e|ons|ez) pas (?:de |d')|pense[rz]? a) ?/.exec(p)) && RE_INFINITIF.test(p.slice(x[0].length))) {
      debut = x[0].length
    }
    if (!r.qui.length && (x = new RegExp(`(?: par(?![a-z0-9])| ?-| ?—|,)? ?[(@]?${unNom}\\)? ?$`).exec(p)) && x.index > 0 && /^(?: par|.*[(@]| ?[-—])/.test(x[0]) && majuscule(x.index + x[0].indexOf(x[1]), x[1])) {
      r.qui = [idDe(x[1])!]
      pieces.push({ de: x.index, a: p.length })
    }
  } else if (!/(?:^|[^a-z])(?:anniv|anniversaire|cadeaux?|bapteme|mariage|communion|naissance|fete (?:de|des) )/.test(p) && !/(?:^|[^a-z])(?:tous(?! les)|toutes(?! les)|en famille|toute la famille|tout le monde)(?![a-z])/.test(p)) {
    const trouves: { id: string; place: number }[] = []
    let avec = false
    for (const n of noms) {
      for (const x of lectures(`${echappe(n.nom)}(?![a-z0-9])`, 'a-z0-9', p)) {
        const [de, a] = [x.index, x.index + n.nom.length]
        // « chez Mamie » est un lieu ; un nom déjà lu plus long (« Mamie Jo ») passe devant « Mamie »
        if (prise(de, a) || occupes.some((o) => de < o.a && a > o.de) || /(?:chez|maison de|ecole de|bureau de) $/.test(p.slice(0, de)) || !majuscule(de, n.nom)) continue
        occupes.push({ de, a })
        if (!trouves.some((t) => t.id === n.id)) trouves.push({ id: n.id, place: de })
        if (/avec (?:[a-z ,]+ et |[a-z]+, ?)?$/.test(p.slice(0, de))) avec = true
      }
    }
    r.qui = trouves.sort((a, b) => a.place - b.place).map((t) => t.id)
    // « Cinéma avec Papa » : moi aussi, sauf si quelqu'un d'autre est nommé avant (« Judo Léo avec Papa »)
    if (avec && r.qui.length && !r.qui.includes(ctx.moi) && trouves.every((t) => /avec/.test(p.slice(0, t.place)))) r.qui = [ctx.moi, ...r.qui]
    if (!r.qui.includes(ctx.moi) && r.qui.length && chercher('(?:et|avec|pour) moi')) r.qui = [ctx.moi, ...r.qui]
  }

  // ───── le nom, sans ce qui a été compris ─────
  let t = ''
  let i = debut
  for (const x of pieces.sort((a, b) => a.de - b.de)) {
    if (x.a <= i) continue
    t += `${brut.slice(i, Math.max(i, x.de))} ${x.par ?? ''} `
    i = x.a
  }
  t += brut.slice(i)
  // une demande confiée n'est plus une question : « Papa, tu peux acheter du pain stp ? » → « Acheter du pain »
  if (tache && debut) t = t.replace(/[\s,]*(?:stp|svp|s['’]il te pla[iî]t|merci)?[\s?!]*$/i, '')
  r.titre = propre(devant + t)
  r.titre = titreCourtRdv(r.titre, ctx.membres.map((m) => m.display_name), genre, ctx.enFrancais ?? !autre)
  return r
}

/** Un nom propre : sans les petits mots restés seuls au bord, une majuscule au début. */
function propre(t: string): string {
  let x = t.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').trim()
  for (let k = 0; k < 4; k++) {
    x = x
      .replace(/[\s,;:·\-–—]+$/, '')
      .replace(/^[\s,;:·\-–—.]+/, '')
      .replace(/(?:^|\s)(?:à|a|le|la|les|de|du|des|pour|vers|et|dès|avant)$/i, '')
      .replace(/^(?:à|le|et|pour|vers|dès|avant)\s+(?=\S)/i, (m) => (/^(?:le|pour)/i.test(m) && !/^(?:le|pour)\s+$/i.test(t) ? m : ''))
      .trim()
  }
  return x ? x.charAt(0).toUpperCase() + x.slice(1) : ''
}

// ───────── Un titre court (Elisa, 29 déc. : « il faut que ça se raccourcisse à chaque fois, pas une longue phrase : RDV médecin ») ─────────

/** Chez qui l'on a rendez-vous : « visite chez le dentiste », « aller chez le médecin » en sont un aussi. */
const SOIN = '(?:dentiste|orthodontiste|medecin|docteur|generaliste|specialiste|pediatre|kine(?:sitherapeute)?|osteo(?:pathe)?|gyneco(?:logue)?|dermato(?:logue)?|cardiologue|ophtalmo(?:logue|logiste)?|orl|opticien(?:ne)?|sage[- ]femme|orthophoniste|infirmiere?|podologue|pedicure|allergologue|radiologue|chirurgien(?:ne)?|nutritionniste|dieteticien(?:ne)?|veterinaire|veto|coiffeu(?:r|se)|barbier|estheticien(?:ne)?|garagiste|notaire|avocate?|psy(?:chologue|chiatre|chomotricien(?:ne)?)?)(?![a-z])'
const EXAMEN = '(?:vaccins?|prise de sang|echo(?:graphie)?|radio(?:graphie)?|irm|scanner|bilan|controle|suivi)(?![a-z])'
/** « Il faut que j'aille », « que je prenne » : le verbe de la tâche. */
const SUBJONCTIFS: Record<string, string> = { aille: 'Aller', fasse: 'Faire', prenne: 'Prendre', mette: 'Mettre', sorte: 'Sortir', vienne: 'Venir', finisse: 'Finir', rende: 'Rendre', reprenne: 'Reprendre', remplisse: 'Remplir', ecrive: 'Écrire', lise: 'Lire', voie: 'Voir', recoive: 'Recevoir', previenne: 'Prévenir', choisisse: 'Choisir', reflechisse: 'Réfléchir', parte: 'Partir', refasse: 'Refaire', remette: 'Remettre' }
const DET = "(?:le |la |les |l'|une? |mon |ma |mes |notre |nos |ton |ta |tes |son |sa |ses |votre |vos )"
const RDV = '(?:rendez[- ]?vous|rdv)(?![a-z])'
const VERBE_RDV = '(?:prendre|reprendre|annuler|deplacer|reporter|decaler|avancer|confirmer|changer|modifier|fixer|caler|noter|demander|trouver|planifier|programmer|poser|preparer|verifier)'
/** « Il faut que j'aille », « On va », « Je dois aller »… */
const ALLER = "(?:je vais|on va|nous allons|(?:il )?faut que j'aille|(?:il )?faut qu'on aille|(?:il faut|faut|je dois|on doit) aller)"

/** Le nom gardé, court : « J'ai rendez-vous chez le médecin » → « RDV médecin », « Prendre rendez-vous chez le dentiste » →
 *  « Prendre RDV dentiste », « Rendez-vous chez le pédiatre pour Tom » → « RDV pédiatre Tom ». Ce qui n'est pas un rendez-vous
 *  garde ses mots (« Dîner chez Mamie ») ; seul l'élan s'en va (« J'ai un cours de danse » → « Cours de danse »).
 *  (sans « regarder en arrière » dans les motifs : les iPhone d'avant iOS 16.4 ne savent pas le lire)
 *  « RDV » ne se dit qu'en français : à Siri dans une autre langue, il reste chez qui l'on va (« Dentist ») ; dans l'appli,
 *  c'est src/langues/comprendre.ts qui le fait (`rendre`). */
export function titreCourtRdv(titre: string, noms: readonly string[] = [], genre: 'evenement' | 'tache' = 'evenement', enFrancais = !autre): string {
  let t = titre.normalize('NFC').trim()
  if (!enFrancais) {
    if (autre) return titre
    const nu = t.replace(/^(?:un |mon |le )?(?:rendez[- ]vous|rdv)\s*:?\s+(?=\S)/i, '')
    return nu.charAt(0).toUpperCase() + nu.slice(1)
  }
  let qui = ''
  const NOM = noms.length ? `(?:${[...noms].sort((a, b) => b.length - a.length).map((n) => echappe(aplatir(n.normalize('NFC').trim()))).join('|')})(?![a-z0-9])` : '(?!)'
  const est = (motif: string) => new RegExp(`^(?:${motif})`).test(aplatir(t))
  /** Enlève ce que le motif trouve (lu sans accents ni majuscules, à la même place dans l'original), au début ou après `apres`. */
  const coupe = (quoi: string, par = '', apres = ''): string | null => {
    const m = new RegExp(`^(${apres})(?:${quoi})`).exec(aplatir(t))
    if (!m) return null
    const [de, a] = [m[1].length, m[0].length], pris = t.slice(de, a)
    t = t.slice(0, de) + par + t.slice(a)
    return pris
  }
  const nomDe = (x: string | null) => { const m = x && new RegExp(NOM).exec(aplatir(x)); return m ? x!.slice(m.index, m.index + m[0].length) : '' }
  const grand = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

  // ───── l'élan : « J'ai », « On a », « Léa a », « Il faut que j'aille » ─────
  const chose = `(?=${RDV}|${SOIN}|${DET}|du |des )`
  const sujet = coupe(`${NOM} (?:a|aura) (?:pris (?=${DET}?${RDV}))?${chose}`)
  let elan = !!sujet || !!coupe(`(?:j'ai|j'aurai|on a|on aura|nous avons|nous aurons|il y a|y a|y'a) (?:pris (?=${DET}?${RDV}))?${chose}`)
  qui = nomDe(sujet)
  // « Tom a judo mercredi » → « Judo Tom »
  const a = !elan && new RegExp(`^(?:${NOM} (?:a|aura)|j'ai|on a|nous avons) (?=([a-z]+)(?: [a-z]+){0,2}$)`).exec(aplatir(t))
  if (a && suggererCategorie(a[1]) === 'activite') {
    qui = nomDe(t.slice(0, a[0].length))
    t = t.slice(a[0].length)
    elan = true
  }
  if (!elan && genre === 'evenement') {
    const chezUnSoin = coupe(`(?:aller|${ALLER}|${NOM} va) (?=chez ${DET}?${SOIN})`)
    const va = chezUnSoin ?? coupe(`(?:${ALLER}|${NOM} va) (?=chez |(?:a la |a l'|au |aux |a )[a-z])`)
    if (va) {
      qui = nomDe(va)
      if (chezUnSoin) t = `RDV ${t}`
      else coupe("a la |a l'|au |aux |a ")
      elan = true
    }
  }
  if (coupe(`(?:visite|consultation)(?: medicale)? (?=(?:chez|avec) ${DET}?${SOIN})`)) t = `RDV ${t}`
  coupe(`chez ${DET}?(?=${SOIN})`, '', 'controle ')
  if (elan) coupe(`${DET}|du |des `)
  const fin = (x: string) => { const y = grand(x.trim()); return qui && !aplatir(y).includes(aplatir(qui)) ? `${y} ${qui}` : y }

  // ───── le rendez-vous : « RDV », puis chez qui, où, ou pourquoi ─────
  coupe(`(?:il )?faut (?:que je |qu'on )prenne (?=(?:${DET}|ce )?${RDV})`, 'Prendre ')
  coupe(`(?:(?:il )?faut |je dois |on doit |penser? a |(?:ne pas |n')?oubli(?:er|e|ez|ons) (?:pas )?(?:de |d'))(?=${VERBE_RDV} (?:${DET}|ce )?(?:prochain )?${RDV})`)
  const verbe = grand(coupe(`${VERBE_RDV} (?=(?:${DET}|ce )?(?:prochain )?${RDV})`) ?? '')
  if (coupe(`(?:${DET}|ce )?(?:prochain )?${RDV}[ ,:]*`) === null) {
    // ailleurs dans la phrase : « Appeler le médecin pour prendre RDV »
    while (coupe('rendez[- ]vous(?![a-z])', 'RDV', '.*? ') !== null) { /* le suivant */ }
    return t === titre ? titre : fin(t)
  }
  // « rendez-vous de Léa chez l'orthodontiste » : Léa, à la fin
  if (est(`(?:de |d'|pour )${NOM} (?:chez|avec|a|au|aux|pour) `)) qui = nomDe(coupe(`(?:de |d'|pour )${NOM} `))
  if (!t) return qui || verbe || elan ? fin(`${verbe}${verbe || qui ? 'RDV' : 'Rendez-vous'}`) : titre
  // « pour Tom », « de Tom », « avec Papa », « à confirmer », « pour signer le bail » : là, le petit mot compte
  if (!est(`(?:pour |de |d')${NOM}|avec (?!${DET})|(?:a|pour) (?:[a-z]+(?:er|ir|oir)|prendre|rendre|faire|mettre|lire|ecrire|signer)(?![a-z])`)) {
    coupe(`(?:chez |avec |pour |a |au |aux |de |du |des |d')?${DET}?`)
    if (!est('en ')) coupe(`(?:chez|avec) ${DET}?(?=${SOIN})`, '', '.*? ')
    coupe(`pour (?=${NOM})`, '', '.+? ')
    if (est(`${SOIN}|${EXAMEN}`)) coupe(`(?:de |d')(?=${NOM}$)`, '', '.+? ')
    // « à la préfecture pour le passeport » → « préfecture, passeport »
    coupe(` pour ${DET}`, ', ', '.+?')
  }
  // « docteur Martin » → « Dr Martin » ; « Médecin » → « médecin »
  if (/^docteur \p{Lu}/u.test(t.charAt(0).toLowerCase() + t.slice(1))) t = `Dr ${t.slice(8)}`
  else if (est(SOIN) && !/^\S\p{Lu}/u.test(t)) t = t.charAt(0).toLowerCase() + t.slice(1)
  return fin(`${verbe}RDV ${t.trim()}`)
}

// ───────── Comme la dernière fois ─────────

const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'au', 'aux', 'chez', 'pour', 'avec', 'et', 'en', 'un', 'une', 'rdv', 'rendez', 'vous', 'the', 's', 'sa', 'son', 'ma', 'mon', 'mes', 'ses'])
/** Les mots qui comptent dans un nom (« Rdv chez le dentiste de Léa » et « Dentiste Léa » : dentiste, léa). */
export const motsCles = (t: string) => [...new Set(plat(t).split(' ').filter((w) => w && !VIDES.has(w)).map((w) => (w === 'dr' ? 'docteur' : w)))].sort()
/** Le dentiste de Léa et celui de Tom, à la même heure : deux rendez-vous (le second se perdait, 1er janv.). Personne de nommé : le même. */
export const avecLesMemes = (a: readonly string[] | null | undefined, b: readonly string[] | null | undefined): boolean => !a?.length || !b?.length || a.some((x) => b.includes(x))
/** Deux noms du même événement, à l'ordre des mots et aux fautes près. */
export function memeEvenement(a: string, b: string): boolean {
  const x = motsCles(a)
  const y = motsCles(b)
  return x.length > 0 && x.length === y.length && x.every((w) => y.some((v) => v === w || presqueMeme(v, w)))
}
/** Le dernier événement du même nom : son lieu, ses participants, son heure servent à remplir le nouveau. */
export function dernierPareil<T extends Pick<FamEvent, 'title' | 'starts_at' | 'kind'>>(titre: string, events: readonly T[]): T | null {
  if (!motsCles(titre).some((w) => w.length >= 4)) return null
  return events.filter((e) => e.kind !== 'anniversaire' && memeEvenement(e.title, titre)).sort((a, b) => b.starts_at.localeCompare(a.starts_at))[0] ?? null
}

/** L'événement à venir dont parle une tâche (« Acheter un cadeau pour l'anniversaire de Léa ») : tous les mots de son
 *  nom y sont. Un seul mot ne suffit que s'il est annoncé (« pour le mariage »). */
export function evenementDont<T extends { id: string; title: string; kind: string }>(tache: string, events: readonly T[]): T | null {
  const mots = motsCles(tache).map((w) => (w === 'anniv' ? 'anniversaire' : w))
  const p = ` ${plat(tache)} `
  const cadeau = mots.some((w) => /^(?:cadeaux?|gateau|bougies?|surprise)$/.test(w))
  const candidats = events.filter((e) => {
    const fete = e.kind === 'anniversaire'
    const siens = motsCles(e.title).filter((w) => w !== 'anniversaire' && w !== 'anniv')
    const dit = siens.length > 0 && siens.every((w) => mots.includes(w))
    if (fete || motsCles(e.title).some((w) => w === 'anniversaire' || w === 'anniv')) return dit && (mots.includes('anniversaire') || (cadeau && / (?:pour|de|a) /.test(p)))
    if (siens.length >= 2) return dit
    return dit && siens[0].length >= 5 && new RegExp(` (?:pour|avant) (?:le |la |les |l |notre |nos )?${siens[0]} `).test(p)
  })
  // deux événements possibles (deux mariages) : on ne choisit pas
  return candidats.length === 1 ? candidats[0] : null
}

// ───────── Ce qui se lit sous le champ ─────────

export const JOUR_DIT = (v: string, now: Date) => {
  const [a, m, j] = v.split('-').map(Number)
  const d = new Date(a, m - 1, j)
  const n = Math.round((Date.UTC(a, m - 1, j) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000)
  if (n === 0) return 'aujourd’hui'
  if (n === 1) return 'demain'
  return `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', ...(a !== now.getFullYear() && n > 60 ? { year: 'numeric' } : {}) })}`.replace(/(^|\s)1 /, '$11er ')
}
const RYTHMES: Record<Repete, string> = { jour: 'chaque jour', semaine: 'chaque semaine', '2semaines': 'toutes les 2 semaines', mois: 'chaque mois', annee: 'chaque année' }

/** « Demain à 14h30, avec Léa, à l’école » : ce que l'appli a compris, en une phrase. `nomDe` : le prénom de chacun. */
export function phraseComprise(x: Phrase, nomDe: (id: string) => string, genre: 'evenement' | 'tache', now = new Date(), /** une tâche qui a pris son heure la redit aussi */ avecHeure = genre === 'evenement'): string {
  const h = x.heure ? `${Number(x.heure.slice(0, 2))}h${x.heure.slice(3)}` : ''
  const noms = x.qui.map(nomDe).filter(Boolean)
  const liste = noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : noms[0] ?? ''
  // « du 12 au 18 juillet 2027 »
  const dateDe = (v: string) => { const [a, m, j] = v.split('-').map(Number); return new Date(a, m - 1, j) }
  const jm = (v: string, mois: boolean) => `${dateDe(v).getDate() === 1 ? '1er' : dateDe(v).getDate()}${mois ? ` ${dateDe(v).toLocaleDateString('fr-FR', { month: 'long' })}` : ''}`
  const quand = x.jour && x.fin ? `du ${jm(x.jour, x.jour.slice(0, 7) !== x.fin.slice(0, 7))} au ${jm(x.fin, true)}` : x.jour ? `${JOUR_DIT(x.jour, now)}${x.pasLe ? ` (pas un ${x.pasLe})` : ''}` : ''
  const t = [
    [quand, avecHeure && h ? `à ${h}` : ''].filter(Boolean).join(' '),
    x.repete ? RYTHMES[x.repete] : '',
    liste ? (genre === 'tache' ? `pour ${liste}` : liste) : '',
    x.lieu ? x.lieu.nom : '',
  ].filter(Boolean).join(' · ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
