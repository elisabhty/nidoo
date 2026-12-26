// Ce qu'on retire s'annule (Elisa, 17 déc. : « le Annuler avec le petit chrono dedans, il est top dans Menu du soir ; est-ce
// que tu peux le généraliser un peu partout ? »). Plus de « Retirer ? » à confirmer pour une petite chose : elle se barre sur
// place, et « Annuler » la rend tant que l'anneau n'est pas vide. Elle n'est vraiment retirée qu'ensuite : annuler la rend
// donc exactement comme avant (ses réservations, sa place, qui l'avait ajoutée).
import { useSyncExternalStore } from 'react'

export type Retrait = { cle: string; n: number; duree: number; /** rien à barrer sous les yeux : « Annuler » se propose dans un bandeau, avec ce nom */ bandeau?: string; /** « part » : le temps est passé, elle se replie et s'enregistre */ phase: 'attend' | 'part' }
type Interne = Retrait & { faire: () => unknown; annule?: () => void; timer: ReturnType<typeof setTimeout> }

/** Le temps pour changer d'avis, partout le même. */
export const REPENTIR = 5000
/** Le temps que la ligne s'efface et se replie (.depart-doux, 540 ms), avant que la liste change pour de bon. */
export const PLI_MS = 560
/** … sauf si l'appli s'en va : on n'attend rien, sinon ce qu'on vient de retirer revenait au prochain lancement (26 déc.). */
let partie = false
export const finDuPli = () => (partie || (typeof document !== 'undefined' && document.hidden) ? Promise.resolve() : new Promise<void>((ok) => setTimeout(ok, PLI_MS)))
const APRES_MS = 120

const enCours = new Map<string, Interne>()
let vue: ReadonlyMap<string, Retrait> = new Map()
const ecoutes = new Set<() => void>()
let numero = 0
const dire = () => {
  vue = new Map(enCours)
  ecoutes.forEach((f) => f())
}

/** Le temps est passé (ou l'appli s'en va) : on retire pour de bon. */
export async function conclure(cle: string): Promise<void> {
  const x = enCours.get(cle)
  if (!x || x.phase === 'part') return
  clearTimeout(x.timer)
  const part: Interne = { ...x, phase: 'part' }
  enCours.set(cle, part)
  dire()
  try {
    await x.faire()
  } catch {
    /* c'est à celui qui retire de le dire ; elle revient dans la liste */
  }
  // la liste sans elle se dessine d'abord : oubliée trop tôt, elle réapparaissait entière le temps d'une image
  await new Promise((ok) => setTimeout(ok, APRES_MS))
  if (enCours.get(cle) === part) {
    enCours.delete(cle)
    dire()
  }
}
/** Retire dans un instant, sauf « Annuler ». `annule` : de quoi remettre en place ce qu'on avait déjà changé à l'écran. */
export function retirerPlusTard({ cle, faire, annule, duree = REPENTIR, bandeau }: { cle: string; faire: () => unknown; annule?: () => void; duree?: number; bandeau?: string }) {
  void conclure(cle)
  enCours.set(cle, { cle, n: ++numero, duree, bandeau, phase: 'attend', faire, annule, timer: setTimeout(() => void conclure(cle), duree) })
  dire()
}
/** « Annuler ». Rend « false » quand il est trop tard. */
export function reprendre(cle: string): boolean {
  const x = enCours.get(cle)
  if (!x || x.phase === 'part') return false
  clearTimeout(x.timer)
  enCours.delete(cle)
  dire()
  x.annule?.()
  return true
}
/** On quitte l'appli : ce qui attendait est retiré tout de suite (en arrière-plan, l'horloge s'arrête : on le retrouverait). */
export const toutConclure = () => [...enCours.keys()].forEach((cle) => void conclure(cle))
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => document.hidden && toutConclure())
  window.addEventListener('pagehide', () => {
    partie = true
    toutConclure()
  })
  window.addEventListener('pageshow', () => void (partie = false))
}

const ecouter = (f: () => void) => {
  ecoutes.add(f)
  return () => void ecoutes.delete(f)
}
export const retraits = () => vue
/** Ce qui est en train d'être retiré, par sa clé (« envie:… »). */
export const useRetraits = () => useSyncExternalStore(ecouter, retraits)
