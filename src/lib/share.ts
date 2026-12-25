import { Capacitor } from '@capacitor/core'
import { familyLabel } from './util'
import { Share } from '@capacitor/share'
import { PUBLIC_URL } from '../config'
import { resteIci } from './visite'

/** Le lien d'invitation : le code, et le prénom de qui invite (« ?de=Marie ») pour l'accueil de l'autre côté. */
export function inviteLink(code: string, de?: string): string {
  const base = Capacitor.isNativePlatform() ? PUBLIC_URL : `${location.origin}${location.pathname}`
  const prenom = de?.trim().split(/\s+/)[0]
  return `${base}?code=${code}${prenom ? `&de=${encodeURIComponent(prenom)}` : ''}`
}

/** Partage l'invitation ; renvoie 'copie' si on a dû se rabattre sur le presse-papiers. */
export async function shareInvite(familyName: string, code: string, de?: string): Promise<'partage' | 'copie' | 'annule'> {
  if (resteIci()) return 'annule'
  const url = inviteLink(code, de)
  // un message tout prêt, chaleureux, qu'on envoie d'un geste par WhatsApp ou SMS (réunion UX du 29 novembre)
  const text = `Coucou ! Je t’invite à rejoindre notre maison « ${familyLabel(familyName)} » sur Nidoo 🏡 Ouvre le lien ou utilise le code ${code} pour envoyer ta demande.`
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ title: 'Nidoo', text, url })
      return 'partage'
    }
    if (navigator.share) {
      await navigator.share({ title: 'Nidoo', text, url })
      return 'partage'
    }
  } catch {
    return 'annule'
  }
  return (await copy(`${text}\n${url}`)) ? 'copie' : 'annule'
}

/** Partage un petit texte (un événement…) ; à défaut, le copie. */
export async function partagerTexte(text: string): Promise<'partage' | 'copie' | 'annule'> {
  if (resteIci()) return 'annule'
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ text })
      return 'partage'
    }
    if (navigator.share) {
      await navigator.share({ text })
      return 'partage'
    }
  } catch {
    return 'annule'
  }
  return (await copy(text)) ? 'copie' : 'annule'
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
