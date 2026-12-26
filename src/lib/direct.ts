// L'activité en direct « prochain rendez-vous » : sur l'écran verrouillé et dans l'île dynamique de l'iPhone,
// le rendez-vous, le lieu, et le temps qu'il reste (iOS fait défiler le compte à rebours tout seul, sans serveur).
// On la lance depuis la fiche d'un événement, et toute seule à l'ouverture de l'appli quand un rendez-vous qui me
// concerne commence dans moins de deux heures (Réglages : « Écran verrouillé »). Depuis iOS 26, l'iPhone la lance même Nidoo
// fermé : l'appli lui confie d'avance les prochains rendez-vous (prevoirRendezVous). C'est elle qui prévient d'un événement : il
// n'a plus de notification (Elisa, 26 déc.).
// Sur le web et en démo, rien de tout ceci n'existe : les boutons ne s'affichent pas.
import { titreCalendrier } from './calendrier'
import { annonceDuCompte, aPrevoir, avecQui, cleFois, HEURES_MAX, prochainASuivre, suivable } from './directRegles'
import { endroitNomme, nomDuLieu } from './endroits'
import { lieuCourt } from './lieuEvenement'
import { pont, pontSait } from './pont'
import { routeEvenement } from './allerEvenement'
import { visioDe } from './visio'
import { useSyncExternalStore } from 'react'
import type { Endroit, FamEvent, Member } from './types'
import { nextOccurrence } from './util'

const CLE_AUTO = 'nidoo.direct.auto'
const CLE_VUS = 'nidoo.direct.vus'
const CLE_PREVUS = 'nidoo.direct.prevus'

export type EtatDirect = { possible: boolean; ids: string[] }

/** Les activités en direct sont-elles permises sur cet iPhone (iOS 16.2, réglage d'iOS), et lesquelles sont à l'écran. */
export async function etatDirect(): Promise<EtatDirect> {
  if (!pont) return { possible: false, ids: [] }
  try {
    const r = await pont.activites()
    dernierEtat = { possible: !!r.possible, ids: r.ids ?? [] }
  } catch {
    // une lecture qui échoue (l'iPhone occupé à remettre l'activité à jour, juste après une modification) ne change
    // rien : l'interrupteur ne disparaît plus pour autant (Elisa, 19 déc.). Jamais lu : une appli d'avant cette nouveauté.
    dernierEtat = dernierEtat ?? { possible: false, ids: [] }
  }
  permis = dernierEtat.possible
  poser(dernierEtat.ids, true)
  return dernierEtat
}

// Les rendez-vous dont le compte à rebours est à l'écran (écran verrouillé, île dynamique) : l'agenda les marque d'une
// petite île (Elisa, 19 déc.). Relu à l'ouverture et à chaque retour dans l'appli : il a pu finir, ou être balayé.
const AUCUN: string[] = []
let suivis = AUCUN
// permises sur cet iPhone (le dernier état lu), et l'état entier qu'une fiche écoute : toujours à jour, d'où qu'il change
let permis = false
const VIDE: EtatDirect = { possible: false, ids: AUCUN }
let instant = VIDE
const ecoutes = new Set<() => void>()
function poser(ids: string[], relu = false) {
  const memes = ids.length === suivis.length && ids.every((x) => suivis.includes(x))
  if (memes && (!relu || (instant.possible === permis && instant !== VIDE))) return
  if (!memes) suivis = ids.length ? [...ids] : AUCUN
  instant = { possible: permis, ids: suivis }
  ecoutes.forEach((f) => f())
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => !document.hidden && ecoutes.size && void etatDirect())
const ecouter = (f: () => void) => {
  ecoutes.add(f)
  if (ecoutes.size === 1) void etatDirect()
  return () => void ecoutes.delete(f)
}
/** Les identifiants des rendez-vous suivis en direct en ce moment (aucun sur le web). */
export const useSuivisDirect = () => useSyncExternalStore(ecouter, () => suivis, () => AUCUN)
/** L'état entier (permises, et lesquelles sont à l'écran), tenu à jour : la fiche d'un événement s'y branche. */
export const useEtatDirect = () => useSyncExternalStore(ecouter, () => instant, () => VIDE)

