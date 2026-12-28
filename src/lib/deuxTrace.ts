// L'historique d'un planning de garde, écrit pour être lu par quelqu'un d'autre (Elisa, 24 déc. : « un historique qu'on peut
// télécharger, en cas de conflit », puis son modèle : l'identité de chacun, le planning initial et ses modifications, toutes
// les demandes, leurs motifs mot pour mot, une période au choix). Ni « tu » ni « toi » : chacun est nommé, dans l'ordre où les
// choses se sont passées. Les heures sont celles du pays du planning (Elisa, 28 déc. : « je ne laisserais pas le PDF systématiquement à
// l'heure de Paris ») : l'heure prévue du relais et son fuseau d'un côté, l'horodatage technique en temps universel de l'autre. Un document
// d'avant, sans fuseau, se relit à l'heure de Paris, comme il a été écrit.
import { aGarder, enReponseA, remplaceePar } from './deuxDemandes'
import type { Acces, Demande, Deux, Historique, Piece } from './deuxMaisons'
import { villeDite } from './fuseau'
import { direAnnee } from './calendrierScolaire'
import { fuseauConnu, utcDe } from './heureLa'
import { differences, direDates, direEcole, direHabitude, nuitsDe } from './deuxMots'
import { datesDe, type Planning } from './gardeDates'
import { elideDe } from './elision'
import { autreCote, direDate, heureUtc, plus, soirEnPlus, type Cote, type Echange, type Rythme } from './garde'

type R = Planning
export type Noms = Record<Cote, string>
/** `n` : le numéro de la demande dont parle la ligne ; `motif` : mot pour mot ; `vue` : quand l'autre parent l'a lue. */
export type Ligne = { quand: string; qui: string; titre: string; quoi: string; ton: 'propose' | 'oui' | 'non' | 'retire' | 'acces'; n?: number; motif?: string; vue?: string
  /** qui agit, et la demande d'où tout est parti : une demande, l'autre date proposée en réponse et l'accord font un seul dossier */
  cote: Cote; racine: string
  /** ce qui est proposé, pour le dessiner : des nuits, ou un planning */
  nuits?: { j: string; c: Cote }[]; rythme?: R
  /** « Modification appliquée », « Planning inchangé » : ce que la réponse a changé, et la phrase sans lui */
  effet?: string; phrase?: string }
export type Dossier = { cle: string; genre: Demande['genre'] | 'acces'; lignes: Ligne[]; /** où en est la dernière demande */ etat: Demande['etat'] | null; numeros: number[] }

/** Les mots de l'appli disent « chez toi » : ici, on nomme les deux maisons. */
const nomme = (t: string, noms: Noms) => t.replace(/chez toi/g, `chez ${noms.a}`).replace(/Chez toi/g, `Chez ${noms.a}`)
const Maj = (s: string) => s[0].toUpperCase() + s.slice(1), min = (s: string) => s[0].toLowerCase() + s.slice(1)
const dateLongue = (j: string) => `${direDate(j)} ${j.slice(0, 4)}`
/** « du 6 au 7 février 2027 » */
export const nuitEntiere = (j: string) => {
  const k = plus(j, 1), an = (x: string) => x.slice(0, 4), meme = j.slice(0, 7) === k.slice(0, 7)
  return `du ${meme ? direDate(j).replace(/ .*/, '') : `${direDate(j)}${an(j) === an(k) ? '' : ` ${an(j)}`}`} au ${dateLongue(k)}`
}

