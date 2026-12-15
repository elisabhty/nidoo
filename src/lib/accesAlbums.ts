import { useEffect, useState } from 'react'
import type { Acces } from './accesTaches'
import type { Backend, Folder, FolderItem, FolderMember, Member } from './types'
import { whoText } from './folders'

// Qui voit un album (Elisa, 15 déc. : « fais en sorte qu'il y ait des albums qui soient privés ou vus que par certains ») :
// toute la maison (par défaut, comme depuis le 28 nov.), rien que son créateur, ou les personnes qu'il choisit. Les mêmes
// trois choix que pour une tâche. Les règles sont dans la base (folders.reserve et folder_members,
// 20261215230000_albums_prives.sql) : un album réservé n'arrive pas du tout sur le téléphone des autres, ni ses photos,
// ni son nom. Tant que la base ne connaît pas la colonne, l'appli n'en parle pas.

/** Réservé à certains (ou à soi) : pas à toute la maison. */
export const albumReserve = (f: Pick<Folder, 'reserve'> | undefined) => !!f?.reserve

/** L'accès d'un album, dans les mots de « Qui le voit ? ». Réservé sans personne d'autre : rien que son créateur. */
export function accesAlbum(f: Pick<Folder, 'id' | 'owner_id' | 'reserve'>, fm: readonly FolderMember[], members: readonly Pick<Member, 'id'>[]): Acces {
  if (!f.reserve) return { visibilite: 'famille', visible_par: [] }
  const autres = fm.filter((x) => x.folder_id === f.id && x.member_id !== f.owner_id && members.some((m) => m.id === x.member_id)).map((x) => x.member_id)
  return { visibilite: autres.length ? 'selection' : 'prive', visible_par: autres }
}

/** Ce qu'on envoie à la base : « certaines personnes » sans personne de choisi reste privé. */
export const accesEnvoye = (a: Acces, tous: readonly Pick<Member, 'id'>[]) => ({
  reserve: a.visibilite !== 'famille',
  memberIds: a.visibilite === 'famille' ? tous.map((m) => m.id) : a.visibilite === 'selection' ? a.visible_par.filter((id) => tous.some((m) => m.id === id)) : [],
})

/** « Toute la maison », « Rien que toi », « Toi et Léa », « Toi, Léa et 2 autres ». */
export function quiVoitAlbum(f: Pick<Folder, 'id' | 'owner_id' | 'reserve'>, fm: readonly FolderMember[], members: Member[], moi: string): string {
  if (!f.reserve) return 'Toute la maison'
  const ids = [...new Set([f.owner_id, ...fm.filter((x) => x.folder_id === f.id).map((x) => x.member_id)])].filter((x): x is string => !!x && members.some((m) => m.id === x))
  return ids.some((x) => x !== moi) ? whoText(ids, moi, members) : 'Rien que toi'
}

/** Ce qu'on peut proposer à d'autres (les photos d'un jeu, choisies d'office au memory) : jamais un album réservé. */
export const souvenirsDeTous = <I extends Pick<FolderItem, 'folder_id'>>(items: readonly I[], folders: readonly Pick<Folder, 'id' | 'reserve'>[]): I[] => {
  const reserves = new Set(folders.filter(albumReserve).map((f) => f.id))
  return items.filter((i) => !reserves.has(i.folder_id))
}

/** Quitter un album : seulement un album réservé où l'on a été invité (les autres, toute la maison les voit). */
export const peutQuitterAlbum = (f: Pick<Folder, 'owner_id' | 'reserve'>, moi: string) => albumReserve(f) && !!f.owner_id && f.owner_id !== moi

let connu: boolean | null = null
/** La base sait-elle réserver un album ? */
export function useAlbumsPrives(api: Backend, folders: readonly Folder[]): boolean {
  const vu = folders.some((f) => 'reserve' in f)
  const [ok, setOk] = useState(connu ?? vu)
  useEffect(() => {
    if (ok || vu) {
      connu = true
      return
    }
    let vivant = true
    api.albumsPrives().then((v) => {
      if (v) connu = true
      if (vivant) setOk(v)
    }, () => undefined)
    return () => { vivant = false }
  }, [api, ok, vu])
  return ok || vu
}
