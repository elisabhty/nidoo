// La démo (sans serveur) : les mêmes règles que la base, sur cet appareil. L'appli et la page du lien, ouvertes dans deux
// onglets du même navigateur, se répondent pour de vrai.
import { rythmeValable, type Cote, type Echange, type Passe, type Rythme, type Vacance } from './garde'
import type { FicheEcole } from './calendrierScolaire'
import { jourLa } from './heureLa'
import { datesValables, type Planning } from './gardeDates'
import { cleNidoo, codeAcces } from './codeAcces'
import { direReference, pieceDe } from './deuxTrace'
import type { Piece, CopieDeux, Acces, ActionDeux, ApercuDeux, AppareilLien, Demande, Deux, FicheEnfant, Historique, VuePage } from './deuxMaisons'

type App = AppareilLien & { cle: string; family?: string; parent?: string; enfants?: Record<string, string | null> }
type Enfant = { id: string; cree: string; a: string; b: string | null; fiche: FicheEnfant; rythme: Planning | null; vacances: Vacance[]; /** les plannings remplacés, et le calendrier scolaire de l'enfant */ passes?: Passe[]; calendrier?: Omit<FicheEcole, 'etablissement' | 'ecartes' | 'lu_at'> | null; agenda_a: string; agenda_b: string; demandes: Demande[] }
/** Deux parents, leur lien, et tous les enfants qu'ils ont ensemble. */
type Lien = { id: string; /** le fuseau de chaque maison */ a_fuseau?: string; b_fuseau?: string; a_family: string; b_family: string | null; a_nom: string; b_nom: string; /** les deux parents (leur fiche) : eux seuls décident */ a_parent?: string; b_parent?: string; /** chacun, dans sa maison : montré à tous ? */ a_montre?: boolean; b_montre?: boolean; jeton: string | null; jeton_fin: string | null; appareils: App[]; enfants: Enfant[]; acces?: Acces[] }
const CLE = 'nidoo.demo.deux'
const lire = (): Lien[] => { try { const l = JSON.parse(localStorage.getItem(CLE) ?? '[]') as Lien[]; return Array.isArray(l) ? l.filter((x) => Array.isArray(x.enfants)) : [] } catch { return [] } }
const ecrire = (l: Lien[]) => localStorage.setItem(CLE, JSON.stringify(l.filter((x) => x.enfants.length)))
const jeton = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')
const id = () => crypto.randomUUID()
const dit = () => new Date().toISOString()
const dans7 = () => new Date(Date.now() + 7 * 864e5).toISOString()
const jet = (m: string): never => { throw new Error(m) }