// ───── Un planning, sans « vous » ─────
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
function alternance(r: R, noms: Noms, prenom: string): string {
  const c = r.cycle, chez = (x: string) => `chez ${noms[x as Cote]}`
  if (r.modele === 'semaine') return `${prenom} passe une semaine chez ${noms.a}, puis une semaine chez ${noms.b}.`
  if (r.modele === 'weekend') {
    const p = [...c].filter((x) => x === 'a').length >= 7 ? 'a' : 'b', s = soirEnPlus(c)
    return `${Maj(chez(p))} la semaine, ${chez(autreCote(p))} un week-end sur deux${s ? ` et ${s.chaque ? `chaque ${JOURS[s.nuit]} soir` : `un ${JOURS[s.nuit]} soir sur deux`}` : ''}.`
  }
  if (r.modele === '2255') return `Lundi et mardi ${chez(c[0])}, mercredi et jeudi ${chez(c[2])}, le week-end en alternance.`
  if (r.modele === '223') return `Deux nuits ${chez(c[0])}, deux ${chez(c[2])}, puis trois ${chez(c[4])}. La semaine suivante, l’inverse.`
  return 'Un rythme de deux semaines, qui se répète.'
}
/** Dans une autre langue, chaque morceau de la semaine se dit à part (branché par src/langues/nomsDeux.ts). */
let tr = (t: string) => t
export const parlerTrace = (f: (t: string) => string) => { tr = f }
/** « nuits de lundi à jeudi chez Julie, de vendredi à dimanche chez Karim » : la semaine `s` (0 ou 1) du cycle. */
function semaine(r: R, s: 0 | 1, noms: Noms): string {
  const c = r.cycle.slice(s * 7, s * 7 + 7), blocs: { de: number; a: number; x: Cote }[] = []
  for (let i = 0; i < 7; i++) { const b = blocs[blocs.length - 1]; if (b && b.x === c[i]) b.a = i; else blocs.push({ de: i, a: i, x: c[i] as Cote }) }
  if (blocs.length === 1) return tr(`toutes les nuits chez ${noms[blocs[0].x]}`)
  // (chaque morceau se dit dans la langue : la phrase entière a trop de formes pour le dictionnaire)
  return `${tr('nuits')} ${blocs.map((b) => tr(`${b.de === b.a ? `du ${JOURS[b.de]}` : b.a === b.de + 1 ? `des ${JOURS[b.de]} et ${JOURS[b.a]}` : `du ${JOURS[b.de]} au ${JOURS[b.a]}`} chez ${noms[b.x]}`)).join(', ')}`
}
/** Le planning en vigueur, ligne par ligne : ce qu'il faut pour savoir où il dort n'importe quel soir. */
export function detailPlanning(r: R, noms: Noms, prenom: string): { t: string; v: string }[] {
  const h = nomme(direHabitude(r, { moi: 'a', autre: noms.b }), noms)
  return [
    { t: 'Alternance', v: alternance(r, noms, prenom) },
    { t: 'Première semaine', v: `Semaine du ${dateLongue(r.ref)} : ${semaine(r, 0, noms)}.` },
    { t: 'Deuxième semaine', v: `Semaine du ${dateLongue(plus(r.ref, 7))} : ${semaine(r, 1, noms)}. Ces deux semaines se répètent.` },
    // l'heure prévue est celle de ce pays : un relais à 18 h l'est là où il se fait
    { t: 'Passage de relais', v: `${h}.${fuseauConnu(r.fuseau) ? ` Heure de ${direFuseauEntier(r.fuseau)}.` : ''}` },
    { t: 'Vacances scolaires', v: r.vacances === 'moitie' ? `La moitié chacun${r.ecole ? ` (${direEcole(r.ecole)})` : r.zone ? ` (zone ${r.zone})` : ''}, en commençant chez ${noms[r.premiere]} pour l’année ${direAnnee(r.annee, r.ecole?.debut ?? '09-01')}, puis en alternance.` : 'Le même rythme que le reste de l’année.' },
    // des nuits choisies une par une, qui ne suivent pas le rythme : toutes, le document doit être complet
    ...(datesDe(r).length ? [{ t: 'Dates choisies', v: nomme(direDates(datesDe(r), { moi: 'a', autre: noms.b }, 99), noms) }] : []),
  ]
}
/** Le même, en quelques phrases, pour la liste des demandes. */
export function direPlanningEntier(r: R, noms: Noms, prenom: string): string {
  const [un, deux, trois, relais, vacances, dates] = detailPlanning(r, noms, prenom).map((x) => x.v)
  return `${un} ${deux}${r.modele === 'perso' ? ` ${trois}` : ''} Relais : ${min(relais)} Vacances scolaires : ${min(vacances)}${dates ? ` Dates choisies : ${min(dates)}` : ''}`
}
const direNuits = (e: Echange, noms: Noms, prenom: string) => { const l = nuitsDe(e); return l.length > 1 ? `Propose la nuit ${nuitEntiere(l[0].j)} chez ${noms[l[0].c]} et celle ${nuitEntiere(l[1].j)} chez ${noms[l[1].c]}.` : `Propose que ${prenom} passe la nuit ${nuitEntiere(l[0].j)} chez ${noms[l[0].c]}.` }

// ───── La pièce : ce qui est écrit dans le document ─────
const ordre = (x: Demande, y: Demande) => Date.parse(x.created_at) - Date.parse(y.created_at) || (x.id < y.id ? -1 : 1)
/** L'instant où commence ce jour, dans ce pays. */
const minuit = (j: string, z = PARIS) => heureUtc(j, '00:00', z).getTime()
/** La même chose que `private.deux_piece` dans la base, pour la démo et tant que la base ne sait pas le faire : les numéros
 *  viennent de tout l'historique, et une demande entre dans la période si quelque chose s'y est passé. */
