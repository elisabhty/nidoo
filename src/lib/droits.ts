import { familial } from './accesAgenda'
// Qui peut faire quoi (Elisa, 29 nov.) : tout le monde lit ; ce qu'on a écrit ou publié, on est seul à le modifier ;
// le supprimer, c'est soi, ou la personne qui a créé la maison (elle veille sur toute la famille).
import type { Family, Member, FamEvent, Folder } from './types'

/** La personne qui a créé la maison. */
export const aCreeLaMaison = (family: Pick<Family, 'created_by'>, me: Pick<Member, 'user_id'>) => !!me.user_id && family.created_by === me.user_id

/** Supprimer une publication, un commentaire, un souvenir d'album : son auteur, ou la personne qui a créé la maison. */
export const peutSupprimer = (auteurId: string | null | undefined, me: Pick<Member, 'id' | 'user_id'>, family: Pick<Family, 'created_by'>) =>
  (!!auteurId && auteurId === me.id) || aCreeLaMaison(family, me)

/** Modifier une note : seulement la personne qui l'a écrite. */
export const peutModifier = (auteurId: string | null | undefined, me: Pick<Member, 'id'>) => !!auteurId && auteurId === me.id

/** Les droits de la fiche événement, partagés avec le raccourci d'édition. */
export const peutModifierEvenement = (event: FamEvent, members: readonly Member[], me: Pick<Member, 'id'>) =>
  event.created_by === me.id || (familial(event) && (!members.some(m => m.id === event.created_by) ||
  (event.kind === 'anniversaire' && event.members?.length === 1 && event.members[0] === me.id)))

/** Les mêmes droits que dans la fiche d'un album. */
export const peutGererAlbum = (folder: Folder, folders: readonly Folder[], me: Pick<Member, 'id'>) => {
  const root = folders.find(f => f.id === folder.root_id) ?? folder
  return !root.owner_id || root.owner_id === me.id || folder.owner_id === me.id
}
