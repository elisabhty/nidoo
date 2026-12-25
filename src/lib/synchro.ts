// Où en est la maison qu'on regarde (Elisa, 25 déc.) : à jour, encore sa copie gardée sur le téléphone, en train de se
// remettre à jour, ou pas joignable. L'agenda s'en sert pour ne pas dire « Rien de prévu » quand il n'en sait rien.
import { useSyncExternalStore } from 'react'
import { enVisite } from './visite'

export type Synchro = {
  /** ce qu'on voit vient du serveur, pas seulement de la copie de démarrage */
  fraiche: boolean
  /** la lecture en cours dure : on le montre (une lecture rapide ne fait rien clignoter) */
  lente: boolean
  /** la dernière lecture n'a pas abouti */
  echec: boolean
}

/** Au-delà, la lecture se montre ; au-delà, on arrête de faire patienter ; puis les nouveaux essais, tout seuls. */
export const LENTE = 1200, TROP_LONGUE = 15_000, ESSAIS = [8_000, 20_000, 60_000]

let etat: Synchro = { fraiche: false, lente: false, echec: false }
const ecoutes = new Set<() => void>()
function poser(x: Partial<Synchro>) {
  const n = { ...etat, ...x }
  if (n.fraiche === etat.fraiche && n.lente === etat.lente && n.echec === etat.echec) return
  etat = n
  for (const f of ecoutes) f()
}
export const lireSynchro = () => etat

let enCours = 0
let essais = 0
let minuteurs: ReturnType<typeof setTimeout>[] = []
let prochain: ReturnType<typeof setTimeout> | undefined

/** Une lecture de la maison. Ratée alors qu'on en montre une copie (`copie`), elle se retente toute seule, trois fois. */
export async function suivreSynchro(lire: () => Promise<void>, copie: () => boolean): Promise<void> {
  clearTimeout(prochain)
  if (++enCours === 1) minuteurs = [setTimeout(() => poser({ lente: true }), LENTE), setTimeout(() => poser({ echec: true, lente: false }), TROP_LONGUE)]
  try {
    await lire()
    essais = 0
    poser({ fraiche: true, echec: false })
  } catch (e) {
    poser({ echec: true })
    if (copie() && essais < ESSAIS.length) prochain = setTimeout(() => void suivreSynchro(lire, copie).catch(() => undefined), ESSAIS[essais++])
    throw e
  } finally {
    if (--enCours === 0) {
      minuteurs.forEach(clearTimeout)
      poser({ lente: false })
    }
  }
}

const A_JOUR: Synchro = { fraiche: true, lente: false, echec: false }
const ecouter = (f: () => void) => (ecoutes.add(f), () => void ecoutes.delete(f))
/** (dans la maison d'exemple, tout est en mémoire : elle est toujours à jour) */
export const useSynchro = (): Synchro => useSyncExternalStore(ecouter, () => (enVisite() ? A_JOUR : etat))
