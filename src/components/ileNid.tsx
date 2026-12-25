// La maison choisie sur son île, dans le ciel du film « Découvrir mon nid » : le choix du décor, son nom, « On prépare
// ta maison », la bienvenue et l'attente montrent la même scène. L'herbe est dessinée d'après celle du film
// (public/art/accueil/ile.webp), les deux cœurs dorés viennent de lui.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useFeuilletage } from '../screens/useFeuilletage'
import { HOUSES } from '../lib/data'
import { coeurs } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { FENETRES } from '../lib/maisonNuit'
import { PORTES } from '../lib/maisonPorte'
import { jouer, sonCompagnon } from '../lib/sons'
import type { HouseType } from '../lib/types'
import { PersoVivant, type Ordre } from './PersoVivant'
import type { NomGeste } from '../lib/gestesPersos'
import { CompagnonAnime } from './clipCompagnon'
import './porteNid.css'

/** La fenêtre qui attend celui qui rejoint une maison : elle s'allume carreau par carreau. */
export const MA_FENETRE: Record<HouseType, number> = { maison: 1, appartement: 1, chalet: 0 }
export type Nuit = {
  /** combien de fenêtres sont allumées (« toutes » : la maison est habitée) */ allumees: number | 'toutes'
  /** la mienne : ses carreaux allumés, de 0 à 4 (les autres fenêtres sont déjà allumées) */ mienne?: number
  /** tout s'allume */ eclairee?: boolean
}

/** La maison la nuit : éteinte, puis une fenêtre après l'autre (les dessins : scripts/maison_nuit.py). */
function Facade({ type, nuit }: { type: HouseType; nuit: Nuit }) {
  const mienne = nuit.mienne === undefined || nuit.eclairee ? -1 : MA_FENETRE[type]
  return (
    <span className="facade" data-eclairee={nuit.eclairee || undefined}>
      <img src={`./art/nuit/${type}.webp`} alt="" draggable={false} />
      {FENETRES[type].map((f, i) => {
        const place = { left: `${f.x}%`, top: `${f.y}%`, width: `${f.l}%`, '--i': i } as React.CSSProperties
        const la = nuit.eclairee || nuit.allumees === 'toutes' || i < nuit.allumees
        if (i !== mienne) return <img key={i} className="facade-fenetre" data-la={la || undefined} style={place} src={`./art/nuit/${type}-${i}.webp`} alt="" draggable={false} />
        const [g, h, d, b] = f.vitre
        const mx = 50, my = (h + (100 - b)) / 2
        const n = nuit.mienne ?? 0
        // ses quatre carreaux, puis la fenêtre entière et sa lumière sur le mur
        return <span key={i} className="facade-mienne" data-pleine={n >= 4 || undefined} style={place}>
          {[[g, h, mx, my], [mx, h, 100 - d, my], [g, my, mx, 100 - b], [mx, my, 100 - d, 100 - b]].map(([x0, y0, x1, y1], q) => (
            <img key={q} data-la={q < n || undefined} style={{ clipPath: `inset(${y0}% ${100 - x1}% ${100 - y1}% ${x0}%)` }} src={`./art/nuit/${type}-${i}.webp`} alt="" draggable={false} />
          ))}
          <img data-la={n >= 4 || undefined} src={`./art/nuit/${type}-${i}.webp`} alt="" draggable={false} />
        </span>
      })}
      <img className="facade-jour" src={`./art/maison-${type}.webp`} alt="" draggable={false} />
    </span>
  )
}

/** Un morceau du jardin : la nuit, son dessin de nuit ; le jour se lève par-dessus quand la maison s'allume (scene.css). Pas
 *  de filtre animé : l'iPhone recalculait l'île entière à chaque image. */
const Jardin = ({ ou, jour, nuit }: { ou: string; jour: string; nuit?: string }) => (
  <span className={ou}>
    {nuit && <img src={`./art/nuit/jardin-${nuit}.webp`} alt="" draggable={false} />}
    <img className="ile-jour" src={`./art/${jour}.webp`} alt="" draggable={false} />
  </span>
)

/** Un point du dessin de la maison (en %), dans l'île : depuis la gauche, et depuis le bas (elle fait 69 % de large, posée à
 *  19 % du bas : parcours.css). */
