import { useEffect, useRef, useState } from 'react'
import { Check, Radio, Send } from 'lucide-react'
import { tap } from '../lib/haptic'
import { PANDA } from '../lib/parties'
import { EN_LIGNE, useHome } from '../lib/store'
import { errorText } from '../lib/util'
import type { Member } from '../lib/types'
import { Avatar } from './ui'

// Les salles de jeu (Elisa, 12 déc. : « soit ils sont en solo, soit à plusieurs en même temps, dans des salles en
// temps réel ») : chaque partie a sa salle. On y voit qui est là en ce moment, on prévient d'un toucher ceux qui
// manquent (ils reçoivent une invitation à rejoindre, où qu'ils soient dans l'appli), et les coups arrivent en direct.
// La présence passe par le canal privé de « Dessiner à deux » (nidoo:dessin:<famille>:salle-<partie>) : rien n'est
// enregistré. Mochi est toujours là ; en démo, les proches fictifs arrivent tout seuls.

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
  const prevenir = async (id: string) => {
    if (envoi.current || id === PANDA) return
    envoi.current = true
    tap()
    try {
      await api.inviteLive(state.family.id, state.me.id, id, 'salle', { id: partie, nom })
      setPrevenus((p) => ({ ...p, [id]: Date.now() }))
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

const nomDe = (members: Member[], id: string) => (id === PANDA ? 'Mochi' : members.find((m) => m.id === id)?.display_name ?? 'Un proche')

/** En une ligne, au-dessus du plateau : « Vous jouez en direct », ou qui on attend, avec « Prévenir ». */
export function SalleEtat({ partie, nom, joueurs, presents }: { partie: string; nom: string; joueurs: string[]; presents: Set<string> }) {
  const { state } = useHome()
  const { prevenir, prevenu } = usePrevenir(partie, nom)
  const absents = joueurs.filter((id) => id !== state.me.id && !presents.has(id))
  const premier = absents[0]
  return (
    <div className="salle-etat" data-complete={!absents.length} aria-live="polite">
      <span className="salle-point" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">
        {!absents.length ? 'Vous jouez en direct' : absents.length === 1 ? `${nomDe(state.members, premier)} n’est pas encore là` : `${absents.length} joueurs pas encore là`}
      </span>
      {absents.length === 1 && premier !== PANDA && (
        <button type="button" className="salle-prevenir presse" disabled={prevenu(premier)} onClick={() => void prevenir(premier)}>
          {prevenu(premier) ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Send size={13} strokeWidth={2.6} aria-hidden="true" />}
          {prevenu(premier) ? 'Prévenu' : 'Prévenir'}
        </button>
      )}
    </div>
  )
}

/** Le haut de la salle : les joueurs, qui est là (point vert), et « Prévenir » pour ceux qui manquent. */
export function SalleBandeau({ partie, nom, joueurs, presents, enCours }: { partie: string; nom: string; joueurs: string[]; presents: Set<string>; enCours: boolean }) {
  const { state } = useHome()
  const me = state.me.id
  const { prevenir, prevenu } = usePrevenir(partie, nom)
  const autres = joueurs.filter((id) => id !== me)
  const absents = autres.filter((id) => !presents.has(id))
  const titre = !enCours ? 'La salle' : absents.length === 0 ? 'Vous jouez en direct' : absents.length === 1 ? `On attend ${nomDe(state.members, absents[0])}…` : `On attend ${absents.length} joueurs…`
  return (
    <section className="salle" aria-label="La salle de jeu" data-complete={absents.length === 0}>
      <p className="salle-titre" aria-live="polite">
        <Radio size={14} strokeWidth={2.6} aria-hidden="true" />{titre}
      </p>
      <ul className="salle-joueurs">
        {joueurs.map((id) => {
          const m: Member | undefined = state.members.find((x) => x.id === id)
          const la = presents.has(id)
          return (
            <li key={id} className="salle-joueur" data-la={la}>
              <span className="salle-avatar">
                {id === PANDA ? <img src="./art/stickers/panda-heureux.webp" alt="" /> : m ? <Avatar m={m} size={34} /> : null}
                <i aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <b>{id === me ? 'Toi' : nomDe(state.members, id)}</b>
                <small>{la ? 'dans la salle' : 'pas encore là'}</small>
              </span>
              {!la && enCours && id !== me && id !== PANDA && (
                <button type="button" className="salle-prevenir presse" disabled={prevenu(id)} onClick={() => void prevenir(id)}
                  aria-label={prevenu(id) ? `${nomDe(state.members, id)} est prévenu` : `Prévenir ${nomDe(state.members, id)}`}>
                  {prevenu(id) ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : <Send size={13} strokeWidth={2.6} aria-hidden="true" />}
                  {prevenu(id) ? 'Prévenu' : 'Prévenir'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
