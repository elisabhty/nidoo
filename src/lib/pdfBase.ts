// Ce que partagent les PDF de Nidoo (une recette, l'historique d'un planning) : jsPDF et les polices de l'appli, chargés au
// premier export, le logo, et la feuille de partage de l'iPhone. Rien de la maison ici : la page de l'autre parent s'en sert.
import { tr } from '../langues/parole'
import type { jsPDF as JsPDF } from 'jspdf'

// les polices de l'appli (Bricolage Grotesque et Plus Jakarta Sans, licence libre), au format que jsPDF sait lire
export const POLICES = [
  { fichier: 'Bricolage_800.ttf', famille: 'Titre', style: 'bold' },
  { fichier: 'Jakarta_500.ttf', famille: 'Texte', style: 'normal' },
  { fichier: 'Jakarta_700.ttf', famille: 'Texte', style: 'bold' },
] as const

/** Ce que les polices du PDF savent écrire ; le reste garde sa lettre de base (« Phở » s'écrit « Pho ») ou s'en va
 *  (un emoji dans le nom d'une recette ajoutée). Les apostrophes deviennent les vraies. */
const ECRIT = /[\u0020-\u007E\u00A0-\u00FF\u0131\u0152\u0153\u2013\u2014\u2018-\u201D\u2022\u2026\u20AC]|(?![\u0108\u0109\u0114\u0115\u011C\u011D\u0124\u0125\u012C\u012D\u0134\u0135\u0138\u013F\u0140\u0149\u014E\u014F\u015C\u015D\u0162\u0163\u0166\u0167\u017F])[\u0100-\u017F\u0218-\u021B]/
/** Tout ce texte s'écrit-il avec les polices du PDF ? (les noms turcs, polonais, tchèques, roumains : oui ; un emoji : non) */
export const ecritDansLePdf = (t: string) => [...t.normalize('NFC')].every((c) => /\s/.test(c) || ECRIT.test(c))
/** Pendant `telQuel`, rien n'est traduit : le texte l'est déjà (les étapes d'une recette, src/langues/cuisine.ts). */
let dejaDit = false
const dit = (t: string) => (dejaDit ? t : tr(t))
export function telQuel<T>(f: () => T): T {
  const avant = dejaDit
  dejaDit = true
  try { return f() } finally { dejaDit = avant }
}
export const propre = (t: string) =>
  [...dit(t).normalize('NFC').replace(/[\u202F\u2009]/g, '\u00A0').replace(/'/g, '’')]
    .map((c) => (ECRIT.test(c) ? c : [...c.normalize('NFD')].filter((x) => ECRIT.test(x)).join('')))
    .join('')
    .replace(/ {2,}/g, ' ')
    .trim()
/** Le PDF fini, son nom dans la langue de l'appli : c'est lui qu'on voit en le partageant. */
export const fichierPdf = (blob: Blob, ...nom: string[]) => new File([blob], `${nom.map((t) => tr(t)).join(' ')}.pdf`, { type: 'application/pdf' })
/** Un texte en lignes, dans la police du moment : aux espaces, ou après un tiret (« parents-professeurs ») ; un mot n'est coupé que s'il
 *  est plus large que la ligne à lui seul. */
export function couper(doc: Pick<JsPDF, 'getTextWidth' | 'splitTextToSize'>, t: string, largeur: number): string[] {
  const lignes: string[] = []
  let ligne = ''
  for (const bout of t.match(/[^ -]*-+(?=[^ -])|[^ ]+ *| +/g) ?? ['']) {
    if (ligne && doc.getTextWidth((ligne + bout).trimEnd()) > largeur) {
      lignes.push(ligne.trimEnd())
      ligne = ''
    }
    if (!ligne && doc.getTextWidth(bout.trimEnd()) > largeur) {
      const l = doc.splitTextToSize(bout.trimEnd(), largeur) as string[]
      lignes.push(...l.slice(0, -1))
      ligne = l[l.length - 1] + (bout.endsWith(' ') ? ' ' : '')
    } else ligne += bout
  }
  return [...lignes, ligne.trimEnd()]
}
/** Une image de l'appli, prête à dessiner (rien au bout de 4 secondes : le PDF se fait sans elle). */
export const chargerImage = (src: string) =>
  new Promise<HTMLImageElement | null>((fin) => {
    const i = new Image()
    const t = window.setTimeout(() => fin(null), 4000)
    i.crossOrigin = 'anonymous'
    i.onload = () => (window.clearTimeout(t), fin(i))
    i.onerror = () => (window.clearTimeout(t), fin(null))
    i.src = src
  })

/** Les mots écrits directement dans un PDF (« Ingrédients », « Liste de courses ») sortent dans la langue de l'appli. */
function danslaLangue(J: typeof JsPDF): typeof JsPDF {
  return class extends J {
    constructor(...o: ConstructorParameters<typeof JsPDF>) {
      super(...o)
      const { text, getTextWidth } = this
      this.text = ((t: string | string[], ...r: [number, number]) => text.call(this, Array.isArray(t) ? t.map(dit) : dit(t), ...r)) as typeof text
      this.getTextWidth = (t: string) => getTextWidth.call(this, dit(t))
    }
  } as unknown as typeof JsPDF
}

let pret: Promise<{ jsPDF: typeof JsPDF; polices: string[] }> | null = null
function base64(buf: ArrayBuffer): string {
  const octets = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000))
  return btoa(s)
}
/** jsPDF et les polices, chargés une fois (appelé quand une fiche s'ouvre : l'export part ensuite tout de suite). */
export function prechargerPdf() {
  pret ??= Promise.all([
    import('jspdf'),
    ...POLICES.map((p) => fetch(`./fonts/pdf/${p.fichier}`).then((r) => {
      if (!r.ok) throw new Error('police')
      return r.arrayBuffer()
    }).then(base64)),
  ]).then(([mod, ...polices]) => ({ jsPDF: danslaLangue(mod.jsPDF), polices }))
  pret.catch(() => (pret = null))
  return pret
}

