// « Continuer en attendant » (Elisa, 25 déc. : « pour pouvoir explorer Nidoo sans rester bloqué sur cet écran ») : celui qui
// attend qu'on lui ouvre visite une maison de démonstration, avec une famille inventée. Tout y marche, et tout reste en mémoire, dans
// ce téléphone : rien ne va dans la base, et ce qui sortirait de l'appli (un partage, un rappel, le calendrier de l'iPhone)
// est arrêté ici, avec un mot pour le dire. On en sort, et il n'en reste rien.
let la = false
const ecoutes = new Set<() => void>()
/** On est dans la maison de démonstration. */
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
export function resteIci(texte = 'Maison de démonstration : rien n’est envoyé'): boolean {
  if (la) direEnVisite(texte)
  return la
}

// « Une transition automatique vers l'écran de bienvenue » (Elisa, 25 déc.) : on m'ouvre pendant que je visite. La maison de
// démonstration l'annonce et s'éteint doucement (screens/Visite.tsx) ; le magasin attend qu'elle ait fini pour me faire entrer.
let annoncer: (() => Promise<void>) | null = null
let enCours: Promise<void> | null = null
let annoncee = 0
export const surAcceptation = (f: () => Promise<void>) => {
  annoncer = f
  return () => { if (annoncer === f) annoncer = null }
}
export const annonceEnCours = () => enCours
export function annoncerAcceptation(): Promise<void> {
  if (!la || !annoncer) return Promise.resolve()
  // (jamais plus de trois secondes : quoi qu'il arrive, la porte s'ouvre)
  return (enCours ??= Promise.race([annoncer(), new Promise<void>((f) => setTimeout(f, 3000))])
    .catch(() => undefined)
    .then(() => { enCours = null; annoncee = Date.now() }))
}
/** On arrive tout juste de la visite : la nuit est déjà tombée, la porte s'ouvre sans rejouer le jour. */
export const vientDeLaVisite = () => Date.now() - annoncee < 4000

/** En partant : les petites notes gardées sur le téléphone pour cette maison (« a dit bonjour aujourd'hui »…) s'en vont avec elle. */
export function oublier(ids: string[]) {
  try {
    for (const k of Object.keys(localStorage)) if (ids.some((id) => k.includes(id))) localStorage.removeItem(k)
  } catch {
    // le stockage est fermé : il n'y a rien à ranger
  }
}
