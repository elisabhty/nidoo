import { useEffect, useSyncExternalStore } from 'react'
import { annoncer, taire } from './annoncesAlbum'
import type { Backend, Folder, FolderItem } from './types'

// Les photos et les vidéos qu'on ajoute à un album : elles y sont tout de suite, pâles avec leur petit rond d'envoi, et
// partent une par une pendant qu'on continue. Une qui ne part pas reste à sa place, à retoucher pour réessayer (Elisa,
// 25 déc. : « ajouter photo… un moment de vide d'attente »). Avant, la feuille restait ouverte sur « Enregistrement… 1 ».

export type EtatEnvoi = 'attend' | 'envoi' | 'fait' | 'rate'
type Souvenir = { kind: 'photo' | 'video' | 'audio'; /** ce qu'on montre en attendant */ apercu: string; /** l'adresse à rendre une fois remplacée (une photo du téléphone) */ aRendre?: boolean; title?: string; body?: string; sourceMomentId?: string; preparer: () => Promise<Blob> }
type Envoi = { item: FolderItem; etat: EtatEnvoi; folder: Folder; souvenir: Souvenir; serveur?: string }
type Moyens = { api: Pick<Backend, 'addFolderItem'>; reload: () => Promise<void>; erreur: (e: unknown, combien: number) => void }

let envois: Envoi[] = []
let moyens: Moyens | null = null
let enMarche = false
const ecoutes = new Set<() => void>()
const poser = (l: Envoi[]) => { envois = l; ecoutes.forEach((f) => f()) }
const changer = (id: string, x: Partial<Envoi>) => poser(envois.map((e) => (e.item.id === id ? { ...e, ...x } : e)))
const ecouter = (f: () => void) => { ecoutes.add(f); return () => void ecoutes.delete(f) }

// une fois envoyée, la vraie photo prend la place de celle qu'on montrait : même case, même rang (rien ne se recrée)
const places = new Map<string, { cle: string; le: string }>()
/** La case d'un souvenir : la même avant et après son envoi. */
export const caseDe = (id: string) => places.get(id)?.cle ?? id
/** Quand il a été ajouté, pour le ranger : l'heure où on l'a choisi, pas celle où il est arrivé. */
export const rangDe = (i: Pick<FolderItem, 'id' | 'created_at'>) => places.get(i.id)?.le ?? i.created_at

const MOTS = { photo: ['photo', 'photos', 'ajoutée'], video: ['vidéo', 'vidéos', 'ajoutée'], audio: ['vocal', 'vocaux', 'ajouté'] } as const
/** « Ajout de la photo… », « Ajout des photos · 2 sur 5 » */
export const ditEnvoi = (kind: Souvenir['kind'], rang: number, total: number) => (total > 1 ? `Ajout des ${MOTS[kind][1]} · ${rang} sur ${total}` : kind === 'audio' ? 'Ajout du vocal…' : `Ajout de la ${MOTS[kind][0]}…`)
/** « 3 photos ajoutées » */
export const ditAjoute = (kind: Souvenir['kind'], total: number) => `${total} ${MOTS[kind][total > 1 ? 1 : 0]} ${MOTS[kind][2]}${total > 1 ? 's' : ''}`

/** Ajoute à l'album : montré tout de suite, envoyé ensuite. */
export function ajouterALAlbum(folder: Folder, auteur: string, souvenirs: Souvenir[], m: Moyens) {
  moyens = m
  const t = Date.now()
  poser([...envois, ...souvenirs.map((s, k): Envoi => {
    const le = new Date(t + k).toISOString()
    return {
      etat: 'attend', folder, souvenir: s,
      item: {
        id: `envoi-${crypto.randomUUID()}`, folder_id: folder.id, root_id: folder.root_id, family_id: folder.family_id, author_id: auteur, kind: s.kind,
        title: s.title?.trim() || null, body: s.body?.trim() || null, image_path: null, image_url: s.kind === 'photo' ? s.apercu : null, media_path: null, media_url: s.kind === 'photo' ? null : s.apercu,
        source_moment_id: s.sourceMomentId ?? null, created_at: le, updated_at: le,
      },
    }
  })])
  void avancer()
}
/** Ce qui est en route vers un album, avec son état. */
export const envoisVers = (album: string) => envois.filter((e) => e.folder.id === album).map((e) => ({ id: e.item.id, etat: e.etat }))
export function reessayer(id: string) {
  changer(id, { etat: 'attend' })
  void avancer()
}
/** Laisser tomber une photo qui n'est pas partie. */
export function abandonner(id: string) {
  rendre(envois.find((e) => e.item.id === id))
  poser(envois.filter((e) => e.item.id !== id))
}
const rendre = (e?: Envoi) => { if (e?.souvenir.aRendre) globalThis.setTimeout(() => URL.revokeObjectURL(e.souvenir.apercu), 20_000) }

async function avancer() {
  if (enMarche || !moyens) return
  enMarche = true
  const partis = new Map<string, { kind: Souvenir['kind']; faits: number; rates: number }>()
  let erreur: unknown
  try {
    for (;;) {
      const e = envois.find((x) => x.etat === 'attend')
      if (!e) break
      const id = e.item.id
      const p = partis.get(e.folder.id) ?? { kind: e.souvenir.kind, faits: 0, rates: 0 }
      partis.set(e.folder.id, p)
      const reste = envois.filter((x) => x.folder.id === e.folder.id && x.etat === 'attend').length
      annoncer(e.folder.id, ditEnvoi(e.souvenir.kind, p.faits + p.rates + 1, p.faits + p.rates + reste))
      changer(id, { etat: 'envoi' })
      try {
        const { kind, title, body, sourceMomentId } = e.souvenir
        const serveur = await moyens.api.addFolderItem(e.folder, e.item.author_id!, { kind, blob: await e.souvenir.preparer(), title, body, sourceMomentId })
        if (serveur) places.set(serveur, { cle: id, le: e.item.created_at })
        p.faits++
        changer(id, { etat: 'fait', serveur: serveur || undefined })
      } catch (x) {
        p.rates++
        erreur = x
        changer(id, { etat: 'rate' })
      }
    }
    await moyens.reload().catch(() => undefined)
    let rates = 0
    for (const [album, p] of partis) {
      rates += p.rates
      if (p.faits) annoncer(album, ditAjoute(p.kind, p.faits), true)
      else taire(album)
    }
    if (rates) moyens.erreur(erreur, rates)
  } finally {
    enMarche = false
    // (ajoutées pendant le dernier rechargement)
    if (envois.some((x) => x.etat === 'attend')) void avancer()
  }
}

/** Ce qui est en route vers cet album, tant que la vraie photo n'est pas arrivée. */
export function useEnvoisAlbum(album: string, arrives: readonly FolderItem[]): { items: FolderItem[]; etats: Map<string, EtatEnvoi> } {
  const tous = useSyncExternalStore(ecouter, () => envois, () => envois)
  const la = new Set(arrives.map((i) => i.id))
  const ici = tous.filter((e) => e.folder.id === album && !(e.serveur && la.has(e.serveur)))
  // remplacées : on n'en garde plus trace
  const finies = tous.filter((e) => e.serveur && la.has(e.serveur)).map((e) => e.item.id).join()
  useEffect(() => {
    if (!finies) return
    const ids = new Set(finies.split(','))
    envois.filter((e) => ids.has(e.item.id)).forEach(rendre)
    poser(envois.filter((e) => !ids.has(e.item.id)))
  }, [finies])
  return { items: ici.map((e) => e.item), etats: new Map(ici.map((e) => [e.item.id, e.etat])) }
}