export const surLIle = (x: number, y: number) => ({ x: 15.5 + 0.69 * x, y: 19 + 0.742 * (100 - y) })
/** Le côté de la poignée : c'est là que Mochi se tient, et moi de l'autre. */
export const coteDe = (type: HouseType): 'gauche' | 'droite' => (PORTES[type].charniere === 'gauche' ? 'droite' : 'gauche')

/** La porte s'ouvre (Elisa, 25 déc.) : le battant tourne sur sa charnière, et l'entrée est tout éclairée derrière. D'abord
 *  entrouverte, la nuit encore, une lumière dorée qui s'en échappe ; puis grande ouverte, quand la maison s'allume. */
function PorteOuverte({ type, etat }: { type: HouseType; etat: 'entrouverte' | 'ouverte' }) {
  const p = PORTES[type]
  return (
    <span className="ile-porte" data-etat={etat} data-charniere={p.charniere} style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.l}%`, height: `${p.h}%` }}>
      <i />
      <img src={`./art/nuit/entree-${type}.webp`} alt="" draggable={false} />
      <span className="ile-battant">
        <img src={`./art/nuit/porte-${type}.webp`} alt="" draggable={false} />
        <img className="ile-battant-nuit" src={`./art/nuit/porte-${type}-nuit.webp`} alt="" draggable={false} />
      </span>
      <b aria-hidden="true" />
    </span>
  )
}
/** Les fenêtres scintillent, l'une après l'autre ; `doux` : leur lumière respire, sans étoile (on attend). */
const Eclats = ({ type, doux }: { type: HouseType; doux: boolean }) => <>{FENETRES[type].map((f, i) => <i key={i} className="ile-eclat" data-doux={doux || undefined} aria-hidden="true" style={{ left: `${f.cx}%`, top: `${f.cy}%`, '--i': i } as React.CSSProperties}><i /></i>)}</>

export function IleNid({ type, choisir, nuit, porte = false, scintille = false, children }: {
  type: HouseType
  /** on peut changer de décor : en glissant le doigt, ou avec les flèches */ choisir?: (t: HouseType) => void
  /** la nuit, avec ses fenêtres (l'arrivée) ; sans : la maison comme d'habitude */ nuit?: Nuit
  /** la porte est ouverte, ou à peine */ porte?: false | 'entrouverte' | 'ouverte'
  /** ses fenêtres scintillent (on fait la fête), ou doucement (on attend) */ scintille?: boolean | 'doux'
  children?: ReactNode
}) {
  const [sens, orienter] = useState(0)
  const index = HOUSES.findIndex((h) => h.key === type)
  const defiler = (pas: number) => {
    if (!choisir) return
    select()
    jouer('choix', 0.42)
    orienter(pas)
    choisir(HOUSES[(index + pas + HOUSES.length) % HOUSES.length].key)
  }
  const { geste, clavier } = useFeuilletage(defiler)
  return (
    <div className="ile" data-decor={type} data-cote={coteDe(type)} data-nuit={nuit ? (nuit.eclairee ? 'eclairee' : 'eteinte') : undefined} {...(choisir ? { ...geste, onKeyDown: clavier } : {})}>
      <div className="ile-flotte">
        <span className="ile-halo" aria-hidden="true" />
        <img className="ile-ballon" src="./art/deco-montgolfiere.webp" alt="" draggable={false} />
        <Jardin ou="ile-terre" jour="accueil/ile" nuit={nuit && 'ile'} />
        <Jardin ou="ile-arbre" jour="deco-arbre" nuit={nuit && 'arbre'} />
        <div key={type} className="ile-maison" data-sens={sens || undefined}>
          {type !== 'appartement' && <span className="ile-fumee" aria-hidden="true"><i /><i /><i /></span>}
          {nuit ? <Facade type={type} nuit={nuit} /> : <img src={`./art/maison-${type}.webp`} alt="" draggable={false} />}
          {porte && <PorteOuverte type={type} etat={porte} />}
          {scintille && <Eclats type={type} doux={scintille === 'doux'} />}
        </div>
        <Jardin ou="ile-fleurs" jour="deco-fleurs" nuit={nuit && 'fleurs'} />
        <img className="ile-coeur" style={{ left: '4%', top: '17%' }} src="./art/accueil/coeur-or-1.webp" alt="" draggable={false} />
        <img className="ile-coeur" style={{ right: '3%', top: '34%', '--r': '-2s' } as React.CSSProperties} src="./art/accueil/coeur-or-2.webp" alt="" draggable={false} />
        <div className="ile-devant">{children}</div>
      </div>
      {choisir && <>
        <button type="button" className="pc-rond ile-fleche" aria-label="Décor précédent" onClick={() => defiler(-1)}><ChevronLeft aria-hidden="true" /></button>
        <button type="button" className="pc-rond ile-fleche" aria-label="Décor suivant" onClick={() => defiler(1)}><ChevronRight aria-hidden="true" /></button>
      </>}
    </div>
  )
}

/** Le nom du décor et sa place dans la série, sous l'île. */
export function NomDecor({ type }: { type: HouseType }) {
  const index = HOUSES.findIndex((h) => h.key === type)
  return (
    <div className="pc-decor" aria-live="polite" aria-atomic="true">
      <span key={type} className="anim-fondu">{HOUSES[index].label}<span className="sr-only">, {index + 1} sur {HOUSES.length}</span></span>
      <span className="pc-points" aria-hidden="true">{HOUSES.map((h) => <i key={h.key} className={h.key === type ? 'actif' : ''} />)}</span>
    </div>
  )
}

/** Ce que Mochi fait devant la porte (scripts/mochi_porte.py), et la largeur de chaque dessin sur l'île, à la même échelle. */
const POSES = {
  cle: ['panda-cle', 33], doute: ['mochi-doute', 27.2, 0.6], oreille: ['mochi-oreille', 26.7, 0.62], assis: ['mochi-assis', 24.9], offre: ['mochi-offre', 29.3, 0.47], biscuit: ['mochi-biscuit', 25.3],
  baille: ['mochi-baille', 30.2, 0.42], dort: ['mochi-dort', 27.8, 0.5], sursaute: ['mochi-sursaute', 25.9, 0.47], etoile: ['mochi-etoile', 27.7, 0.58], ami: ['mochi-ami', 26.4, 0.52], calin: ['mochi-calin', 27.7, 0.55], rire: ['mochi-rire', 27.4, 0.5],
  tourne: ['mochi-tourne', 25.9], coeur: ['mochi-coeur', 24.9], confettis: ['mochi-confettis', 29.6],
} as const satisfies Record<string, readonly [image: string, largeur: number, /** où est son ventre, d'un bord à l'autre (la queue décale le dessin) */ milieu?: number]>
export type PoseMochi = keyof typeof POSES
/** sur l'herbe, à côté de la porte ; l'oreille contre elle ; assis au pied des marches ; à côté de moi ; dans mes bras ; la
 *  patte sur la serrure ; près de moi quand on est refusé ; à la porte, quand elle est ouverte */
export type PlaceMochi = 'herbe' | 'porte' | 'marches' | 'avec' | 'contre' | 'serrure' | 'pres' | 'seuil'
/** Où je me tiens devant la porte (porteNid.css), quand la poignée est à gauche. */
const MOI = 54

/** Mochi devant la porte : il va d'une place à l'autre en se dandinant, et change de pose en arrivant. On le touche : il
 *  réagit (lib/veilleMochi.ts) ; le doigt reste : un gros câlin ; plein de petites tapes : il rit. */
export function MochiDevant({ type, pose, place, mot, bond, n = 0, onTouche }: {
  type: HouseType; pose: PoseMochi; place: PlaceMochi; /** ce qu'il dit */ mot?: string | null
  /** il bondit ou tourne sur lui-même ; `n` change à chaque fois */ bond?: 'saute' | 'tourne'; n?: number
  onTouche?: (comment: 'tape' | 'reste' | 'rafale') => void
}) {
  const [coucou, saluer] = useState(0)
  const doigt = useRef({ t: 0, reste: false, tapes: [] as number[] })
  useEffect(() => () => window.clearTimeout(doigt.current.t), [])
  const cote = coteDe(type), p = PORTES[type]
  const [image, l0, milieu = 0.56] = POSES[pose] as readonly [string, number, number?]
  const l = l0 * (place === 'seuil' ? 0.62 : place === 'marches' || place === 'porte' ? 0.92 : place === 'contre' ? 0.86 : 1)
  const porte = surLIle(p.x + p.l / 2, p.marche), poignee = surLIle(...p.poignee)
  // où il se tient quand la poignée est à gauche ; à droite, c'est la même chose en miroir
  const ici = place === 'herbe' ? { x: pose === 'cle' ? 8 : 7, y: 5 }
    : place === 'pres' ? { x: 24, y: 5 }
    : place === 'avec' ? { x: MOI + 5 - l, y: 5 }
    : place === 'contre' ? { x: MOI + 15 - l, y: 4 }
    : place === 'marches' ? { x: porte.x - l * milieu, y: porte.y - 12.5 }
    : place === 'porte' ? { x: porte.x - l * 0.93, y: porte.y - 8 }
    : place === 'seuil' ? { x: porte.x - l - 6, y: porte.y - 3 }
    : { x: poignee.x - l * 1.17, y: poignee.y - 27.3 }
  const miroir = cote === 'droite'
  const centre = miroir && ['marches', 'porte', 'serrure', 'seuil'].includes(place)
  let x = !miroir ? ici.x : centre ? { marches: porte.x - l * (1 - milieu), porte: porte.x - l * 0.07, serrure: poignee.x + l * 0.17, seuil: porte.x + 6 }[place as 'marches' | 'porte' | 'serrure' | 'seuil'] : 100 - ici.x - l
  // assis devant une porte au milieu, il se pousse un peu : il ne s'assoit pas sur mes pieds
  if (place === 'marches') x = miroir ? Math.max(x, 100 - MOI - 3) : Math.min(x, MOI + 3 - l)
  const ventre = x + l * (miroir ? 1 - milieu : milieu)
  const fini = () => window.clearTimeout(doigt.current.t)
  const touche = (el: HTMLElement) => {
    const t = Date.now(), d = doigt.current
    d.tapes = [...d.tapes.filter((x0) => t - x0 < 2200), t]
    const rafale = d.tapes.length >= 5
    if (rafale) d.tapes = []
    tap()
    jouer('geste-calin', 0.6)
    coeurs(el, 7)
    if (!onTouche) return saluer((k) => k + 1)
    onTouche(rafale ? 'rafale' : 'tape')
  }
  return <>
    {place === 'serrure' && <Cle type={type} />}
    <button type="button" data-calme className="ile-mochi mochi-porte" data-miroir={miroir || undefined} aria-label={onTouche ? 'Mochi. Touche-le, ou garde le doigt pour un gros câlin' : 'Faire un câlin à Mochi'} data-pose={pose} style={{ left: `${x}%`, right: 'auto', bottom: `${ici.y}%`, width: `${l}%`, zIndex: place === 'contre' ? 3 : undefined }}
      onPointerDown={onTouche ? (e) => {
        const el = e.currentTarget
        doigt.current.reste = false
        fini()
        doigt.current.t = window.setTimeout(() => { doigt.current.reste = true; success(); coeurs(el, 12); onTouche('reste') }, 460)
      } : undefined}
      onPointerUp={fini} onPointerLeave={fini} onPointerCancel={fini} onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (doigt.current.reste) doigt.current.reste = false; else touche(e.currentTarget) }}>
      <span key={place} className="mochi-pas"><img key={`${pose}-${coucou}-${n}`} className={bond ? `panda-${bond}` : coucou ? 'panda-saute' : undefined} src={`./art/accueil/${image}.webp`} alt="" draggable={false} /></span>
    </button>
    {/* sous ses pieds, dans l'herbe : la maison reste entière (Elisa, 25 déc. : « sans masquer la maison ») */}
    {mot && <p key={`${mot}-${n}`} className="porte-mot" aria-hidden="true" style={{ '--x': ventre / 100 } as React.CSSProperties}>{mot}</p>}
  </>
}

/** La clé dans la serrure : elle entre, puis elle tourne. */
function Cle({ type }: { type: HouseType }) {
  const p = surLIle(...PORTES[type].poignee)
  return (
    <span className="ile-serrure" data-cote={coteDe(type)} aria-hidden="true" style={{ left: `${p.x}%`, bottom: `${p.y}%` }}>
      <i /><img src="./art/accueil/cle-couchee.webp" alt="" draggable={false} />
    </span>
  )
}

/** Les dessins de la suite, prêts avant qu'on en ait besoin (la porte s'ouvre sans image qui manque). */
export function preparerLaPorte(type: HouseType) {
  for (const n of [...Object.values(POSES).map(([i]) => `accueil/${i}`), 'accueil/cle-couchee', `nuit/porte-${type}`, `nuit/porte-${type}-nuit`, `nuit/entree-${type}`, `maison-${type}`]) new Image().src = `./art/${n}.webp`
}

/** Mochi devant la porte, la clé à la main. */
export function MochiALaCle({ image = 'accueil/panda-cle' }: { image?: string }) {
  const [coucou, saluer] = useState(0)
  return (
    <button type="button" className="ile-mochi" aria-label="Faire un câlin à Mochi" onClick={(e) => {
      tap()
      jouer('geste-calin', 0.6)
      coeurs(e.currentTarget, 7)
      saluer((n) => n + 1)
    }}>
      <img key={coucou} className={coucou ? 'panda-saute' : undefined} src={`./art/${image}.webp`} alt="" draggable={false} />
    </button>
  )
}

/** Moi devant la maison : le même du début à la fin, et il vit un peu en attendant. `ordre` : un geste demandé. */
export const Habitant = ({ avatar, graine = '', style, ordre, vit = true, onTouche }: { avatar: string; /** (un très vieux personnage est tiré de l'identifiant du compte) */ graine?: string; style?: React.CSSProperties; ordre?: Ordre | null; vit?: boolean; onTouche?: () => void }) => {
  const lui = <PersoVivant look={lookOf(avatar, graine)} className="block h-auto w-full" vit={vit} gestes={EN_ATTENDANT} debut={3200} ordre={ordre} />
  if (!onTouche) return <span className="ile-habitant" data-perso={avatar} style={style}>{lui}</span>
  return <button type="button" data-calme className="ile-habitant" data-perso={avatar} style={style} aria-label="Mon personnage" onClick={(e) => (tap(), coeurs(e.currentTarget, 4), onTouche())}>{lui}</button>
}
const EN_ATTENDANT: NomGeste[] = ['regarde', 'etire', 'coucou', 'reflechit']

/** Le compagnon : il arrive en trottinant, tout content (Elisa, 12 déc. : « il faut qu'après il y ait une animation quand
 *  il arrive dans la maison, qu'il est content »). Caressé, il rejoue sa joie. `arrive` : il le montre. */
export function CompagnonIci({ espece, nom, arrive = false, muet = false }: { espece: string; nom: string; arrive?: boolean; /** un simple dessin (dans l'enveloppe) : rien à toucher */ muet?: boolean }) {
  const lui = useRef<HTMLButtonElement>(null)
  const [joue, setJoue] = useState(0)
  useEffect(() => {
    if (!arrive) return
    const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const la = window.setTimeout(() => {
      success()
      jouer(sonCompagnon(espece))
      // sa joie suffit : la bulle passait devant tout le monde, et les cœurs devant le titre (Elisa, 23 déc.)
      setJoue(1)
    }, calme ? 200 : 1250)
    return () => window.clearTimeout(la)
  }, [arrive]) // eslint-disable-line react-hooks/exhaustive-deps
  if (muet) return <span className="ile-animal" aria-hidden="true"><CompagnonAnime espece={espece} joue={0} className="relative" /></span>
  return (
    <button ref={lui} type="button" data-calme className="ile-animal" data-arrive={arrive || undefined} aria-label={`Caresser ${nom}`} onClick={(e) => {
      tap()
      coeurs(e.currentTarget, 5)
      jouer(sonCompagnon(espece), 0.65)
      setJoue((j) => j + 1)
    }}>
      <CompagnonAnime espece={espece} joue={joue} className="relative" />
    </button>
  )
}

/** Le nom de la maison, sur l'enseigne au-dessus de sa porte : il s'y grave à mesure qu'on l'écrit. */
export function Enseigne({ nom, actif = false, onClick }: { nom: string; actif?: boolean; onClick?: () => void }) {
  const net = nom.trim()
  return (
    <button type="button" tabIndex={-1} aria-hidden="true" className="sv-enseigne" data-actif={actif || undefined} data-vide={!net || undefined} data-long={net.length > 17 || undefined} onClick={onClick}>
      <span key={net.length} className="sv-grave">{net || 'Ton nid'}</span>
    </button>
  )
}
