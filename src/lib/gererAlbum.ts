import { useEffect, useState } from 'react'
import { avecAnnonce } from './annoncesAlbum'
import { apresFeuille, seVoit } from './mouvement'
import { retirerConfirme } from './retirer'
import type { Store } from './store'
import type { Backend, FamilyState, Folder } from './types'

// Changer un album (sa couverture, son nom, sa description, son événement, qui le voit), le supprimer : le résultat se
// voit tout de suite, une fois la feuille redescendue, et la ligne sous son nom dit ce qui se passe (annoncesAlbum.ts).

type Run = Store['run']
const album = (id: string, x: Partial<Folder>) => (s: FamilyState): FamilyState => ({ ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, ...x } : f)) })

/** Une nouvelle couverture (déjà cadrée), ou plus de couverture (null). */
export async function changerCouverture(run: Run, folder: Folder, blob: Blob | null) {
  const url = blob ? URL.createObjectURL(blob) : null
  await apresFeuille()
  const ok = await avecAnnonce(folder.id, blob ? { cours: 'Nouvelle couverture…', fait: 'Couverture changée', aussitot: true } : { cours: 'On retire la couverture…', fait: 'Couverture retirée' }, () =>
    run((api) => api.setFolderCover(folder, blob && { blob }), undefined, album(folder.id, { cover_url: url, cover_path: blob ? 'envoi' : null })))
  // (l'image locale reste affichée jusqu'à ce que celle du serveur soit prête)
  if (url) window.setTimeout(() => URL.revokeObjectURL(url), 20_000)
  return ok
}

/** Son nom et sa petite description. */
export async function modifierAlbum(run: Run, folder: Folder, x: { name: string; description?: string | null }) {
  const nom = x.name !== folder.name
  const mots = x.description !== undefined && (x.description || null) !== (folder.description ?? null)
  if (!nom && !mots) return true
  await apresFeuille()
  return avecAnnonce(folder.id, { cours: 'On enregistre…', fait: nom && mots ? 'Nom et description changés' : nom ? 'Album renommé' : x.description ? 'Description enregistrée' : 'Description retirée' }, () =>
    run(async (api) => {
      if (nom) await api.renameFolder(folder.id, x.name)
      if (mots) await api.decrireAlbum(folder.id, x.description || null)
    }, undefined, album(folder.id, { name: x.name, ...(mots ? { description: x.description || null } : {}) })))
}

/** L'événement de l'agenda dont c'est l'album (null : plus aucun). */
export async function lierAlbum(run: Run, folder: Folder, event_id: string | null) {
  await apresFeuille()
  return avecAnnonce(folder.id, event_id ? { cours: 'On le relie à l’événement…', fait: 'Relié à l’événement' } : { cours: 'On retire le lien…', fait: 'Lien retiré' }, () =>
    run((api) => api.lierAlbum(folder.id, event_id), undefined, album(folder.id, { event_id })))
}

/** Qui le voit. */
export async function changerAcces(run: Run, folder: Folder, moi: string, a: { reserve: boolean; memberIds: string[] }) {
  const resp = folder.owner_id ?? moi
  await apresFeuille()
  return avecAnnonce(folder.id, { cours: 'On change qui le voit…', fait: !a.reserve ? 'Toute la maison le voit' : a.memberIds.some((id) => id !== moi) ? 'Seules ces personnes le voient' : 'Il n’est plus que pour toi' }, () =>
    run((api) => api.reglerAccesAlbum(folder.id, a), undefined, (s) => ({
      ...album(folder.id, { reserve: a.reserve, owner_id: a.reserve ? resp : folder.owner_id })(s),
      folderMembers: [...s.folderMembers.filter((x) => x.folder_id !== folder.id), ...[...new Set([resp, ...a.memberIds])].map((m) => ({ folder_id: folder.id, member_id: m }))],
    })))
}

/** Le supprimer (ou le quitter) : on revient à la page d'avant, et sa carte se replie sous les yeux. Pas de carte à
 *  l'écran (ouvert depuis le fil) : un mot le dit. */
export async function retirerAlbum(run: Run, folder: Folder, revenir: () => void, quitter: string | null, dire: (texte: string) => void) {
  const cle = `album:${folder.id}`
  revenir()
  // la page d'avant revient en glissant
  await new Promise((ok) => window.setTimeout(ok, 430))
  const vue = seVoit(cle)
  const ok = await retirerConfirme(cle, () => run((api) => (quitter ? api.leaveFolder(folder.root_id, quitter) : api.deleteFolder(folder)), undefined, (s) => ({
    ...s,
    folders: s.folders.filter((f) => f.id !== folder.id),
    folderItems: s.folderItems.filter((i) => i.folder_id !== folder.id),
    folderMembers: s.folderMembers.filter((x) => x.folder_id !== folder.id),
  })))
  if (ok && !vue) dire(quitter ? `Tu as quitté « ${folder.name} »` : `« ${folder.name} » est supprimé`)
}

let decrits: boolean | null = null
/** La base sait-elle garder une description (20261225120000_albums_description.sql) ? Sinon l'appli n'en parle pas. */
export function useAlbumsDecrits(api: Backend, folders: readonly Folder[]): boolean {
  const vu = folders.some((f) => 'description' in f)
  const [ok, setOk] = useState(decrits ?? vu)
  useEffect(() => {
    // (des albums lus sans la colonne : la réponse est connue, rien à demander)
    if (ok || vu || folders.length) return
    let vivant = true
    api.albumsDecrits().then((v) => { if (v) decrits = true; if (vivant) setOk(v) }, () => undefined)
    return () => { vivant = false }
  }, [api, ok, vu, folders.length])
  return ok || vu
}
