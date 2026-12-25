// « Continuer en attendant » (Elisa, 25 déc. : « pour pouvoir explorer Nidoo sans rester bloqué sur cet écran ») : celui qui
// attend qu'on lui ouvre visite une maison d'exemple, avec une famille inventée. Tout y marche, et tout reste en mémoire, dans
// ce téléphone : rien ne va dans la base, et ce qui sortirait de l'appli (un partage, un rappel, le calendrier de l'iPhone)
// est arrêté ici, avec un mot pour le dire. On en sort, et il n'en reste rien.
let la = false
const ecoutes = new Set<() => void>()
/** On est dans la maison d'exemple. */
export const enVisite = () => la
export function visiter(oui: boolean) {
  if (la === oui) return
  la = oui
  for (const f of ecoutes) f()
}
export const surVisite = (f: () => void) => (ecoutes.add(f), () => void ecoutes.delete(f))

export const DIRE_EN_VISITE = 'nidoo:visite'
/** Le petit mot de la visite, au-dessus de la barre d'onglets (screens/Visite.tsx). */
export const direEnVisite = (texte: string) => window.dispatchEvent(new CustomEvent<string>(DIRE_EN_VISITE, { detail: texte }))
/** À mettre devant ce qui sort de l'appli : en visite, ça ne part pas, et on le dit. */
export function resteIci(texte = 'Maison d’exemple : rien n’est envoyé'): boolean {
  if (la) direEnVisite(texte)
  return la
}

/** En partant : les petites notes gardées sur le téléphone pour cette maison (« a dit bonjour aujourd'hui »…) s'en vont avec elle. */
export function oublier(ids: string[]) {
  try {
    for (const k of Object.keys(localStorage)) if (ids.some((id) => k.includes(id))) localStorage.removeItem(k)
  } catch {
    // le stockage est fermé : il n'y a rien à ranger
  }
}
