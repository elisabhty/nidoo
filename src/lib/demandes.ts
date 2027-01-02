import { useEffect, useLayoutEffect, useRef } from 'react'
import type { ModeUrgences } from './urgences'

// Une ouverture externe remplace la précédente, même si son onglet n'a pas encore été monté.
const avantWidget = new Set<() => void>()

export function useAvantWidget(fermer: () => void) {
  const actuelle = useRef(fermer)
  useLayoutEffect(() => { actuelle.current = fermer })
  useLayoutEffect(() => {
    const f = () => actuelle.current()
    avantWidget.add(f)
    return () => { avantWidget.delete(f) }
  }, [])
}

export function commencerWidget() {
  photoEnAttente = null
  nuitsEnAttente = null
  lieuEnAttente = null
  inviterEnAttente = false
  urgencesEnAttente = null
  if (!enAttente?.partage && !enAttente?.ajouter) enAttente = null
  for (const fermer of avantWidget) fermer()
}

// Ce qu'un widget demande à l'onglet Organiser (Elisa, 21 novembre : « quand on ouvre, ça nous emmène que rien ») :
// l'agenda, les tâches ou les courses, et parfois la fiche d'un événement. L'onglet n'est peut-être pas encore
// affiché quand la demande arrive : elle attend qu'il la prenne.

export type DemandeOrganiser = {
  planning?: string
  seg: 'agenda' | 'tache' | 'course' | 'repas' | 'budget'; evt?: string; tache?: string; recette?: string
  /** le widget « Prochaines dates » (Elisa, 18 déc.) : rejoindre la visio de l'événement, ou y aller, tout de suite */
  faire?: 'rejoindre' | 'aller' | 'billet'
  /** le widget « À faire » réglé sur « Tout » : les tâches, ou les courses quand il n'y a plus qu'elles (28 déc.) */
  tout?: boolean
  /** ouvrir directement le champ pour écrire (« Ajouter une tâche » de l'accueil, quand il n'y en a encore aucune) */
  saisir?: boolean
  /** Un lien partagé par le système, gardé jusqu'à la fermeture de sa feuille. */
  partage?: { id: string; url: string; fermer: () => void }
  /** les ingrédients d'une recette choisie ailleurs (la carte « Ce soir, on mange quoi ? » de la Maison) : la liste
   *  de courses les ajoute elle-même, avec ses règles (un article déjà là prend sa quantité en plus) */
  ajouter?: { /** absente : les courses de plusieurs plats (le batch, la semaine) */ recette?: string; articles: { nom: string; qte: string }[] }
  /** l'onglet « Repas » ouvert sur ce jour (AAAA-MM-JJ) */
  jour?: string
  /** le widget « Budget » (Elisa, 27 déc.) : ce budget-là (null : la maison), et noter une dépense tout de suite */
  budget?: string | null; noter?: 'photo' | 'saisir'
}

let enAttente: DemandeOrganiser | null = null
const ecoutes = new Set<(d: DemandeOrganiser) => void>()

export function demanderOrganiser(d: DemandeOrganiser) {
  enAttente = d
  for (const f of ecoutes) f(d)
}

/** L'onglet Organiser prend les demandes : celle qui attendait, puis les suivantes. */
export function useDemandeOrganiser(f: (d: DemandeOrganiser) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = (d: DemandeOrganiser) => {
      enAttente = null
      actuelle.current(d)
    }
    if (enAttente) prendre(enAttente)
    ecoutes.add(prendre)
    return () => {
      ecoutes.delete(prendre)
    }
  }, [])
}

