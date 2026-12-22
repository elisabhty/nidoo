import { ChevronDown, House, Lock, Users } from 'lucide-react'
import { useState } from 'react'
import { accesAlbum, accesEnvoye, quiVoitAlbum } from '../lib/accesAlbums'
import type { Acces } from '../lib/accesTaches'
import { success, tap } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Folder } from '../lib/types'
import { ChoixAcces } from './choixAcces'
import { Btn, Sheet } from './ui'

/** Sous la couverture d'un album : qui le voit. La personne qui le gère le change d'ici ; les autres ne la voient que sur
 *  un album réservé (toute la maison voit les autres, rien à dire). */
export function PastilleAcces({ folder, gere, changer, compact = false }: { folder: Folder; gere: boolean; changer: () => void; /** à côté de l'événement : « Toute la maison » se dit par sa seule maison */ compact?: boolean }) {
  const { state } = useHome()
  const { me, members, folderMembers } = state
  if (!gere && !folder.reserve) return null
  const { visibilite } = accesAlbum(folder, folderMembers, members)
  const Icone = visibilite === 'famille' ? House : visibilite === 'prive' ? Lock : Users
  const texte = quiVoitAlbum(folder, folderMembers, members, me.id)
  const dedans = <><Icone size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /> <span className="min-w-0 truncate">{texte}</span></>
  const classe = `flex min-h-9 max-w-full items-center gap-1.5 rounded-full px-3 text-note font-semibold ${folder.reserve ? 'bg-teinte text-white' : 'bg-carte text-encre shadow-carte'}`
  if (!gere) return <span className={classe}>{dedans}</span>
  // l'album de toute la maison, sur la même ligne que son événement (Elisa, 19 déc. : plus de pastilles empilées) : la
  // maison et sa flèche ; un album réservé garde ses mots, c'est ce qu'il faut voir
  if (compact && visibilite === 'famille') return (
    <button type="button" onClick={() => (tap(), changer())} aria-label={`Qui voit l’album : ${texte}. Changer`} className="presse cible flex min-h-9 shrink-0 items-center gap-0.5 rounded-full bg-carte pl-2.5 pr-2 text-encre shadow-carte">
      <House size={15} strokeWidth={2.4} className="shrink-0" aria-hidden="true" /><ChevronDown size={14} strokeWidth={2.6} className="shrink-0 opacity-70" aria-hidden="true" />
    </button>
  )
  return (
    <button type="button" onClick={() => (tap(), changer())} aria-label={`Qui voit l’album : ${texte}. Changer`} className={`presse cible ${classe}`}>
      {dedans} <ChevronDown size={14} strokeWidth={2.6} className="-mr-0.5 shrink-0 opacity-70" aria-hidden="true" />
    </button>
  )
}

/** La même chose en petit, sur la carte d'un album et dans le fil : seulement s'il est réservé. */
export function MarqueReserve({ folder, className = '' }: { folder: Folder; className?: string }) {
  const { state } = useHome()
  if (!folder.reserve) return null
  const prive = accesAlbum(folder, state.folderMembers, state.members).visibilite === 'prive'
  return (
    <span className={`inline-flex max-w-full items-center gap-1 ${className}`}>
      {prive ? <Lock size={12} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /> : <Users size={12} strokeWidth={2.6} className="shrink-0" aria-hidden="true" />}
      <span className="min-w-0 truncate">{quiVoitAlbum(folder, state.folderMembers, state.members, state.me.id)}</span>
    </span>
  )
}

/** « Qui voit l'album ? » : toute la maison, rien que moi, ou certaines personnes. Ce que ça change est dit avant. */
export function QuiVoitAlbum({ folder, onClose }: { folder: Folder; onClose: () => void }) {
  const { state, run } = useHome()
  const { me, members, folderMembers, folderItems } = state
  const avant = accesAlbum(folder, folderMembers, members)
  const [acces, setAcces] = useState<Acces>(avant)
  const [envoi, setEnvoi] = useState(false)
  const suivant = accesEnvoye(acces, members)
  const tri = (l: string[]) => [...l].sort().join()
  const change = suivant.reserve !== !!folder.reserve || (suivant.reserve && tri(suivant.memberIds) !== tri(avant.visible_par))
  // ceux qui ont mis quelque chose dans l'album et ne le verraient plus
  const gardes = new Set([me.id, folder.owner_id, ...suivant.memberIds])
  const perdent = suivant.reserve ? members.filter((m) => !gardes.has(m.id) && folderItems.some((i) => i.folder_id === folder.id && i.author_id === m.id)).map((m) => m.display_name) : []
  const plein = folderItems.some((i) => i.folder_id === folder.id)

  const enregistrer = async () => {
    if (envoi) return
    if (!change) return onClose()
    setEnvoi(true)
    const resp = folder.owner_id ?? me.id
    const ok = await run((a) => a.reglerAccesAlbum(folder.id, suivant), undefined, (s) => ({
      ...s,
      folders: s.folders.map((f) => (f.id === folder.id ? { ...f, reserve: suivant.reserve, owner_id: suivant.reserve ? resp : f.owner_id } : f)),
      folderMembers: [...s.folderMembers.filter((x) => x.folder_id !== folder.id), ...[...new Set([resp, ...suivant.memberIds])].map((m) => ({ folder_id: folder.id, member_id: m }))],
    }))
    setEnvoi(false)
    if (!ok) return
    success()
    onClose()
  }
  return (
    <Sheet title="Qui peut voir cet album ?" onClose={onClose} footer={<Btn onClick={enregistrer} disabled={envoi}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</Btn>}>
      <ChoixAcces album grand surFond acces={acces} onChange={setAcces} members={members} moi={me.id} pour={null} disabled={envoi} />
      <p className="mt-3 px-1 text-note text-brume">{ditAcces(acces)}</p>
      {perdent.length > 0 && <p className="mt-2 px-1 text-note font-semibold text-peche-fonce">{perdent.length === 1 ? `${perdent[0]} y a mis des souvenirs et ne les verra plus.` : `${perdent.slice(0, -1).join(', ')} et ${perdent[perdent.length - 1]} y ont mis des souvenirs et ne les verront plus.`}</p>}
      {change && !suivant.reserve && plein && <p className="mt-2 px-1 text-note font-semibold text-peche-fonce">Toute la maison verra aussi ce qu’il contient déjà.</p>}
    </Sheet>
  )
}

/** Ce que le choix veut dire, sous les trois boutons. */
export const ditAcces = (a: Acces) =>
  a.visibilite === 'famille' ? 'Toute la maison le voit et peut y ajouter des souvenirs.'
    : a.visibilite === 'prive' || !a.visible_par.length ? 'Le nom et le contenu de cet album restent privés.'
    : 'Ces personnes le voient et peuvent y ajouter des souvenirs. Les autres ne le voient pas, ni son nom ni ses photos.'
