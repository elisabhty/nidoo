// Un geste reçu dans l'île dynamique (Elisa, 25 déc. : « améliore la Dynamic Island », « un widget qui retranscrit les
// gestes pour celui qui reçoit, et la possibilité de le rendre »). L'appli lance l'activité quand un geste attend encore sa
// réponse ; iOS la montre dès qu'on quitte l'appli, avec le bouton pour rendre le câlin. Répondu, ou vu : elle s'en va.
// (La règle est dans gesteDirectRegles.ts ; le dessin, dans ios/App/NidooWidgets/VuesDirect.swift.)
import { gesteEnAttente } from './gesteDirectRegles'
import { pont, pontSait } from './pont'
import { sceneDe } from './scenesRegles'
import type { Member, Thought } from './types'

const CLE = 'nidoo.geste.direct'
let montre: string | null = null

/** À chaque changement des gestes : lance, remplace ou retire l'activité. Chaque geste n'est lancé qu'une fois : balayé
 *  par la personne, il ne revient pas. */
export function suivreGestes(gestes: readonly Thought[], membres: readonly Member[], moi: Member) {
  if (!pont || !pontSait('geste')) return
  const t = gesteEnAttente(gestes, moi.id)
  const de = t && membres.find((m) => m.id === t.from_member)
  if (!t || !de) {
    if (montre !== '') void pont.gesteFin({}).catch(() => undefined)
    montre = ''
    return
  }
  if (montre === t.id) return
  montre = t.id
  try {
    if (localStorage.getItem(CLE) === t.id) return
    localStorage.setItem(CLE, t.id)
  } catch {
    /* tant pis : il pourra revenir */
  }
  void pont
    .geste({ id: t.id, k: t.kind, de: de.id, nom: de.display_name, moi: moi.id, monNom: moi.display_name, s: sceneDe(t), ...(t.message ? { mot: t.message.slice(0, 140) } : {}) })
    .catch(() => undefined)
}

/** Ceux que j'ai déjà rendus depuis le widget ou l'île : l'appli ne redemande pas d'y répondre. */
export async function gestesRendus(): Promise<ReadonlySet<string>> {
  if (!pont || !pontSait('gestesRendus')) return new Set()
  return pont.gestesRendus().then((r) => new Set(r.ids), () => new Set<string>())
}

let surJeton: ((jeton: string) => void) | null = null
let ecoute = false
/** Le jeton qui ouvre l'île dynamique de cet iPhone à distance : celui d'aujourd'hui, puis chaque fois qu'Apple le change. */
export async function suivreJetonDirect(f: (jeton: string) => void) {
  if (!pont || !pontSait('jetonDirect')) return
  surJeton = f
  if (!ecoute) {
    ecoute = true
    await pont.addListener('jetonDirect', (e) => surJeton?.(e.jeton)).catch(() => undefined)
  }
  const { jeton } = await pont.jetonDirect().catch(() => ({ jeton: undefined }))
  if (jeton) f(jeton)
}