/** Le chemin d'un widget (« agenda/<id> », « afaire », « courses ») en demande pour l'onglet Organiser. */
export function demandeDuChemin(chemin: string): DemandeOrganiser | null {
  const [quoi, id, geste] = chemin.split('/')
  // « agenda/<id>/rejoindre », « agenda/<id>/y-aller » : les boutons du widget « Prochaines dates » (et l'île, l'heure
  // venue) ; « agenda/<id>/billet » : le billet en grand, depuis l'île (Elisa, 19 déc.)
  const faire = geste === 'rejoindre' ? 'rejoindre' : geste === 'y-aller' ? 'aller' : geste === 'billet' ? 'billet' : undefined
  if (quoi === 'agenda') return { seg: 'agenda', evt: id || undefined, ...(id && faire ? { faire } : {}) }
  if (quoi === 'afaire') return { seg: 'tache' }
  // « À faire » réglé sur « Tout » (« Voir les 5 autres dans NIDOO ») : c'était l'onglet tel quel, donc l'agenda
  if (quoi === 'organiser') return { seg: 'tache', tout: true }
  if (quoi === 'courses') return { seg: 'course' }
  // le widget « Repas de la semaine » : l'onglet Repas (sur un jour, s'il le dit)
  if (quoi === 'repas') return id ? { seg: 'repas', jour: id } : { seg: 'repas' }
  // le widget « Budget » : « budget/maison », « budget/<id> », « budget/<id>/photo » (le scanner), « budget/<id>/saisir »
  if (quoi === 'budget') return { seg: 'budget', ...(id ? { budget: id === 'maison' ? null : id } : {}), ...(geste === 'photo' || geste === 'saisir' ? { noter: geste } : {}) }
  return null
}

// « Sa wishlist » sur un anniversaire de l'agenda (maquette d'Elisa, 14 déc. : « Idée wishlist ») : l'onglet Wishlist
// s'ouvre sur les cadeaux de ce proche, à la liste dite (son anniversaire).
export type DemandeEnvies = { membre: string; occasion: string }
let enviesEnAttente: DemandeEnvies | null = null
const ecoutesEnvies = new Set<() => void>()

export function demanderEnvies(d: DemandeEnvies) {
  enviesEnAttente = d
  for (const f of ecoutesEnvies) f()
}

/** La demande, sans la prendre : l'appli change d'onglet, la Wishlist la prendra en s'ouvrant. */
export function useDemandeEnviesVue(f: () => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const voir = () => actuelle.current()
    if (enviesEnAttente) voir()
    ecoutesEnvies.add(voir)
    return () => {
      ecoutesEnvies.delete(voir)
    }
  }, [])
}

export function useDemandeEnvies(f: (d: DemandeEnvies) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = () => {
      const d = enviesEnAttente
      if (!d) return
      enviesEnAttente = null
      actuelle.current(d)
    }
    prendre()
    ecoutesEnvies.add(prendre)
    return () => {
      ecoutesEnvies.delete(prendre)
    }
  }, [])
}

/** Où va la demande : « Tout » ouvre les tâches, sauf s'il ne reste que des courses. */
export const segmentDemande = (d: DemandeOrganiser, items: readonly { kind: string; done?: boolean }[]) => {
  const reste = (kind: string) => items.some((x) => x.kind === kind && !x.done)
  return d.tout && !reste('tache') && reste('course') ? 'course' : d.seg
}

// L'album d'un événement, ouvert depuis sa fiche (Elisa, 15 déc. : « faire lien album -> événement ») : l'onglet Fil
// s'ouvre sur lui.
let albumEnAttente: string | null = null
const ecoutesAlbum = new Set<() => void>()

export function demanderAlbum(id: string) {
  albumEnAttente = id
  for (const f of ecoutesAlbum) f()
}

/** La demande, sans la prendre : l'appli change d'onglet, le Fil la prendra en s'ouvrant. */
export function useDemandeAlbumVue(f: () => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const voir = () => actuelle.current()
    if (albumEnAttente) voir()
    ecoutesAlbum.add(voir)
    return () => {
      ecoutesAlbum.delete(voir)
    }
  }, [])
}

export function useDemandeAlbum(f: (id: string) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = () => {
      const id = albumEnAttente
      if (!id) return
      albumEnAttente = null
      actuelle.current(id)
    }
    prendre()
    ecoutesAlbum.add(prendre)
    return () => {
      ecoutesAlbum.delete(prendre)
    }
  }, [])
}

// « Faire venir tes proches » (l'accueil, Elisa, 29 novembre) : l'onglet Famille s'ouvre sur l'invitation.
let inviterEnAttente = false
const ecoutesInviter = new Set<() => void>()

export function demanderInviter() {
  inviterEnAttente = true
  for (const f of ecoutesInviter) f()
}

