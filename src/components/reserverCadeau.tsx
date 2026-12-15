// Réserver un cadeau (Elisa, 15 déc. : « trouver comment la famille va réserver chacun des cadeaux »).
// Sur la liste d'un proche : « Réserver » ; ensuite, toute la famille voit qui s'en occupe, sauf la personne à qui on
// l'offre (la base ne lui donne jamais ses réservations). Sur sa propre liste, on ne voit rien de tout ça : une feuille
// le montre, avec un de ses cadeaux, et de quoi inviter ses proches quand on est encore seul.
import { ChevronRight, Eye, Gift, HandHeart, LockKeyhole, UserRoundPlus } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { codeValable, voitLeCode } from '../lib/invitation'
import { tap } from '../lib/haptic'
import { shareInvite } from '../lib/share'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { Avatar, Btn, Sheet } from './ui'

/** Où en est ce cadeau, pour ceux qui l'offrent : libre (« Réserver »), à moi (et « Annuler »), ou à un autre. */
export function Reservation({ par, moi, busy, basculer }: { /** qui l'a réservé ; null : personne ; undefined : quelqu'un qui n'est plus dans la maison */ par: Member | null | undefined; moi: string; busy: boolean; basculer: (bouton: Element) => void }) {
  if (par === null) return (
    <button type="button" disabled={busy} onClick={(e) => basculer(e.currentTarget)} className="presse cible flex min-h-9 items-center gap-1.5 rounded-full bg-teinte px-4 text-note font-bold text-white">
      <HandHeart size={16} strokeWidth={2.3} aria-hidden="true" /> Réserver
    </button>
  )
  const aMoi = par?.id === moi
  return (
    <div className="anim-fondu flex min-h-9 min-w-0 items-center gap-2 text-note">
      {par && <Avatar m={par} size={24} />}
      <span className={`min-w-0 truncate font-bold ${aMoi ? 'text-vert-fonce' : 'text-brume'}`}>{aMoi ? 'Tu t’en occupes' : par ? `${par.display_name} s’en occupe` : 'Déjà réservé'}</span>
      {aMoi && <button type="button" disabled={busy} onClick={(e) => basculer(e.currentTarget)} aria-label="Annuler ma réservation" className="presse cible min-h-9 shrink-0 px-1.5 font-semibold text-teinte-fonce">Annuler</button>}
    </div>
  )
}

/** Sous ma liste : le secret, et comment ça marche ; seul dans la maison, il n'y a personne pour réserver : on invite. */
export function SecretReservations({ seul, ouvrir }: { seul: boolean; ouvrir: () => void }) {
  if (seul) return (
    <button type="button" onClick={() => (tap(), ouvrir())} className="groupe presse mt-3 flex w-full items-center gap-3 p-3.5 text-left shadow-carte">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true"><UserRoundPlus size={20} strokeWidth={2.2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sous font-bold">Invite tes proches</span>
        <span className="block text-note text-brume">Ils réserveront tes cadeaux en secret.</span>
      </span>
      <ChevronRight size={18} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />
    </button>
  )
  return (
    <p className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 text-center text-note text-brume">
      <LockKeyhole size={15} className="shrink-0" aria-hidden="true" /> Tu ne vois pas qui réserve.
      <button type="button" onClick={() => (tap(), ouvrir())} className="presse cible min-h-9 font-bold text-teinte-fonce">Comment ça marche ?</button>
    </p>
  )
}

/** « Comment ça marche ? » : ce que voient mes proches sur un de mes cadeaux, puis les trois temps. */
export function CommentReserver({ vignette, titre, seul, proche, onClose }: { vignette: ReactNode; titre: string; seul: boolean; /** un proche de la maison, pour l'exemple */ proche?: Member; onClose: () => void }) {
  const { state, api, reload, toast } = useHome()
  const [reserve, setReserve] = useState(false)
  // l'exemple passe tout seul de « Réserver » à « Mamie s'en occupe » (sans mouvement : réservé, tout de suite)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return void setReserve(true)
    const t = window.setInterval(() => setReserve((r) => !r), 2200)
    return () => window.clearInterval(t)
  }, [])
  const inviter = async () => {
    tap()
    const f = await codeValable(api, state.family, voitLeCode(state.me), true)
    if (!f) return toast('Pas de connexion : réessaie dans un instant.', 'err')
    if (f.invite_code !== state.family.invite_code) void reload().catch(() => undefined)
    if ((await shareInvite(state.family.name, f.invite_code, state.me.display_name)) === 'copie') toast('Invitation copiée')
  }
  const etapes = [
    { icone: <Eye size={19} strokeWidth={2.3} />, titre: 'Tes proches ouvrent ta liste', texte: 'Dans Wishlist, en touchant ton portrait.' },
    { icone: <Gift size={19} strokeWidth={2.3} />, titre: 'Chacun réserve un cadeau', texte: 'Les autres voient qui s’en occupe : pas de doublon.' },
    { icone: <LockKeyhole size={19} strokeWidth={2.3} />, titre: 'Toi, tu ne vois rien', texte: 'La surprise est gardée jusqu’au bout.' },
  ]
  return (
    <Sheet title="Comment ça marche ?" onClose={onClose} footer={seul && voitLeCode(state.me) ? <Btn onClick={() => void inviter()}><UserRoundPlus size={18} strokeWidth={2.4} aria-hidden="true" /> Inviter mes proches</Btn> : undefined}>
      <p className="px-1 pb-2 pt-1 text-note font-bold text-brume">Ce que voient tes proches</p>
      <div className="groupe p-4 shadow-carte" role="img" aria-label={`Sur « ${titre} », tes proches ont un bouton Réserver. Ensuite, ils voient qui s’en occupe.`}>
        <div className="flex items-center gap-3" aria-hidden="true">
          {vignette}
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 wrap-break-word text-sous font-semibold leading-snug">{titre}</p>
            <div className="mt-2 flex h-9 items-center text-note font-bold">
              {reserve ? (
                <span key="oui" className="anim-entre flex min-w-0 items-center gap-2 text-brume">
                  {proche ? <Avatar m={proche} size={24} /> : <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce"><HandHeart size={14} strokeWidth={2.4} /></span>}
                  <span className="truncate">{proche?.display_name ?? 'Mamie'} s’en occupe</span>
                </span>
              ) : (
                <span key="non" className="anim-entre flex h-9 items-center gap-1.5 rounded-full bg-teinte px-4 text-white"><HandHeart size={16} strokeWidth={2.3} /> Réserver</span>
              )}
            </div>
          </div>
        </div>
      </div>
      <ol className="mt-5 space-y-4 px-1 pb-3">
        {etapes.map((e) => (
          <li key={e.titre} className="flex items-center gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-teinte-doux text-teinte-fonce" aria-hidden="true">{e.icone}</span>
            <span className="min-w-0">
              <span className="block text-sous font-bold">{e.titre}</span>
              <span className="block text-note text-brume">{e.texte}</span>
            </span>
          </li>
        ))}
      </ol>
    </Sheet>
  )
}