export function pieceDe(x: Pick<Deux, 'cote' | 'moi' | 'autre' | 'cree' | 'rythme' | 'fuseau'> & { fiche: { prenom: string } }, h: Historique, du: string | null = null, au: string | null = null, quand = new Date().toISOString()): Piece {
  const l = aGarder(h.demandes).sort(ordre).map((d, i) => ({ ...d, n: i + 1 })), z = x.rythme?.fuseau ?? x.fuseau ?? undefined, deb = du ? minuit(du, z) : -Infinity, fin = au ? minuit(plus(au, 1), z) : Infinity
  const dedans = (t: string | null | undefined) => !!t && Date.parse(t) >= deb && Date.parse(t) < fin
  const oui = l.filter((d) => d.genre === 'rythme' && d.etat === 'oui').sort((p, q) => Date.parse(p.repondu_at!) - Date.parse(q.repondu_at!))
  return {
    prenom: x.fiche.prenom, a: x.cote === 'a' ? x.moi : x.autre, b: x.cote === 'a' ? x.autre : x.moi, cree: x.cree, du, au, quand, rythme: x.rythme, ...(z ? { fuseau: z } : {}), total: l.length,
    actuel: oui[oui.length - 1] ?? null, initial: oui[0] ?? null, avant: oui.filter((d) => Date.parse(d.repondu_at!) < deb).pop() ?? null,
    demandes: l.filter((d) => dedans(d.created_at) || dedans(d.vu_at) || dedans(d.repondu_at) || (d.etat === 'attend' && Date.parse(d.created_at) < fin)),
    acces: h.acces.filter((y) => dedans(y.quand)),
  }
}

/** (le fuseau du planning, s'il est connu : les heures sont celles-là) */
type PourHistorique = Pick<Piece, 'demandes' | 'acces' | 'initial'> & Partial<Pick<Piece, 'fuseau' | 'rythme'>>
/** Tout ce qui s'est passé, une ligne par geste. */
export function lignesHistorique(p: PourHistorique, noms: Noms, prenom: string): Ligne[] {
  const z = fuseauDuDocument(p)
  const l = [...p.demandes].sort(ordre), num = (d: Demande) => (d as Demande & { n: number }).n, out: Ligne[] = []
  const racine = (d: Demande): string => { const z = enReponseA(l, d) ?? l.find((k) => k.etat === 'annule' && remplaceePar(l, k)?.id === d.id); return z && z.id !== d.id ? racine(z) : d.id }
  for (const d of l) {
    const r = racine(d), n = num(d), qui = noms[d.par], autre = noms[autreCote(d.par)], reponse = enReponseA(l, d), avant = l.find((z) => z.etat === 'annule' && remplaceePar(l, z)?.id === d.id)
    out.push({
      quand: d.created_at, qui, n, cote: d.par, racine: r, nuits: d.genre === 'echange' ? nuitsDe(d.contenu) : undefined, rythme: d.genre === 'rythme' ? d.contenu : undefined, ton: 'propose', motif: d.motif || undefined, vue: d.vu_at ? `Lue par ${autre} le ${dateEntiere(d.vu_at, z)}.` : d.vu_at === null ? `Pas encore lue par ${autre}.` : undefined,
      titre: reponse ? `Réponse à la demande n° ${num(reponse)}` : avant ? `Modification de sa demande n° ${num(avant)}` : n === 1 && d.genre === 'rythme' ? 'Proposition initiale' : 'Proposition',
      quoi: d.genre === 'rythme' ? `Propose ${reponse || avant ? 'un autre planning de garde' : 'un planning de garde'}. ${direPlanningEntier(d.contenu, noms, prenom)}` : direNuits(d.contenu, noms, prenom),
    })
    // la réponse est déjà dite par la demande qui la remplace
    if (!d.repondu_at || d.etat === 'attend' || remplaceePar(l, d)) continue
    const motif = d.motif_reponse || undefined
    const fin = (qui: string, cote: Cote, ton: Ligne['ton'], titre: string, phrase: string, effet: string) => out.push({ quand: d.repondu_at!, qui, cote, racine: r, n, ton, motif: ton === 'retire' ? undefined : motif, titre, phrase, effet, quoi: `${phrase} ${effet}.` })
    if (d.etat === 'oui') fin(autre, autreCote(d.par), 'oui', 'Acceptation', `Accepte la demande n° ${n}.`, p.initial?.id === d.id ? 'Planning appliqué' : 'Modification appliquée')
    else if (d.etat === 'non') fin(autre, autreCote(d.par), 'non', 'Refus', `Décline la demande n° ${n}.`, 'Planning inchangé')
    else fin(qui, d.par, 'retire', 'Retrait de sa demande', `Retire sa demande n° ${n}.`, 'Planning inchangé')
  }
  const dire: Record<Acces['quoi'], [string, string]> = { autorise: ['Accès validé', `Valide l’accès ${elideDe(noms.b)} au planning.`], retire: ['Accès retiré', `Retire l’accès ${elideDe(noms.b)} au planning.`], lien: ['Nouveau lien d’accès', `Crée un nouveau lien d’accès pour ${noms.b}. L’ancien ne fonctionne plus.`] }
  for (const x of p.acces) out.push({ cote: 'a', racine: `acces ${x.quand}`, quand: x.quand, qui: noms.a, ton: 'acces', titre: dire[x.quoi][0], quoi: dire[x.quoi][1] })
  // (une demande et la réponse qui la remplace ont la même seconde : la première reste devant)
  return out.map((x, i) => ({ x, i })).sort((q, r) => Date.parse(q.x.quand) - Date.parse(r.x.quand) || q.i - r.i).map((q) => q.x)
}
/** Les mêmes lignes, rangées par dossier (Elisa, 24 déc. : « plus ui ux ») : chaque demande avec ses réponses, dans l'ordre où
 *  elles sont parties. Chaque geste garde sa date et son heure. */
