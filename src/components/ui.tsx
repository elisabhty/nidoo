import { MochiLa, type PoseMochi } from './mochiVide'
import { CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, House, Info, Search, Trash2, X, type LucideIcon } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type MutableRefObject } from 'react'
import { createPortal } from 'react-dom'
import { cadreHorsDefilement } from '../lib/cadreFeuille'
import { COLORS } from '../lib/data'
import { cran, fete, select, success, tap, vientDeConfirmer, warn } from '../lib/haptic'
import { glisserHauteur, neResteraPas, type Glisse } from '../lib/hauteurFeuille'
import { estEnMain, passerContenu, redessiner } from '../lib/mouvement'
import { dessousChange, ongletQuitte } from '../lib/sousLaFeuille'
import { animationsCalmes, etincelles } from '../lib/fete'
import { useBandeaux, useStore } from '../lib/store'
import type { Member } from '../lib/types'
import { lookOf } from '../lib/look'
import { isToday } from '../lib/util'
import { defilePilote, deltaVolet, glisserZone } from '../lib/defilementVolet'
import { BoutonGuide } from './boutonGuide'
import { bornesVisibles, zoneQuiDefile } from '../lib/suivreDepli'
import { Character } from './Character'
import { ouvrirChoixPhoto, photothequeDirecte } from '../lib/phototheque'
import { Smiley } from './Smiley'
import { BoutonAnnuler } from './gestes'
import { useCompteur } from './envols'
import { reprendre, useRetraits } from '../lib/repentirs'
import { rangerChamp } from '../lib/validerChamp'

/** Illustration 3D de la bibliothèque NIDOO (public/art). */
export function Art({ name, size, className = '', alt = '' }: { name: string; size?: number; className?: string; alt?: string }) {
  return <img src={`./art/${name}.webp`} alt={alt} width={size} height={size} draggable={false} decoding="async" className={`select-none object-contain ${className}`} style={size ? { width: size, height: size } : undefined} />
}

/** Un nom entier sous son image : « Abonnements », « Versicherung » se serrent un peu plutôt que d'être coupés. */
export const ajusterNom = (el: HTMLElement | null) => {
  if (!el) return
  el.style.fontSize = ''
  // (scrollWidth arrondit : « Administratif » y tenait à un demi-point près, et finissait en « Administra… »)
  const r = document.createRange()
  r.selectNodeContents(el)
  const texte = r.getBoundingClientRect().width, place = el.parentElement!.getBoundingClientRect().width - 3
  if (place > 20 && texte > place) el.style.fontSize = `${Math.max(10.5, Math.floor((parseFloat(getComputedStyle(el).fontSize) * place * 9.9) / texte) / 10)}px`
}

/** Le personnage d'un proche en pastille ronde ; avec mood, son visage prend son humeur du jour. */
export function Avatar({ m, size = 44, mood = false, ring = false }: { m: Pick<Member, 'avatar' | 'color'> & Partial<Member>; size?: number; mood?: boolean; ring?: boolean }) {
  const c = COLORS[m.color] ?? COLORS.lavande
  const md = mood && isToday(m.mood_at ?? null) && m.mood ? m.mood : null
  const look = useMemo(() => lookOf(m.avatar, m.user_id ?? m.id ?? ''), [m.avatar, m.user_id, m.id])
  return (
    <span className="relative inline-block shrink-0 align-top" style={{ width: size, height: size }}>
      <span
        className="block h-full w-full overflow-hidden rounded-full"
        style={{ background: `linear-gradient(160deg, ${c.bg}, ${c.deep})`, boxShadow: ring ? `0 0 0 2.5px #fff, 0 0 0 5px ${c.ring}` : 'inset 0 0 0 0.5px rgba(29,26,43,0.06)' }}
      >
        <Character look={look} mood={md} bust recul={1.22} still={size < 44} className="block h-full w-full" blinkDelay={(size % 7) * 0.6} />
      </span>
      {/* l'humeur du jour, en petit smiley sur la pastille */}
      {md && size >= 36 && (
        <span className="absolute -bottom-0.5 -right-0.5 flex rounded-full bg-white p-[1.5px] shadow-[0_2px_5px_rgba(29,26,43,0.18)]">
          <Smiley mood={md} size={Math.round(size * 0.34)} />
        </span>
      )}
    </span>
  )
}

/** Bouton rond en verre, comme les boutons de barre d'iOS. */
export function Rond({ children, onClick, label, tint = false }: { children: ReactNode; onClick: () => void; label: string; tint?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`presse cible flex items-center justify-center gap-1.5 rounded-full text-appel font-semibold ${tint ? 'h-10 min-w-10 bg-teinte px-2.5 text-white shadow-[0_4px_12px_-6px_rgba(87,55,182,0.45)]' : 'h-11 min-w-11 glass-control px-3 text-encre'}`}
    >
      {children}
    </button>
  )
}

/** On revient pendant qu'on écrivait : le clavier se range en même temps (un bouton ne le ferme pas tout seul sur iPhone). */
const partir = (aller: () => void) => {
  tap()
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  aller()
}

/** « ‹ Accueil », en haut à gauche d'un onglet ouvert depuis la Maison (« Notre famille », et Organiser quand on y arrive
 *  par la carte de l'accueil, Elisa, 15 déc.) : on revient là où on était. */
export function RetourAccueil({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={() => partir(onClick)} className="presse verre flex h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold" aria-label="Retour à l’accueil">
      <ChevronLeft size={22} strokeWidth={2.4} className="shrink-0" />
      <House size={18} strokeWidth={2.3} className="mr-1.5 shrink-0 text-teinte-fonce" aria-hidden="true" />
      Accueil
    </button>
  )
}

/** Un onglet ouvert depuis un autre (Organiser depuis l'accueil, la wishlist ou l'album d'un événement depuis l'agenda) :
 *  où l'on revient, et comment. */
export type Retour = { vers: 'maison' | 'organiser'; aller: () => void }
export const nomDuRetour = (r: Pick<Retour, 'vers'>) => (r.vers === 'maison' ? 'Accueil' : 'Agenda')
export function BoutonRetour({ retour }: { retour: Retour }) {
  if (retour.vers === 'maison') return <RetourAccueil onClick={retour.aller} />
  return (
    <button type="button" onClick={() => partir(retour.aller)} className="presse verre flex h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3.5 text-appel font-semibold" aria-label="Retour à l’agenda">
      <ChevronLeft size={22} strokeWidth={2.4} className="shrink-0" />
      <CalendarDays size={18} strokeWidth={2.3} className="mr-1.5 shrink-0 text-teinte-fonce" aria-hidden="true" />
      Agenda
    </button>
  )
}

/** Écran à grand titre : le titre se replie dans une barre floutée au défilement. */
/** Rend une fenêtre au niveau de l'onglet, comme les autres : sinon, posée dans une zone qui défile,
 *  elle passe sous la barre du haut et sous les onglets sur iPhone (Elisa, 21 novembre : « regarde en haut »). */
export function AuDessus({ children }: { children: ReactNode }) {
  const ancre = useRef<HTMLSpanElement>(null)
  const [cible, setCible] = useState<Element | null>(null)
  useLayoutEffect(() => setCible(ancre.current?.closest('[data-tab]') ?? ancre.current?.closest('.app-frame') ?? null), [])
  return (
    <>
      <span ref={ancre} hidden />
      {cible && createPortal(children, cible)}
    </>
  )
}

/** `titreBarre` et `barreClasse` : le petit titre de la barre quand on descend, plus court et plus serré quand un
 *  grand bouton est à droite (« Urgences » sur la Carte : il ne passe plus dessous). */
/** Le haut des écrans (Elisa, 25 déc. : « mettre ce niveau d'UX » de la page « Vérifier un document » partout) : un
 *  bandeau lavande au bas arrondi, un vrai titre, ce qui l'explique (`tete`), puis la première carte qui passe dessus. */
const CIEL = '#e9e0fb'
/** Un titre un peu long rapetisse pour tenir sur une ligne, jusqu'à `mini` ; plus long encore, il passe à la ligne à sa
 *  taille (« Où sont mes proches ? » à côté d'« Urgences »). */
function useTitreAjuste(title: string, mini: number) {
  const ref = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const h = ref.current
    if (!h) return
    // « Réduire les animations » donne à tout une transition d'un instant (index.css) : la taille mesurée était encore celle
    // d'avant, le titre changeait sans fin entre une et deux lignes, et la page sautait (25 déc.)
    h.style.setProperty('transition', 'none', 'important')
    const ajuster = () => {
      h.style.fontSize = ''
      h.style.whiteSpace = 'nowrap'
      const cs = getComputedStyle(h)
      const place = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      // la largeur du texte sur une ligne (scrollWidth ne voit pas un texte qui déborde dans la marge intérieure)
      const texte = document.createRange()
      texte.selectNodeContents(h)
      const largeur = () => texte.getBoundingClientRect().width
      let taille = parseFloat(cs.fontSize)
      while (largeur() > place && taille > mini) {
        taille -= 1
        h.style.fontSize = `${taille}px`
      }
      // trop long même ainsi : deux lignes, un peu plus petites (pas trois grandes, sur le plus petit iPhone)
      if (largeur() > place) h.style.fontSize = `${Math.min(mini + 2, parseFloat(cs.fontSize) + 2)}px`
      h.style.whiteSpace = ''
    }
    // un onglet pas encore à l'écran n'a pas de largeur : on mesure quand il arrive
    // (seulement si la largeur ou « Grand texte » a changé : le titre change lui-même la hauteur de ce qu'on observe)
    let vu = ''
    const ro = new ResizeObserver(() => { const v = `${h.clientWidth} ${document.documentElement.classList.contains('grand-texte')}`; if (h.clientWidth > 0 && v !== vu) { vu = v; ajuster() } })
    ro.observe(h.parentElement ?? h)
    ajuster()
    // la police arrive parfois après le premier dessin
    void document.fonts?.ready.then(() => h.clientWidth > 0 && ajuster())
    return () => ro.disconnect()
  }, [title, mini])
  return ref
}

export function Screen({ title, trailing, leading, children, tete, pose = true, compact = false, titreClasse = '', titreBarre, barreClasse = 'inset-x-24', principal = false }: { principal?: boolean; /** dans le bandeau, sous le titre : la phrase, les onglets */ tete?: ReactNode; /** la première carte passe sur le bas du bandeau (sinon il s'arrête avant elle) */ pose?: boolean; title: string; trailing?: ReactNode; leading?: ReactNode; children: ReactNode; compact?: boolean; titreClasse?: string; titreBarre?: string; barreClasse?: string }) {
  const [scrolled, setScrolled] = useState(false)
  // la barre se pose dès qu'on bouge (rien ne passe sous les boutons) ; son petit titre, quand le grand s'en va
  const [pose_, setPose] = useState(false)
  const titreHaut = !compact && !leading
  const titreRef = useTitreAjuste(title, principal ? 22 : 27)
  return (
    <div className="relative h-full" data-bande={CIEL}>
      {/* la zone de l'heure et de la batterie : rien ne défile jamais dessous (comme dans Requête : Elisa, 21 novembre,
          « en haut on a la barre ») ; ce qui défile s'arrête net sous elle, même clavier ouvert (barre du haut cachée) */}
      <div className="barre-etat pointer-events-none absolute inset-x-0 top-0 z-30" style={{ height: 'var(--sat)', background: CIEL }} aria-hidden="true" />
      <div
        data-retour={leading ? '' : undefined}
        className={`ios-topbar pointer-events-none absolute inset-x-0 top-0 z-20 border-b border-transparent ciel-barre`}
        data-posee={compact || pose_ || undefined}
        style={{ paddingTop: 'var(--sat)' }}
      >
        <div className="relative flex h-[52px] items-center justify-between px-4">
          <div className="pointer-events-auto flex items-center gap-2">{leading}</div>
          {compact ? <h1 className="absolute inset-x-20 truncate text-center text-corps font-bold tracking-[-0.2px]">{title}</h1> : <p aria-hidden="true" className={`absolute ${barreClasse} truncate text-center text-corps font-semibold transition-opacity duration-200 ${scrolled ? 'opacity-100' : 'opacity-0'}`}>{titreBarre ?? title}</p>}
          <div className="pointer-events-auto flex items-center gap-2">{trailing}</div>
        </div>
      </div>
      <div
        className={`nidoo-screen-scroll no-bar absolute inset-x-0 bottom-0 isolate overflow-y-auto overscroll-contain ${compact ? '' : 'ciel-derriere'}`}
        style={compact ? { top: 'calc(var(--sat) + 52px)' } : { top: 'var(--sat)', paddingTop: titreHaut ? '9px' : '52px' }}
        onScroll={(e) => { const y = e.currentTarget.scrollTop; setPose(y > 8); setScrolled(y > (titreHaut ? 8 : 34)) }}
      >
        <div className="ciel-corps">
          {!compact && (
            <header className="ciel" data-pose={pose || undefined}>
              <h1 ref={titreRef} className={`wrap-break-word px-5 font-rond ${principal ? 'nidoo-titre-ecran pb-1 pt-1' : 'titre-page pb-1.5 pt-2'} ${titreHaut && trailing ? 'pr-[74px]' : ''} ${titreClasse}`}>{title}</h1>
              {tete}
            </header>
          )}
          {children}
        </div>
      </div>
    </div>
  )
}

/** La sortie en douceur (Elisa, 2 déc. : « les micro-interactions ») : une feuille ou une page qu'on retire ne
 *  disparaît plus d'un coup. Au moment où elle quitte l'écran, on en garde une image (une copie inerte, sans rôle ni
 *  focus) qui glisse dehors, puis s'efface. Rien ne change pour le reste de l'appli : la vraie fenêtre est bien
 *  fermée tout de suite. Pas de copie pour une fenêtre à peine ouverte, ni quand les animations sont réduites. Un dessin,
 *  une carte, une vidéo ou une photo sont redessinés tels qu'on les voit (21 déc. : une feuille qui en contenait un
 *  disparaissait d'un coup, et sur iPhone une image copiée laissait un trou). */
