// Réserver un cadeau (Elisa, 15 déc. : « trouver comment la famille va réserver chacun des cadeaux »).
// Sur la liste d'un proche : « Réserver » ; ensuite, toute la famille voit qui s'en occupe, sauf la personne à qui on
// l'offre (la base ne lui donne jamais ses réservations). Sur sa propre liste, on ne voit rien de tout ça : une feuille
// le montre, avec un de ses cadeaux, et de quoi inviter ses proches quand on est encore seul.
import { ChevronRight, Eye, Gift, HandHeart, LockKeyhole, UserRoundPlus, UsersRound } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { nomsEnsemble, partDeChacun, type GesteReservation, type ReservationEnvie } from '../lib/envies'
import { codeValable, voitLeCode } from '../lib/invitation'
import { tap } from '../lib/haptic'
import { shareInvite } from '../lib/share'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { MemberStack } from './folder'
import { Avatar, Btn, Sheet } from './ui'

/** Où en est ce cadeau, pour ceux qui l'offrent : libre (« Réserver », ou « À plusieurs »), pris par quelqu'un, ou offert
 *  à plusieurs (Elisa, 15 déc.) : qui en est, la part de chacun, et « Participer ». `ensemble` : il y a d'autres proches
 *  pour s'y joindre. */
export function Reservation({ reservations, prix, moi, ensemble, busy, agir }: { reservations: ReservationEnvie[]; prix: string; moi: string; ensemble: boolean; busy: boolean; agir: (g: GesteReservation, bouton: Element) => void }) {
  const { state } = useHome()
  const plein = 'presse cible flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-teinte px-4 text-note font-bold text-white'
  const leger = 'presse cible flex min-h-9 shrink-0 items-center gap-1.5 px-1.5 text-note font-semibold text-teinte-fonce'
  // libre : « Réserver » sur toute la largeur (le geste de cette carte), « À plusieurs » à côté, plus discret
  if (!reservations.length) return (
    <div className="flex w-full gap-2">
      <button type="button" disabled={busy} onClick={(e) => agir('seul', e.currentTarget)} className="presse cible flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-teinte px-4 text-sous font-bold text-white">
        <HandHeart size={17} strokeWidth={2.3} aria-hidden="true" /> Réserver
      </button>
      {ensemble && <button type="button" disabled={busy} onClick={(e) => agir('plusieurs', e.currentTarget)} aria-label="L’offrir à plusieurs" className="presse cible flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-teinte-doux px-4 text-note font-bold text-teinte-fonce">
        <UsersRound size={16} strokeWidth={2.3} aria-hidden="true" /> À plusieurs
      </button>}
    </div>
  )
  const membre = (id: string) => state.members.find((m) => m.id === id)
  const jeSuis = reservations.some((x) => x.member_id === moi)
  if (!reservations.some((x) => x.a_plusieurs)) {
    const par = membre(reservations[0].member_id)
    // réservé : un bandeau à la place du bouton, de la même hauteur (rien ne saute) ; vert quand c'est moi
    return (
      <div className={`anim-fondu flex min-h-11 w-full items-center gap-2.5 rounded-2xl py-1.5 pl-2 pr-1 text-note ${jeSuis ? 'bg-vert-doux' : 'bg-doux'}`}>
        {par ? <Avatar m={par} size={28} /> : <span className="grid size-7 shrink-0 place-items-center rounded-full bg-carte text-brume" aria-hidden="true"><HandHeart size={15} strokeWidth={2.3} /></span>}
        <span className="min-w-0 flex-1 leading-snug">
          <span className={`block truncate font-bold ${jeSuis ? 'text-vert-fonce' : 'text-encre'}`}>{jeSuis ? 'Tu t’en occupes' : par ? `${par.display_name} s’en occupe` : 'Déjà réservé'}</span>
          {jeSuis && ensemble && <button type="button" disabled={busy} onClick={(e) => agir('plusieurs', e.currentTarget)} aria-label="Proposer de l’offrir à plusieurs" className="presse flex items-center gap-1 whitespace-nowrap font-semibold text-teinte-fonce"><UsersRound size={13} strokeWidth={2.4} aria-hidden="true" /> À plusieurs ?</button>}
        </span>
        {jeSuis && <button type="button" disabled={busy} onClick={(e) => agir('retirer', e.currentTarget)} aria-label="Annuler ma réservation" className={`${leger} px-3`}>Annuler</button>}
      </div>
    )
  }
  // à plusieurs : moi d'abord, puis les autres
  const ids = [...reservations].sort((a, b) => Number(b.member_id === moi) - Number(a.member_id === moi)).map((x) => x.member_id)
  const noms = ids.map((id) => (id === moi ? 'Toi' : membre(id)?.display_name ?? 'Un proche'))
  const part = partDeChacun(prix, ids.length)
  const detail = ids.length === 1 ? (jeSuis ? 'Tes proches peuvent s’y joindre' : 'Cherche du monde pour l’offrir') : `À ${ids.length}${part ? ` · ≈\u00A0${part}\u00A0€ chacun` : ''}`
  return (
    <div className="anim-fondu flex min-h-11 w-full items-center gap-2.5 rounded-2xl bg-doux py-1.5 pl-2 pr-1.5">
      <span className="shrink-0" aria-hidden="true"><MemberStack ids={ids} size={28} max={3} /></span>
      <span className="min-w-0 flex-1 text-note leading-snug" aria-live="polite">
        <span className={`line-clamp-2 wrap-anywhere font-bold ${jeSuis ? 'text-vert-fonce' : 'text-encre'}`}>{nomsEnsemble(noms)}</span>
        <span className="block tabular-nums text-brume">{detail}</span>
      </span>
      {jeSuis
        ? <button type="button" disabled={busy} onClick={(e) => agir('retirer', e.currentTarget)} aria-label="Ne plus participer à ce cadeau" className={leger}>{ids.length === 1 ? 'Annuler' : 'Me retirer'}</button>
        : <button type="button" disabled={busy} onClick={(e) => agir('plusieurs', e.currentTarget)} className={plein}>Participer</button>}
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
        <span className="block text-note text-brume">Tes proches pourront réserver tes cadeaux sans gâcher la surprise.</span>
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
    const f = await codeValable(api, state.family, voitLeCode(state.me, state.family), true)
    if (!f) return toast('Pas de connexion : réessaie dans un instant.', 'err')
    if (f.invite_code !== state.family.invite_code) void reload().catch(() => undefined)
    if ((await shareInvite(state.family.name, f.invite_code, state.me.display_name)) === 'copie') toast('Invitation copiée')
  }
  const etapes = [
    { icone: <Eye size={19} strokeWidth={2.3} />, titre: 'Tes proches ouvrent ta liste', texte: 'Il leur suffit de toucher ton portrait dans la Wishlist.' },
    { icone: <Gift size={19} strokeWidth={2.3} />, titre: 'Chacun réserve un cadeau', texte: 'Tes proches peuvent offrir un cadeau à plusieurs et voir qui s’en occupe.' },
    { icone: <LockKeyhole size={19} strokeWidth={2.3} />, titre: 'La surprise reste entière 🤫', texte: 'Tu ne vois pas qui a réservé tes cadeaux.' },
  ]
  return (
    <Sheet title="Comment ça marche ?" onClose={onClose} footer={seul && voitLeCode(state.me, state.family) ? <Btn onClick={() => void inviter()}><UserRoundPlus size={18} strokeWidth={2.4} aria-hidden="true" /> Inviter mes proches</Btn> : undefined}>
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
