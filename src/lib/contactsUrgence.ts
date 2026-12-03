// Mes contacts d'urgence (Elisa, 3 déc. : la feuille « Urgences ») : les personnes à prévenir, gardées sur ce téléphone
// seulement (rien ne part à la famille ni ailleurs). Le premier est le contact principal, le deuxième le secondaire.
import { numeroPropre } from './telephone'

export type ContactUrgence = { id: string; nom: string; numero: string }

const CLE = 'nidoo.urgences.contacts'
export const MAX_CONTACTS = 5

export function lireContacts(): ContactUrgence[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? '[]') as unknown
    if (!Array.isArray(v)) return []
    return v.filter((c): c is ContactUrgence => !!c && typeof c.id === 'string' && typeof c.nom === 'string' && typeof c.numero === 'string').slice(0, MAX_CONTACTS)
  } catch {
    return []
  }
}

export function ecrireContacts(liste: readonly ContactUrgence[]) {
  try {
    localStorage.setItem(CLE, JSON.stringify(liste.slice(0, MAX_CONTACTS)))
  } catch {
    /* tant pis : la liste vaut pour cette fois */
  }
}

/** Ajouter, ou remplacer (même id) ; `principal` : il passe en tête. */
export function enregistrerContact(liste: readonly ContactUrgence[], c: ContactUrgence, principal: boolean): ContactUrgence[] {
  const propre = { ...c, nom: c.nom.trim().slice(0, 40), numero: numeroPropre(c.numero) ?? '' }
  const autres = liste.filter((x) => x.id !== c.id)
  const place = liste.findIndex((x) => x.id === c.id)
  if (principal) return [propre, ...autres].slice(0, MAX_CONTACTS)
  // il n'est plus principal : il cède la tête au suivant
  if (place === 0 && autres.length) return [autres[0], propre, ...autres.slice(1)]
  if (place >= 0) return [...autres.slice(0, place), propre, ...autres.slice(place)]
  return [...autres, propre].slice(0, MAX_CONTACTS)
}

export const retirerContact = (liste: readonly ContactUrgence[], id: string) => liste.filter((x) => x.id !== id)

export const roleContact = (i: number) => (i === 0 ? 'Contact principal' : i === 1 ? 'Contact secondaire' : 'Contact')

export const initiale = (nom: string) => (nom.trim().charAt(0) || '?').toUpperCase()