function laisserFantome(el: HTMLElement | null, ne: number, jouer: (copie: HTMLElement) => void, duree = 320): HTMLElement | undefined {
  const parent = el?.parentElement
  if (!el || !parent || performance.now() - ne < 400) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || el.querySelector('iframe')) return
  const racine = document.getElementById('root')
  if (racine && estEnMain(racine)) return
  const copie = el.cloneNode(true) as HTMLElement
  const images = copie.querySelectorAll<HTMLElement>('canvas, video, img')
  el.querySelectorAll<HTMLElement>('canvas, video, img').forEach((n, i) => {
    const k = images[i]
    try {
      if (n instanceof HTMLCanvasElement) (k as HTMLCanvasElement).getContext('2d')?.drawImage(n, 0, 0)
      else if (n instanceof HTMLVideoElement || n instanceof HTMLImageElement) {
        const d = redessiner(n)
        if (d) k.replaceWith(d)
      }
    } catch { /* une image qu'on ne peut pas redessiner : la copie la recharge */ }
  })
  copie.classList.add('fantome')
  copie.setAttribute('aria-hidden', 'true')
  copie.setAttribute('inert', '')
  for (const a of ['role', 'aria-modal', 'aria-label', 'tabindex', 'id']) copie.removeAttribute(a)
  copie.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'))
  copie.querySelectorAll('[role="dialog"], [role="alertdialog"]').forEach((n) => n.removeAttribute('role'))
  // ce qu'on a tapé et l'endroit où on avait défilé : la copie les garde
  const champs = 'input, textarea, select'
  const avant = el.querySelectorAll<HTMLInputElement>(champs)
  copie.querySelectorAll<HTMLInputElement>(champs).forEach((c, i) => {
    const o = avant[i]
    if (!o) return
    if (o.type === 'checkbox' || o.type === 'radio') c.checked = o.checked
    else if (o.type !== 'file') c.value = o.value
  })
  parent.appendChild(copie)
  const defile = '.overflow-y-auto, .overflow-x-auto, .overflow-auto'
  const boites = el.querySelectorAll<HTMLElement>(defile)
  copie.querySelectorAll<HTMLElement>(defile).forEach((c, i) => {
    const o = boites[i]
    if (o && (o.scrollTop || o.scrollLeft)) c.scrollTo(o.scrollLeft, o.scrollTop)
  })
  try {
    jouer(copie)
  } catch {
    copie.remove()
    return
  }
  window.setTimeout(() => copie.remove(), duree + 60)
  return copie
}
const SORTIE = 'cubic-bezier(0.32, 0.72, 0, 1)'
/** S'en aller : la fenêtre et son voile gris partent ensemble et finissent ensemble. Avec la courbe d'arrivée, la fenêtre était
 *  dehors en 0,12 s et le gris restait derrière elle encore 0,2 s (Elisa, 29 déc. : « quand on clique sur les croix pour
 *  quitter, ça laisse une traîne »). La copie est retirée dès la dernière image, sans attendre. */
const DEPART = { duration: 270, easing: 'cubic-bezier(0.3, 0.05, 0.65, 0.8)', fill: 'forwards' } as const
const faireSortir = (copie: HTMLElement, bouge: HTMLElement | undefined, images: Keyframe[]) => {
  const a = bouge?.animate(images, DEPART)
  if (a) a.onfinish = () => copie.remove()
}

/** Une feuille qui part au moment où une autre arrive au même endroit (« Quelle liste ? » qui laisse la place à
 *  « Modifier la liste », la lecture d'un lien qui passe à la feuille d'un cadeau) : la nouvelle prend le relais, sans
 *  que l'une redescende et l'autre remonte (Elisa, 15 déc. : « rien ne saute, rien ne flashe »). */
type Relais = { hauteur: number; copie?: HTMLElement; repris: boolean }
let feuilleQuiPart: Relais | null = null

/** Le document est déjà fixe. On verrouille aussi les zones internes derrière chaque feuille,
 * sans perdre leur position de lecture ; plusieurs feuilles peuvent se superposer. */
const verrousDefilement = new WeakMap<HTMLElement, number>()
function verrouillerDerriere(dialogue: HTMLElement) {
  const cadre = dialogue.closest('[data-tab]') ?? dialogue.closest('.app-frame')
  const zones = [...(cadre?.querySelectorAll<HTMLElement>('.nidoo-screen-scroll, .nidoo-home-scroll, .nidoo-sheet-scroll') ?? [])]
    .filter(zone => !dialogue.contains(zone) && !zone.contains(dialogue))
  for (const zone of zones) {
    verrousDefilement.set(zone, (verrousDefilement.get(zone) ?? 0) + 1)
    zone.classList.add('nidoo-scroll-verrouille')
  }
  return () => {
    for (const zone of zones) {
      const n = (verrousDefilement.get(zone) ?? 1) - 1
      if (n > 0) verrousDefilement.set(zone, n)
      else { verrousDefilement.delete(zone); zone.classList.remove('nidoo-scroll-verrouille') }
    }
  }
}

/** Sous une page qui couvre tout l'écran, les animations se mettent en pause : la neige, les lucioles et la famille de la
 *  maison continuaient de bouger derrière un jeu, invisibles, et l'iPhone les recalculait à chaque image (Elisa, 26 déc. :
 *  « et la fluidité des jeux ? »). Un attribut, pas une classe : React réécrit les classes. Plusieurs pages se superposent. */
const figes = new WeakMap<Element, number>()
function figerDessous(page: HTMLElement) {
  const dessous: Element[] = []
  for (let el = page.previousElementSibling; el; el = el.previousElementSibling) dessous.push(el)
  for (const el of dessous) {
    figes.set(el, (figes.get(el) ?? 0) + 1)
    el.setAttribute('data-fige', '')
  }
  return () => {
    for (const el of dessous) {
      const n = (figes.get(el) ?? 1) - 1
      if (n > 0) figes.set(el, n)
      else { figes.delete(el); el.removeAttribute('data-fige') }
    }
  }
}

/** Rendre le focus à ce qui l'avait avant une fenêtre, sauf si une autre vient de le prendre : « Renommer », choisi
 *  dans un menu, ouvre sa feuille et pose le curseur dans son champ ; le menu qui se refermait juste après le lui
 *  reprenait (Elisa, 19 déc. : le curseur). */
function rendreFocus(avant: HTMLElement | null, cadre?: HTMLElement | null) {
  if (!avant?.isConnected) return
  const actif = document.activeElement
  if (actif && actif !== document.body && !cadre?.contains(actif)) return
  avant.focus({ preventScroll: true })
}

export function encadrerFocus(dialogue: HTMLElement, contenu: HTMLElement, fermer: () => void) {
  const avant = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const frame = requestAnimationFrame(() => {
    if (!contenu.contains(document.activeElement)) contenu.focus({ preventScroll: true })
  })
  function touche(e: KeyboardEvent) {
    if (e.defaultPrevented || (e.key !== 'Escape' && e.key !== 'Tab')) return
    const dialogues = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')).filter((el) => el.getClientRects().length > 0)
    if (dialogues[dialogues.length - 1] !== dialogue) return
    if (e.key === 'Escape') {
      e.preventDefault()
      fermer()
      return
    }
    const controles = Array.from(contenu.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href], [tabindex="0"]'))
      .filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[aria-hidden="true"], [inert]') && el.getClientRects().length > 0)
    const premier = controles[0]
    const dernier = controles[controles.length - 1]
    const actif = document.activeElement
    const aLaLimite = actif === contenu || !contenu.contains(actif) || actif === (e.shiftKey ? premier : dernier)
    if (aLaLimite || !premier) {
      e.preventDefault()
      const cible = e.shiftKey ? dernier : premier
      cible?.focus()
    }
  }
  window.addEventListener('keydown', touche)
  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', touche)
    rendreFocus(avant, dialogue)
  }
}

/** Page iOS qui glisse par-dessus l'écran : « Retour » en haut à gauche, grand titre qui se replie au défilement. */
/** compact : pas de grand titre, le petit reste dans la barre (les jeux, Elisa 12 déc. : « tout rentre dans un écran
 *  sans scroller »). */
/** immersif : le contenu commence tout en haut, sous l'heure (la scène du compagnon, maquette d'Elisa, 15 déc.) ; la barre
 *  flotte dessus, et revient avec le titre une fois la scène passée. */
/** Ce qui défile dans une page à bandeau : un fond plein, posé sur la lavande de la zone qui défile. En tirant la page vers
 *  le bas, c'est cette lavande qu'on découvre au-dessus (iOS ne dessine rien de ce qui dépasse en haut du contenu : il
 *  restait un trou blanc entre l'heure et le bandeau. Elisa, 25 déc. : « j'aime bien la forme mais comportement bizarre »). */
function CorpsDePage({ ciel, compact, children }: { ciel: boolean; compact: boolean; children: ReactNode }) {
  if (!ciel) return <>{children}</>
  return <div className={`ciel-corps ${compact ? 'flex min-h-0 flex-1 flex-col' : ''}`}>{children}</div>
}

export function Page({ title, croixJeu, back = 'Retour', onClose, trailing, guide, children, tete, pose: posee = true, scrollKey, compact = false, jeu = false, soleil, immersif = false, pastille = false }: { /** cette page a son guide : le « ? », en haut à droite */ guide?: () => void; /** dans le bandeau, sous le titre (`compact` : la phrase sous la barre) */ tete?: ReactNode; /** la première carte passe sur le bas du bandeau */ pose?: boolean; immersif?: boolean; /** (jeu) signe une page de jeu immersive avec fond lavande sur tout l'écran */ soleil?: readonly [string, string, string]; /** (immersif) le titre se lit dès l'ouverture, dans une pastille */ pastille?: boolean; title: string; croixJeu?: boolean; back?: string; onClose: () => void; trailing?: ReactNode; children: ReactNode; scrollKey?: string; compact?: boolean; /** une page de jeu : le retour et le titre dans le style lavande des jeux */ jeu?: boolean }) {
  const [scrolled, setScrolled] = useState(false)
  const [bouge, setBouge] = useState(false)
  // le haut reste lavande quand on descend, et sur une page sans grand titre : pas de blanc qui arrive d'un coup
  const ciel = !immersif && !soleil && !jeu
  const body = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const grandTitre = useTitreAjuste(title, soleil ? 29 : 25)
  const close = useRef(onClose)
  close.current = onClose
  // un nouveau contenu (par exemple juste après l'adoption) repart du haut
  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [scrollKey])
  useEffect(() => {
    if (page.current) return encadrerFocus(page.current, page.current, () => close.current())
  }, [])
  // en partant, la page glisse vers la droite (voir laisserFantome)
  const ne = useRef(performance.now())
  useLayoutEffect(
    () => () => {
      laisserFantome(page.current, ne.current, (c) => {
        // (on change d'onglet : elle s'efface sur place, avec le sien)
        if (ongletQuitte()) return
        faireSortir(c, c, [{ transform: c.style.transform || 'translateX(0)' }, { transform: 'translateX(100%)' }])
      }, ongletQuitte() ? 1500 : 320)
    },
    [],
  )
  // le retour d'un glissement depuis le bord gauche, comme partout sur iPhone : la page suit le doigt ; lâchée au-delà
  // d'un tiers de l'écran (ou d'un geste vif), elle s'en va, sinon elle revient. Un cran sous le doigt au seuil.
  const [dx, setDx] = useState(0)
  const [pose, setPose] = useState(false)
  const bord = useRef<{ x: number; t: number; id: number; bouge: boolean } | null>(null)
  const passe = useRef(false)
  // la page est arrivée et couvre tout : ce qui est dessous s'arrête ; il repart dès que le doigt la tire ou qu'elle s'en va
  const couvre = pose && dx === 0
  useLayoutEffect(() => {
    if (couvre && page.current) return figerDessous(page.current)
  }, [couvre])
  const seuil = () => (page.current?.clientWidth ?? 390) * 0.34
  const lacher = () => {
    bord.current = null
    passe.current = false
    setDx(0)
  }
  return (
    <div
      ref={page}
      tabIndex={-1}
      className={`${pose ? '' : 'anim-glisse'} absolute inset-0 z-40 bg-fond outline-hidden shadow-[-8px_0_30px_rgba(29,26,43,0.12)] ${soleil ? 'page-soleil' : ''}`}
      style={{ ...(soleil ? ({ '--s0': '#F4EFFC', '--s1': '#F9F6FF', '--s2': '#EDE5F8' } as CSSProperties) : {}), transform: dx ? `translateX(${dx}px)` : undefined, transition: bord.current ? 'none' : 'transform 0.32s var(--ressort)' }}
      onAnimationEnd={(e) => e.target === e.currentTarget && setPose(true)}
      // (les jeux ont leurs propres enchaînements : lib/apparitions.ts n'y touche pas)
      data-sans-place={jeu ? '' : undefined}
      data-nidoo-page=""
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute bottom-0 left-0 z-30 w-[18px] touch-none"
        style={{ top: 'calc(var(--sat) + 52px)' }}
        aria-hidden="true"
        onPointerDown={(e) => {
          bord.current = { x: e.clientX, t: performance.now(), id: e.pointerId, bouge: false }
          e.currentTarget.setPointerCapture(e.pointerId)
          setPose(true)
        }}
        onPointerMove={(e) => {
          const b = bord.current
          if (!b || b.id !== e.pointerId) return
          const d = Math.max(0, e.clientX - b.x)
          if (d > 6) b.bouge = true
          if (d > seuil() !== passe.current) {
            passe.current = d > seuil()
            cran()
          }
          setDx(d)
        }}
        onPointerUp={(e) => {
          const b = bord.current
          if (!b) return
          const d = Math.max(0, e.clientX - b.x)
          const vif = d / Math.max(1, performance.now() - b.t) > 0.5
          const part = b.bouge && (d > seuil() || (d > 30 && vif))
          if (!b.bouge) {
            // un simple toucher au bord : il va à ce qu'il y a dessous
            const moi = e.currentTarget
            moi.style.pointerEvents = 'none'
            const dessous = document.elementFromPoint(e.clientX, e.clientY)
            moi.style.pointerEvents = ''
            const cible = dessous instanceof HTMLElement ? dessous.closest<HTMLElement>('button, a[href], [role="button"], label') : null
            if (cible) {
              tap()
              cible.click()
            }
          }
          bord.current = null
          passe.current = false
          if (part) {
            tap()
            close.current()
            // la page n'a pas été fermée (une confirmation attend) : elle revient
            requestAnimationFrame(() => requestAnimationFrame(() => setDx(0)))
          } else setDx(0)
        }}
        onPointerCancel={lacher}
      />
      <div className={`barre-etat pointer-events-none absolute inset-x-0 top-0 z-30 transition-colors duration-200 ${soleil ? (scrolled ? 'bg-(--s0)' : '') : immersif && !scrolled ? '' : ciel ? 'bg-[#e9e0fb]' : 'bg-fond'}`} style={{ height: 'var(--sat)' }} aria-hidden="true" />
      <div
        // (Safari : la bande de l'heure reprend la couleur de la barre une fois la scène passée, voir bandeDuHaut.ts)
        data-bande={soleil ? '#F4EFFC' : ciel ? CIEL : immersif && scrolled ? '#F8F7FC' : undefined}
        className={`ios-topbar ${immersif ? 'barre-immersive' : ''} absolute inset-x-0 top-0 z-20 transition-[background-color,backdrop-filter,border-color] duration-200 ${ciel ? 'ciel-barre border-b border-transparent' : scrolled ? 'ios-toolbar-active' : 'border-b border-transparent'}`}
        data-posee={(ciel && (bouge || (compact && !tete))) || undefined}
        style={{ paddingTop: 'var(--sat)' }}
      >
        <div className="relative flex h-[52px] items-center justify-between pl-1.5 pr-4">
          <button
            onClick={() => {
              tap()
              onClose()
            }}
            type="button" aria-label={croixJeu ? 'Quitter la partie' : undefined}
            className={croixJeu ? 'jeu-barre-bouton relative z-10 ml-2 min-h-11 w-11 justify-center' : jeu ? 'jeu-barre-bouton relative z-10 ml-2 pl-1.5 pr-3.5' : 'presse verre cible relative z-10 ml-2.5 flex h-10 items-center rounded-full pl-1.5 pr-3.5 text-sous font-bold text-teinte-fonce'}
          >
            {croixJeu ? <X size={21} strokeWidth={2.8} aria-hidden="true" /> : <><ChevronLeft size={22} strokeWidth={jeu ? 3 : 2.6} className="-mr-0.5" aria-hidden="true" /> {back}</>}
          </button>
          {pastille && <h1 aria-hidden={scrolled || undefined} className={`verre absolute left-1/2 max-w-[46%] max-[359px]:hidden -translate-x-1/2 truncate rounded-full px-3.5 py-1.5 font-rond text-corps font-bold transition-opacity duration-200 ${scrolled ? 'opacity-0' : ''}`}>{title}</h1>}
          <p className={`${soleil && trailing ? 'page-jeu-titre min-w-0 flex-1 px-1.5' : soleil ? 'absolute inset-x-[100px]' : compact && !jeu ? 'absolute inset-x-[88px]' : guide && !trailing ? 'titre-souple' : trailing || title.length <= 16 ? 'barre-titre absolute inset-x-28 max-[359px]:inset-x-[90px]' : 'titre-souple' /* rien à droite : au milieu de l'écran, et un long titre s'étend à droite au lieu d'être coupé */} truncate text-center ${soleil ? `jeu-titre font-rond font-extrabold ${trailing ? 'text-[16px]' : 'text-[18px]'}` : jeu ? 'font-rond text-[17px] font-extrabold text-[#111]' : 'text-corps font-semibold max-[359px]:text-[14px]'} transition-opacity duration-200 ${scrolled || compact ? 'opacity-100' : 'opacity-0'}`} data-guide={guide && !trailing ? '' : undefined}><span>{title}</span></p>
          <div className="relative z-10 flex items-center gap-2">{guide && <BoutonGuide onClick={guide} />}{trailing}</div>
        </div>
      </div>
      <div
        ref={body}
        className={`no-bar absolute inset-x-0 bottom-0 isolate overflow-y-auto overscroll-contain ${compact ? 'flex flex-col' : ''} ${ciel ? 'ciel-derriere' : ''}`}
        style={{ top: immersif ? 0 : 'var(--sat)', paddingTop: immersif ? 0 : '52px', paddingBottom: compact ? 'calc(var(--sab) + 8px)' : 'calc(var(--sab) + 28px)' }}
        onScroll={(e) => { const y = e.currentTarget.scrollTop; setBouge(y > 8); setScrolled(y > (compact ? 4 : immersif ? 150 : 34)) }}
      >
        <CorpsDePage ciel={ciel} compact={compact}>
        {!compact && !immersif && (
          <header className={soleil ? undefined : 'ciel'} data-pose={posee || undefined}>
            <h1 ref={grandTitre} className={soleil ? 'soiree-contour px-5 pb-3 pt-2 font-rond text-grand font-extrabold tracking-[-0.8px] text-teinte-fonce' : 'titre-page px-5 pb-1.5 pt-2 font-rond'}>{title}</h1>
            {tete}
          </header>
        )}
        {/* une page compacte qui commence par une phrase : un seul bandeau, de l'heure jusque sous la première carte
            (Elisa, 25 déc. : « en haut on a deux barres ») */}
        {compact && ciel && tete && <header className="ciel shrink-0" data-pose>{tete}</header>}
        {children}
        </CorpsDePage>
      </div>
    </div>
  )
}

