import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { chargerTouches, jouer, preparerTouches, sonGeste, touche } from './sons'
import type { Touche } from './touchesSons'

// Retours haptiques iOS ; sans effet sur le web.
const native = Capacitor.isNativePlatform()
// L'heure du dernier retour : la couche « partout » (plus bas) n'en rajoute pas quand le geste a déjà le sien.
let dernier = 0
// (dans la démo du site, on note chaque retour : c'est ce qui permet de vérifier la couche sans iPhone)
const DEMO = import.meta.env?.MODE === 'demo'
let dernierNom = ''
const joue = (f: () => Promise<void>, nom = '') => {
  // le même retour demandé deux fois d'affilée par un même geste (le bouton, puis ce qu'il déclenche) : une seule fois
  const t = performance.now()
  if (nom === dernierNom && t - dernier < 50) return
  dernierNom = nom
  dernier = t
  if (DEMO) ((window as unknown as { __haptiques?: string[] }).__haptiques ??= []).push(nom)
  if (native) void f().catch(() => undefined)
}
// …et celle du dernier retour « qui dit quelque chose » (réussi, attention, un choc) : un bandeau n'en redonne pas un.
let dernierFort = 0
// Il s'entend aussi (Elisa, 27 déc.), si c'est la suite d'un toucher : une bonne nouvelle qui arrive toute seule ne sonne pas.
const SON: Record<string, Touche> = { reussi: 'reussi', choc: 'pris', alerte: 'refus', erreur: 'refus' }
let dernierGeste = -1e9
/** Le dernier toucher était dans les nuits du bébé : ce qu'il déclenche se tait aussi (noter une couche à 3 h). */
let chut = false
const fort = (f: () => Promise<void>, nom: string) => {
  dernierFort = performance.now()
  if (SON[nom] && !chut && dernierFort - dernierGeste < 4000) touche(SON[nom])
  joue(f, nom)
}
const impact = (style: ImpactStyle) => joue(() => Haptics.impact({ style }), 'toucher')
export const tap = () => impact(ImpactStyle.Light)
export const select = () => joue(() => Haptics.selectionChanged(), 'cran')
export const success = () => fort(() => Haptics.notification({ type: NotificationType.Success }), 'reussi')
/** Un petit choc plus marqué : un article qui part de la liste. */
export const choc = () => fort(() => Haptics.impact({ style: ImpactStyle.Medium }), 'choc')
export const warn = () => fort(() => Haptics.notification({ type: NotificationType.Warning }), 'alerte')
/** Un refus net (code faux, action impossible). */
export const erreur = () => fort(() => Haptics.notification({ type: NotificationType.Error }), 'erreur')
/** Le geste vient-il d'être confirmé dans la main (réussite, choc, attention envoyée) ? */
export const vientDeConfirmer = (ms = 1500) => performance.now() - dernierFort < ms
/** Un cran : un seuil qu'on passe en glissant (la feuille qui va se fermer, le curseur qui avance d'un pas). */
export const cran = select
/** Un retour a-t-il été donné depuis `ms` millisecondes ? */
export const vientDeVibrer = (ms = 120) => performance.now() - dernier < ms

/** La fête dans la main (Elisa, 2 déc. : « les micro-interactions, haptiques ») : une réussite, puis trois petits
 *  éclats, comme les confettis qui retombent. */