export function useDemandeInviter(f: () => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = () => {
      inviterEnAttente = false
      actuelle.current()
    }
    if (inviterEnAttente) prendre()
    ecoutesInviter.add(prendre)
    return () => {
      ecoutesInviter.delete(prendre)
    }
  }, [])
}

// « Urgences » (le widget, Elisa, 3 déc.) : sa feuille s'ouvre par-dessus tout, sur ce que le bouton demande (App.tsx).
let urgencesEnAttente: ModeUrgences | null = null
const ecoutesUrgences = new Set<(m: ModeUrgences) => void>()

export function demanderUrgences(m: ModeUrgences) {
  urgencesEnAttente = m
  for (const f of ecoutesUrgences) f(m)
}

export function useDemandeUrgences(f: (m: ModeUrgences) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = (m: ModeUrgences) => {
      urgencesEnAttente = null
      actuelle.current(m)
    }
    if (urgencesEnAttente) prendre(urgencesEnAttente)
    ecoutesUrgences.add(prendre)
    return () => {
      ecoutesUrgences.delete(prendre)
    }
  }, [])
}

// « Notre compagnon » (le widget, Elisa, 15 déc. : « ça n'emmène pas vers l'animal ») : la Maison s'ouvre sur sa page.
export type LieuDemande = 'compagnon'
let lieuEnAttente: LieuDemande | null = null
const ecoutesCompagnon = new Set<(l: LieuDemande) => void>()

export function demanderCompagnon(lieu: LieuDemande = 'compagnon') {
  lieuEnAttente = lieu
  for (const f of ecoutesCompagnon) f(lieu)
}

export function useDemandeCompagnon(f: (lieu: LieuDemande) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = (lieu: LieuDemande) => {
      lieuEnAttente = null
      actuelle.current(lieu)
    }
    if (lieuEnAttente) prendre(lieuEnAttente)
    ecoutesCompagnon.add(prendre)
    return () => {
      ecoutesCompagnon.delete(prendre)
    }
  }, [])
}

// « Les nuits » (le widget, l'île dynamique et l'écran verrouillé, 25 déc.) : la Maison s'ouvre sur les nuits de ce bébé
// (null : le widget n'est pas encore réglé, le premier bébé de la maison).
export type DemandeNuits = { bebe: string | null }
let nuitsEnAttente: DemandeNuits | null = null
const ecoutesNuits = new Set<(d: DemandeNuits) => void>()

export function demanderNuits(d: DemandeNuits) {
  nuitsEnAttente = d
  for (const f of ecoutesNuits) f(d)
}

export function useDemandeNuits(f: (d: DemandeNuits) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = (d: DemandeNuits) => {
      nuitsEnAttente = null
      actuelle.current(d)
    }
    if (nuitsEnAttente) prendre(nuitsEnAttente)
    ecoutesNuits.add(prendre)
    return () => {
      ecoutesNuits.delete(prendre)
    }
  }, [])
}

/** « nuits/<bébé> », ou « nuits » tout court. */
export function nuitsDuChemin(chemin: string): DemandeNuits | null {
  const [quoi, bebe] = chemin.split('/')
  return quoi === 'nuits' ? { bebe: bebe || null } : null
}

// « Photos et dessins » (le widget, Elisa, 25 déc. : « les photos, le défi photo, qu'on veut envoyer à nos proches ») : la Maison
// s'ouvre sur le défi du jour, sur l'appareil photo pour quelqu'un (null : on choisit d'abord à qui), ou sur la photo qu'un
// proche m'a envoyée.
export type DemandePhoto = { k: 'humeur' } | { k: 'defi'; id?: string; /** « Je relève » : l'appareil photo tout de suite */ relever?: boolean } | { k: 'envoyer'; pour: string | null; format?: 'mot' | 'attention' } | { k: 'voir'; id: string }
/** Le widget peut encore afficher le portrait d’un proche qui vient de partir.
 * Dans ce cas, demander à qui envoyer, sans jamais basculer vers toute la maison. */
export function cibleAttentionWidget(d: Extract<DemandePhoto, { k: 'envoyer' }>, proches: readonly { id: string; user_id: string | null }[]) {
  const joignables = proches.filter((m) => m.user_id)
  if (!joignables.length) return null
  return {
    to: joignables.find((m) => m.id === d.pour)?.id ?? null,
    tous: d.pour === 'tous',
    photo: !d.format,
    mot: d.format === 'mot',
  }
}
let photoEnAttente: DemandePhoto | null = null
const ecoutesPhoto = new Set<(d: DemandePhoto) => void>()