/** Une feuille ouverte depuis une autre (« Choisir une icône » dans « Nouvel événement ») se pose à côté d'elle, dans
 *  le même cadre, et non dans sa zone qui défile : sur iPhone, cette zone la coupait et la barre du haut de la
 *  première restait claire au-dessus du voile (Elisa, 4 déc. : « regarde la barre en haut »). */
const CadreDesFeuilles = createContext<(() => HTMLElement | null) | null>(null)
/** L'onglet d'où vient la feuille (et celles ouvertes par-dessus elle) : posée sur l'écran entier, elle se cache quand
 *  cet onglet n'est plus à l'écran (un widget ou une notification mène ailleurs), comme quand elle était dedans. */
const OngletDesFeuilles = createContext<Element | null>(null)

// Les portails sortent du conteneur masqué. Suspendre aussi leurs dialogues
// et leur gestion du focus, sans démonter les champs ni perdre la saisie.
const PauseFeuilles = createContext(false)
export function FeuillesEnPause({ pause, children }: { pause: boolean; children: ReactNode }) {
  const parent = useContext(PauseFeuilles)
  return <PauseFeuilles.Provider value={parent || pause}>{children}</PauseFeuilles.Provider>
}

/** Cet onglet est-il parti (caché, ou en train de s'effacer) ? */
function useOngletParti(onglet: Element | null) {
  const parti = (o: Element | null) => !!o && (o.hasAttribute('hidden') || o.classList.contains('onglet-part'))
  const [p, setP] = useState(() => parti(onglet))
  useEffect(() => {
    if (!onglet) return
    const voir = () => setP(parti(onglet))
    voir()
    const mo = new MutationObserver(voir)
    mo.observe(onglet, { attributes: true, attributeFilter: ['hidden', 'class'] })
    return () => mo.disconnect()
  }, [onglet])
  return p
}

type ProprietesFeuille = Omit<Parameters<typeof FeuilleIci>[0], 'hors' | 'onglet'>

/** Feuille modale iOS : poignée, glisser vers le bas pour fermer. */
/** Dans le parcours d'arrivée (components/parcours.tsx), les feuilles gardent le ciel de la nuit : pas de page blanche qui
 *  surgit au milieu (Elisa, 17 déc. : « pas homogène niveau couleur »). */
export const DansLeParcours = createContext(false)

/** Pendant ce temps, ce qui grandit ou rapetisse dans une feuille a son propre mouvement (un étage qui s'ouvre, le clavier
 *  qui descend) : la feuille suit, image par image, au lieu de rejouer le sien par-dessus. */
let feuilleSuitJusqua = 0
const feuilleSuit = (ms: number) => { feuilleSuitJusqua = performance.now() + ms }

/** Un étage d'une feuille (le tiroir des stickers, le sticker choisi) qui s'ouvre et se ferme exactement au rythme du
 *  clavier d'iOS : le tiroir prend la place du clavier pendant qu'il descend, et le haut de la feuille ne bouge pas. Un
 *  étage qui s'ouvre pendant qu'un autre se ferme : la feuille va droit à sa nouvelle hauteur (Elisa, 23 déc. : « saut
 *  quand on met un sticker, ça passe de bas en haut »). `deborde` : la place (px) qu'une ombre peut prendre autour sans être
 *  coupée. Sert aussi hors d'une feuille, pour une ligne qui arrive pendant qu'on remplit : ce qui suit glisse au lieu de
 *  sauter. */
export function Etage({ ouvert, deborde = 0, children }: { ouvert: boolean; deborde?: number; children: ReactNode }) {
  const dernier = useRef<ReactNode>(null)
  if (ouvert) dernier.current = children
  const [reste, setReste] = useState(ouvert)
  const debut = useRef(true)
  useLayoutEffect(() => {
    if (debut.current) return void (debut.current = false)
    feuilleSuit(420)
    if (ouvert) return setReste(true)
    const t = window.setTimeout(() => setReste(false), animationsCalmes() ? 0 : 340)
    return () => window.clearTimeout(t)
  }, [ouvert])
  return (
    // @ts-expect-error l'attribut inert est connu des navigateurs, pas encore des types de React 18
    <div data-sans-place="" className="etage" data-ouvert={ouvert || undefined} aria-hidden={!ouvert || undefined} inert={ouvert ? undefined : ''}>
      <div className="min-h-0 overflow-hidden" style={deborde ? { marginInline: -deborde, paddingInline: deborde, marginBottom: -deborde, paddingBottom: deborde } : undefined}>{ouvert || reste ? dernier.current : null}</div>
    </div>
  )
}

export function Sheet(props: ProprietesFeuille) {
  // dans une autre feuille, on se pose dans son cadre ; sinon on regarde d'abord où on serait posée (avant d'afficher
  // quoi que ce soit : rien ne bouge à l'écran)
  const cadreParent = useContext(CadreDesFeuilles)
  const dansUneFeuille = !!cadreParent
  const ongletParent = useContext(OngletDesFeuilles)
  const ancre = useRef<HTMLSpanElement>(null)
  const [hors, setHors] = useState<HTMLElement | null | undefined>(dansUneFeuille ? null : undefined)
  const [onglet, setOnglet] = useState<Element | null>(ongletParent)
  useLayoutEffect(() => {
    if (hors !== undefined) return
    setOnglet(ancre.current?.closest('[data-tab]') ?? null)
    // ouverte depuis un onglet : posée sur l'écran entier, comme les visionneuses (surEcran), au-dessus de la barre des
    // onglets. Restée dans l'onglet, la barre passait devant elle sur iPhone et ses boutons ne répondaient plus (Elisa,
    // 20 déc. : « Modifier la liste », « Quelle liste ? », la fiche d'un événement, « Masquer la liste » sans réaction).
    const ecran = ancre.current?.closest('.nidoo-panes')?.closest<HTMLElement>('.app-frame')
    setHors(ecran ?? cadreHorsDefilement<HTMLElement>(ancre.current, getComputedStyle, document.body))
  }, [hors])
  // ouverte en même temps que celle du dessous : on attend que celle-là soit posée. Sans son cadre, on s'ouvrait dedans, au
  // milieu de ce qu'elle fait défiler : deux titres, deux croix, et notre bouton sous le sien (Elisa, 27 déc.)
  const [prete, setPrete] = useState(() => !cadreParent || !!cadreParent())
  useLayoutEffect(() => { if (!prete) setPrete(true) }, [prete])
  if (hors === undefined || !prete) return <span ref={ancre} hidden />
  return <FeuilleIci {...props} hors={hors} onglet={onglet} />
}

