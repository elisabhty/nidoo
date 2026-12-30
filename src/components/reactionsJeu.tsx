// Les réactions pendant les jeux (Elisa, 12 déc. : « on peut envoyer des réactions dans tous les jeux ») : un toucher
// sur 😀 ouvre six émojis ; celui qu'on choisit s'envole sur l'écran de chacun, avec le prénom de celui qui l'envoie,
// et jaillit au-dessus de son personnage dans la salle (21 déc.).
// Rien n'est gardé : elles passent par le canal en direct de la partie, comme les traits d'un dessin à deux.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SmilePlus } from 'lucide-react'
import { useHome } from '../lib/store'
import { select, tap } from '../lib/haptic'
import { animationsCalmes } from '../lib/fete'
import type { LiveRoom } from '../lib/types'

export const REACTIONS = ['😂', '😱', '😍', '👏', '🔥', '🤔'] as const

type Vol = { id: number; e: string; qui: string; x: number }
let suivant = 0

/** Le bouton 😀 et ses émojis ; session : l'identifiant de la partie (null : pas de partie, pas de réactions) ;
 *  onRecu : chaque réaction (la mienne comprise), pour la faire jaillir au-dessus du personnage de son auteur. */
export function ReactionsJeu({ session, clair = false, onRecu, petit = false, versLeHaut = false }: { session: string | null; clair?: boolean; onRecu?: (qui: string, emoji: string) => void; petit?: boolean; /** en bas de l'écran : la rangée s'ouvre au-dessus du bouton */ versLeHaut?: boolean }) {
  const { state, api } = useHome()
  const moi = state.me
  const [ouvert, setOuvert] = useState(false)
  const [vols, setVols] = useState<Vol[]>([])
  const salle = useRef<LiveRoom | null>(null)
  const boite = useRef<HTMLDivElement>(null)

  const envoler = (e: string, qui: string) => {
    const id = ++suivant
    setVols((v) => [...v.slice(-14), { id, e, qui, x: 12 + Math.random() * 70 }])
    window.setTimeout(() => setVols((v) => v.filter((x) => x.id !== id)), animationsCalmes() ? 1600 : 2600)
  }
  const recevoir = useRef(envoler)
  recevoir.current = envoler
  const signaler = useRef(onRecu)
  signaler.current = onRecu

  useEffect(() => {
    if (!session) return
    const room = api.joinLive(state.family.id, `reac-${session}`, moi.id, (ev) => {
      if (ev.t !== 'reac' || ev.who === moi.id || !REACTIONS.includes(ev.e as (typeof REACTIONS)[number])) return
      const m = state.members.find((x) => x.id === ev.who)
      recevoir.current(ev.e, m?.display_name.split(' ')[0] ?? '')
      signaler.current?.(ev.who, ev.e)
    })
    salle.current = room
    return () => {
      salle.current = null
      room.leave()
    }
  }, [api, session, state.family.id, moi.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // un toucher ailleurs referme la rangée
  useEffect(() => {
    if (!ouvert) return
    const fermer = (e: PointerEvent) => {
      if (!boite.current?.contains(e.target as Node)) setOuvert(false)
    }
    document.addEventListener('pointerdown', fermer, true)
    return () => document.removeEventListener('pointerdown', fermer, true)
  }, [ouvert])

  if (!session) return null
  const envoyer = (e: string) => {
    select()
    salle.current?.send({ t: 'reac', who: moi.id, e })
    envoler(e, 'Toi')
    signaler.current?.(moi.id, e)
    // envoyée : la rangée se range, on revoit les joueurs (Elisa, 27 déc. : « quand c'est bon, tu peux l'enlever »)
    setOuvert(false)
  }
  return (
    <div ref={boite} className="relative shrink-0">
      {/* le mot sous le bouton (Elisa, 27 déc. : « pour qu'on comprenne ce que c'est, ce truc ») ; dans la rangée serrée d'une
          salle d'attente, le bouton seul */}
      <button type="button" aria-label="Envoyer une réaction" aria-expanded={ouvert} onClick={() => { tap(); setOuvert((o) => !o) }} className="presse reac-bouton" data-clair={clair || undefined}>
        <span className="reac-rond"><SmilePlus size={petit || !clair ? 18 : 20} strokeWidth={2.4} aria-hidden="true" /></span>
        {!petit && !clair && <span className="reac-mot" aria-hidden="true">Réagir</span>}
      </button>
      {ouvert && (
        <div data-sortie="bulle" role="group" aria-label="Réactions" className={`reac-rangee absolute right-0 z-30 rounded-[24px] border-2 border-[#DCD0F1] bg-white px-1.5 pb-2 pt-1 shadow-[0_3px_10px_rgba(74,49,133,0.10)] ${versLeHaut ? 'bottom-full mb-2' : 'top-full mt-2'}`}>
          <div className="flex gap-0.5">
          {REACTIONS.map((e) => (
            <button key={e} type="button" aria-label={`Réagir ${e}`} onClick={() => envoyer(e)} className="presse flex h-10 w-10 items-center justify-center rounded-full text-[24px] leading-none active:scale-90">
              {e}
            </button>
          ))}
          </div>
          <p className="text-center text-[13px] font-extrabold leading-tight text-[#372B52]" aria-hidden="true">Envoyer une réaction</p>
        </div>
      )}
      {createPortal(
        <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-live="polite">
          {vols.map((v) => (
            <span key={v.id} className="reac-vol absolute bottom-[12%] flex flex-col items-center" style={{ left: `${v.x}%` }}>
              <span className="text-[44px] leading-none drop-shadow-[0_3px_0_rgba(17,17,17,0.35)]">{v.e}</span>
              {v.qui && <span className="mt-0.5 rounded-full border-2 border-[#DCD0F1] bg-white px-2 text-[11px] font-extrabold text-[#372B52]">{v.qui}</span>}
            </span>
          ))}
        </div>,
        document.body,
      )}
    </div>
  )
}
