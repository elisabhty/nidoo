// « Dis Siri, ajoute une mangue dans NIDOO » (Elisa, 23 déc.). Siri ajoute sans ouvrir l'appli (ios/App/Partage/SiriListe.swift).
// Ce qu'il n'a pas pu envoyer (pas de réseau, ou une base sans widget_ajouter) l'attend dans l'iPhone : l'appli le met dans la
// liste dès qu'elle s'ouvre, écrit comme si on l'avait tapé (accents, quantité), et jamais deux fois.
import { lireArticle, retenir } from './courses'
import { aAjouter } from './ditASiri'
import { pont, pontSait } from './pont'
import type { Backend, ListItem } from './types'

/** L'appli installée sait-elle parler à Siri ? (Pas le web, ni une appli construite avant le 23 déc.) */
export const siriPossible = () => pontSait('siri')

/** L'autorisation de la phrase libre ; `demander` ouvre la question d'Apple (la première fois seulement). */
export const autorisationSiri = async (demander = false): Promise<'oui' | 'non' | 'demander'> => (siriPossible() ? (await pont!.siri({ demander })).etat : 'non')

let enCours: Promise<string[]> | null = null
/** Met dans la liste ce qui attend ; rend ce qui vient d'arriver. Chaque ligne n'est oubliée qu'une fois écrite. */
export function ramasserSiri(api: Backend, famille: string, moi: string, liste: ListItem[]): Promise<string[]> {
  if (!siriPossible()) return Promise.resolve([])
  enCours ??= (async () => {
    const { liste: dits } = await pont!.siriAttente()
    if (!dits.length) return []
    const { ecrire, regles } = aAjouter(dits, famille, liste)
    if (regles.length) await pont!.siriFait({ ids: regles })
    const faits: string[] = []
    for (const e of ecrire) {
      await api.addItem(famille, moi, e.genre, e.titre, null)
      await pont!.siriFait({ ids: e.ids })
      if (e.genre === 'course') retenir(famille, lireArticle(e.titre).nom)
      faits.push(lireArticle(e.titre).nom)
    }
    return faits
  })().finally(() => { enCours = null })
  return enCours
}

/** « Dis Siri » en plein écran (App.tsx l'écoute), depuis n'importe quel onglet. */
export const OUVRIR_SIRI = 'nidoo:siri'
export const montrerSiri = () => window.dispatchEvent(new Event(OUVRIR_SIRI))

const VU = 'nidoo.siri.vu'
/** L'idée « Dis Siri » de la page Courses : montrée jusqu'à ce qu'on l'ouvre ou la ferme. */
export const ideeSiriVue = () => {
  try {
    return localStorage.getItem(VU) === '1'
  } catch {
    return true
  }
}
export const vuIdeeSiri = () => {
  try {
    localStorage.setItem(VU, '1')
  } catch {
    /* sans conséquence */
  }
}