export function dossiers(p: PourHistorique, noms: Noms, prenom: string): Dossier[] {
  const m = new Map<string, Dossier>(), etat = new Map(p.demandes.map((d) => [d.n, d.etat]))
  for (const x of lignesHistorique(p, noms, prenom)) {
    const d = m.get(x.racine) ?? { cle: x.racine, genre: x.ton === 'acces' ? 'acces' as const : x.rythme ? 'rythme' as const : 'echange' as const, lignes: [], etat: null, numeros: [] }
    d.lignes.push(x)
    if (x.n && !d.numeros.includes(x.n)) d.numeros.push(x.n)
    m.set(x.racine, d)
  }
  return [...m.values()].map((d) => ({ ...d, etat: d.numeros.length ? etat.get(Math.max(...d.numeros))! : null }))
}
/** D'une proposition de planning à la suivante : « Ce qui change : le jour du relais et le lieu. » ; null : rien à comparer. */
export function ceQuiChange(avant: Ligne | undefined, e: Ligne, noms: Noms): { dit: string; /** le rythme lui-même n'est plus le même */ rythme: boolean; vacances: boolean } | null {
  if (!avant?.rythme || !e.rythme) return null
  const l = differences(avant.rythme, e.rythme, { moi: 'a', autre: noms.b }, e.rythme.ref), t = l.map((x) => min(x.t))
  return { rythme: l.some((x) => x.quoi === 'rythme'), vacances: l.some((x) => x.quoi === 'vacances' || x.quoi === 'premiere' || x.quoi === 'zone' || x.quoi === 'conges'), dit: t.length ? `Ce qui change : ${t.length > 1 ? `${t.slice(0, -1).join(', ')} et ${t[t.length - 1]}` : t[0]}.` : 'Le même planning que la demande précédente.' }
}
/** Les deux semaines d'un planning, nuit par nuit, pour les dessiner. */
export const deuxSemaines = (r: Rythme): { j: string; c: Cote }[][] => [0, 1].map((s) => Array.from({ length: 7 }, (_, i) => ({ j: plus(r.ref, s * 7 + i), c: r.cycle[s * 7 + i] as Cote })))
/** « JM », « KB » : jamais les mêmes pour les deux parents (sinon « Ju » et « Ja », puis « 1 » et « 2 »). */
export function initiales(noms: Noms): Record<Cote, string> {
  const mots = (n: string) => n.split(/[\s-]+/).filter((x) => /\p{L}/u.test(x)), deux = (n: string) => { const m = mots(n); return m.length > 1 ? `${m[0][0]}${m[m.length - 1][0]}`.toUpperCase() : (m[0]?.[0] ?? '?').toUpperCase() }
  const debut = (n: string) => { const m = mots(n)[0] ?? '?'; return m.slice(0, 2).replace(/^./, (x) => x.toUpperCase()) }
  for (const f of [deux, debut]) if (f(noms.a) !== f(noms.b)) return { a: f(noms.a), b: f(noms.b) }
  return { a: '1', b: '2' }
}
/** Ce qui n'a pas encore eu de réponse. */
export const sansReponse = (p: Pick<Piece, 'demandes'>) => [...p.demandes].sort(ordre).filter((d) => d.etat === 'attend').map((d) => (d as Demande & { n: number }).n)
/** Les changements ponctuels acceptés, nuit par nuit. */
export const nuitsAcceptees = (p: Pick<Piece, 'demandes'>, noms: Noms) => [...p.demandes].filter((d) => d.genre === 'echange' && d.etat === 'oui').sort((x, y) => Date.parse(x.repondu_at!) - Date.parse(y.repondu_at!))
  .flatMap((d) => nuitsDe(d.contenu as Echange).map((k) => ({ jour: k.j, cote: k.c, nuit: Maj(nuitEntiere(k.j)), chez: noms[k.c], n: (d as Demande & { n: number }).n, quand: d.repondu_at! })))