const etat = (l: Lien, e: Enfant, cote: Cote, decide = true): Deux => ({
  id: e.id, lien: l.id, cote, decide, piece: true, dates: true, partage: (cote === 'a' ? l.a_montre : l.b_montre) ? 'maison' : 'prive', cree: e.cree, enfant: cote === 'a' ? e.a : e.b, moi: cote === 'a' ? l.a_nom : l.b_nom, autre: cote === 'a' ? l.b_nom : l.a_nom,
  fiche: e.fiche, rythme: e.rythme, vacances: e.vacances, passes: e.passes ?? [], calendrier: decide ? e.calendrier ?? null : null, fuseau: e.rythme?.fuseau ?? l.a_fuseau ?? null, fuseaux: { ...(l.a_fuseau ? { a: l.a_fuseau } : {}), ...(l.b_fuseau ? { b: l.b_fuseau } : {}) },
  echanges: e.demandes.filter((d) => d.genre === 'echange' && d.etat === 'oui').sort((x, y) => (x.repondu_at ?? '').localeCompare(y.repondu_at ?? '')).map((d) => d.contenu as Echange),
  relie: !!l.b_family || l.appareils.some((a) => a.etat === 'oui'), demandes: decide ? [...e.demandes].reverse() : [], agenda: !decide ? null : cote === 'a' ? e.agenda_a : e.agenda_b,
  ...(cote === 'a' && decide ? { jeton: l.jeton, jeton_fin: l.jeton_fin, maison: !!e.b, appareils: l.appareils.map(({ cle, family: _f, parent: _p, enfants: _e, ...a }) => ({ ...a, code: a.etat === 'attend' && l.jeton ? codeAcces(cle, l.jeton) : null })) } : {}),
})
function proposer(e: Enfant, par: Cote, genre: Demande['genre'], brut: unknown) {
  const { motif, ...contenu } = brut as { motif?: string }
  if (genre === 'rythme' ? !rythmeValable(contenu) || !datesValables((contenu as Planning).dates) : !(contenu as Echange)?.prend) jet('CONTENU')
  if (genre === 'echange' && !e.rythme) jet('SANS_RYTHME')
  for (const d of e.demandes) if (d.genre === genre && d.etat === 'attend') { d.etat = d.par === par ? 'annule' : 'non'; d.repondu_at = dit(); if (d.par !== par) d.vu_at ??= d.repondu_at }
  e.demandes.push({ id: id(), par, genre, contenu, etat: 'attend', created_at: dit(), repondu_at: null, vu_at: null, motif: motif?.trim() || null, motif_reponse: null } as unknown as Demande)
}
function repondre(e: Enfant, par: Cote, demande: string, oui: boolean, motif?: string) {
  const d = e.demandes.find((x) => x.id === demande) ?? jet('INCONNUE')
  if (d.etat !== 'attend') jet('DEJA')
  if (d.par === par && oui) jet('PAS_A_TOI')
  d.etat = d.par === par ? 'annule' : oui ? 'oui' : 'non'
  d.repondu_at = dit()
  if (d.par !== par) { d.vu_at ??= d.repondu_at; d.motif_reponse = motif?.trim() || null }
  if (d.etat === 'oui' && d.genre === 'rythme') {
    // l'ancien planning reste vrai jusqu'à hier : les nuits déjà passées ne changent pas
    const au = jourLa(d.contenu.fuseau), { periodes: _, ...ecole } = e.rythme?.ecole ?? { pays: 'FR' }
    if (e.rythme && !(e.passes?.length && e.passes[e.passes.length - 1].au >= au)) e.passes = [...(e.passes ?? []).slice(-11), { au, rythme: e.rythme.ecole ? { ...e.rythme, ecole } : e.rythme, vacances: e.vacances }]
    e.rythme = d.contenu
    if (d.contenu.ecole?.periodes) e.vacances = d.contenu.ecole.periodes
  }
}
const voir = (e: Enfant, qui: Cote) => { for (const d of e.demandes) if (d.par !== qui && d.etat === 'attend') d.vu_at ??= dit() }
const noter = (l: Lien, quoi: Acces['quoi']) => { (l.acces ??= []).push({ quoi, quand: dit() }) }
const histoire = (l: Lien, e: Enfant): Historique => ({ demandes: e.demandes, acces: l.acces ?? [] })
export const demoHistorique = (enfant: string): Historique | null => { const l = lire().find((y) => y.enfants.some((e) => e.id === enfant)), e = l?.enfants.find((y) => y.id === enfant); return l && e ? histoire(l, e) : null }
export const demoListe = (family: string, fiche: (enfant: string) => FicheEnfant | null, moi?: string): Deux[] => {
  const tous = lire()
  for (const l of tous) for (const e of l.enfants) { const f = l.a_family === family ? fiche(e.a) : l.b_family === family && e.b ? fiche(e.b) : null; if (f) e.fiche = f }
  if (tous.length) ecrire(tous)
  return tous.flatMap((l) => (l.a_family === family || l.b_family === family ? l.enfants.filter((e) => l.a_family === family || e.b).map((e) => { const a = l.a_family === family, parent = a ? l.a_parent : l.b_parent; return etat(l, e, a ? 'a' : 'b', !parent || !moi || parent === moi) }).map((x) => (x.decide || x.partage === 'maison' ? x : ({ enfant: x.enfant, decide: false, partage: 'prive' } as Deux))) : []))
}
export function demoRelier(family: string, enfant: string, fiche: FicheEnfant, moi: string, autre: string, lien: string | undefined, ajouter: (family: string, f: FicheEnfant) => string, parent?: string): string {
  const tous = lire()
  if (tous.some((l) => l.enfants.some((e) => e.a === enfant || e.b === enfant))) jet('DEJA')
  let l = tous.find((x) => x.id === lien)
  if (!l) { l = { id: id(), a_family: family, b_family: null, a_nom: moi, b_nom: autre, a_parent: parent, jeton: jeton(), jeton_fin: dans7(), appareils: [], enfants: [] }; tous.push(l) }
  const b = l.b_family === family
  const e: Enfant = { id: id(), cree: dit(), a: b ? ajouter(l.a_family, fiche) : enfant, b: b ? enfant : l.b_family ? ajouter(l.b_family, fiche) : null, fiche, rythme: null, vacances: [], agenda_a: jeton(), agenda_b: jeton(), demandes: [] }
  l.enfants.push(e)
  ecrire(tous)
  return e.id
}
/** Son calendrier scolaire vaut pour ses deux maisons : l'enfant qu'il est dans l'autre (null : une seule maison). */
export function demoCalendrier(membre: string, f: FicheEcole | null): string | null {
  const tous = lire(), e = tous.flatMap((l) => l.enfants).find((y) => y.a === membre || y.b === membre)
  if (!e) return null
  e.calendrier = f && { pays: f.pays, region: f.region, debut: f.debut, jours: f.jours, periodes: f.periodes }
  ecrire(tous)
  return e.a === membre ? e.b : e.a
}
/** (le fuseau de chaque maison, pour dire l'heure du relais) */
export function demoFuseau(family: string, fuseau: string | null | undefined) {
  const tous = lire(), l = tous.filter((y) => (y.a_family === family && y.a_fuseau !== (fuseau ?? undefined)) || (y.b_family === family && y.b_fuseau !== (fuseau ?? undefined)))
  if (!l.length) return
  for (const y of l) if (y.a_family === family) y.a_fuseau = fuseau ?? undefined; else y.b_fuseau = fuseau ?? undefined
  ecrire(tous)
}
export function demoAgir(enfant: string, family: string, action: ActionDeux, x: Record<string, unknown>, ajouter: (family: string, f: FicheEnfant) => string) {
  const tous = lire()
  const l = tous.find((y) => y.enfants.some((e) => e.id === enfant)) ?? jet('PAS_AUTORISE'), e = l.enfants.find((y) => y.id === enfant)!, c: Cote = l.a_family === family ? 'a' : 'b'
  if (action === 'proposer') proposer(e, c, x.genre as Demande['genre'], x.contenu)
  else if (action === 'repondre') repondre(e, c, x.demande as string, !!x.oui, x.motif as string)
  else if (action === 'vu') voir(e, c)
  else if (action === 'montrer') { if (c === 'a') l.a_montre = !!x.oui; else l.b_montre = !!x.oui }
  else if (action === 'vacances') { if (e.rythme && e.vacances.length) jet('ACCORD'); e.vacances = x.vacances as Vacance[] }
  else if (action === 'couper') { copier(l, e); l.enfants = l.enfants.filter((y) => y !== e) }
  else if (c !== 'a') jet('PAS_AUTORISE')
  else if (action === 'changer' || action === 'fermer') { if (action === 'fermer') noter(l, 'retire'); else if (l.appareils.some((a) => a.etat === 'oui')) noter(l, 'lien'); Object.assign(l, { jeton: action === 'changer' ? jeton() : null, jeton_fin: action === 'changer' ? dans7() : null, appareils: [] }); for (const y of l.enfants) y.agenda_b = jeton() }
  else if (action === 'confirmer') {
    const a = l.appareils.find((y) => y.id === x.appareil) ?? jet('INCONNUE')
    a.etat = x.oui ? 'oui' : 'non'
    if (x.oui && a.family) { l.b_family = a.family; l.b_parent = a.parent; for (const y of l.enfants) y.b = a.enfants?.[y.id] || ajouter(a.family, y.fiche) }
    if (x.oui) { l.jeton_fin = null; noter(l, 'autorise') }
  }
  ecrire(tous)
}
// ───── Le document, sa référence, et la copie de chacun quand le planning est supprimé ─────
type Copie = { id: string; fini: string; a_family: string; b_family: string | null; cree: string; rythme: Rythme | null; fuseau?: string | null; prenom: string; a_nom: string; b_nom: string; h: Historique; jeton: string | null; cles: string[]; sans: Cote[] }
const CLE_DOCS = 'nidoo.demo.documents', CLE_COPIES = 'nidoo.demo.copies'
const lireTout = <T,>(k: string): T[] => { try { return JSON.parse(localStorage.getItem(k) ?? '[]') as T[] } catch { return [] } }
function editer(cote: Cote, s: { prenom: string; a_nom: string; b_nom: string; cree: string; rythme: Rythme | null; fuseau?: string | null }, h: Historique, du: string | null, au: string | null): Piece {
  if (du && au && du > au) jet('CONTENU')
  const p: Piece = { ...pieceDe({ cote: 'a', moi: s.a_nom, autre: s.b_nom, cree: s.cree, rythme: s.rythme, fuseau: s.fuseau, fiche: { prenom: s.prenom } }, h, du, au), ref: jeton().slice(0, 16).toUpperCase(), par: cote }
  localStorage.setItem(CLE_DOCS, JSON.stringify([...lireTout<Piece>(CLE_DOCS), p].slice(-30)))
  return JSON.parse(JSON.stringify(p)) as Piece
}
const source = (l: Lien, e: Enfant) => ({ prenom: e.fiche.prenom, a_nom: l.a_nom, b_nom: l.b_nom, cree: e.cree, rythme: e.rythme, fuseau: e.rythme?.fuseau ?? l.a_fuseau ?? null })
function copier(l: Lien, e: Enfant) {
  if (!e.demandes.some((d) => d.etat !== 'annule' || d.vu_at)) return
  const c: Copie = { id: e.id, fini: dit(), a_family: l.a_family, b_family: l.b_family, ...source(l, e), h: histoire(l, e), jeton: l.jeton, cles: l.appareils.filter((a) => a.etat === 'oui' && !a.family).map((a) => a.cle), sans: [] }
  localStorage.setItem(CLE_COPIES, JSON.stringify([...lireTout<Copie>(CLE_COPIES), c]))
}
const montrerCopie = (c: Copie, cote: Cote): CopieDeux => ({ id: c.id, fini: c.fini, cote, prenom: c.prenom, moi: cote === 'a' ? c.a_nom : c.b_nom, autre: cote === 'a' ? c.b_nom : c.a_nom, piece: pieceDe({ cote: 'a', moi: c.a_nom, autre: c.b_nom, cree: c.cree, rythme: c.rythme, fuseau: c.fuseau, fiche: { prenom: c.prenom } }, c.h) })
const cotes = (c: Copie, familles: string[]): Cote[] => [...(familles.includes(c.a_family) ? ['a' as const] : []), ...(c.b_family && familles.includes(c.b_family) ? ['b' as const] : [])].filter((x) => !c.sans.includes(x))
export const demoCopies = (familles: string[]): CopieDeux[] => lireTout<Copie>(CLE_COPIES).reverse().flatMap((c) => cotes(c, familles).slice(0, 1).map((x) => montrerCopie(c, x)))
export const demoEffacerCopie = (id: string, familles: string[]) => localStorage.setItem(CLE_COPIES, JSON.stringify(lireTout<Copie>(CLE_COPIES).map((c) => (c.id === id ? { ...c, sans: [...c.sans, ...cotes(c, familles).slice(0, 1)] } : c))))
export function demoDocument(enfant: string, familles: string[], du: string | null, au: string | null): Piece {
  const l = lire().find((y) => y.enfants.some((e) => e.id === enfant)), e = l?.enfants.find((y) => y.id === enfant)
  if (l && e) return editer(familles.includes(l.a_family) ? 'a' : 'b', source(l, e), histoire(l, e), du, au)
  const c = lireTout<Copie>(CLE_COPIES).find((y) => y.id === enfant) ?? jet('PAS_AUTORISE')
  return editer(cotes(c, familles)[0] ?? jet('PAS_AUTORISE'), c, c.h, du, au)
}
export const demoVerifier = (ref: string): Piece | null => lireTout<Piece>(CLE_DOCS).find((p) => direReference(p.ref!) === direReference(ref)) ?? null
const ouvert = (tous: Lien[], j: string) => tous.find((l) => l.jeton === j && (!l.jeton_fin || l.jeton_fin > dit()))
const fiches = (l: Lien) => l.enfants.map((e) => ({ id: e.id, ...e.fiche }))
export const demoApercu = (j: string, maisons: string[]): ApercuDeux | null => { const l = ouvert(lire(), j); return l ? { enfants: fiches(l), de: l.a_nom, moi: l.b_nom, ma_maison: maisons.includes(l.a_family), deja: !!l.b_family } : null }
export function demoRejoindre(j: string, family: string, moi: string, enfants: Record<string, string | null>): string {
  const tous = lire(), l = ouvert(tous, j) ?? jet('LIEN')
  if (l.a_family === family) jet('MEME_MAISON')
  if (l.b_family) jet('DEJA')
  // refusé : il le reste, même s'il redemande
  if (l.appareils.some((a) => a.cle === cleNidoo(moi) && a.etat === 'non')) return 'non'
  l.appareils = l.appareils.filter((a) => a.cle !== cleNidoo(moi))
  l.appareils.push({ id: id(), cle: cleNidoo(moi), etat: 'attend', cree: dit(), vu: dit(), nidoo: true, family, parent: moi, enfants })
  ecrire(tous)
  return 'attend'
}
export async function pageDemo(j: string, cle: string, action: string, x: Record<string, unknown>): Promise<VuePage> {
  await new Promise((ok) => setTimeout(ok, action === 'voir' ? 120 : 420))
  const tous = lire(), l = ouvert(tous, j)
  const copies = lireTout<Copie>(CLE_COPIES).filter((c) => c.jeton === j && c.cles.includes(cle)), k = action === 'document' ? copies.find((c) => c.id === x.enfant) : undefined
  const document = k ? editer('b', k, k.h, x.du as string | null, x.au as string | null) : null
  if (!l) return copies.length ? { etat: 'fini', copies: copies.map((c) => montrerCopie(c, 'b')), document } : { etat: 'ferme' }
  const court = { enfants: fiches(l), autre: l.a_nom, moi: l.b_nom }
  let a = l.appareils.find((y) => y.cle === cle)
  if (!a) {
    if (action !== 'moi') return { etat: 'nouveau', deja: l.appareils.some((y) => y.etat === 'oui'), ...court }
    a = { id: id(), cle, etat: 'attend', cree: dit(), vu: dit(), nidoo: false }
    l.appareils.push(a)
  }
  a.vu = dit()
  if (a.etat === 'oui' && (['proposer', 'repondre', 'vu', 'historique'].includes(action) || (action === 'document' && !k))) {
    const e = l.enfants.find((y) => y.id === x.enfant) ?? jet('INCONNUE')
    if (action === 'historique') return { etat: 'oui', autre: l.a_nom, moi: l.b_nom, enfants: l.enfants.map((y) => etat(l, y, 'b')), historique: histoire(l, e) }
    if (action === 'document') return { etat: 'oui', autre: l.a_nom, moi: l.b_nom, enfants: l.enfants.map((y) => etat(l, y, 'b')), document: editer('b', source(l, e), histoire(l, e), x.du as string | null, x.au as string | null) }
    if (action === 'vu') voir(e, 'b')
    else if (action === 'proposer') proposer(e, 'b', x.genre as Demande['genre'], x.contenu)
    else repondre(e, 'b', x.demande as string, !!x.oui, x.motif as string)
  }
  ecrire(tous)
  return a.etat === 'oui' ? { etat: 'oui', autre: l.a_nom, moi: l.b_nom, enfants: l.enfants.map((e) => etat(l, e, 'b')), ...(copies.length ? { copies: copies.map((c) => montrerCopie(c, 'b')) } : {}), ...(document ? { document } : {}) } : { etat: a.etat, ...court }
}
