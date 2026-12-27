// Une feuille ou une page s'en va au moment où on change d'onglet (« Ajouter à la liste », une recette, la fiche d'un événement
// et son album) : la page change dessous, en fondu. Avant, elle glissait de la droite pendant que la feuille descendait, toute
// grise sous le voile, puis s'éclairait d'un coup (Elisa, 27 déc. : « du menu du soir aux courses, ça flashe »).
/** Ce qui est ouvert par-dessus l'onglet, ou qui vient de partir et glisse encore. */
export function fenetreOuverte(): 'feuille' | 'page' | null {
  const la = (quoi: string) => [...document.querySelectorAll<HTMLElement>(quoi)].some((el) => el.getClientRects().length > 0)
  return la('[data-nidoo-sheet]') ? 'feuille' : la('[data-nidoo-page]') ? 'page' : null
}
let depart = -1e9, dessous = -1e9
/** On change d'onglet : la page ouverte par-dessus s'efface avec le sien, elle ne glisse pas en montrant ce qu'il y a dessous. */
export const noterDepart = () => { depart = dessous = performance.now() }
/** Ce qui est sous la feuille change pendant qu'elle s'en va : son voile s'efface vite, on ne le découvre pas tout gris. */
export const noterDessous = () => { dessous = performance.now() }
// (assez long pour un iPhone lent : le délai part du toucher, pas de la première image)
export const ongletQuitte = () => performance.now() - depart < 700
export const dessousChange = () => performance.now() - dessous < 700
