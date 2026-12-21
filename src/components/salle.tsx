import { useEffect, useRef, useState } from 'react'
import { Check, Send } from 'lucide-react'
import { tap } from '../lib/haptic'
import { PANDA } from '../lib/parties'
import { compagnonJeu } from '../lib/compagnonJeu'
import { EN_LIGNE, useHome } from '../lib/store'
import { errorText } from '../lib/util'
import type { Member } from '../lib/types'

// Les salles de jeu (Elisa, 12 déc. : « soit ils sont en solo, soit à plusieurs en même temps, dans des salles en
// temps réel ») : chaque partie a sa salle. On y voit qui est là en ce moment, on prévient d'un toucher ceux qui
// manquent (ils reçoivent une invitation à rejoindre, où qu'ils soient dans l'appli), et les coups arrivent en direct.
// La présence passe par le canal privé de « Dessiner à deux » (nidoo:dessin:<famille>:salle-<partie>) : rien n'est
// enregistré. Le compagnon de la famille est toujours là ; en démo, les proches fictifs arrivent tout seuls.

const DEMO = !EN_LIGNE
const VIVANT_MS = 22000
const BATTEMENT_MS = 8000

/** Qui est dans la salle de cette partie, en ce moment (moi compris). */
export function useSalle(partie: string | null, attendus: string[]) {
  const { state, api } = useHome()
  const fid = state.family.id
  const me = state.me.id
  const [vus, setVus] = useState<Record<string, number>>({})
  const [, battre] = useState(0)
  const cle = attendus.join(',')
  useEffect(() => {
    if (!partie) return
    const connus = new Set<string>()
    const voir = (who: string) => setVus((v) => ({ ...v, [who]: Date.now() }))
    const room = api.joinLive(fid, `salle-${partie}`, me, (e) => {
      if (e.t === 'hello' && e.who !== me) {
        voir(e.who)
        // quelqu'un arrive : on lui dit qu'on est là
        if (!connus.has(e.who)) room.send({ t: 'hello', who: me })
        connus.add(e.who)
      }
      if (e.t === 'bye') {
        connus.delete(e.who)
        setVus((v) => {
          const n = { ...v }
          delete n[e.who]
          return n
        })
      }
    })
    const ici = () => room.send({ t: 'hello', who: me })
    const parti = () => room.send({ t: 'bye', who: me })
    ici()
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') ici()
      battre((n) => n + 1)
    }, BATTEMENT_MS)
    const vue = () => (document.visibilityState === 'visible' ? ici() : parti())
    document.addEventListener('visibilitychange', vue)
    window.addEventListener('pagehide', parti)
    const demo = DEMO ? window.setTimeout(() => cle.split(',').filter(Boolean).forEach(voir), 1200) : 0
    return () => {
      window.clearInterval(t)
      window.clearTimeout(demo)
      document.removeEventListener('visibilitychange', vue)
      window.removeEventListener('pagehide', parti)
      parti()
      room.leave()
    }
  }, [api, fid, me, partie, cle])
  const maintenant = Date.now()
  const presents = new Set([me, ...attendus.filter((id) => id === PANDA || (vus[id] && maintenant - vus[id] < VIVANT_MS))])
  return { presents, tousLa: attendus.every((id) => presents.has(id)) }
}

/** Prévenir un proche qu'on l'attend dans la salle (il reçoit l'invitation où qu'il soit dans l'appli). */
export function usePrevenir(partie: string, nom: string) {
  const { state, api, toast } = useHome()
  const [prevenus, setPrevenus] = useState<Record<string, number>>({})
  const [, battre] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => battre((n) => n + 1), 5000)
    return () => window.clearInterval(t)
  }, [])
  const envoi = useRef(false)
  const prevenir = async (qui: string | string[]) => {
    const ids = (Array.isArray(qui) ? qui : [qui]).filter((id) => id !== PANDA)
    if (envoi.current || !ids.length) return
    envoi.current = true
    tap()
    try {
      await Promise.all(ids.map((id) => api.inviteLive(state.family.id, state.me.id, id, 'salle', { id: partie, nom })))
      // et la notification sur leurs iPhone : l'invitation les touche même l'appli fermée (Elisa, 21 déc. : « comment ils
      // vont savoir que j'ai ouvert un jeu ? »)
      void api.inviterJeu?.(state.family.id, partie, nom, ids).catch(() => undefined)
      const t = Date.now()
      setPrevenus((p) => ({ ...p, ...Object.fromEntries(ids.map((id) => [id, t])) }))
    } catch (e) {
      toast(errorText(e), 'err')
    } finally {
      envoi.current = false
    }
  }
  const prevenu = (id: string) => !!prevenus[id] && Date.now() - prevenus[id] < 60000
  return { prevenir, prevenu }
}

/** Inviter dans la salle dès la partie lancée : l'autre la rejoint d'un toucher. */
export function inviterDansSalle(api: ReturnType<typeof useHome>['api'], fid: string, me: string, joueurs: string[], partie: string, nom: string) {
  for (const id of joueurs) if (id !== me && id !== PANDA) void api.inviteLive(fid, me, id, 'salle', { id: partie, nom }).catch(() => undefined)
}

const nomDe = (members: Member[], id: string) => (id === PANDA ? compagnonJeu().nom : members.find((m) => m.id === id)?.display_name ?? 'Un proche')

/** En une ligne, au-dessus du plateau : « Vous jouez en direct », ou qui on attend, avec « Prévenir ». */
export function SalleEtat({ partie, nom, joueurs, presents }: { partie: string; nom: string; joueurs: string[]; presents: Set<string> }) {
  const { state } = useHome()
  const { prevenir, prevenu } = usePrevenir(partie, nom)
  const absents = joueurs.filter((id) => id !== state.me.id && !presents.has(id))
  const aPrevenir = absents.filter((id) => id !== PANDA)
  const tousPrevenus = aPrevenir.every(prevenu)
  const noms = absents.map((id) => nomDe(state.members, id))
  // tout le monde est là : les points verts des joueurs le disent déjà, la ligne laisse sa place au plateau (12 déc.)
  if (!absents.length) return <span className="sr-only" aria-live="polite">Tout le monde est là !</span>
  return (
    <div className="salle-etat" data-complete={!absents.length} aria-live="polite">
      <span className="salle-point" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">
        {!absents.length
          ? 'Tout le monde est là !'
          : absents.length === 1
            ? `${noms[0]} n’est pas encore là`
            : absents.length === 2
              ? `${noms[0]} et ${noms[1]} ne sont pas encore là`
              : `${absents.length} joueurs pas encore là`}
      </span>
      {aPrevenir.length > 0 && (
        <button type="button" className="salle-prevenir presse" disabled={tousPrevenus} onClick={() => void prevenir(aPrevenir.filter((id) => !prevenu(id)))}>
          {tousPrevenus ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Send size={13} strokeWidth={2.6} aria-hidden="true" />}
          {tousPrevenus ? 'Envoyé' : 'Relancer'}
        </button>
      )}
    </div>
  )
}
