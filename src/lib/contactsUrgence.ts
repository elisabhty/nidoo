// Mes contacts d'urgence (Elisa, 3 déc. : la feuille « Urgences ») : les personnes à prévenir, gardées sur ce téléphone
// seulement (rien ne part à la famille ni ailleurs). Le premier est le contact principal, le deuxième le secondaire :
// il n'y a donc jamais qu'un seul contact principal. Chacun peut dire son lien avec moi (« Parent », « Voisin(e) »…).
import { memeNumero, numeroCanonique, numeroPropre, numeroValable } from './telephone'

export type ContactUrgence = { id: string; nom: string; numero: string; /** son lien avec moi, s'il est dit */ lien?: string }

const CLE = 'nidoo.urgences.contacts'
export const MAX_CONTACTS = 5

/** « Lien avec toi » (facultatif) : ce que propose la liste. */
export const LIENS = ['Parent', 'Enfant', 'Conjoint(e)', 'Frère ou sœur', 'Grand-parent', 'Ami(e)', 'Voisin(e)', 'Collègue', 'Autre'] as const

export function lireContacts(): ContactUrgence[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) ?? '[]') as unknown
    if (!Array.isArray(v)) return []
    return v
      .filter((c): c is ContactUrgence => !!c && typeof c.id === 'string' && typeof c.nom === 'string' && typeof c.numero === 'string' && (c.lien === undefined || typeof c.lien === 'string'))
      .slice(0, MAX_CONTACTS)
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
  const { lien, ...reste } = c
  const propre: ContactUrgence = { ...reste, nom: c.nom.trim().slice(0, 40), numero: numeroPropre(c.numero) ?? '', ...(lien?.trim() ? { lien: lien.trim().slice(0, 30) } : {}) }
  const autres = liste.filter((x) => x.id !== c.id)
  const place = liste.findIndex((x) => x.id === c.id)
  if (principal) return [propre, ...autres].slice(0, MAX_CONTACTS)
  // il n'est plus principal : il cède la tête au suivant
  if (place === 0 && autres.length) return [autres[0], propre, ...autres.slice(1)]
  if (place >= 0) return [...autres.slice(0, place), propre, ...autres.slice(place)]
  return [...autres, propre].slice(0, MAX_CONTACTS)
}

export const retirerContact = (liste: readonly ContactUrgence[], id: string) => liste.filter((x) => x.id !== id)

/** Un autre de mes contacts a déjà ce numéro (« 06… » et « +33 6… », c'est le même) : on ne l'ajoute pas deux fois. */
export const doublonDe = (liste: readonly ContactUrgence[], numero: string | null | undefined, id?: string | null): ContactUrgence | null =>
  liste.find((x) => x.id !== id && memeNumero(x.numero, numero)) ?? null

// Un contact personnel doit avoir un numéro complet, pas un numéro court de service.
export const numeroContactValable = (numero: string | null | undefined): boolean => {
  const n = numeroCanonique(numero)
  return !!n?.startsWith('+') && numeroValable(n)
}

export function manqueContact(nom: string, numero: string, liste: readonly ContactUrgence[], id?: string): string | null {
  if (!nom.trim()) return 'le nom du contact'
  if (!numero.trim()) return 'son téléphone'
  if (!numeroContactValable(numero)) return 'un numéro complet'
  return doublonDe(liste, numero, id) ? 'un autre numéro' : null
}

export const roleContact = (i: number) => (i === 0 ? 'Contact principal' : i === 1 ? 'Contact secondaire' : 'Contact')

/** La ligne sous son nom : « Contact principal · Parent ». */
export const sousTitreContact = (c: Pick<ContactUrgence, 'lien'>, i: number) => [roleContact(i), c.lien].filter(Boolean).join(' · ')

export const initiale = (nom: string) => (nom.trim().charAt(0) || '?').toUpperCase()
