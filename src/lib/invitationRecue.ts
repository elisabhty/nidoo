// Une invitation arrivée par un lien (Elisa, 22 déc.) : l'adresse du site (« ?code=…&de=Marie »), ou l'appli iPhone ouverte
// par « nidoo://ouvrir/rejoindre/CODE/Marie ». Elle attend ici que l'écran qui sait l'ouvrir soit là : l'accueil si on n'a
// pas encore de maison, « Une autre maison ? » si on en a déjà une (avant, le lien ne faisait alors rien du tout).
import { useEffect, useRef } from 'react'
import { CODE_LEN, normaliserCode, prenomPropre } from './codeInvitation'
import { NATIF_IOS } from './pont'

export type InvitationRecue = { code: string; de: string }

const lireAdresse = (): InvitationRecue | null => {
  const q = new URLSearchParams(location.search)
  const code = normaliserCode(q.get('code') ?? '')
  return code.length === CODE_LEN ? { code, de: prenomPropre(q.get('de') ?? '') } : null
}
let enAttente: InvitationRecue | null = typeof location === 'undefined' ? null : lireAdresse()
const ecoutes = new Set<() => void>()

/** « rejoindre/KM7RTX/Marie » : le chemin que l'appli reçoit quand le lien l'ouvre. */
export function invitationDuChemin(chemin: string): InvitationRecue | null {
  const [quoi, brut, de] = chemin.split('/')
  if (quoi !== 'rejoindre') return null
  const code = normaliserCode(brut ?? '')
  return code.length === CODE_LEN ? { code, de: prenomPropre(de ?? '') } : null
}
export function recevoirInvitation(i: InvitationRecue) {
  enAttente = i
  for (const f of ecoutes) f()
}
export const invitationEnAttente = () => enAttente
/** Servie (ou écartée) : on l'oublie, et l'adresse aussi (recharger la page ne la rejoue pas). */
export function oublierInvitation() {
  enAttente = null
  try {
    const url = new URL(location.href)
    if (!url.searchParams.has('code')) return
    url.searchParams.delete('code')
    url.searchParams.delete('de')
    history.replaceState(history.state, '', url)
  } catch {
    /* rien */
  }
}
/** Appelé quand une invitation arrive (et tout de suite, si elle attend déjà). */
export function useInvitationRecue(f: (i: InvitationRecue) => void, actif = true) {
  const actuelle = useRef(f)
  actuelle.current = f
  useEffect(() => {
    if (!actif) return
    const prendre = () => { if (enAttente) actuelle.current(enAttente) }
    prendre()
    ecoutes.add(prendre)
    return () => void ecoutes.delete(prendre)
  }, [actif])
}

/** Le site ouvert sur un iPhone, hors de l'appli : le lien peut l'ouvrir, si elle est installée. */
export const SITE_SUR_IPHONE = !NATIF_IOS && typeof navigator !== 'undefined' && /iPhone|iPod/.test(navigator.userAgent)
export const lienVersAppli = (i: InvitationRecue) => `nidoo://ouvrir/rejoindre/${i.code}${i.de ? `/${encodeURIComponent(i.de)}` : ''}`

// ——— La demande envoyée : qui m'a invité et mon personnage, pour l'écran d'attente (ils ne quittent pas l'appareil)
const DEMANDE = 'nidoo.demande'
export type MaDemande = { de: string; avatar: string; /** mes réponses (prénom, personnage…) : refusé, on ne les refait pas */ profil?: Record<string, unknown> }
export function retenirDemande(d: MaDemande) {
  try { localStorage.setItem(DEMANDE, JSON.stringify(d)) } catch { /* sans gravité */ }
}
export function maDemande(): MaDemande {
  try {
    const d = JSON.parse(localStorage.getItem(DEMANDE) ?? 'null') as Partial<MaDemande> | null
    return { de: typeof d?.de === 'string' ? d.de : '', avatar: typeof d?.avatar === 'string' ? d.avatar : '', profil: d?.profil && typeof d.profil === 'object' ? d.profil : undefined }
  } catch {
    return { de: '', avatar: '' }
  }
}