function FeuilleIci({ title, croixJeu, onClose, children, tall = false, footer, cacherBasAuClavier = false, ferme = false, action, retour, guide, enTete, sansFilet = false, sombre = false, aCote, lieu, rapide = false, basCompact = false, contenuStable = false, hors, onglet }: {
  /** le cadre hors de la zone qui défile (voir cadreHorsDefilement), ou null pour rester où elle est */
  hors: HTMLElement | null
  /** l'onglet d'où elle vient : elle se cache quand il n'est plus à l'écran */
  onglet: Element | null; croixJeu?: boolean; title: string; onClose: () => void; children: ReactNode; tall?: boolean; footer?: ReactNode
  /** Le bouton principal en haut à droite (« Publier ») : la croix passe alors à gauche, comme dans iOS. */
  action?: ReactNode
  /** Ce qu'elle montre a son guide : le « ? », à côté de la croix. */
  guide?: () => void
  /** À la place du titre écrit : un choix qui le dit déjà (« Dépense | Remboursement »). `title` reste lu à voix haute. */
  enTete?: ReactNode
  /** Une étape dans la même feuille (Elisa, 3 déc. : « éviter les deux fenêtres superposées ») : la flèche, à gauche du
   *  titre, ramène à ce qu'on regardait ; la croix ferme toujours tout. (Pas avec `action`, qui prend la gauche.) */
  retour?: () => void
  /** Le bouton du bas se cache quand le clavier est ouvert (une fiche à remplir : il ne masque plus le champ). */
  cacherBasAuClavier?: boolean
  /** La feuille redescend en douceur (après un envoi réussi), avant d'être retirée par son parent. */
  ferme?: boolean
  /** Pas de trait au-dessus du bas de la feuille, même quand il reste de quoi lire dessous (« Nouvelle publication » :
   *  Elisa, 6 déc. : « j'aime pas les deux traits »). */
  sansFilet?: boolean
  /** Une feuille de nuit, sombre et tamisée (« Les nuits de Lou » : rien qui éblouisse à 3 h du matin). */
  sombre?: boolean
  /** En petit, juste à côté du titre (« Pour Lou · Changer ») */
  aCote?: ReactNode
  /** Où on en était dans la feuille : quand elle revient (on a fermé « Modifier »), on la retrouve au même endroit. */
  lieu?: MutableRefObject<number>
  /** Ouverture rapide : montée plus courte et pas de fondu en cascade des blocs par-dessus (Elisa, 27 déc. :
   *  la feuille « Une petite attention » semblait lente, dernier bloc visible à ~0,62 s). */
  rapide?: boolean
  /** Marge réduite sous une fiche de consultation, en gardant la zone sûre iPhone. */
  basCompact?: boolean; /** La photo est préparée derrière son viseur : ne pas animer à nouveau sa taille. */ contenuStable?: boolean }) {
  const nuit = useContext(DansLeParcours)
  const [dy, setDy] = useState(0)
  const [contentScrolled, setContentScrolled] = useState(false)
  // une feuille à étapes : son titre change en fondu, à l'aller comme au retour (les autres ne bougent pas)
  const etapes = useRef(false)
  if (retour) etapes.current = true
  // il reste de quoi lire sous le bouton du bas : un trait léger le dit
  const [dessous, setDessous] = useState(false)
  const defile = useRef<HTMLDivElement>(null)
  const contenu = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const box = defile.current
    if (!box) return
    const voir = () => {
      // la zone a grandi (clavier fermé, bouton du bas revenu) : jamais de vide sous le contenu
      const max = Math.max(0, box.scrollHeight - box.clientHeight)
      if (box.scrollTop > max + 1) box.scrollTop = max
      if (footer) setDessous(box.scrollHeight - box.scrollTop - box.clientHeight > 6)
    }
    voir()
    const ro = new ResizeObserver(voir)
    ro.observe(box)
    if (contenu.current) ro.observe(contenu.current)
    return () => ro.disconnect()
  }, [footer])
  const dragStarted = useRef(0)
  const start = useRef<number | null>(null)
  const root = useRef<HTMLDivElement>(null)
  // dans une autre feuille : on se pose dans son cadre à elle (choisi une fois pour toutes, sans remonter la feuille)
  const cadreParent = useContext(CadreDesFeuilles)
  const cadre = useRef<HTMLElement | null | undefined>(undefined)
  if (cadre.current === undefined) cadre.current = cadreParent?.() ?? hors ?? null
  const [monCadre] = useState(() => cadreParent ?? (() => root.current?.parentElement ?? null))
  // prend-elle la place d'une feuille qui vient de partir, dans le même geste ? (décidé une fois, à la naissance)
  const [relais] = useState(() => {
    const r = feuilleQuiPart
    if (!r || r.repris) return null
    r.repris = true
    feuilleQuiPart = null
    return r
  })
  const panel = useRef<HTMLDivElement>(null)
  // Ce qui grandit ou rapetisse dans la feuille (une lecture qui remplit les champs, une section qui s'ouvre) : la
  // feuille glisse d'une hauteur à l'autre au lieu de sauter (Elisa, 15 déc. : « vérifie que rien ne saute »). On suit
  // son contenu et son bas ; ce qui ne vient que du cadre (le clavier) garde sa propre transition.
  const contenuSuivi = useRef<HTMLDivElement | null>(null)
  // la dernière hauteur vue, et le suivi lui-même : il dure autant que la feuille (le bas qui apparaît ou disparaît s'y
  // ajoute ou s'en retire sans tout recommencer, sinon le glissé en cours s'arrêterait net)
  const hauteurVue = useRef(-1)
  const animHauteur = useRef<Glisse | null>(null)
  const suivi = useRef<ResizeObserver | null>(null)
  const bas = useRef<HTMLDivElement | null>(null)
  const basSuivi = useCallback((el: HTMLDivElement | null) => {
    if (bas.current && bas.current !== el) suivi.current?.unobserve(bas.current)
    bas.current = el
    if (el) suivi.current?.observe(el)
  }, [])
  useEffect(() => {
    const p = panel.current
    const c = contenuSuivi.current
    if (contenuStable || !p || !c || typeof ResizeObserver === 'undefined') return
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    // le cadre bouge (le clavier monte ou descend) : la feuille le suit, sans glisser en plus. Le bouton du bas qui revient en
    // même temps passait pour du contenu : elle tombait de 190 px puis remontait (Elisa, 27 déc. : « saut quand je clique sur
    // valider du clavier »).
    let cadreVu = root.current?.clientHeight ?? 0, cadreBouge = -1000
    const ro = new ResizeObserver((entrees) => {
      const glisse = animHauteur.current, cadreIci = root.current?.clientHeight ?? 0
      if (Math.abs(cadreIci - cadreVu) > 0.5) { cadreVu = cadreIci; cadreBouge = performance.now() }
      if (performance.now() - cadreBouge < 160) { if (glisse?.anim.playState === 'running') glisse.anim.cancel(); hauteurVue.current = p.getBoundingClientRect().height; return }
      const duContenu = entrees.some((e) => e.target !== p)
      const enCours = glisse?.anim.playState === 'running'
      if (enCours && !duContenu) return
      // la hauteur affichée à l'instant (pendant un glissé, celle du glissé), puis la nouvelle, naturelle
      const avant = enCours ? p.getBoundingClientRect().height : hauteurVue.current
      const temps = Number(glisse?.anim.currentTime ?? 0)
      if (enCours) glisse!.anim.cancel()
      const apres = p.getBoundingClientRect().height
      hauteurVue.current = apres
      if (performance.now() < feuilleSuitJusqua) return
      if (!duContenu || avant < 0 || reduit || Math.abs(apres - avant) < 2) return
      animHauteur.current = glisserHauteur(p, avant, apres, enCours ? { glisse: glisse!, temps } : null)
    })
    ro.observe(p)
    ro.observe(c)
    if (bas.current) ro.observe(bas.current)
    suivi.current = ro
    return () => { ro.disconnect(); suivi.current = null; animHauteur.current?.anim.cancel() }
  }, [])
  // le relais : la feuille d'avant s'efface sans redescendre ; celle-ci, déjà là, glisse seulement de sa hauteur à la sienne.
  // Un vrai fondu entre les deux (Elisa, 26 déc. : « quand on clique sur modifier et sur la croix, ça saute ») : l'image de
  // l'ancienne est posée sur la nouvelle, et s'efface ; avant, tout disparaissait d'un coup puis revenait bloc par bloc.
  useLayoutEffect(() => {
    if (!relais) return
    const p = panel.current
    const reduit = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const h = p?.getBoundingClientRect().height ?? 0
    const ancienne = relais.copie?.children[1] as HTMLElement | undefined
    if (p && ancienne && !reduit) {
      const y = ancienne.querySelector('.nidoo-sheet-scroll')?.scrollTop ?? 0
      ancienne.getAnimations?.().forEach((a) => a.cancel())
      ancienne.setAttribute('inert', '')
      ancienne.className = `${ancienne.className.replace(/\b(relative|anim-monte|feuille-relais)\b/g, '')} feuille-ancienne`
      ancienne.style.cssText += `;height:${relais.hauteur}px;transform:none;transition:none`
      p.appendChild(ancienne)
      const z = ancienne.querySelector('.nidoo-sheet-scroll')
      if (z && y) z.scrollTop = y
      const a = ancienne.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in-out', fill: 'forwards' })
      a.onfinish = a.oncancel = () => ancienne.remove()
    }
    relais.copie?.remove()
    if (!p) return
    hauteurVue.current = h
    if (reduit || Math.abs(h - relais.hauteur) < 2) return
    animHauteur.current = glisserHauteur(p, relais.hauteur, h)
  }, [relais])
  // on revient où on en était (pendant le glissé d'une hauteur à l'autre, la place change : on y reste)
  useLayoutEffect(() => {
    const b = defile.current
    const y = lieu?.current ?? 0
    if (!b || !y) return
    let f = 0
    const fin = performance.now() + (relais ? 320 : 0)
    const va = () => { b.scrollTop = y; if (performance.now() < fin) f = requestAnimationFrame(va) }
    const stop = () => cancelAnimationFrame(f)
    va()
    b.addEventListener('touchstart', stop, { once: true, passive: true })
    return () => { stop(); b.removeEventListener('touchstart', stop) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const close = useRef(onClose)
  close.current = onClose
  const pause = useContext(PauseFeuilles)
  const cachee = useOngletParti(onglet) || pause
  useEffect(() => {
    if (cachee) return
    if (root.current && panel.current) {
      const liberer = verrouillerDerriere(root.current)
      const focus = encadrerFocus(root.current, panel.current, () => close.current())
      return () => { liberer(); focus() }
    }
  }, [cachee])
  // en partant, la feuille redescend et le voile s'efface (voir laisserFantome) ; pas si elle est déjà redescendue
  const ne = useRef(performance.now())
  const dejaPartie = useRef(ferme)
  dejaPartie.current = ferme
  useLayoutEffect(
    () => () => {
      if (dejaPartie.current) return
      const el = root.current
      const r: Relais = { hauteur: panel.current?.getBoundingClientRect().height ?? 0, repris: false }
      feuilleQuiPart = r
      // une autre feuille a jusqu'à l'image suivante pour prendre le relais
      requestAnimationFrame(() => { if (feuilleQuiPart === r) feuilleQuiPart = null })
      r.copie = laisserFantome(el, ne.current, (c) => {
        const voile = c.children[0] as HTMLElement | undefined
        const feuille = c.children[1] as HTMLElement | undefined
        // (la page change dessous : le voile la laisse tout de suite claire, au lieu de la montrer grise)
        voile?.animate([{ opacity: getComputedStyle(voile).opacity }, { opacity: 0 }], dessousChange() ? { ...DEPART, duration: 110 } : DEPART)
        faireSortir(c, feuille, [{ transform: feuille?.style.transform || 'translateY(0)' }, { transform: 'translateY(calc(100% + 24px))' }])
      })
    },
    [],
  )
  // le seuil passé en tirant : un cran sous le doigt (« si tu lâches, ça se ferme »), et un autre si on remonte
  const passe = useRef(false)
  const tirer = (y: number) => {
    const d = Math.max(0, y)
    if (d > 110 !== passe.current) {
      passe.current = d > 110
      cran()
    }
    setDy(d)
  }
  const end = (e: {clientY: number}) => {
    passe.current = false
    const distance = start.current === null ? 0 : Math.max(0,e.clientY - start.current)
    const velocity = distance / Math.max(1,performance.now() - dragStarted.current)
    if (distance > 110 || (distance > 40 && velocity > .65)) close.current()
    start.current = null
    setDy(0)
  }
  const feuille = (
    <div
      ref={root}
      data-nidoo-sheet=""
      data-sans-place={contenuStable ? "" : undefined}
      hidden={cachee || undefined}
      className={`absolute inset-0 z-40 flex flex-col justify-end ${ferme ? 'pointer-events-none' : ''}`}
      style={cachee ? { display: 'none' } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      // posée ailleurs dans la page, elle n'envoie pas ses formulaires à ceux de la feuille du dessous
      onSubmit={cadre.current ? (e) => e.stopPropagation() : undefined}
    >
      <button data-haptique="non" className={`feuille-voile ${relais ? '' : 'anim-fondu'} absolute inset-0 ${sombre || nuit ? 'bg-[#0B0C1C]/55' : 'bg-black/30'}`} style={{ opacity: ferme ? 0 : Math.max(0.3, 1 - dy / 400), transition: ferme ? `opacity ${DEPART.duration}ms ${DEPART.easing}` : undefined }} onClick={onClose} aria-label="Fermer" />
      <div
        ref={panel}
        tabIndex={-1}
        className={`ios-sheet ${relais ? 'feuille-relais' : 'anim-monte'} ${rapide ? 'feuille-rapide' : ''} relative outline-hidden flex flex-col rounded-t-feuille ${sombre ? 'feuille-sombre' : nuit ? 'feuille-parcours' : 'bg-fond text-encre'} ${tall ? 'h-[92%]' : 'max-h-[92%]'}`}
        style={{ paddingBottom: footer ? (basCompact ? 'calc(var(--sab) + 8px)' : 'calc(var(--sab) + 14px)') : 0, transform: ferme ? 'translateY(105%)' : dy ? `translateY(${dy}px)` : undefined, transition: ferme ? `transform ${DEPART.duration}ms ${DEPART.easing}` : start.current === null ? contenuStable ? 'transform 0.35s var(--ressort)' : 'transform 0.35s var(--ressort), padding-bottom 0.26s cubic-bezier(0.38, 0.7, 0.125, 1), height 0.26s cubic-bezier(0.38, 0.7, 0.125, 1), max-height 0.26s cubic-bezier(0.38, 0.7, 0.125, 1)' : 'none' }}
      >
        <div
          className={`sheet-header touch-none shrink-0 rounded-t-feuille ${contentScrolled ? 'sheet-header-scrolled' : ''}`}
          onPointerDown={(e) => {
            dragStarted.current = performance.now()
            start.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => start.current !== null && tirer(e.clientY - start.current)}
          onPointerUp={end}
          onPointerCancel={() => {start.current = null; passe.current = false; setDy(0)}}
        >
          {/* la poignée s'élargit et fonce sous le doigt : on voit qu'on tient la feuille */}
          <div className={`poignee mx-auto mt-[6px] h-[5px] rounded-full ${dy > 110 ? 'w-12 bg-brume' : dy > 0 ? 'w-11 bg-brume/70' : 'w-9 bg-pale'}`} />
          <div className={`relative flex ${basCompact ? 'min-h-[54px] py-1' : 'min-h-[60px] py-2'} items-center justify-center px-5`}>
            {retour && !action && (
              <button
                onClick={() => (tap(), retour())}
                onPointerDown={(e) => e.stopPropagation()}
                // (au-dessus du titre : long, il passait devant la flèche et la rendait muette)
                className="presse absolute left-2.5 z-[1] flex h-11 w-11 items-center justify-center rounded-full text-teinte"
                aria-label="Retour"
              >
                <ChevronLeft size={28} strokeWidth={2.4} />
              </button>
            )}
            {enTete ? <div className="min-w-0 flex-1 pr-[54px]" onPointerDown={(e) => e.stopPropagation()}>{enTete}</div> : aCote && !action ? (
              <div className="flex min-w-0 items-center justify-center gap-2 px-8">
                <h2 key={title} className={`min-w-0 truncate text-center text-corps font-semibold leading-snug ${etapes.current ? 'anim-fondu' : ''}`}>{title}</h2>
                <span className="contents" onPointerDown={(e) => e.stopPropagation()}>{aCote}</span>
              </div>
            ) : <h2 key={title} className={`text-center font-semibold leading-snug ${etapes.current ? 'anim-fondu' : ''} ${action ? 'truncate px-20 text-corps max-[359px]:px-[68px] max-[359px]:text-[14.5px]' : guide ? 'px-[98px] text-corps max-[359px]:px-[92px]' : 'px-12 text-corps'}`}>{title}</h2>}
            {guide && !action && <div className="absolute right-[66px] flex items-center" onPointerDown={(e) => e.stopPropagation()}><BoutonGuide onClick={guide} /></div>}
            <button
              onClick={onClose}
              onPointerDown={(e) => e.stopPropagation()}
              className={croixJeu ? 'jeu-barre-bouton absolute left-4 min-h-11 w-11 justify-center' : `presse absolute ${action ? 'left-4' : 'right-4'} flex h-11 w-11 items-center justify-center rounded-full glass-control text-encre/70`}
              aria-label="Fermer"
            >
              <X size={croixJeu ? 21 : 16} strokeWidth={2.8} />
            </button>
            {action && <div className="absolute right-5 flex items-center" onPointerDown={(e) => e.stopPropagation()}>{action}</div>}
          </div>
        </div>
        {/* de l'air sous le dernier champ : il ne colle plus au bouton du bas, même clavier ouvert (Elisa, 21 novembre).
            Sans bouton en bas, ce qu'on lit file jusqu'au bord de l'écran : la marge est dans la zone qui défile, plus sous elle, où
            elle tranchait la liste au-dessus d'une bande vide (Elisa, 27 déc. : « pas top la barre blanche en bas ») */}
        <div ref={defile} className={`nidoo-sheet-scroll no-bar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-0.5 ${footer ? (basCompact ? 'pb-2' : 'pb-8') : basCompact ? 'pb-[calc(var(--sab)+12px)]' : 'pb-[calc(var(--sab)+30px)]'}`} onScroll={e => { const b = e.currentTarget; if (lieu) lieu.current = b.scrollTop; setContentScrolled(b.scrollTop > 8); if (footer) setDessous(b.scrollHeight - b.scrollTop - b.clientHeight > 6) }}><div ref={(el) => { contenuSuivi.current = el; contenu.current = footer ? el : null }} className="flow-root">{children}</div></div>
        {footer && <div ref={basSuivi} className={`sheet-footer shrink-0 px-5 ${basCompact ? 'pt-2' : 'pt-4'} ${dessous && !sansFilet ? 'sheet-footer-dessous' : ''} ${sansFilet ? 'sheet-footer-fondu' : ''} ${cacherBasAuClavier ? 'sheet-footer-clavier' : ''}`}>{cacherBasAuClavier ? <div className="sheet-footer-dedans">{footer}</div> : footer}</div>}
      </div>
    </div>
  )
  const dedans = <OngletDesFeuilles.Provider value={onglet}><CadreDesFeuilles.Provider value={monCadre}>{feuille}</CadreDesFeuilles.Provider></OngletDesFeuilles.Provider>
  return cadre.current ? createPortal(dedans, cadre.current) : dedans
}

export function Btn({
  children, onClick, kind = 'plein', disabled, className = '', type = 'button', form, manque, onManque, neutreDesactive = false,
}: {
  children: ReactNode; onClick?: () => void; kind?: 'plein' | 'teinte' | 'gris' | 'blanc' | 'texte'; disabled?: boolean; className?: string; type?: 'button' | 'submit'; form?: string
  /** Ce qui manque pour pouvoir valider (« le nom de l'événement ») : le bouton a l'air grisé mais se touche, et le dit
   *  (Elisa, 21 novembre : « ne dit pas ce qu'il manque »). onManque : par exemple aller au champ à remplir. */
  manque?: string | null
  onManque?: () => void
  neutreDesactive?: boolean
}) {
  const styles = {
    plein: 'ios-primary text-white',
    teinte: 'bg-teinte-doux text-teinte-fonce',
    gris: 'bg-remplissage text-encre',
    blanc: 'bg-white text-teinte-fonce',
    texte: 'bg-transparent text-teinte-fonce',
  }[kind]
  const [dit, setDit] = useState(0)
  useEffect(() => {
    if (!dit) return
    const t = window.setTimeout(() => setDit(0), 2600)
    return () => window.clearTimeout(t)
  }, [dit])
  const incomplet = !disabled && !!manque
  return (
    <div className={`relative w-full ${kind === 'texte' ? 'min-w-0' : ''} ${className}`}>
      {incomplet && dit > 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 flex justify-center">
          <p key={dit} role="alert" className="anim-pop rounded-full bg-encre px-3.5 py-1.5 text-center text-note font-bold text-white shadow-[0_6px_16px_-6px_rgba(29,26,43,0.5)]">
            Il manque {manque}
          </p>
        </div>
      )}
      <button
        // une nouvelle clé seulement pour rejouer la secousse : sinon, le même bouton, dont la couleur glisse
        key={incomplet && dit ? `m${dit}` : 'ok'}
        type={type} form={form}
        onClick={() => {
          if (incomplet) {
            warn()
            setDit((d) => d + 1)
            onManque?.()
            return
          }
          // le retour sous le doigt vient de la couche « partout » (haptic.ts) : un toucher léger, sauf si l'action
          // donne déjà le sien (une réussite, un choc), pour ne jamais en sentir deux
          onClick?.()
        }}
        disabled={disabled}
        aria-disabled={incomplet || undefined}
        className={`presse btn-fondu flex leading-snug shrink-0 w-full items-center justify-center gap-2 ${kind === 'texte' ? 'min-h-11 h-full rounded-xl px-2 py-2 text-sous font-semibold [overflow-wrap:anywhere]' : 'min-h-[52px] rounded-full px-5 py-3 text-corps font-bold'} ${kind === 'plein' ? (neutreDesactive ? 'btn-desactive-neutre' : 'btn-desactive') : 'disabled:opacity-50'} ${incomplet ? 'btn-incomplet' : ''} ${incomplet && dit ? 'secoue' : ''} ${styles}`}
      >
        {children}
      </button>
    </div>
  )
}

export function Section({ title, hint, action, children, className = '' }: { title: string; hint?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-7 ${className}`}>
      <div className="flex items-baseline justify-between px-5">
        <h3 className="font-rond text-titre2">{title}</h3>
        {action}
      </div>
      {hint ? <p className="mb-2.5 px-5 text-note text-brume">{hint}</p> : <div className="mb-2.5" />}
      {children}
    </section>
  )
}

export function Lien({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="presse min-h-11 text-sous font-semibold text-teinte-fonce">
      {children}
    </button>
  )
}

/** Search stays in context and can be cancelled without leaving its screen. */
/** `onAnnuler` : la recherche se ferme avec « Annuler » (toujours visible), au lieu de seulement se vider. */
export function SearchField({value,onChange,placeholder='Rechercher',label=placeholder,onAnnuler,autoFocus=false,sansAnnuler=false}: {/** dans une feuille, qui a déjà sa croix */ sansAnnuler?:boolean;value:string;onChange:(value:string)=>void;placeholder?:string;label?:string;onAnnuler?:()=>void;autoFocus?:boolean}) {
  const input = useRef<HTMLInputElement>(null)
  const [editing,setEditing] = useState(false)
  useLayoutEffect(() => { if (autoFocus) input.current?.focus({ preventScroll: true }) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="ios-search mx-4 mb-5 flex items-center gap-3">
    <div className={`flex min-h-[46px] min-w-0 flex-1 items-center gap-2 rounded-[14px] bg-carte pl-3 transition-shadow duration-200 ${editing ? 'shadow-[inset_0_0_0_1.5px_#6840CC]' : 'shadow-[inset_0_0_0_1px_#E4DFF2]'}`}>
      <Search size={18} strokeWidth={2.2} className="shrink-0 text-brume" />
      <input ref={input} type="search" enterKeyHint="search" autoComplete="off" aria-label={label} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)} onFocus={()=>setEditing(true)} onKeyDown={e=>{if(e.key==='Enter') input.current?.blur();if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onChange('');setEditing(false);input.current?.blur();onAnnuler?.()}}} className="min-w-0 flex-1 appearance-none bg-transparent py-3 text-corps text-encre outline-hidden placeholder:text-brume" />
      {value ? <button aria-label="Effacer la recherche" onPointerDown={e=>e.preventDefault()} onClick={()=>{onChange('');input.current?.focus()}} className="flex h-11 w-11 shrink-0 items-center justify-center text-brume"><span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-brume text-white"><X size={12} strokeWidth={3} /></span></button> : <span className="w-3" />}
    </div>
    {!sansAnnuler && (editing || onAnnuler) && <button onPointerDown={e=>e.preventDefault()} onClick={()=>{onChange('');setEditing(false);input.current?.blur();onAnnuler?.()}} className="presse min-h-11 shrink-0 text-corps text-teinte-fonce">Annuler</button>}
  </div>
}

/** Ligne de liste groupée façon Réglages. */
/** Une couleur mêlée de blanc (vers > 0) ou de noir (vers < 0) : `nuance('#5AA3E0', 0.82)` = un fond pastel. */
export function nuance(hex: string, part: number): string {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join('') : h, 16)
  const cible = part > 0 ? 255 : 0
  const p = Math.abs(part)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => Math.round(x + (cible - x) * p))
  return `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`
}

export function Row({
  icon, tint = '#7A5AE0', label, hint, value, onClick, danger, chevron = true, last,
}: { icon?: ReactNode; tint?: string; label: string; hint?: string; value?: ReactNode; onClick?: () => void; danger?: boolean; chevron?: boolean; last?: boolean }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    // sous le doigt (la relecture du 6 déc.) : la pastille de l'icône se soulève, la flèche glisse vers la droite
    <Tag onClick={onClick} className={`flex w-full items-center gap-3 pl-4 text-left ${onClick ? 'presse-ligne ligne-glisse' : ''}`}>
      {icon && (
        // des fonds pastel et des pictogrammes plus foncés (Elisa, 3 déc. : « les icônes sont un peu trop colorées »)
        <span className="vignette flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px]" style={{ background: nuance(danger ? '#FF453A' : tint, 0.8), color: nuance(danger ? '#FF453A' : tint, -0.22) }}>
          {icon}
        </span>
      )}
      <span className={`ligne-trait flex min-h-[48px] min-w-0 flex-1 items-center gap-2 py-2 pr-4 ${last ? '' : 'border-b border-trait'}`}>
        <span className="min-w-0 flex-1">
          {/* le texte passe à la ligne plutôt que d'être coupé, même en texte agrandi sur un petit iPhone (les testeurs,
              4 déc. : « Partage de posi… ») */}
          <span className={`block wrap-break-word text-corps ${danger ? 'text-rouge' : ''}`}>{label}</span>
          {hint && <span className="block wrap-break-word text-note text-brume">{hint}</span>}
        </span>
        {value && <span className="max-w-[40%] shrink-0 truncate text-corps text-brume">{value}</span>}
        {onClick && chevron && <ChevronRight size={17} strokeWidth={2.6} className="fleche shrink-0 text-pale" />}
      </span>
    </Tag>
  )
}

export function Vide({ mochi, title, text, children }: { mochi: PoseMochi; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="mx-4 flex flex-col items-center rounded-groupe bg-carte px-6 pb-6 pt-7 text-center shadow-carte" style={{ backgroundImage: 'radial-gradient(ellipse 75% 55% at 50% 22%, #f1ebff, transparent)' }}>
      <MochiLa pose={mochi} />
      <p className="font-rond text-titre2">{title}</p>
      <p className="mt-1.5 text-sous text-brume">{text}</p>
      {children && <div className="mt-5 w-full max-w-[280px]">{children}</div>}
    </div>
  )
}

/** Une feuille ou une question est ouverte par-dessus la page : regardé seulement tant qu'un message est à l'écran. */
function useFeuilleOuverte(regarder: boolean): boolean {
  const [ouverte, setOuverte] = useState(false)
  useLayoutEffect(() => {
    if (!regarder) return setOuverte(false)
    const cadre = document.querySelector('.app-frame')
    const voir = () => setOuverte(!!cadre?.querySelector('.nidoo-panes > :not([hidden]) [data-nidoo-sheet]:not(.fantome), :scope > [role="alertdialog"], :scope > [data-nidoo-sheet]:not(.fantome, [hidden])'))
    voir()
    if (!cadre || typeof MutationObserver === 'undefined') return
    const o = new MutationObserver(voir)
    o.observe(cadre, { childList: true, subtree: true })
    return () => o.disconnect()
  }, [regarder])
  return ouverte
}

/** Notifications discrètes en haut d'écran, comme les bandeaux système. */
export function Toasts() {
  const { fermerToast } = useStore()
  const toasts = useBandeaux()
  // le bandeau se sent aussi : une erreur avertit ; une réussite ne vibre que si le geste n'a pas déjà eu son retour
  const sentis = useRef(new Set<number | string>())
  useEffect(() => {
    for (const t of toasts) {
      if (sentis.current.has(t.id)) continue
      sentis.current.add(t.id)
      if (t.tone === 'err') warn()
      else if (t.tone !== 'info' && !vientDeConfirmer()) success()
      // une réussite ne s'écrit plus : elle pétille (Elisa, 12 déc.)
      if (t.tone === 'ok' && !t.action && !animationsCalmes()) etincelles()
    }
  }, [toasts])
  // (avec un bouton, « Annuler », elle reste écrite : il faut pouvoir le toucher)
  const enEtoiles = (t: { tone: string; action?: unknown }) => t.tone === 'ok' && !t.action && !animationsCalmes()
  // retiré d'un endroit où on ne le voit pas se barrer (un événement ouvert depuis un album) : on peut l'annuler ici
  const retires = [...useRetraits().values()].filter((r) => r.bandeau && r.phase === 'attend')
  const feuille = useFeuilleOuverte(retires.length + toasts.length > 0)
  return (
    <div className={`nidoo-toasts ${feuille || retires.length || toasts.some((t) => t.action) ? 'en-haut' : ''} pointer-events-none absolute inset-x-0 z-70 flex flex-col items-center gap-2 px-5`} aria-live="polite">
      {/* VoiceOver entend toujours la réussite */}
      {toasts.filter(enEtoiles).map((t) => <span key={t.id} className="sr-only">{t.text}</span>)}
      {retires.map((r) => (
        // « Annuler » seul, sans le nom barré à côté (Elisa, 19 déc. : « le "une photo" ne me plaît pas ») ; VoiceOver
        // dit toujours ce qui a été retiré
        <div key={r.cle} data-vit className="anim-hud verre flex items-center rounded-full p-1">
          <BoutonAnnuler key={r.n} dit={`Retiré : ${r.bandeau}`} duree={r.duree} onClick={() => void reprendre(r.cle)} className="pointer-events-auto" />
        </div>
      ))}
      {toasts.filter((t) => !enEtoiles(t)).map((t) => (
        <div key={t.id} data-vit className="anim-hud verre flex min-h-[44px] max-w-full items-center gap-2.5 rounded-full py-2 pl-2.5 pr-4 text-sous font-semibold text-encre">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${t.tone === 'err' ? 'bg-rouge' : t.tone === 'info' ? 'bg-teinte' : 'bg-vert'}`}>
            {t.tone === 'err' ? <CircleAlert size={17} strokeWidth={2.6} /> : t.tone === 'info' ? <Info size={17} strokeWidth={2.6} /> : <Check size={17} strokeWidth={3} />}
          </span>
          <span className="min-w-0">{t.text}</span>
          {t.action && (
            <button
              onClick={() => {
                tap()
                t.action!.run()
                fermerToast(t.id)
              }}
              className="presse pointer-events-auto -my-1 -mr-2 ml-1 min-h-11 shrink-0 rounded-full bg-teinte-doux px-3.5 text-sous font-bold text-teinte-fonce"
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

/** Un nombre qui change sous les yeux (Elisa, 4 déc. : « améliorer les micro-interactions ») : le nouveau arrive d'en
 *  bas quand il monte, d'en haut quand il descend, avec un petit rebond. Au premier affichage, rien ne bouge. */
export function Nombre({ n, className = '' }: { n: number; className?: string }) {
  const avant = useRef(n)
  const [tour, setTour] = useState<{ k: number; sens: 'monte' | 'descend' } | null>(null)
  useEffect(() => {
    if (n === avant.current) return
    const sens = n > avant.current ? 'monte' : 'descend'
    avant.current = n
    setTour((t) => ({ k: (t?.k ?? 0) + 1, sens }))
  }, [n])
  return (
    <span key={tour?.k ?? 0} className={`inline-block tabular-nums ${tour ? (tour.sens === 'monte' ? 'chiffre-monte' : 'chiffre-descend') : ''} ${className}`}>
      {n}
    </span>
  )
}

/** De petits cœurs qui jaillissent autour d'un cœur qu'on vient de toucher (à poser dans un parent en `relative`).
 *  `tour` : un nombre qui change à chaque « j'aime » ; 0, rien. */
export function Eclat({ tour, couleur = '#E8457A' }: { tour: number; couleur?: string }) {
  if (!tour) return null
  return (
    <span key={tour} className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = ((i * 60 - 90) * Math.PI) / 180
        const r = i % 2 ? 17 : 22
        return (
          <svg
            key={i}
            viewBox="0 0 24 24"
            className="eclat absolute"
            style={{ '--ex': `${Math.cos(a) * r}px`, '--ey': `${Math.sin(a) * r}px`, color: couleur, width: i % 2 ? 7 : 9, height: i % 2 ? 7 : 9, animationDelay: `${i * 18}ms` } as CSSProperties}
          >
            <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.6C11.8 6.2 13.3 5 15.4 5 19 5 21.1 8.6 19.6 11.9 17.5 16.4 12 21 12 21z" />
          </svg>
        )
      })}
    </span>
  )
}

/** Une phrase qui change avec l'onglet : toutes sont posées à la même place, et l'une se fond dans l'autre. La ligne ne
 *  s'éteint pas, et la place de la plus longue est toujours gardée : rien ne bouge dessous (Elisa, 17 déc. : « ça flashe,
 *  ça saute »). */
export function PhraseQuiChange({ phrases, vue, className = '' }: { phrases: string[]; vue: string; className?: string }) {
  return (
    <span className={`grid min-w-0 items-center ${className}`}>
      {phrases.map((p) => <span key={p} aria-hidden={p !== vue} className={`col-start-1 row-start-1 min-w-0 transition-opacity duration-240 motion-reduce:transition-none ${p === vue ? '' : 'opacity-0'}`}>{p}</span>)}
    </span>
  )
}

/** `passage` : ces onglets changent ce qui est dessous ; l'ancien contenu se fond dans le nouveau, sur place
 *  (lib/mouvement.ts). Un sélecteur : seulement dans ce bloc-là. Sans lui (un simple réglage), rien ne bouge. */
type OngletSegment<T extends string> = { key: T; label: ReactNode; /** au-dessus du nom */ icone?: LucideIcon; /** ce qu'il reste dedans, dans un rond sur l'icône (rien à zéro) */ n?: number; /** ce que compte `n`, pour VoiceOver : « à acheter » */ dit?: string }

/** Une icône au-dessus du nom, et le nombre dans un rond sur l'icône (Elisa, 27 déc. : « c'est trop serré la barre du haut
 *  et mettre dans des ronds les chiffres » ; elle a choisi celle-ci parmi trois). Les cinq onglets ont la même largeur. */
function OngletIcone({ o, choisi }: { o: OngletSegment<string>; choisi: boolean }) {
  const Icone = o.icone!
  return (
    <span className="flex flex-col items-center gap-[3px]">
      <span className="relative flex h-[22px]">
        {/* l'opacité sur le dessin entier : en couleur transparente, les traits qui se croisent faisaient des points foncés */}
        <span key={choisi ? 'on' : 'off'} className={choisi ? 'onglet-saut' : 'inline-flex'}>
          <Icone size={22} strokeWidth={choisi ? 2.3 : 2.1} className={choisi ? 'text-teinte-fonce' : 'text-encre opacity-65'} aria-hidden="true" />
        </span>
        {!!o.n && (
          <span className={`absolute -top-[5px] left-3.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-teinte-doux px-1 text-[10.5px] font-extrabold tabular-nums leading-none text-teinte-fonce ring-2 ${choisi ? 'ring-white' : 'ring-[#f6f3fd]'}`}>
            <span aria-hidden="true">{o.n > 99 ? '99+' : <Nombre n={o.n} />}</span>
          </span>
        )}
      </span>
      <span className="onglet-nom whitespace-nowrap text-[12px] leading-[15px] max-[340px]:text-[11px] max-[340px]:tracking-[-0.35px]">
        {o.label}
        {!!o.n && <span className="sr-only"> {`${o.n} ${o.dit}`}</span>}
      </span>
    </span>
  )
}

export function Segments<T extends string>({ value, onChange: choisir, options, passage }: { value: T; onChange: (v: T) => void; options: OngletSegment<T>[]; passage?: boolean | string }) {
  const i = Math.max(0, options.findIndex((o) => o.key === value))
  const barre = useRef<HTMLDivElement>(null)
  const icones = options.every((o) => o.icone)
  const onChange = (v: T) => {
    if (!passage || v === value) return choisir(v)
    passerContenu(barre.current, () => choisir(v), { jusqua: typeof passage === 'string' ? passage : undefined })
  }
  return (
    <div ref={barre} className={`ios-segments relative isolate flex min-h-11 p-[3px] ${icones ? 'rounded-[26px]' : 'rounded-full'}`} role="tablist">
      <span
        className={`absolute bottom-[3px] top-[3px] ${icones ? 'rounded-[22px]' : 'rounded-full'} bg-white shadow-[0_2px_6px_rgba(29,26,43,0.08)] transition-transform duration-300`}
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${i * 100}%)`, transitionTimingFunction: 'var(--ressort)' }}
      />
      {options.map((o) => (
        <button
          key={o.key}
          role="tab"
          aria-selected={value === o.key}
          tabIndex={value === o.key ? 0 : -1}
          onKeyDown={(e) => {
            const current = options.findIndex((option) => option.key === o.key)
            const next = e.key === 'ArrowRight' ? (current + 1) % options.length : e.key === 'ArrowLeft' ? (current - 1 + options.length) % options.length : e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : -1
            if (next < 0) return
            e.preventDefault()
            onChange(options[next].key)
            const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
            tabs?.[next]?.focus()
          }}
          onClick={() => {
            select()
            onChange(o.key)
          }}
          // l'onglet choisi se lit d'un coup d'œil : en gras sur sa pastille blanche, les autres plus effacés (la relecture du 6 déc.) ;
          // sous le doigt, l'onglet s'enfonce un peu ; à cinq, chacun sur une ligne (« Homme » en gras passait à la ligne)
          className={`segment relative z-10 min-h-11 min-w-0 flex-1 ${icones ? 'rounded-[22px] pb-1.5 pt-[9px]' : 'rounded-full py-2'} text-note ${icones ? '' : options.length > 4 ? 'whitespace-nowrap px-1 max-[380px]:px-0.5 max-[380px]:text-[12.5px]' : options.length === 3 ? 'px-2 max-[380px]:px-0.5 max-[359px]:text-[13.5px] max-[359px]:tracking-[-0.02em]' : 'px-2 max-[380px]:px-1'} ${value === o.key ? 'font-bold text-encre' : icones ? 'font-medium text-encre/70' : 'font-medium text-encre/60'}`}
        >
          {icones ? <OngletIcone o={o} choisi={value === o.key} /> : o.label}
        </button>
      ))}
    </div>
  )
}

/** Les étoiles de la famille : quand le nombre change, il se compte sous les yeux et l'étoile saute (Elisa, 2 déc. :
 *  « les micro-interactions »). Au premier affichage, rien ne bouge. */
export function Etoiles({ n, taille = 23 }: { n: number; taille?: number }) {
  // les étoiles gagnées volent jusqu'ici (src/lib/envol.ts) : le nombre attend leur arrivée pour monter
  const { vu, saut } = useCompteur(n, 'etoiles')
  return (
    <>
      <span key={saut} data-cible="etoiles" className={saut ? 'etoile-saute inline-flex' : 'inline-flex'}>
        <Art name="picto-etoile" size={taille} />
      </span>{' '}
      <span className="tabular-nums">{vu}</span>
    </>
  )
}

/** Envolée d'illustrations, jouée quand une attention arrive ou part. */
export function Envol({ art = 'geste-coeur', count = 14 }: { art?: string; count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden" aria-hidden>
      {Array.from({ length: count }).map((_, i) => {
        const size = 30 + ((i * 7) % 26)
        const style = {
          left: `${4 + ((i * 53) % 86)}%`,
          bottom: '-60px',
          width: size,
          height: size,
          animation: `envol ${2.4 + ((i * 3) % 10) / 8}s ease-out ${i * 0.08}s both`,
          '--dx': `${((i * 37) % 80) - 40}px`,
          '--s': `${0.9 + ((i * 11) % 8) / 10}`,
          '--r': `${((i * 29) % 50) - 25}deg`,
        } as CSSProperties
        return <img key={i} src={`./art/${art}.webp`} alt="" className="absolute" style={style} />
      })}
    </div>
  )
}

/** Interrupteur iOS. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        select()
        onChange(!on)
      }}
      className={`interrupteur relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 ${on ? 'bg-teinte' : 'bg-[rgba(120,120,128,0.24)]'}`}
    >
      {/* comme dans Réglages : le pouce s'étire sous le doigt, puis file de l'autre côté */}
      <span className={`interrupteur-pouce absolute top-[2px] h-[27px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.11),0_1px_1px_rgba(0,0,0,0.04)] ${on ? 'est-on' : ''}`} />
    </button>
  )
}

// ───────── Feuille d'actions (menu et confirmation) ─────────

type Action = { label: string; destructive?: boolean
  /** Ce choix ouvre un fichier (« Choisir dans la photothèque ») : le champ caché qu'il déclenche. L'iPhone affiche
   *  alors son propre petit menu (Photothèque / Prendre une photo / Choisir le fichier), qu'une page web ne peut pas
   *  éviter : la feuille reste à l'écran derrière lui, et ne se referme qu'une fois le fichier choisi (Elisa, 14 déc. :
   *  « ça fait bizarre qu'il y ait "choisir la photothèque" en plein milieu, sans panneau, sans rien »). Le fichier
   *  arrive par le `onChange` du champ, comme d'habitude ; la promesse de `choisir` rend alors -1. */
  fichier?: { current: HTMLInputElement | null } }
type Ask = { title?: string; message?: string; actions: Action[]; resolve: (index: number) => void
  /** une question (oui ou non) : une petite fenêtre au milieu de l'écran, plus une feuille d'actions */
  confirmation?: { icone?: ReactNode; destructive?: boolean; jeu?: boolean; /** le deuxième choix, écrit à la place d'« Annuler » (toucher le voile : on reste) */ second?: boolean } }
let push: ((a: Ask) => void) | null = null

/** Le champ prend le clavier dès que sa fenêtre s'ouvre, sans faire défiler ce qu'il y a derrière : `autoFocus` sur
 *  un champ d'une feuille qui monte fait sauter la page du dessous (Elisa, 30 nov. : « quand on veut renommer
 *  l'album, il y a un flash »). */
export function useFocusPose<T extends HTMLElement>(actif = true) {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (!actif) return
    // une feuille se pose d'abord (elle regarde où elle sera), puis montre son contenu : le champ peut ne pas être
    // encore là. On l'attend quelques images, au lieu de laisser la feuille sans curseur.
    let images = 0
    let f = 0
    const poser = () => {
      const el = ref.current
      if (el?.isConnected) return void el.focus({ preventScroll: true })
      if (++images < 20) f = requestAnimationFrame(poser)
    }
    poser()
    return () => cancelAnimationFrame(f)
  }, [actif])
  return ref
}

/** Comme `autoFocus`, pour un champ qui arrive avec sa fenêtre (`ref={focusSansDefiler}`), mais la page du dessous ne
 *  bouge pas : « Lien », dans le fil, faisait sauter toutes les publications de 440 px sous la feuille qui montait. */
export const focusSansDefiler = (el: HTMLElement | null) => { el?.focus({ preventScroll: true }) }

/** La dernière façon d'agir : au clavier (Tab, flèches) ou au doigt. Une feuille d'actions ouverte au doigt ne pose
 *  plus le focus sur son premier bouton : sur l'iPhone, il s'y dessinait l'anneau violet du clavier, coupé en deux
 *  barres au-dessus et au-dessous de « Plans » (Elisa, 19 déc. : « pourquoi il y a cette barre »). */
let auClavier = false
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) auClavier = true
  }, true)
  window.addEventListener('pointerdown', () => {
    auClavier = false
  }, true)
}

/** Propose plusieurs actions dans une feuille iOS ; renvoie l'indice choisi, ou -1 si annulé. */
export function choisir(o: Omit<Ask, 'resolve'>): Promise<number> {
  // une feuille d'actions ouverte pendant qu'on écrit : le clavier se range d'abord, puis elle monte (plus de flash
  // où les deux bougent en même temps, partout dans l'appli)
  return clavierRange().then(() => new Promise<number>((resolve) => {
    if (!push) return resolve(-1)
    push({ ...o, resolve })
  }))
}

/** Demande une confirmation (Elisa, 2 déc. : « cette confirmation native iOS tranche un peu trop avec le design doux
 *  de Nidoo ») : une petite fenêtre au milieu de l'écran — une icône si elle aide, la question, une phrase courte, le
 *  bouton qui fait (violet ; rouge seulement pour ce qui efface) et « Annuler », en texte. Les menus (« ··· ») restent
 *  des feuilles d'actions, en bas. */
export async function confirmer(o: { title: string; message?: string; confirm: string; destructive?: boolean; icone?: ReactNode; /** dans une partie : la fenêtre au style BD des jeux (Elisa, 12 déc.) */ jeu?: boolean }): Promise<boolean> {
  if (!push) return window.confirm(o.title)
  // l'alerte ne se sent que pour ce qui efface
  if (o.destructive) warn()
  const icone = o.icone ?? (o.destructive ? <Trash2 size={24} strokeWidth={2.3} /> : undefined)
  return (await choisir({ title: o.title, message: o.message, actions: [{ label: o.confirm, destructive: o.destructive }], confirmation: { icone, destructive: o.destructive, jeu: o.jeu } })) === 0
}

export function ActionSheetHost() {
  const [ask, setAsk] = useState<Ask | null>(null)
  // en partant, le voile s'efface doucement pendant que la fenêtre suivante (une feuille, une confirmation) monte :
  // l'écran ne s'éclaire plus d'un coup entre les deux (Elisa, 30 nov. : « quand on veut renommer l'album, il y a un
  // flash »)
  const [sortie, setSortie] = useState(false)
  const [enchainee, setEnchainee] = useState(false)
  const minuteur = useRef<number | undefined>(undefined)
  const sortieRef = useRef(false)
  useEffect(() => {
    push = (a) => {
      window.clearTimeout(minuteur.current)
      // une deuxième feuille d'actions juste après la première (une confirmation) : son voile est déjà là
      setEnchainee(sortieRef.current)
      sortieRef.current = false
      setSortie(false)
      setAsk(a)
    }
    return () => {
      push = null
      window.clearTimeout(minuteur.current)
    }
  }, [])
  const dialog = useRef<HTMLDivElement>(null)
  // un choix de fichier en attente (le menu de l'iPhone est ouvert par-dessus la feuille) : de quoi cesser d'écouter
  const fichierAttendu = useRef<(() => void) | null>(null)
  // Une confirmation au-dessus d'une feuille : un seul voile, le même partout (Elisa, 3 déc. : « assombrir uniformément
  // l'arrière-plan ») — celui de la feuille s'efface le temps de la question (index.css, .confirmation-ouverte).
  const question = !!ask?.confirmation && !sortie
  useEffect(() => {
    const html = document.documentElement
    if (html.classList.contains('confirmation-ouverte') === question) return
    html.classList.add('voile-en-fondu')
    html.classList.toggle('confirmation-ouverte', question)
    const t = window.setTimeout(() => html.classList.remove('voile-en-fondu'), 320)
    return () => window.clearTimeout(t)
  }, [question])
  useEffect(() => () => document.documentElement.classList.remove('confirmation-ouverte', 'voile-en-fondu'), [])
  useEffect(() => {
    if (!ask) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const controls = () => Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not([tabindex="-1"])') ?? [])
    // au clavier : le focus va au premier bouton (une confirmation qui efface : sur « Annuler », pas sur « Supprimer »).
    // Au doigt : sur la fenêtre elle-même (VoiceOver lit son titre), sans anneau sur un bouton.
    const frame = requestAnimationFrame(() => (auClavier ? dialog.current?.querySelector<HTMLButtonElement>('[data-premier]') ?? controls()[0] : dialog.current)?.focus({preventScroll:true}))
    const cancel = () => {ask.resolve(-1); setAsk(null)}
    const onKey = (e: KeyboardEvent) => {
      if(e.key === 'Escape') {e.preventDefault(); cancel(); return}
      if(e.key !== 'Tab') return
      const list = controls(), first = list[0], last = list[list.length - 1]
      if(document.activeElement === dialog.current) {e.preventDefault(); (e.shiftKey ? last : first)?.focus(); return}
      if(e.shiftKey && document.activeElement === first) {e.preventDefault(); last?.focus()}
      else if(!e.shiftKey && document.activeElement === last) {e.preventDefault(); first?.focus()}
    }
    window.addEventListener('keydown',onKey)
    const cadre = dialog.current
    return () => {cancelAnimationFrame(frame);window.removeEventListener('keydown',onKey);fichierAttendu.current?.();rendreFocus(previous, cadre)}
  }, [ask])
  if (!ask) return null
  const done = (i: number) => {
    if (sortieRef.current) return
    fichierAttendu.current?.()
    sortieRef.current = true
    setSortie(true)
    ask.resolve(i)
    minuteur.current = window.setTimeout(() => {
      if (!sortieRef.current) return
      sortieRef.current = false
      setSortie(false)
      setAsk(null)
    }, 300)
  }
  /** Un choix qui ouvre un fichier : on déclenche le champ sans fermer la feuille, et on attend le fichier.
   *  Dans l'appli iPhone qui sait ouvrir la photothèque d'Apple directement, plus de petit menu d'iOS : la feuille
   *  se referme et la photothèque monte à sa place. */
  const ouvrirFichier = (champ: HTMLInputElement) => {
    if (photothequeDirecte(champ)) {
      done(-1)
      ouvrirChoixPhoto(champ)
      return
    }
    fichierAttendu.current?.()
    const recu = () => { fichierAttendu.current?.(); done(-1) }
    fichierAttendu.current = () => { champ.removeEventListener('change', recu); fichierAttendu.current = null }
    champ.addEventListener('change', recu)
    champ.click()
  }
  const conf = ask.confirmation
  if (conf?.jeu) {
    const action = ask.actions[0]
    return (
      <div ref={dialog} tabIndex={-1} className={`absolute inset-0 z-60 outline-hidden flex items-center justify-center px-7 ${sortie ? 'pointer-events-none' : ''}`} style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }} role="alertdialog" aria-modal="true" aria-labelledby="confirmation-titre" aria-describedby={ask.message ? 'confirmation-texte' : undefined}>
        <button data-haptique="non" className={`${sortie ? 'anim-efface' : enchainee ? '' : 'anim-fondu'} absolute inset-0 bg-[#31224e]/30`} onClick={() => done(-1)} tabIndex={-1} aria-label="Annuler" />
        <div className={`${sortie ? 'dialogue-sort' : 'dialogue-entre'} jeu-dialogue relative w-full max-w-[310px] px-5 pb-5 pt-6 text-center`}>
          {conf.icone && <span className="jeu-dialogue-icone mx-auto mb-3 flex h-14 w-14 items-center justify-center" aria-hidden="true">{conf.icone}</span>}
          <p id="confirmation-titre" className="font-rond text-[22px] font-extrabold leading-7 text-encre">{ask.title}</p>
          {ask.message && <p id="confirmation-texte" className="mt-1 text-sous font-semibold text-brume">{ask.message}</p>}
          <div className="mt-5 flex gap-2.5">
            <button data-premier onClick={() => done(-1)} className="jeu-dialogue-bouton flex-1 bg-[#fff]">Rester</button>
            <button data-haptique={conf.destructive ? 'alerte' : undefined} onClick={() => done(0)} className={`jeu-dialogue-bouton flex-1 ${conf.destructive ? 'jeu-dialogue-rouge' : 'bg-[#E9E0FA]'}`}>{action?.label}</button>
          </div>
        </div>
      </div>
    )
  }
  if (conf) {
    const action = ask.actions[0]
    return (
      <div ref={dialog} tabIndex={-1} className={`absolute inset-0 z-60 outline-hidden flex items-center justify-center px-7 ${sortie ? 'pointer-events-none' : ''}`} style={{ paddingTop: 'var(--sat)', paddingBottom: 'var(--sab)' }} role="alertdialog" aria-modal="true" aria-labelledby="confirmation-titre" aria-describedby={ask.message ? 'confirmation-texte' : undefined}>
        <button data-haptique="non" className={`${sortie ? 'anim-efface' : enchainee ? '' : 'anim-fondu'} absolute inset-0 bg-black/30`} onClick={() => done(-1)} tabIndex={-1} aria-label="Annuler" />
        {/* (Elisa, 3 déc. : « un peu trop imposante pour une simple confirmation » : plus petite, moins d'air, une
            petite icône, un bouton sans ombre) */}
        <div className={`${sortie ? 'dialogue-sort' : 'dialogue-entre'} relative w-full max-w-[310px] rounded-[24px] bg-carte px-5 pb-1.5 pt-5 text-center shadow-[0_20px_50px_-24px_rgba(29,26,43,0.5)]`}>
          {conf.icone && (
            <span className={`mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full [&_svg]:h-[19px] [&_svg]:w-[19px] ${conf.destructive ? 'bg-[#FDE8EC] text-rouge' : 'bg-teinte-doux text-teinte-fonce'}`} aria-hidden="true">
              {conf.icone}
            </span>
          )}
          <p id="confirmation-titre" className="font-rond text-[19px] font-bold leading-6">{ask.title}</p>
          {ask.message && <p id="confirmation-texte" className="mt-1 max-h-[34dvh] overflow-y-auto whitespace-pre-line wrap-anywhere text-note text-brume">{ask.message}</p>}
          <button
            data-haptique={conf.destructive ? 'alerte' : undefined}
            onClick={() => done(0)}
            style={{ boxShadow: 'none' }}
            className={`presse mt-4 flex min-h-[46px] w-full items-center justify-center rounded-full px-5 py-2.5 text-corps font-bold leading-snug text-white ${conf.destructive ? 'bg-rouge' : 'ios-primary'}`}
          >
            {action?.label}
          </button>
          <button data-premier={conf.destructive || undefined} onClick={() => done(conf.second ? 1 : -1)} className="presse min-h-11 w-full rounded-full text-sous font-semibold text-brume">
            {(conf.second && ask.actions[1]?.label) || 'Annuler'}
          </button>
        </div>
      </div>
    )
  }
  return (
    <div ref={dialog} tabIndex={-1} className={`absolute inset-0 z-60 outline-hidden flex flex-col justify-end px-2.5 ${sortie ? 'pointer-events-none' : ''}`} style={{ paddingBottom: 'calc(var(--sab) + 10px)' }} role="alertdialog" aria-modal="true" aria-label={ask.title ?? 'Actions'}>
      <button data-haptique="non" className={`${sortie ? 'anim-efface' : enchainee ? '' : 'anim-fondu'} absolute inset-0 bg-black/30`} onClick={() => done(-1)} tabIndex={-1} aria-label="Annuler" />
      <div className={`${sortie ? 'anim-descend' : 'anim-monte'} feuille-actions relative`}>
        <div className="verre overflow-hidden rounded-[26px] bg-white/85">
          {(ask.title || ask.message) && (
            <div className="border-b border-trait px-5 py-3.5 text-center">
              {ask.title && <p className="wrap-anywhere text-note font-semibold text-brume">{ask.title}</p>}
              {ask.message && <p className="mt-0.5 max-h-[34dvh] overflow-y-auto whitespace-pre-line wrap-anywhere text-note text-brume">{ask.message}</p>}
            </div>
          )}
          {ask.actions.map((a, i) => (
            <button key={a.label} data-haptique={a.destructive ? 'alerte' : undefined} onClick={() => (a.fichier?.current ? ouvrirFichier(a.fichier.current) : done(i))} className={`presse-ligne h-[56px] w-full text-titre3 font-normal ${i > 0 ? 'border-t border-trait' : ''} ${a.destructive ? 'text-rouge' : 'text-teinte'}`}>
              {a.label}
            </button>
          ))}
        </div>
        <button onClick={() => done(-1)} className="presse-ligne verre mt-2 h-[56px] w-full rounded-[26px] bg-white text-titre3 font-semibold text-teinte">
          Annuler
        </button>
      </div>
    </div>
  )
}

/** Une pluie de confettis (une seule fois), quand on vient de gagner. */
/** derriere : sous ce qui suit dans le même calque (une carte de fin), au lieu de tout recouvrir */
export function Confettis({ derriere = false }: { derriere?: boolean } = {}) {
  const bouts = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        x: (i * 37) % 100,
        d: 0.9 + ((i * 13) % 9) / 10,
        r: (i * 47) % 360,
        c: ['#8E6CF0', '#F58B5C', '#FFC93C', '#3FBF7F', '#F06BAA', '#5B9FE0'][i % 6],
        l: (i * 7) % 5,
      })),
    [],
  )
  useEffect(() => fete(), [])
  return (
    <div className={`pointer-events-none fixed inset-0 ${derriere ? 'z-0' : 'z-70'} overflow-hidden`} aria-hidden="true">
      {bouts.map((b, i) => (
        <span key={i} className="absolute top-[-20px] block h-3 w-2 rounded-[2px]" style={{ left: `${b.x}%`, background: b.c, transform: `rotate(${b.r}deg)`, animation: `confetti ${b.d + 1.2}s ${b.l * 0.08}s cubic-bezier(0.3, 0.6, 0.5, 1) forwards` }} />
      ))}
    </div>
  )
}