/** Le dernier état lu : la fiche d'un événement s'ouvre avec (sans attendre l'iPhone, son interrupteur est déjà là). */
let dernierEtat: EtatDirect | null = null
export const etatDirectConnu = () => dernierEtat
/** Cet iPhone sait les montrer (iOS 16.2) : pas permises, c'est donc qu'elles sont coupées dans ses Réglages. */
export const connaitLeDirect = (ua = navigator.userAgent) => {
  const m = / OS (\d+)_(\d+)/.exec(ua)
  return !!m && (Number(m[1]) > 16 || (Number(m[1]) === 16 && Number(m[2]) >= 2))
}

const lire = (cle: string) => {
  try {
    return localStorage.getItem(cle)
  } catch {
    return null
  }
}
const ecrire = (cle: string, v: string) => {
  try {
    localStorage.setItem(cle, v)
  } catch {
    /* sans conséquence */
  }
}

export const autoActif = () => lire(CLE_AUTO) !== '0'
export const reglerAuto = (oui: boolean) => ecrire(CLE_AUTO, oui ? '1' : '0')

const vus = (): string[] => {
  try {
    const v = JSON.parse(lire(CLE_VUS) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}
const noterVu = (cle: string) => ecrire(CLE_VUS, JSON.stringify([...vus().filter((x) => x !== cle), cle].slice(-30)))

/** L'heure venue, ce que l'île propose d'un toucher à la place de « C'est l'heure » (Elisa, 19 déc.) : le billet s'il y
 *  en a un (pour l'entrée), sinon la visio à rejoindre, sinon l'itinéraire. Rien de tout ça : « C'est l'heure ». */
export type Apres = 'billet' | 'visio' | 'route'
let lireBillets: ((eventId: string) => Promise<boolean>) | null = null
/** L'appli dit comment savoir si un événement a un billet (la liste de la maison, lue au besoin). */
export const brancherBillets = (f: ((eventId: string) => Promise<boolean>) | null) => void (lireBillets = f)
async function apresDe(e: FamEvent, endroits: readonly Endroit[]): Promise<Apres | undefined> {
  if (lireBillets && (await lireBillets(e.id).catch(() => false))) return 'billet'
  if (visioDe(e)) return 'visio'
  if (routeEvenement(e, endroits)) return 'route'
  return undefined
}

/** Ce que montre le compte à rebours d'un rendez-vous : son nom, son lieu, qui vient, et ce qu'un toucher propose. */
async function donnees(e: FamEvent, at: Date, members: Member[], moi: string, endroits: readonly Endroit[]) {
  const apres = await apresDe(e, endroits)
  return {
    id: e.id,
    genre: e.kind,
    titre: titreCalendrier(e),
    debut: at.getTime(),
    // une de nos adresses : son nom (« École »), plutôt que le début de l'adresse
    ...(e.lieu?.trim() ? { lieu: (endroitNomme(nomDuLieu(e.lieu), endroits)?.nom ?? lieuCourt(e.lieu)).slice(0, 60) } : {}),
    ...(avecQui(e, members, moi) ? { avec: avecQui(e, members, moi)! } : {}),
    // leurs têtes, au bout du chemin (Elisa, 25 déc.) : les proches choisis ; toute la maison : pas de têtes à choisir
    ...((e.members ?? []).length ? { gens: e.members!.filter((id) => members.some((m) => m.id === id)).slice(0, 3) } : {}),
    ...(apres ? { apres } : {}),
  }
}

/** Afficher ce rendez-vous sur l'écran verrouillé et dans l'île dynamique. */
export async function suivreRendezVous(e: FamEvent, members: Member[], moi: string, endroits: readonly Endroit[] = []): Promise<'lancee' | 'refusee' | 'indisponible'> {
  const at = suivable(e)
  if (!pont || !at) return 'indisponible'
  try {
    const x = await donnees(e, at, members, moi, endroits)
    const r = await pont.activite(x)
    if (r.etat === 'lancee') {
      envoyes.set(e.id, signature(e, at, x.apres))
      noterVu(cleFois(e.id, at))
      poser([...suivis.filter((x) => x !== e.id), e.id])
    }
    return r.etat
  } catch {
    return 'indisponible'
  }
}

/** La retirer (et ne pas la relancer toute seule pour cette fois-là). */
export async function retirerRendezVous(e?: FamEvent) {
  if (!pont) return
  if (e) {
    const at = suivable(e)
    if (at) noterVu(cleFois(e.id, at))
  }
  poser(e ? suivis.filter((x) => x !== e.id) : AUCUN)
  try {
    await pont.activiteFin(e ? { id: e.id } : {})
  } catch {
    /* rien à retirer */
  }
}

// Un rendez-vous suivi qui change : l'île suit (Elisa, 19 déc. : « on l'a pas mis à jour dans l'île », après avoir
// avancé l'heure de la sortie). À chaque changement de l'agenda (le sien ou celui d'un proche, arrivé en direct), on
// renvoie à l'iPhone ce que montre le compte à rebours : l'heure, le nom, le lieu, avec qui. Un rendez-vous supprimé,
// passé « toute la journée » ou repoussé à plus de 8 heures, lui, quitte l'écran.
const envoyes = new Map<string, string>()
const signature = (e: FamEvent, at: Date, apres?: Apres) => [at.getTime(), titreCalendrier(e), e.lieu ?? '', e.visio ?? '', (e.members ?? []).join(','), apres ?? ''].join('|')

async function retirerParId(id: string) {
  poser(suivis.filter((x) => x !== id))
  try {
    await pont?.activiteFin({ id })
  } catch {
    /* déjà partie */
  }
}

export async function suivreLesChangements(events: FamEvent[], members: Member[], moi: string, endroits: readonly Endroit[] = []) {
  if (!pont) return
  const { ids } = await etatDirect()
  for (const id of ids) {
    const e = events.find((x) => x.id === id)
    if (!e) {
      envoyes.delete(id)
      await retirerParId(id)
      continue
    }
    const debut = nextOccurrence(e, false)
    if (e.all_day || debut.getTime() - Date.now() > HEURES_MAX * 3_600_000) {
      envoyes.delete(id)
      await retirerParId(id)
      continue
    }
    const at = suivable(e)
    // l'heure est là (ou dans moins d'une minute) : on laisse « C'est l'heure » faire
    if (!at) continue
    const sig = signature(e, at, await apresDe(e, endroits))
    if (envoyes.get(id) === sig) continue
    envoyes.set(id, sig)
    await suivreRendezVous(e, members, moi, endroits)
  }
}

/** Les comptes à rebours confiés à l'iPhone dont l'heure est passée se sont montrés : balayés depuis, on ne les relance pas à
 *  l'ouverture. (Avant de lancer le prochain, et avant d'en confier d'autres.) */
function noterLesMontres() {
  try {
    const prevus = JSON.parse(lire(CLE_PREVUS) ?? '[]') as [string, number][]
    prevus.filter(([, quand]) => quand <= Date.now()).forEach(([cle]) => noterVu(cle))
  } catch {
    /* rien de prévu */
  }
}

let enCours = false
/** À l'ouverture de l'appli : le prochain rendez-vous qui me concerne, s'il commence dans moins de deux heures. */
export async function suivreProchain(events: FamEvent[], members: Member[], moi: string, endroits: readonly Endroit[] = []) {
  if (!pont || enCours || !autoActif()) return
  noterLesMontres()
  const prochain = prochainASuivre(events, moi, vus())
  if (!prochain) return
  enCours = true
  try {
    const etat = await etatDirect()
    if (!etat.possible || etat.ids.length) return // déjà un rendez-vous à l'écran : on ne le remplace pas tout seul
    await suivreRendezVous(prochain.e, members, moi, endroits)
  } finally {
    enCours = false
  }
}

let prevision: Promise<void> = Promise.resolve()
/** Confier à l'iPhone (iOS 26) les prochains comptes à rebours : il les lancera deux heures avant, même Nidoo fermé, avec un petit son.
 *  À chaque ouverture et à chaque changement de l'agenda : l'iPhone garde ceux qui n'ont pas bougé, retire ou refait les autres. */
export function prevoirRendezVous(events: FamEvent[], members: Member[], moi: string, endroits: readonly Endroit[] = []): Promise<void> {
  if (!pont || !pontSait('activitesPrevoir')) return Promise.resolve()
  prevision = prevision.then(async () => {
    noterLesMontres()
    const liste = autoActif() ? aPrevoir(events, moi, vus()) : []
    const { prevues } = await pont!.activitesPrevoir({ liste: await Promise.all(liste.map(async (x) => {
      const d = await donnees(x.e, x.at, members, moi, endroits)
      return { ...d, montrer: x.montrer.getTime(), annonce: annonceDuCompte(x.at, x.montrer, d.lieu) }
    })) })
    ecrire(CLE_PREVUS, JSON.stringify(liste.slice(0, prevues).map((x) => [cleFois(x.e.id, x.at), x.montrer.getTime()])))
  }).catch(() => undefined)
  return prevision
}