export function fete() {
  if (!vientDeVibrer(250)) success()
  dernier = performance.now()
  if (!native) return
  ;[180, 300, 440].forEach((t, i) => window.setTimeout(() => void Haptics.impact({ style: i === 1 ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => undefined), t))
}

// ───────── Partout (Elisa, 2 déc.) ─────────
// Chaque bouton répond sous le doigt, même ceux qui n'avaient rien prévu : un toucher léger pour une action, un
// « cran » pour un choix (interrupteur, onglet, pastille à cocher, curseur). Un geste qui a déjà son propre retour
// (une tâche cochée, un article rayé, une attention envoyée) le garde : on n'en rajoute jamais un second.
//   data-haptique="non"     : rien (le voile derrière une fenêtre)
//   data-haptique="choix"   : un cran ;  "choc" : un choc ;  "alerte" : un avertissement (une action qui supprime)
const CHOIX = '[role="switch"], [role="tab"], [role="radio"], [role="checkbox"], [role="option"], [role="menuitemradio"], [aria-pressed], [aria-selected], [aria-checked], input[type="checkbox"], input[type="radio"]'
const BOUTON = 'button, a[href], [role="button"], summary, input[type="file"], ' + CHOIX
// ce qui rebondit quand on le choisit : pas l'interrupteur ni les onglets, qui ont déjà leur glissement
const REBOND = '[role="radio"], [role="checkbox"], [role="option"], [aria-pressed]'

// ───────── …et chaque bouton s'entend et bouge (Elisa, 27 déc. : « mettre du son quand on clique sur le bouton violet…
// faire des animations quand on clique aussi ») ─────────
// Dans les nuits du bébé (la feuille sombre), les boutons se taisent : rien ne sonne à 3 h.
const NUIT = '.feuille-sombre'
const VIOLET = '.ios-primary, .bg-teinte'
const REVIENT = '.lucide-x, .lucide-chevron-left, .lucide-arrow-left, .lucide-rotate-ccw, .lucide-undo, .lucide-undo-2'
const coche = (el: Element) => ['aria-checked', 'aria-pressed', 'aria-selected'].some((a) => el.getAttribute(a) === 'true') || (el instanceof HTMLInputElement && el.checked && el.type === 'checkbox')
/** Le son de ce bouton, avant qu'il n'agisse : il dit ce qui va se passer. */
export function sonDuBouton(el: Element): Touche | null {
  if (el.closest(NUIT) || el.closest('[data-son="non"]') || el.querySelector('.lucide-mic')) return null
  if (el.matches('.nidoo-nav-bouton')) {
    const n = [...(el.parentElement?.querySelectorAll('.nidoo-nav-bouton') ?? [])].indexOf(el)
    return `onglet${Math.min(5, Math.max(1, n + 1))}` as Touche
  }
  if (el.matches('[role="tab"], [role="radio"], [role="option"], [role="menuitemradio"], input[type="radio"]')) return coche(el) ? 'bouton' : 'choisi'
  // (une case déjà cochée au moment du toucher : on la retire)
  if (el.matches(CHOIX)) return (el instanceof HTMLInputElement ? !el.checked : coche(el)) ? 'retire' : 'choisi'
  if (el.matches(VIOLET)) return 'violet'
  const dessins = el.querySelectorAll('svg')
  return dessins.length === 1 && dessins[0].matches(REVIENT) ? 'retour' : 'bouton'
}

const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const fins = new WeakMap<Element, number>()
/** L'icône fait ce qu'elle dit (la coche se dessine, la flèche avance), et une lumière part du doigt sur le violet
 *  (src/touches.css). Une carte pleine d'icônes ne bouge pas : ce serait la fête foraine. */
function animer(el: HTMLElement, e: MouseEvent) {
  if (calme() || el.matches('.nidoo-nav-bouton')) return
  const icones = el.querySelectorAll('svg.lucide').length
  const s = getComputedStyle(el)
  // (un interrupteur, une pastille à cocher : ils ont déjà leur mouvement)
  const violet = el.matches(VIOLET) && !el.matches(CHOIX) && !el.style.transform && s.backgroundImage === 'none' && s.animationName === 'none'
  if (!violet && (icones < 1 || icones > 2)) return
  if (fins.has(el)) {
    // touché deux fois de suite : on repart du début
    window.clearTimeout(fins.get(el))
    el.removeAttribute('data-touche')
    el.removeAttribute('data-lueur')
    void el.offsetWidth
  }
  if (violet) {
    const r = el.getBoundingClientRect()
    // (au clavier, ou avec VoiceOver, pas de doigt : le milieu)
    const x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2
    el.style.setProperty('--tx', `${Math.round(x)}px`)
    el.style.setProperty('--ty', `${Math.round(y)}px`)
    el.dataset.lueur = ''
  }
  if (icones >= 1 && icones <= 2) el.dataset.touche = ''
  fins.set(el, window.setTimeout(() => {
    fins.delete(el)
    el.removeAttribute('data-touche')
    el.removeAttribute('data-lueur')
  }, 620))
}

let pose = false
export function installerHaptiques() {
  if (pose || typeof window === 'undefined') return
  pose = true
  window.addEventListener('pointerdown', () => preparerTouches(), { capture: true, passive: true })
  window.setTimeout(chargerTouches, 2500)
  window.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted) return
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(BOUTON) : null
      if (el) {
        dernierGeste = performance.now()
        chut = !!el.closest(NUIT)
      }
      if (!el || el.matches(':disabled, [aria-disabled="true"]') || el.closest('[data-haptique="non"]')) return
      const t = performance.now()
      const son = sonDuBouton(el)
      if (son) touche(son)
      animer(el, e)
      // après les gestionnaires du bouton : s'ils ont déjà donné leur retour, on ne fait rien
      window.setTimeout(() => {
        if (dernier >= t - 4) return
        const voulu = el.closest<HTMLElement>('[data-haptique]')?.dataset.haptique
        if (voulu === 'alerte') warn()
        else if (voulu === 'choc') choc()
        else if (voulu === 'choix' || el.matches(CHOIX)) select()
        else tap()
      }, 0)
      // …et le choix se voit : la pastille qu'on vient de cocher rebondit, celle qu'on retire se tasse (index.css)
      if (el.matches(REBOND))
        window.setTimeout(() => {
          // un élément qui a déjà sa propre animation la garde (elle ne doit pas rejouer ensuite)
          if (!el.isConnected || getComputedStyle(el).animationName !== 'none') return
          const on = ['aria-pressed', 'aria-checked', 'aria-selected'].some((a) => el.getAttribute(a) === 'true')
          el.dataset.choisi = on ? 'oui' : 'non'
          window.setTimeout(() => delete el.dataset.choisi, 360)
        }, 30)
    },
    true,
  )
  // un curseur (le zoom d'une photo, le volume) : un cran à chaque pas, sans mitrailler
  let dernierCran = 0
  window.addEventListener(
    'input',
    (e) => {
      if (!e.isTrusted || !(e.target instanceof HTMLInputElement) || e.target.type !== 'range') return
      const t = performance.now()
      if (t - dernierCran < 55 || vientDeVibrer(40)) return
      dernierCran = t
      select()
    },
    true,
  )
}