/** Sous le résultat : une phrase qui garde sa place (le plateau ne saute plus d'un tour à l'autre). */
export function LigneSous({ children }: { children?: ReactNode }) {
  return <p className="ligne-sous mt-0.5 min-h-[20px] px-6 text-center text-note text-brume">{children}</p>
}

/** Avant de dépenser les étoiles de toute la famille : une question, pour éviter les achats par erreur. */
export const confirmerAchat = (nom: string, cout: number) =>
  confirmer({ title: `${nom.charAt(0).toUpperCase()}${nom.slice(1)} pour ${cout} étoile${cout > 1 ? 's' : ''} ?`, message: 'Les étoiles sont à toute la famille.', confirm: 'Acheter' })

/** Un champ obligatoire, présenté partout pareil (dossier, événement, prénom, maison) : son nom à gauche,
 *  « Obligatoire » à droite, un cadre teinté, et une ligne qui dit ce qu'il débloque. */
export function ChampRequis({ id, label, aide, children, className = '', compact = false, erreur, etoile = false }: { id: string; label: string; aide?: string; children: ReactNode; className?: string; compact?: boolean
  /** Ce qui ne va pas (« ce nom est déjà pris ») : dit à la place de l'aide, en orange. */
  erreur?: string | null
  /** « Prénom * » : une étoile après le nom du champ, plutôt que le mot « Obligatoire » à droite (Elisa, 3 déc.) */
  etoile?: boolean }) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 px-1">
        <label htmlFor={id} className={`${compact ? 'text-sous' : 'text-corps'} font-semibold text-encre`}>
          {label}
          {etoile && (
            <>
              <span aria-hidden="true"> *</span>
              <span className="sr-only"> (obligatoire)</span>
            </>
          )}
        </label>
        {!etoile && <span className="text-note text-brume">Obligatoire</span>}
      </div>
      <div className={`overflow-hidden rounded-[14px] border bg-carte focus-within:ring-2 ${erreur ? 'border-peche focus-within:border-peche focus-within:ring-peche/15' : 'border-[#E3DFEB] focus-within:border-teinte focus-within:ring-teinte/15'}`}>{children}</div>
      {erreur ? (
        <p id={`${id}-aide`} role="alert" className="anim-entre mt-1.5 px-1 text-note font-semibold text-peche-fonce">
          {erreur}
        </p>
      ) : aide ? (
        <p id={`${id}-aide`} className="mt-1.5 px-1 text-note text-brume">
          {aide}
        </p>
      ) : null}
    </div>
  )
}
/** Le style du champ texte dans un ChampRequis. */
export const CHAMP_REQUIS = 'h-[52px] w-full bg-transparent px-4 text-corps text-encre outline-hidden placeholder:text-brume'