/** « 5 demandes : 2 acceptées, 1 déclinée, 1 retirée, 1 sans réponse » */
export function bilan(p: Pick<Piece, 'demandes'>): string {
  const n = (e: Demande['etat']) => p.demandes.filter((d) => d.etat === e).length, s = (k: number, t: string) => (k ? [`${k} ${t}${k > 1 ? 's' : ''}`] : []), t = p.demandes.length
  return t ? `${t} demande${t > 1 ? 's' : ''} : ${[...s(n('oui'), 'acceptée'), ...s(n('non'), 'déclinée'), ...s(n('annule'), 'retirée'), ...(n('attend') ? [`${n('attend')} sans réponse`] : [])].join(', ')}.` : 'Aucune demande.'
}

const PARIS = 'Europe/Paris'
/** Le fuseau d'un document ; celui d'avant n'en disait pas : Paris. */
export const fuseauDuDocument = (p: { fuseau?: string | null; rythme?: { fuseau?: string } | null }): string => { const z = p.fuseau ?? p.rythme?.fuseau; return fuseauConnu(z) ? z : PARIS }
const formats = new Map<string, Intl.DateTimeFormat>()
/** « 3 février 2027 à 18 h 05 », à l'heure de ce pays */
export function dateEntiere(iso: string | Date, z = PARIS): string {
  let F = formats.get(z)
  if (!F) formats.set(z, (F = new Intl.DateTimeFormat('fr-FR', { timeZone: z, day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })))
  const p = Object.fromEntries(F.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.day === '1' ? '1er' : p.day} ${p.month} ${p.year} à ${+p.hour} h ${p.minute}`
}
export const jourEntier = (iso: string, z = PARIS) => dateEntiere(iso, z).split(' à ')[0]
/** « 2027-02-03 23:05:12 UTC » : l'instant exact, le même partout, pour la traçabilité. */
export const horodatage = (iso: string | Date) => new Date(iso).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC')
/** « Montréal (UTC−5) » : le fuseau d'un instant. */
export const direFuseau = (z: string, quand: string | Date) => `${villeDite(z)} (${utcDe(z, new Date(quand))})`
/** « Montréal (UTC−5, UTC−4 l’été) » : le fuseau d'un relais, toute l'année. */
export function direFuseauEntier(z: string, an = new Date().getFullYear()): string {
  const l = [...new Set([0, 6].map((m) => utcDe(z, new Date(Date.UTC(an, m, 15)))))]
  return l.length > 1 ? `${villeDite(z)} (${l.join(' ou ')} selon la saison)` : `${villeDite(z)} (${l[0]})`
}
/** Le jour dans ce pays, « AAAA-MM-JJ ». */
export const jourDu = (iso: string | Date, z = PARIS) => new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
/** « Depuis la création du planning, le 2 février 2027 », « Du 2 au 28 février 2027 » */
export function direPeriode(p: Pick<Piece, 'du' | 'au' | 'cree'> & { fuseau?: string | null }): string {
  if (!p.du && !p.au) return `Depuis la création du planning, le ${jourEntier(p.cree, fuseauDuDocument(p))}`
  if (!p.du) return `Jusqu’au ${dateLongue(p.au!)}`
  if (!p.au) return `Depuis le ${dateLongue(p.du)}`
  if (p.du === p.au) return `Le ${dateLongue(p.du)}`
  const court = p.du.slice(0, 7) === p.au.slice(0, 7) ? direDate(p.du).replace(/ .*/, '') : p.du.slice(0, 4) === p.au.slice(0, 4) ? direDate(p.du) : dateLongue(p.du)
  return `Du ${court} au ${dateLongue(p.au)}`
}
/** « 7F2A-09C4-55B1-E3D8 » : seize caractères au hasard, donnés par la base à chaque document. */
export const direReference = (r: string) => r.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1-')
export const referenceValable = (r: string) => /^[0-9A-F]{16}$/.test(r.toUpperCase().replace(/[^0-9A-F]/g, ''))