// Le geste se sent dans la main : chaque attention a sa vibration.
// [style, attente avant] — câlin : une longue étreinte ; bisou : deux petits « smack » ; cœur : un battement.
const FEEL: Record<string, [ImpactStyle, number][]> = {
  calin: [[ImpactStyle.Light, 0], [ImpactStyle.Medium, 90], [ImpactStyle.Heavy, 90], [ImpactStyle.Medium, 160], [ImpactStyle.Light, 160]],
  bisou: [[ImpactStyle.Medium, 0], [ImpactStyle.Light, 110]],
  coeur: [[ImpactStyle.Heavy, 0], [ImpactStyle.Medium, 150], [ImpactStyle.Heavy, 650], [ImpactStyle.Medium, 150]],
  courage: [[ImpactStyle.Heavy, 0], [ImpactStyle.Heavy, 140], [ImpactStyle.Heavy, 140]],
  mot: [[ImpactStyle.Light, 0], [ImpactStyle.Light, 90]],
}
const VIBRATE: Record<string, number[]> = {
  calin: [70, 50, 90, 50, 260],
  bisou: [35, 90, 35],
  coeur: [60, 110, 60, 560, 60, 110, 60],
  courage: [60, 60, 60, 60, 140],
  mot: [25, 50, 25],
}
// …et s'entend : chaque attention a aussi son petit son (voir sons.ts).
export function feel(kind: string) {
  dernier = performance.now() + 700
  dernierFort = performance.now()
  jouer(sonGeste(kind))
  const steps = FEEL[kind] ?? FEEL.coeur
  if (native) {
    let at = 0
    for (const [style, wait] of steps) {
      at += wait
      window.setTimeout(() => void Haptics.impact({ style }).catch(() => undefined), at)
    }
  } else if ('vibrate' in navigator) {
    try {
      navigator.vibrate(VIBRATE[kind] ?? VIBRATE.coeur)
    } catch {
      /* pas de vibration sur ce navigateur */
    }
  }
}