/** Hauteur d'un média pour que toute la feuille tienne sans défiler : on mesure la place libre
 *  dans la zone qui défile et on donne au média ce qui reste (entre `min` et sa taille naturelle). */
export function useHauteurQuiTient(actif: boolean, ratio: number, min = 160, deps: unknown[] = [], bords = { x: 0, y: 0 }) {
  const ref = useRef<HTMLDivElement>(null)
  const [h, setH] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el0 = ref.current
    const boite = el0?.closest('.overflow-y-auto') as HTMLElement | null
    const contenu = boite?.firstElementChild as HTMLElement | null
    if (!actif || !el0 || !boite || !contenu) return setH(null)
    const ajuster = () => {
      // le cadre du moment (une photo décorée le remplace par un nouveau) : mesurer l'ancien, détaché, comptait la
      // photo deux fois, et elle rapetissait à chaque fois (Elisa, 29 nov.)
      const el = ref.current
      if (!el || !el.isConnected || !boite.contains(el)) return
      // pendant qu'on écrit (clavier ouvert, ou un champ de la feuille actif), la taille ne bouge plus : sinon la
      // photo grandit et rapetisse à chaque lettre et pendant que le clavier monte (Elisa, 28 nov. : « comme une
      // machine à laver ») ; elle se recalcule une fois le clavier rangé
      const champ = document.activeElement
      if (document.documentElement.classList.contains('kb-ouvert') || (champ instanceof HTMLElement && champ.matches('input, textarea') && boite.contains(champ))) return
      const cs = getComputedStyle(boite)
      const dispo = boite.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      const reste = contenu.offsetHeight - el.offsetHeight
      const largeur = boite.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - bords.x
      const v = Math.floor(Math.max(min, Math.min(dispo - reste, largeur / ratio + bords.y)))
      setH((x) => (x !== null && Math.abs(x - v) < 3 ? x : v))
    }
    ajuster()
    const ro = new ResizeObserver(ajuster)
    ro.observe(boite)
    ro.observe(contenu)
    // le champ quitté (clavier rangé) : on recalcule ; et quand le clavier a fini de descendre (dans l'appli iPhone,
    // il s'annonce rangé un peu après : sans ce second rendez-vous, la photo restait à sa taille « clavier ouvert »)
    const quitte = () => window.setTimeout(ajuster, 340)
    boite.addEventListener('focusout', quitte)
    let ouvert = document.documentElement.classList.contains('kb-ouvert')
    const mo = new MutationObserver(() => {
      const o = document.documentElement.classList.contains('kb-ouvert')
      if (ouvert && !o) requestAnimationFrame(ajuster)
      ouvert = o
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      ro.disconnect()
      mo.disconnect()
      boite.removeEventListener('focusout', quitte)
    }
  }, [actif, ratio, min, ...deps]) // eslint-disable-line react-hooks/exhaustive-deps
  return { ref, h }
}

