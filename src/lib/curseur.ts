// Le curseur au bout du texte (Elisa, 19 déc. : « le curseur est au début au lieu d'être à la fin, regarde chaque
// champ »). Un champ déjà rempli qui prend le clavier tout seul (« Renommer », « Modifier », une note qu'on rouvre…)
// mettait le curseur devant le premier mot : sur l'iPhone, il fallait aller le chercher pour continuer d'écrire.
// Partout dans l'appli : quand un champ reçoit le focus sans qu'on l'ait touché du doigt, le curseur va à la fin.
// Toucher le champ, lui, garde la place choisie par l'iPhone ; un champ qui sélectionne tout son texte en s'ouvrant
// (une date, un code) le garde aussi.

/** Le dernier champ touché du doigt, et quand. */
let touche: { el: EventTarget | null; t: number } = { el: null, t: 0 }

const AVEC_CURSEUR = new Set(['text', 'search', 'url', 'tel', 'password', ''])

function champ(el: EventTarget | null): HTMLInputElement | HTMLTextAreaElement | null {
  if (el instanceof HTMLTextAreaElement) return el
  if (el instanceof HTMLInputElement && AVEC_CURSEUR.has(el.type)) return el
  return null
}

function auBout(c: HTMLInputElement | HTMLTextAreaElement) {
  const n = c.value.length
  if (!n) return
  try {
    c.setSelectionRange(n, n)
    // une longue note : on voit la fin, là où l'on va écrire
    if (c instanceof HTMLTextAreaElement) c.scrollTop = c.scrollHeight
  } catch {
    /* ce champ n'a pas de curseur */
  }
}

export function installerCurseurAuBout() {
  if (typeof document === 'undefined') return
  document.addEventListener('pointerdown', (e) => (touche = { el: e.target, t: performance.now() }), true)
  document.addEventListener(
    'focusin',
    (e) => {
      const c = champ(e.target)
      if (!c || c.readOnly || !c.value) return
      // touché du doigt à l'instant : l'iPhone pose le curseur là où on a touché
      if (touche.el === c && performance.now() - touche.t < 800) return
      auBout(c)
      // l'iPhone peut encore le remettre au début juste après : on vérifie à l'image suivante, sans défaire une
      // sélection voulue (tout le texte sélectionné, par exemple)
      requestAnimationFrame(() => {
        if (document.activeElement === c && c.selectionStart === 0 && c.selectionEnd === 0) auBout(c)
      })
    },
    true,
  )
}
