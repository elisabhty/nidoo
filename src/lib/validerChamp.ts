// « Il n'y a pas, dans les claviers, un valider : quand on a fini, on valide et c'est bon ; là, tu sais pas quoi faire »
// (Elisa, 16 déc., sur la Question du jour : « ça arrive dans tous les champs »). Deux façons, jamais les deux à la fois :
//  · un texte court : la touche du bas du clavier devient « OK » (enterKeyHint="done") et range le clavier ; « suivant »
//    (next) passe au champ d'après ;
//  · un texte où l'on va à la ligne, ou un clavier de chiffres (qui n'a pas cette touche) : un « OK » juste au-dessus du
//    clavier (BarreOk). Pas la barre grise « ˄ ˅ OK » d'iOS, retirée le 21 novembre.
// Les champs qui ont déjà leur geste (envoyer, chercher, ajouter à une liste…) le gardent.

export type Champ = HTMLInputElement | HTMLTextAreaElement

const TEXTE = 'input:not([type="file"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="date"], [type="time"], [type="hidden"]), textarea'
const estChamp = (el: unknown): el is Champ => el instanceof HTMLElement && el.matches(TEXTE)

/** Faut-il un « OK » au-dessus du clavier ? Seulement si le clavier n'a pas de touche pour finir. */
export function veutOk(c: Pick<Champ, 'tagName' | 'type' | 'inputMode' | 'enterKeyHint' | 'readOnly' | 'dataset'>): boolean {
  // data-sans-ok : un champ qui a sa flèche d'envoi juste à côté (les commentaires)
  if (c.readOnly || c.dataset.sansOk !== undefined) return false
  if (c.tagName === 'TEXTAREA') return !c.enterKeyHint
  return /^(numeric|decimal|tel)$/.test(c.inputMode) || /^(tel|number)$/.test(c.type)
}

/** Ce que fait la touche du bas, quand le champ ne s'en occupe pas lui-même. Dans un formulaire, elle l'envoie, comme
 *  avant ; sauf s'il a plusieurs choses à remplir (data-ok) : elle ne finit alors que le champ. */
export function gesteEntree(c: Pick<Champ, 'tagName' | 'enterKeyHint'> & { form: { dataset: DOMStringMap } | null }): 'ranger' | 'suite' | null {
  if (c.tagName !== 'TEXTAREA' && c.form && c.form.dataset.ok === undefined) return null
  return c.enterKeyHint === 'done' ? 'ranger' : c.enterKeyHint === 'next' ? 'suite' : null
}

// Le pont iPhone est installé au démarrage (useKeyboardViewport). Garder cette partie indépendante du
// plugin permet aussi au navigateur et aux tests de suivre exactement le même chemin.
let fermerNatif: (() => void) | undefined
export function brancherFermetureClavier(fermer: () => void): () => void {
  fermerNatif = fermer
  return () => { if (fermerNatif === fermer) fermerNatif = undefined }
}

/** Le relais commun des champs qui traitent leur propre Entrée/Annuler, ainsi que du bouton OK.
 *  Le focusout attend uniquement le prochain tour de boucle (pas l'animation) pour distinguer une fermeture
 *  d'un passage au champ suivant. Un OK explicite appelle fermer immédiatement via rangerChamp. */
export function installerFermetureClavierNatif(estOuvert: () => boolean, cacher: () => Promise<void>) {
  let demande = false
  let attente = 0
  let cycle = 0
  const annuler = () => window.clearTimeout(attente)
  const fermer = () => {
    if (!estOuvert() || demande || document.activeElement?.matches('input, textarea, [contenteditable="true"]')) return
    demande = true
    const t = cycle
    void cacher().catch(() => { if (cycle === t) demande = false })
  }
  const debrancher = brancherFermetureClavier(fermer)
  const quitte = (e: FocusEvent) => {
    if (!estChamp(e.target) && !(e.target instanceof HTMLElement && e.target.matches('[contenteditable="true"]'))) return
    annuler()
    attente = window.setTimeout(fermer, 0)
  }
  document.addEventListener('focusout', quitte)
  document.addEventListener('focusin', annuler)
  const nouveauCycle = () => { cycle++; demande = false; annuler() }
  return {
    nouveauCycle,
    retirer() {
      nouveauCycle()
      debrancher()
      document.removeEventListener('focusout', quitte)
      document.removeEventListener('focusin', annuler)
    },
  }
}

/** Une validation explicite ne doit jamais attendre la sauvegarde, ni une animation, pour ranger le clavier.
 *  Si le champ a déjà été quitté, ne pas fermer le clavier d'un autre champ ouvert entre-temps. */
export function rangerChamp(c: HTMLElement | null = document.activeElement as HTMLElement | null): boolean {
  if (!c || document.activeElement !== c || !c.matches('input:not([type="file"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="date"], [type="time"], [type="hidden"]), textarea, [contenteditable="true"]')) return false
  c.blur()
  // Un onBlur peut donner immédiatement le focus au champ suivant.
  if (!document.activeElement?.matches('input, textarea, [contenteditable="true"]')) fermerNatif?.()
  return true
}

/** Le champ est fini : le clavier se range, et le bouton qui envoie se montre s'il était plus bas. */
export function validerChamp(c: Champ, montrer: (el: Element | null) => void) {
  const envoi = [...(c.form?.elements ?? [])].find((b) => b instanceof HTMLButtonElement && b.type === 'submit' && !b.disabled)
  // Mémoriser le formulaire avant le blur (un onBlur peut modifier la présentation).
  const formulaire = c.form
  const envoie = envoi && formulaire?.dataset.okEnvoie !== undefined
  if (!rangerChamp(c) && !document.activeElement?.matches('input, textarea, [contenteditable="true"]')) fermerNatif?.()
  // (un seul champ à remplir, comme le montant d'un budget : « OK » le garde tout de suite)
  if (envoie && formulaire) return void formulaire.requestSubmit()
  if (envoi) window.setTimeout(() => { if (envoi.isConnected && !estChamp(document.activeElement)) montrer(envoi) }, 420)
}

/** Pour toute l'appli : la touche « OK » ou « suivant » du clavier fait ce qu'elle dit. */
export function toucheDuClavier(montrer: (el: Element | null) => void): () => void {
  const touche = (e: KeyboardEvent) => {
    const c = e.target
    if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || e.shiftKey || !estChamp(c)) return
    const geste = gesteEntree(c)
    if (!geste) return
    e.preventDefault()
    if (geste === 'suite') {
      const tous = [...(c.closest('form, [role="dialog"], .nidoo-screen-scroll')?.querySelectorAll<Champ>(TEXTE) ?? [])].filter((x) => !x.disabled && !x.readOnly && x.offsetParent)
      const suivant = tous[tous.indexOf(c) + 1]
      if (suivant) return suivant.focus()
    }
    validerChamp(c, montrer)
  }
  document.addEventListener('keydown', touche)
  return () => document.removeEventListener('keydown', touche)
}
