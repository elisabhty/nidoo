// L'unité des biberons (Elisa, 1er janv. : « pouvoir choisir les unités pour les biberons »). Chacun la sienne, sur son téléphone :
// l'un écrit 4 oz, l'autre lit 120 ml.
import { useSyncExternalStore } from 'react'
import { uniteParDefaut, type UniteBiberon } from './biberons'
import { deviseDetectee } from './devise'

const CLE = 'nidoo.biberons'
let unite: UniteBiberon | null = null
const abonnes = new Set<() => void>()

function lire(): UniteBiberon {
  if (unite) return unite
  let choix: string | null = null
  try { choix = localStorage.getItem(CLE) } catch { /* pas de mémoire : celle du pays */ }
  return (unite = uniteParDefaut(choix, deviseDetectee()))
}
export function choisirUnite(u: UniteBiberon) {
  unite = u
  try { localStorage.setItem(CLE, u) } catch { /* tant pis : elle vaudra pour cette fois */ }
  abonnes.forEach((f) => f())
}
export const useUniteBiberon = () => useSyncExternalStore((f) => (abonnes.add(f), () => void abonnes.delete(f)), lire)
