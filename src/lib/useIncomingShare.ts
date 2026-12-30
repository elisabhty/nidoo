import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { ajouter, ouvert, relire, retirer, type PartageRecu } from './filePartages'
import { extrairePartage } from './lienImport'

const CLE = 'nidoo.partages.recus', ANCIENNE = 'nidoo.lien.partage'
const lireFile = (): PartageRecu[] => {
  try {
    const l = relire(localStorage.getItem(CLE), Date.now()), avant = sessionStorage.getItem(ANCIENNE)
    // (celui qui attendait dans la version d'avant)
    if (avant) sessionStorage.removeItem(ANCIENNE)
    return avant && /^https?:/i.test(avant) ? ajouter(l, avant, Date.now()) : l
  } catch {
    return []
  }
}
let file: PartageRecu[] = lireFile()
const ecoutes = new Set<() => void>()
const abonner = (f: () => void) => { ecoutes.add(f); return () => void ecoutes.delete(f) }
function poser(l: PartageRecu[]) {
  if (l === file) return
  file = l
  // gardée tout de suite : l'appli a pu être ouverte par ce lien, se recharger pour une mise à jour, ou être fermée par l'iPhone
  try { if (l.length) localStorage.setItem(CLE, JSON.stringify(l)); else localStorage.removeItem(CLE) } catch { /* stockage indisponible : ils restent le temps de la session */ }
  ecoutes.forEach((f) => f())
}

/** Un lien partagé vers NIDOO depuis une autre appli de l'iPhone (partageDuChemin) : le même chemin que le menu Partager
 *  d'Android. Le nouveau lien remplace celui d'avant (lib/filePartages.ts). */
export const recevoirPartage = (url: string) => poser(ajouter(file, url, Date.now()))
/** Sa feuille vient de s'ouvrir. */
export const partageOuvert = (id: string) => poser(ouvert(file, id))
/** Une réponse tardive de la feuille remplacée ne peut ni fermer ni faire changer de page le nouveau lien. */
export const partageEstActuel = (id: string) => file[0]?.id === id
/** Plus de file d’attente : le nouveau lien prend la place du précédent. */
export const useAutresPartages = () => useSyncExternalStore(abonner, () => 0)

// Aucun accès automatique au presse-papiers ; le bouton Coller reste une action volontaire.
/** Le lien en cours, remplacé dès qu’un nouveau lien arrive. */
export function useIncomingShare() {
  const premier = useSyncExternalStore(abonner, () => file[0]?.id ?? null)
  useEffect(() => {
    const recevoir = () => {
      const recu = extrairePartage(new URL(window.location.href))
      if (!recu) return
      if (recu.url) recevoirPartage(recu.url)
      // (l'adresse ne se nettoie qu'une fois le lien gardé)
      window.history.replaceState(window.history.state, '', recu.chemin)
    }
    recevoir()
    window.addEventListener('popstate', recevoir)
    window.addEventListener('pageshow', recevoir)
    return () => {
      window.removeEventListener('popstate', recevoir)
      window.removeEventListener('pageshow', recevoir)
    }
  }, [])
  const fermerPartage = useCallback((id: string) => poser(retirer(file, id)), [])
  return { partage: premier ? file.find((p) => p.id === premier) ?? null : null, fermerPartage }
}