/** Le logo « nidoo » et son cœur, d'après art/accueil/nidoo.svg (viewBox 428 × 160), à la largeur voulue. */
export function logo(doc: JsPDF, x: number, y: number, largeur: number, couleur = '#5634C2') {
  const k = largeur / 428
  const X = (u: number) => x + u * k
  const Y = (u: number) => y + u * k
  doc.setDrawColor(couleur)
  doc.setLineWidth(28 * k)
  doc.setLineCap('round')
  doc.setLineJoin('round')
  doc.line(X(22), Y(131), X(22), Y(72))
  doc.lines([[0, -36 * k, 56 * k, -38 * k, 56 * k, -2 * k], [0, 36 * k]], X(22), Y(97), [1, 1], 'S')
  doc.line(X(117), Y(73), X(117), Y(131))
  doc.circle(X(184), Y(102), 30 * k, 'S')
  doc.line(X(214), Y(35), X(214), Y(131))
  doc.circle(X(280), Y(102), 30 * k, 'S')
  doc.circle(X(376), Y(102), 30 * k, 'S')
  doc.setFillColor('#FF8F5E')
  doc.lines(
    [
      [-4 * k, -2 * k, -22 * k, -14 * k, -22 * k, -26 * k],
      [0, -13 * k, 15 * k, -17 * k, 22 * k, -6 * k],
      [7 * k, -11 * k, 22 * k, -7 * k, 22 * k, 6 * k],
      [0, 12 * k, -18 * k, 24 * k, -22 * k, 26 * k],
    ],
    X(117), Y(51), [1, 1], 'F', true,
  )
}

/** Partager un fichier (la feuille de partage de l'iPhone : Enregistrer dans Fichiers, Imprimer, Messages…) ; sur un
 *  ordinateur, le télécharger. Faux : l'iPhone veut un nouveau toucher (préparer le fichier a pris trop de temps). */
export async function partager(f: File): Promise<boolean> {
  if (!(typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] }))) {
    const url = URL.createObjectURL(f), a = document.createElement('a')
    a.href = url
    a.download = f.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return true
  }
  try {
    await navigator.share({ files: [f], title: f.name.replace(/\.pdf$/, '') })
    return true
  } catch (e) {
    return (e as Error)?.name !== 'NotAllowedError'
  }
}
