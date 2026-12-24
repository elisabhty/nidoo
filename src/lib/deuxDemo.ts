// La démo (sans serveur) : les mêmes règles que la base, sur cet appareil. L'appli et la page du lien, ouvertes dans deux
// onglets du même navigateur, se répondent pour de vrai.
import { rythmeValable, type Cote, type Echange, type Rythme, type Vacance } from './garde'
import { cleNidoo, codeAcces } from './codeAcces'
import type { Acces, ActionDeux, ApercuDeux, AppareilLien, Demande, Deux, FicheEnfant, Historique, VuePage } from './deuxMaisons'

type App = AppareilLien & { cle: string; family?: string; parent?: string; enfants?: Record<string, string | null> }
type Enfant = { id: string; cree: string; a: string; b: string | null; fiche: FicheEnfant; rythme: Rythme | null; vacances: Vacance[]; agenda_a: string; agenda_b: string; demandes: Demande[] }
/** Deux parents, leur lien, et tous les enfants qu'ils ont ensemble. */
type Lien = { id: string; a_family: string; b_family: string | null; a_nom: string; b_nom: string; /** les deux parents (leur fiche) : eux seuls décident */ a_parent?: string; b_parent?: string; /** chacun, dans sa maison : montré à tous ? */ a_montre?: boolean; b_montre?: boolean; jeton: string | null; jeton_fin: string | null; appareils: App[]; enfants: Enfant[]; acces?: Acces[] }
const CLE = 'nidoo.demo.deux'
const lire = (): Lien[] => { try { const l = JSON.parse(localStorage.getItem(CLE) ?? '[]') as Lien[]; return Array.isArray(l) ? l.filter((x) => Array.isArray(x.enfants)) : [] } catch { return [] } }
const ecrire = (l: Lien[]) => localStorage.setItem(CLE, JSON.stringify(l.filter((x) => x.enfants.length)))
const jeton = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')
const id = () => crypto.randomUUID()
const dit = () => new Date().toISOString()
const dans7 = () => new Date(Date.now() + 7 * 864e5).toISOString()
const jet = (m: string): never => { throw new Error(m) }

const etat = (l: Lien, e: Enfant, cote: Cote, decide = true): Deux => ({
  id: e.id, lien: l.id, cote, decide, partage: (cote === 'a' ? l.a_montre : l.b_montre) ? 'maison' : 'prive', cree: e.cree, enfant: cote === 'a' ? e.a : e.b, moi: cote === 'a' ? l.a_nom : l.b_nom, autre: cote === 'a' ? l.b_nom : l.a_nom,
  fiche: e.fiche, rythme: e.rythme, vacances: e.vacances,
  echanges: e.demandes.filter((d) => d.genre === 'echange' && d.etat === 'oui').sort((x, y) => (x.repondu_at ?? '').localeCompare(y.repondu_at ?? '')).map((d) => d.contenu as Echange),
  relie: !!l.b_family || l.appareils.some((a) => a.etat === 'oui'), demandes: decide ? [...e.demandes].reverse() : [], agenda: !decide ? null : cote === 'a' ? e.agenda_a : e.agenda_b,
  ...(cote === 'a' && decide ? { jeton: l.jeton, jeton_fin: l.jeton_fin, maison: !!e.b, appareils: l.appareils.map(({ cle, family: _f, parent: _p, enfants: _e, ...a }) => ({ ...a, code: a.etat === 'attend' && l.jeton ? codeAcces(cle, l.jeton) : null })) } : {}),
})
function proposer(e: Enfant, par: Cote, genre: Demande['genre'], contenu: unknown) {
  if (genre === 'rythme' ? !rythmeValable(contenu) : !(contenu as Echange)?.prend) jet('CONTENU')
  if (genre === 'echange' && !e.rythme) jet('SANS_RYTHME')
  for (const d of e.demandes) if (d.genre === genre && d.etat === 'attend') { d.etat = d.par === par ? 'annule' : 'non'; d.repondu_at = dit(); if (d.par !== par) d.vu_at ??= d.repondu_at }
  e.demandes.push({ id: id(), par, genre, contenu, etat: 'attend', created_at: dit(), repondu_at: null, vu_at: null } as Demande)
}
function repondre(e: Enfant, par: Cote, demande: string, oui: boolean) {
  const d = e.demandes.find((x) => x.id === demande) ?? jet('INCONNUE')
  if (d.etat !== 'attend') jet('DEJA')
  if (d.par === par && oui) jet('PAS_A_TOI')
  d.etat = d.par === par ? 'annule' : oui ? 'oui' : 'non'
  d.repondu_at = dit()
  if (d.par !== par) d.vu_at ??= d.repondu_at
  if (d.etat === 'oui' && d.genre === 'rythme') e.rythme = d.contenu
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
export function demoAgir(enfant: string, family: string, action: ActionDeux, x: Record<string, unknown>, ajouter: (family: string, f: FicheEnfant) => string) {
  const tous = lire()
  const l = tous.find((y) => y.enfants.some((e) => e.id === enfant)) ?? jet('PAS_AUTORISE'), e = l.enfants.find((y) => y.id === enfant)!, c: Cote = l.a_family === family ? 'a' : 'b'
  if (action === 'proposer') proposer(e, c, x.genre as Demande['genre'], x.contenu)
  else if (action === 'repondre') repondre(e, c, x.demande as string, !!x.oui)
  else if (action === 'vu') voir(e, c)
  else if (action === 'montrer') { if (c === 'a') l.a_montre = !!x.oui; else l.b_montre = !!x.oui }
  else if (action === 'vacances') e.vacances = x.vacances as Vacance[]
  else if (action === 'couper') l.enfants = l.enfants.filter((y) => y !== e)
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
  if (!l) return { etat: 'ferme' }
  const court = { enfants: fiches(l), autre: l.a_nom, moi: l.b_nom }
  let a = l.appareils.find((y) => y.cle === cle)
  if (!a) {
    if (action !== 'moi') return { etat: 'nouveau', ...court }
    a = { id: id(), cle, etat: 'attend', cree: dit(), vu: dit(), nidoo: false }
    l.appareils.push(a)
  }
  a.vu = dit()
  if (a.etat === 'oui' && ['proposer', 'repondre', 'vu', 'historique'].includes(action)) {
    const e = l.enfants.find((y) => y.id === x.enfant) ?? jet('INCONNUE')
    if (action === 'historique') return { etat: 'oui', autre: l.a_nom, moi: l.b_nom, enfants: l.enfants.map((y) => etat(l, y, 'b')), historique: histoire(l, e) }
    if (action === 'vu') voir(e, 'b')
    else if (action === 'proposer') proposer(e, 'b', x.genre as Demande['genre'], x.contenu)
    else repondre(e, 'b', x.demande as string, !!x.oui)
  }
  ecrire(tous)
  return a.etat === 'oui' ? { etat: 'oui', autre: l.a_nom, moi: l.b_nom, enfants: l.enfants.map((e) => etat(l, e, 'b')) } : { etat: a.etat, ...court }
}