/** Avant d'ouvrir un choix (photo, vidéo, album…), on laisse d'abord le clavier se ranger, en douceur : sinon il se
 *  ferme en même temps que le choix s'ouvre et tout l'écran clignote (Elisa, 28 nov. : « flash au niveau de ajouter
 *  une photo »). */
export function clavierRange(): Promise<void> {
  // Le délai ne concerne que l'ouverture de la feuille suivante, jamais la fermeture du clavier.
  if (!rangerChamp()) return Promise.resolve()
  return new Promise((ok) => window.setTimeout(ok, 320))
}

/** Fait défiler la zone qui contient `el` (et elle seule) pour le montrer : `scrollIntoView` fait aussi défiler la
 *  page entière sur iPhone, et toute l'appli saute (Elisa, 28 nov. : « vérifie les flashs sur toutes les pages »). */
export function montrerDans(el: Element | null | undefined, ou: 'start' | 'center' | 'end' | 'nearest' = 'nearest', doux = true) {
  if (!(el instanceof HTMLElement)) return
  let boite = el.parentElement
  while (boite && !/(auto|scroll)/.test(getComputedStyle(boite).overflowY)) boite = boite.parentElement
  if (!boite) return
  const r = el.getBoundingClientRect()
  const b = boite.getBoundingClientRect()
  const marge = 12
  let delta = 0
  if (ou === 'start') delta = r.top - b.top - marge
  else if (ou === 'end') delta = r.bottom - b.bottom + marge
  else if (ou === 'center') delta = r.top + r.height / 2 - (b.top + b.height / 2)
  else delta = r.bottom > b.bottom - marge ? r.bottom - b.bottom + marge : r.top < b.top + marge ? r.top - b.top - marge : 0
  if (!delta) return
  const max = Math.max(0, boite.scrollHeight - boite.clientHeight)
  boite.scrollTo({ top: Math.min(max, Math.max(0, boite.scrollTop + delta)), behavior: doux && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
}

/** Un bloc qui se déplie sous le doigt : la page descend avec lui, au même rythme, jusqu'à le montrer en entier (son début,
 *  s'il est plus haut que la place). À appeler dans un useLayoutEffect : il mesure sa taille finale avant qu'il ne commence
 *  à grandir. (Avant, on attendait l'image suivante : il ne faisait encore que son titre, « déjà visible », et la page ne
 *  bougeait pas : le carnet des biscuits, Elisa, 22 déc.) Un toucher arrête le mouvement ; le retour annule tout. */
export function accompagnerDepli(el: HTMLElement | null, vers: 'voir' | 'debut' = 'voir'): () => void {
  const rien = () => {}
  let boite = el?.parentElement ?? null
  while (boite && !/(auto|scroll)/.test(getComputedStyle(boite).overflowY)) boite = boite.parentElement
  if (!el || !boite || !boite.clientHeight) return rien
  const zone = boite
  const r = el.getBoundingClientRect()
  const b = zone.getBoundingClientRect()
  const delta = vers === 'debut' ? r.top - b.top - 12 : deltaVolet(r.top, r.bottom, b.top + 12, b.bottom - 12)
  const depart = zone.scrollTop
  const but = Math.max(0, depart + delta)
  if (Math.abs(but - depart) < 2) return rien
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    zone.scrollTop = but
    return rien
  }
  return glisserZone(zone, depart, but)
}

/** Le volet est déjà déplié : montre son cadre sans déplacer la page entière, ni passer sous les barres flottantes. */
function montrerVolet(el: HTMLElement, mode: 'contenu' | 'cadre' | 'fin') {
  const cible = mode === 'contenu' ? el : el.parentElement
  if (!cible || !cible.getClientRects().length) return
  // (la page suit déjà ce qui se déplie : lib/suivreDepli.ts)
  if (defilePilote()) return
  const boite = zoneQuiDefile(cible)
  if (!boite || !boite.clientHeight) return
  const v = bornesVisibles(boite)
  const haut = v.haut + 12, bas = v.bas - 12
  const r = cible.getBoundingClientRect()
  // Si le volet seul est visé, inclure son en-tête quand il tient avec lui.
  const precedent = mode === 'contenu' ? el.previousElementSibling?.getBoundingClientRect() : undefined
  const debut = precedent && precedent.height && r.bottom - precedent.top <= bas - haut ? precedent.top : r.top
  const delta = deltaVolet(debut, r.bottom, haut, bas, mode === 'fin' ? 'fin' : 'debut')
  const top = Math.min(Math.max(0, boite.scrollHeight - boite.clientHeight), Math.max(0, boite.scrollTop + delta))
  if (Math.abs(top - boite.scrollTop) > 1)
    boite.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

/** Ouvre la photothèque (un champ fichier) : si on était en train d'écrire, le clavier se range d'abord, puis la
 *  photothèque s'ouvre (sinon les deux bougent en même temps et l'écran clignote). */
export function apresClavier(fn: () => void) {
  if (rangerChamp()) window.setTimeout(fn, 320)
  else fn()
}

/** Ce qui change de hauteur sur place (des résultats qui arrivent pendant qu'on tape) : la boîte glisse d'une hauteur à
 *  l'autre, ce qui est dessous suit (Elisa, 17 déc. : « trop brutal quand on tape »). */
export function HauteurDouce({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const avant = useRef(0)
  const anim = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el?.animate) return
    const vue = anim.current?.playState === 'running' ? el.getBoundingClientRect().height : avant.current
    anim.current?.cancel()
    const h = el.offsetHeight
    avant.current = h
    if (!vue || !h || Math.abs(vue - h) < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    anim.current = neResteraPas(el.animate([{ height: `${vue}px` }, { height: `${h}px` }], { duration: 260, easing: SORTIE, fill: 'backwards' }), 440)
  })
  return <div ref={ref} className={`overflow-hidden ${className}`}>{children}</div>
}

/** « pastille-change » le temps que `valeur` vienne de changer (pas à l'ouverture) : on voit ce qui a bougé. */
export function useVientDeChanger(valeur: string): string {
  const avant = useRef(valeur)
  const [la, setLa] = useState(false)
  useEffect(() => {
    if (avant.current === valeur) return
    avant.current = valeur
    setLa(true)
    const t = window.setTimeout(() => setLa(false), 700)
    return () => window.clearTimeout(t)
  }, [valeur])
  return la ? 'pastille-change' : ''
}

/** Ce qui arrive après coup dans une fiche déjà ouverte (`apres`) se déplie : le reste descend avec lui. Là dès le départ, il
 *  est simplement à sa place. (Une fois déplié, il n'est plus dans rien : son ombre n'est pas coupée.) */
export function ArriveeDouce({ apres, children }: { apres: boolean; children: ReactNode }) {
  const [etape, setEtape] = useState<'plie' | 'ouvre' | 'pose'>(() => (apres && !animationsCalmes() ? 'plie' : 'pose'))
  useEffect(() => {
    if (etape === 'pose') return
    const t = etape === 'plie' ? requestAnimationFrame(() => setEtape('ouvre')) : window.setTimeout(() => setEtape('pose'), 420)
    return () => (etape === 'plie' ? cancelAnimationFrame(t) : window.clearTimeout(t))
  }, [etape])
  return (
    <div className={etape === 'pose' ? undefined : 'grid'} style={etape === 'pose' ? undefined : { gridTemplateRows: etape === 'plie' ? '0fr' : '1fr', opacity: etape === 'plie' ? 0 : 1, transition: 'grid-template-rows 380ms cubic-bezier(0.32, 0.72, 0, 1), opacity 260ms ease 90ms' }}>
      <div className={etape === 'pose' ? 'flow-root' : 'min-h-0 overflow-hidden'}>{children}</div>
    </div>
  )
}

/** Une partie qui s'ouvre et se referme en glissant (sa hauteur suit), au lieu d'apparaître d'un coup et de pousser
 *  tout le reste (Elisa, 28 nov. : « vérifie les sauts sur toutes les pages »). Fermée, elle ne se touche pas. */
/** `deborde` : la largeur (px) que le contenu peut prendre de chaque côté sans être coupé, en général le retrait de la
 *  carte : l'anneau d'un champ touché, une ombre, une rangée qui défile jusqu'au bord (Elisa, 3 déc. : « on ne voit pas
 *  tout le cadre »). */
/** `accorde` : dans une fiche où l'un s'ouvre pendant que l'autre se ferme, les deux suivent la même courbe : la feuille va
 *  droit à sa nouvelle hauteur, sans monter puis redescendre. */
export function Volet({ ouvert, children, className = '', deborde = 0, guider, signal = 0, id, accorde = false }: {
  ouvert: boolean; children: ReactNode; className?: string; deborde?: number; accorde?: boolean;
  guider?: 'contenu' | 'cadre' | 'fin'; signal?: number; id?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const avant = useRef({ ouvert, signal: 0 })
  useEffect(() => {
    const nouveau = !avant.current.ouvert || avant.current.signal !== signal
    avant.current = { ouvert, signal }
    if (!ouvert || !nouveau || !guider) return
    // Mesurer à la fin de la transition (pas à mi-hauteur). Une fermeture, un démontage ou une interaction
    // manuelle annulent le déplacement encore en attente. Aucun scroll à l'affichage initial.
    const t = window.setTimeout(() => {
      annuler()
      if (ref.current && !document.querySelector('[data-keyboard]')) montrerVolet(ref.current, guider)
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320)
    const annuler = () => {
      window.clearTimeout(t)
      window.removeEventListener('pointerdown', annuler)
      window.removeEventListener('touchstart', annuler)
      window.removeEventListener('wheel', annuler)
    }
    window.addEventListener('pointerdown', annuler, { passive: true })
    window.addEventListener('touchstart', annuler, { passive: true })
    window.addEventListener('wheel', annuler, { passive: true })
    return annuler
  }, [ouvert, guider, signal])
  return (
    <div
      ref={ref}
      id={id}
      // ouvrir : la place se fait, puis le contenu apparaît ; fermer : le contenu s'efface en douceur pendant que la place se
      // referme, sans à-coup (Elisa, 21 déc. : « quand on fait Annuler… c'est brutal quand ça revient à sa forme initiale ») :
      // une courbe douce au départ comme à l'arrivée, au lieu d'un mouvement presque tout fait dans les premiers instants
      className={`grid ${className}`}
      style={{
        gridTemplateRows: ouvert ? '1fr' : '0fr',
        opacity: ouvert ? 1 : 0,
        transition: animationsCalmes()
          ? 'none'
          : ouvert
            ? 'grid-template-rows 380ms cubic-bezier(0.32, 0.72, 0, 1), opacity 260ms ease 90ms'
            : `grid-template-rows ${accorde ? '380ms cubic-bezier(0.32, 0.72, 0, 1)' : '400ms cubic-bezier(0.3, 0.05, 0.2, 1)'}, opacity 200ms ease-out`,
      }}
      aria-hidden={!ouvert || undefined}
      // @ts-expect-error l'attribut inert est connu des navigateurs, pas encore des types de React 18
      inert={ouvert ? undefined : ''}
    >
      <div className="min-h-0 overflow-hidden" style={deborde ? { marginInline: -deborde, paddingInline: deborde } : undefined}>{children}</div>
    </div>
  )
}