export function demanderPhoto(d: DemandePhoto) {
  photoEnAttente = d
  for (const f of ecoutesPhoto) f(d)
}

export function useDemandePhoto(f: (d: DemandePhoto) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = (d: DemandePhoto) => {
      photoEnAttente = null
      actuelle.current(d)
    }
    if (photoEnAttente) prendre(photoEnAttente)
    ecoutesPhoto.add(prendre)
    return () => {
      ecoutesPhoto.delete(prendre)
    }
  }, [])
}

/** « defi », « photo », « photo/<proche> », « photo/tous » (toute la maison), « attentions/<dessin> » : ce que le widget demande à la Maison. */
export function photoDuChemin(chemin: string): DemandePhoto | null {
  const [quoi, id] = chemin.split('/')
  if (chemin === 'humeur') return { k: 'humeur' }
  if (quoi === 'defi') return { k: 'defi', relever: true }
  if (quoi === 'mot' || quoi === 'attention') return { k: 'envoyer', pour: id || null, format: quoi }
  if (quoi === 'photo') return { k: 'envoyer', pour: id || null }
  if (quoi === 'attentions' && id) return { k: 'voir', id }
  return null
}
/** « fil/<publication> » : la photo touchée, dans le fil. */
export const publicationDuChemin = (chemin: string) => /^fil\/(.+)$/.exec(chemin)?.[1] ?? null

// ───────── Un événement ↔ un resto ou une sortie de la wishlist (Elisa, 20 déc.) ─────────

const ecoutesVoirOrganiser = new Set<() => void>()
/** Ouvrir la fiche d'un événement de l'agenda depuis un autre onglet (un resto prévu dans la wishlist) : l'onglet
 *  Organiser prend la demande, l'appli change d'onglet. */
export function allerALEvenement(id: string) {
  demanderOrganiser({ seg: 'agenda', evt: id })
  for (const f of ecoutesVoirOrganiser) f()
}
/** L'appli : aller sur l'onglet Organiser quand on y envoie une fiche d'événement. */
export function useAllerALEvenementVue(f: () => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const voir = () => actuelle.current()
    ecoutesVoirOrganiser.add(voir)
    return () => {
      ecoutesVoirOrganiser.delete(voir)
    }
  }, [])
}

export type DemandeLieuEnvie = { genre: 'resto' | 'lieu'; id?: string }
let lieuEnvieEnAttente: DemandeLieuEnvie | null = null
const ecoutesLieuEnvie = new Set<() => void>()
/** Ouvrir un resto ou une sortie de la wishlist depuis la fiche d'un événement. */
export function demanderLieuEnvie(d: DemandeLieuEnvie) {
  lieuEnvieEnAttente = d
  for (const f of ecoutesLieuEnvie) f()
}
/** L'appli change d'onglet (la Wishlist prendra la demande en s'ouvrant). */
export function useDemandeLieuEnvieVue(f: () => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const voir = () => actuelle.current()
    ecoutesLieuEnvie.add(voir)
    return () => {
      ecoutesLieuEnvie.delete(voir)
    }
  }, [])
}
/** La Wishlist prend la demande : le bon onglet, puis la carte. */
export function useDemandeLieuEnvie(f: (d: DemandeLieuEnvie) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const prendre = () => {
      const d = lieuEnvieEnAttente
      if (!d) return
      lieuEnvieEnAttente = null
      actuelle.current(d)
    }
    prendre()
    ecoutesLieuEnvie.add(prendre)
    return () => {
      ecoutesLieuEnvie.delete(prendre)
    }
  }, [])
}

// Depuis une demande « Qui veut quoi ? », retrouver sa propre publication, jamais le fil général.
const ecoutesPublication = new Set<(id: string) => void>()
export function allerALaPublication(id: string) {
  for (const f of ecoutesPublication) f(id)
}
export function useAllerALaPublication(f: (id: string) => void) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    const voir = (id: string) => actuelle.current(id)
    ecoutesPublication.add(voir)
    return () => { ecoutesPublication.delete(voir) }
  }, [])
}
