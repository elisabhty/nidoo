import { Check, ChevronRight, Palette, Undo2, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { COLOR_KEYS, COLORS, HOUSES, shopItem } from '../lib/data'
import { select, tap } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { petille } from '../lib/fete'
import { ACCESSORIES, AGE_SCALE, echelleCarrure, echelleTaille, encodeLook, enlever, lookOf, mettre, porteA, portes, toutEnlever, type Look } from '../lib/look'
import { prevoir } from '../lib/habille'
import { BLUSH, BOUCHES, CHEVEUX, labHex, LUNETTES, MONTURES, NEZ, nomPeau, peauOf, peauProche, peauxDe, persoImg, skinLab, VOILES, YEUX } from '../lib/personnalise'
import { COULEURS_MONTURE, FORMES_LUNETTES } from '../lib/lunettes'
import { grainEn, placeChoisie, placeGrain, placesDe, poserGrain, SANS_GRAIN, type Pose } from '../lib/grains'
import { accPlace, accTop, CH, CW, GROUPS, PERSOS, persoOf, type Group, type Perso } from '../lib/persos'
import { VISAGES } from '../lib/visages'
import { PEAUX } from '../lib/peaux'
import { noterFigurine, type Presentation } from '../lib/presentation'
import type { HouseType } from '../lib/types'
import type { NomGeste } from '../lib/gestesPersos'
import { Character, Grain } from './Character'
import { PersoVivant } from './PersoVivant'
import { DepuisPhoto } from './ressemblance'
import House from './House'
import { Avatar, Btn, Segments, Sheet, ChampRequis, CHAMP_REQUIS, montrerDans } from './ui'

/** L'état du personnage en cours de choix, partagé entre l'aperçu et les options (écran et fenêtre). */
function usePerso(avatar: string, setAvatar: (v: string) => void) {
  const look = lookOf(avatar)
  const mine = persoOf(look)
  const [group, setGroup] = useState<Group>(mine.g)
  // la figurine change (proposée d'après l'accueil, ou choisie) : la galerie s'ouvre sur sa catégorie (une fillette : « Fille »)
  useEffect(() => setGroup(mine.g), [mine.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [zoom, setZoom] = useState(false)
  const set = (patch: Partial<Look>) => {
    select()
    setAvatar(encodeLook({ ...look, ...patch }))
  }
  // personnaliser : on voit le visage de près
  const tune = (patch: Partial<Look>) => {
    set(patch)
    setZoom(true)
  }
  // la taille, la silhouette : on voit le personnage en entier
  const corps = (patch: Partial<Look>) => {
    set(patch)
    setZoom(false)
  }
  // en changeant de figurine, on garde à peu près la même couleur de peau si on en avait choisi une
  const enLui = (p: Perso, t?: number): Partial<Look> => ({ k: PERSOS.indexOf(p) + 1, a: p.a, p: 0, q: t ?? (look.q ? peauProche(p, skinLab(mine, look)) : 0) })
  const pick = (p: Perso, t?: number) => {
    set(enLui(p, t))
    setZoom(false)
  }
  // on règle son grain de beauté : sur le portrait, il se prend au doigt
  const [poser, setPoser] = useState(false)
  return { look, mine, group, setGroup, zoom, setZoom, set, tune, corps, pick, enLui, poser, setPoser }
}
type Perso_ = ReturnType<typeof usePerso>

/** Le cadre rond découpe vraiment ce qu'il contient, aussi sur iPhone : Safari laissait déborder du rond (clip-path)
 *  la figurine pendant et après son zoom, parce qu'elle s'anime sur sa propre couche. Un masque sur le cadre la tient. */
const DECOUPE_ROND = { WebkitMaskImage: '-webkit-radial-gradient(white, black)', maskImage: 'radial-gradient(white, black)', isolation: 'isolate' } as const

/** Le portrait : la figurine dans son rond. Un toucher alterne le zoom du visage et la vue entière.
 *  Elle tient toujours dans le rond : en entier (même à sa plus grande taille), ou zoomée sur le visage. */
/** Dans le rond, il nous répond : un signe de la main, un sourire (Elisa, 25 déc. : « faire bouger les personnages »). */
const FACE_A_SOI: NomGeste[] = ['coucou', 'regarde', 'rire', 'joie']
/** De près, on choisit ses yeux, sa bouche : il ne les cache pas. */
const DE_PRES: NomGeste[] = ['regarde']

/** Le rond de l'aperçu. enfant : la figurine y prend toute sa place, comme un adulte dans le sien (Elisa, 3 déc. :
 *  « agrandir le personnage dans le cercle, il est beaucoup trop petit ») ; ailleurs, un enfant y paraît plus petit
 *  qu'un adulte. */
function Portrait({ ed, color, size = 206, enfant = false }: { ed: Perso_; color: string; size?: number; enfant?: boolean }) {
  const { look, mine, zoom } = ed
  const c = COLORS[color] ?? COLORS.lavande
  const R = CH / CW
  const [, , , , , bx0, by0, bs0] = mine.m
  const tete = porteA(look, 'T')
  const pl = tete ? accPlace(mine, tete) : null
  const at = pl ? accTop(pl) : 0
  // le cadre du visage (en largeurs de figurine), agrandi vers le haut si un chapeau dépasse
  let bx = bx0, by = by0 * R, bs = bs0
  if (pl && at < by0) {
    const extra = (by0 - at) * R + 4 / CW
    by -= extra
    bs += extra
    bx -= extra / 2
  }
  const over = pl ? Math.max(0, -at) : 0
  // le rond (diamètre D, posé à 5 % du bord) ; la figurine la plus grande (adulte, taille la plus grande) y tient,
  // de 9 % à 92 % de sa hauteur : la taille et l'âge se voient, sans jamais dépasser
  const D = size * 0.9
  const hautMax = D * 0.83
  const plusGrand = 1 + 4 * 0.035
  const age = enfant ? 1 : AGE_SCALE[look.a] ?? 1
  const wf = Math.min((hautMax / (R * plusGrand)) * age * echelleTaille(look), hautMax / (R * (1 + over)))
  const he = wf * R * (1 + over)
  const left = (D - wf) / 2, top = D * 0.92 - he
  const ox = (bx + bs / 2) * wf, oy = (R * over + by + bs / 2) * wf
  const k = (D * 0.92) / (bs * wf)
  // zoomé, la figurine est vraiment agrandie (sa largeur), pas étirée par un transform : le navigateur la redessine
  // à sa taille finale, nette, au lieu d'agrandir l'image de la petite (Elisa, 12 déc. : « quand on zoome, c'est flou »)
  const cadre = zoom ? { left: D / 2 - ox * k, top: D * 0.53 - oy * k, width: wf * k } : { left, top, width: wf }
  const doux = 'cubic-bezier(0.22, 0.8, 0.24, 1)'
  // son grain de beauté se pose au doigt : le portrait se tient tranquille, et c'est la pastille qui le montre
  const pose = ed.poser && zoom ? placeGrain(mine, look) : null
  const e = cadre.width / CW, carrure = echelleCarrure(look), axe = mine.m[2] * CW, x0 = size * 0.05 + cadre.left, y0 = size * 0.05 + cadre.top + cadre.width * R * over
  return (
    <div className="relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <button
        onClick={() => {
          tap()
          ed.setZoom((v) => !v)
        }}
        className="absolute left-[5%] top-[5%] block overflow-hidden rounded-full"
        style={{ width: D, height: D, background: `radial-gradient(circle at 50% 35%, ${c.bg}, ${c.deep})`, ...DECOUPE_ROND }}
        aria-label={`${zoom ? 'Voir le personnage en entier' : 'Zoomer sur le personnage'} : ${mine.label}`}
        aria-pressed={zoom}
      >
        <span className="absolute h-[5%] w-[34%] -translate-x-1/2 ombre-sol transition-opacity duration-300" style={{ left: '50%', top: D * 0.92 - D * 0.03, opacity: zoom ? 0 : 1 }} />
        <span
          className="absolute block"
          style={{ ...cadre, transition: `left 0.42s ${doux}, top 0.42s ${doux}, width 0.42s ${doux}` }}
        >
          <PersoVivant look={pose ? { ...look, ...SANS_GRAIN } : look} className={`block h-auto w-full ${pose ? 'fige' : ''}`} echelle={1} essayage vit={!pose} gestes={zoom ? DE_PRES : FACE_A_SOI} debut={900} />
        </span>
      </button>
      <button
        onClick={() => { tap(); ed.setZoom((v) => !v) }}
        aria-label={zoom ? 'Voir le personnage en entier' : 'Zoomer sur le visage'}
        aria-pressed={zoom}
        className="presse verre absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center rounded-full text-teinte-fonce shadow-carte"
      >
        {zoom ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
      </button>
      {pose && (
        <GrainAuDoigt
          x={x0 + (axe + (pose.x - axe) * carrure) * e} y={y0 + pose.y * e} r={pose.r * e} D={[size * 0.05, D]} peau={skinLab(mine, look)}
          vers={(x, y) => { const q = grainEn(mine, axe + ((x - x0) / e - axe) / carrure, (y - y0) / e), la = placeGrain(mine, q)!; return { q, x: x0 + (axe + (la.x - axe) * carrure) * e, y: y0 + la.y * e } }}
          poser={(q) => ed.set(q)}
        />
      )}
    </div>
  )
}

/** Le grain de beauté se pose au doigt sur le portrait : on touche là où on le veut, ou on le fait glisser. Il reste sur la peau, et
 *  se pose quand on lâche. (Le portrait est petit : le doigt n'a pas besoin d'être dessus, il le suit à distance.) */
function GrainAuDoigt({ x, y, r, D, peau, vers, poser }: { x: number; y: number; r: number; /** le rond du portrait : son bord, son diamètre */ D: [number, number]; peau: [number, number, number]; vers: (x: number, y: number) => { q: Pose; x: number; y: number }; poser: (q: Pose) => void }) {
  const [tenu, setTenu] = useState<{ q: Pose; x: number; y: number } | null>(null)
  const prise = useRef<{ dx: number; dy: number } | null>(null)
  const ici = tenu ?? { x, y }
  const T = 44, [bord, large] = D
  return (
    <span
      className="absolute z-10 block touch-none rounded-full"
      style={{ left: bord, top: bord, width: large, height: large }}
      aria-hidden="true"
      onPointerDown={(ev) => {
        ev.currentTarget.setPointerCapture(ev.pointerId)
        const o = ev.currentTarget.getBoundingClientRect(), px = ev.clientX - o.left + bord, py = ev.clientY - o.top + bord
        // sur lui : on le prend ; ailleurs : il y vient
        const dessus = Math.hypot(px - x, py - y) < 20
        prise.current = dessus ? { dx: x - ev.clientX, dy: y - ev.clientY } : { dx: px - ev.clientX, dy: py - ev.clientY }
        setTenu(dessus ? null : vers(px, py))
        tap()
      }}
      onPointerMove={(ev) => prise.current && setTenu(vers(ev.clientX + prise.current.dx, ev.clientY + prise.current.dy))}
      onPointerUp={() => {
        prise.current = null
        if (tenu) poser(tenu.q)
        setTenu(null)
      }}
      onPointerCancel={() => { prise.current = null; setTenu(null) }}
    >
      <span className={`grain-doigt pointer-events-none absolute grid place-items-center ${tenu ? 'tenu' : ''}`} style={{ width: T, height: T, left: ici.x - bord - T / 2, top: ici.y - bord - T / 2 }}>
        <svg width={T} height={T} viewBox={`0 0 ${T} ${T}`}><Grain x={T / 2} y={T / 2} r={r} peau={peau} /></svg>
      </span>
    </span>
  )
}

/** Un réglage au curseur (1 à 9, milieu à 5), avec des mots plutôt que des chiffres. Sans `noms` (la silhouette),
 *  aucun mot : on voit le personnage changer, on ne range personne dans une case (Elisa, 26 novembre : « Équilibrée »
 *  laissait entendre que les autres silhouettes ne le sont pas). */
function Curseur({ label, gauche, droite, valeur, noms, onChange, onToucher }: { label: string; gauche: string; droite: string; valeur: number; noms?: string[]; onChange: (v: number) => void; /** le doigt se pose dessus, avant même de le bouger */ onToucher?: () => void }) {
  const id = useId()
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <label htmlFor={id} className="text-sous font-semibold text-encre">{label}</label>
        {noms && <span className="text-note font-semibold text-teinte-fonce">{noms[valeur - 1]}</span>}
      </div>
      <input
        id={id}
        type="range"
        min={1}
        max={9}
        step={1}
        value={valeur}
        aria-valuetext={noms ? noms[valeur - 1] : `${valeur} sur 9`}
        onPointerDown={onToucher}
        onFocus={onToucher}
        onChange={(e) => onChange(Number(e.target.value))}
        className="curseur w-full"
        style={{ ['--plein' as string]: `${((valeur - 1) / 8) * 100}%` }}
      />
      <div className="mt-0.5 flex justify-between text-note text-brume">
        <span>{gauche}</span>
        <span>{droite}</span>
      </div>
    </div>
  )
}

/** Une couleur claire ? (la coche posée dessus est alors foncée) */
const clair = (hex: string) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex) ?? null
  const n = m ? m.slice(1).map((x) => parseInt(x, 16)) : (hex.match(/\d+(\.\d+)?/g) ?? ['255', '255', '255']).slice(0, 3).map(Number)
  return n[0] * 0.299 + n[1] * 0.587 + n[2] * 0.114 > 150
}
const nomTeinte = (labels: string[], valeur: number) => (valeur ? labels[valeur - 1] : 'D’origine')

/** Une figurine de la galerie ; celle qu'on a choisie prend le teint choisi, quand il est prêt : l'image d'avant reste jusque-là (la case
 *  se vidait une seconde. Elisa, 27 déc. : « ça flashe beaucoup »). */
function Vignette({ p, look }: { p: Perso; look: Look | null }) {
  const [prete, setPrete] = useState('')
  const cle = look ? encodeLook(look) : ''
  return (
    <span className="relative block">
      <img src={persoImg(p)} alt="" loading="lazy" draggable={false} className="block aspect-300/440 w-full select-none" style={cle && prete === cle ? { visibility: 'hidden', transition: 'visibility 0s 0.25s' } : undefined} />
      {look && <span className="absolute inset-x-0 bottom-0"><Character look={look} still className="block w-full" onPret={() => setPrete(cle)} /></span>}
    </span>
  )
}

/** Tout ce qu'on peut choisir : la figurine (par catégorie et couleur de peau), sa taille, les détails, le fond. */
function PersoOptions({ ed, color, setColor, owned = [], pres, enfant = false, autre = false }: { ed: Perso_; color: string; setColor: (v: string) => void; owned?: string[]; pres?: Presentation; enfant?: boolean; autre?: boolean }) {
  const { look, mine, group, set, tune, pick } = ed
  // un enfant à ajouter : pas de « Femme » ni d'« Homme » (Elisa, 3 déc.)
  const groupes = enfant ? GROUPS.filter((g) => g.key === 'fille' || g.key === 'garcon' || g.key === 'bebe') : GROUPS
  // les teints, du plus clair au plus foncé (Elisa, 3 déc.) ; le sien (0) à sa place dans la suite
  const peaux = [...peauxDe(mine)].sort((a, b) => b.lab[0] - a.lab[0])
  const peau = peauOf(mine, look)
  const [section, setSection] = useState<'personnage'|'details'|'fond'>('personnage')
  const [tab, setTab] = useState<'cheveux' | 'visage' | 'lunettes' | 'maquillage'>('cheveux')
  const vis = VISAGES[mine.id]
  const grain = placeChoisie(mine, look), places = placesDe(mine)
  const poser = section === 'details' && tab === 'visage' && grain !== 0
  useEffect(() => {
    ed.setPoser(poser)
    return () => ed.setPoser(false)
  }, [poser]) // eslint-disable-line react-hooks/exhaustive-deps
  const chooseSkin = (q: number) => {
    set({q})
  }
  // La première sélection montre d’emblée plusieurs teints, générations et styles.
  // On trie la galerie sans déplacer PERSOS, dont les indices sont enregistrés dans les profils.
  const premieres: Record<Group, string[]> = {
    femme: ['f01', 'f14', 'f21', 'f20', 'f19', 'f06', 'f04', 'gf2', 'gf8'],
    homme: ['h01', 'h03', 'h21', 'h20', 'h19', 'h12', 'h22', 'gm1', 'h23', 'h06', 'gm10', 'gm8'],
    fille: ['fi1', 'fi3', 'fi10', 'fi8', 'fi7', 'fi9', 'fi5', 'fi6', 'fa2', 'fa8', 'fa7'],
    garcon: ['gi1', 'gi3', 'gi9', 'gi7', 'gi5', 'gi8', 'gi6', 'ga2', 'ga7'],
    bebe: ['b1', 'b3', 'b5', 'b7', 'b2', 'b4', 'b8'],
  }
  const priorite = (p: Perso) => {
    const i = premieres[group].indexOf(p.id)
    return i < 0 ? premieres[group].length : i
  }
  // à l'accueil, on a dit son âge, ses cheveux, sa peau : les figurines qui y ressemblent le plus viennent d'abord
  const ressemblance = (p: Perso) => (pres ? noterFigurine(pres, p, PEAUX)?.score ?? -99 : 0)
  const list = PERSOS.filter((p) => p.g === group).sort(
    (p, q) => ressemblance(q) - ressemblance(p) || priorite(p) - priorite(q) || Number(!!p.s) - Number(!!q.s) || p.t - q.t,
  )
  // ce qu'on touchera sans doute se prépare pendant qu'on regarde : les autres teints, les premières figurines, ou les couleurs de cheveux
  const cheveux = section === 'details' && tab === 'cheveux' && !!vis?.ha
  const cleLook = encodeLook(look)
  useEffect(() => {
    if (section !== 'personnage' && !cheveux) return
    let arreter = () => {}
    const t = window.setTimeout(() => {
      const ici = peaux.findIndex((x) => x.t === peau), proche = (a: number, b: number) => Math.abs(a - ici) - Math.abs(b - ici)
      arreter = prevoir(cheveux
        ? (mine.c === 'voile' ? VOILES : CHEVEUX).map((_, i) => ({ ...look, x: i + 1 }))
        : [...[...peaux.keys()].sort(proche).map((i) => ({ ...look, q: peaux[i].t })), ...list.slice(0, 5).map((p) => ({ ...look, ...ed.enLui(p) }))])
    }, 700)
    return () => { window.clearTimeout(t); arreter() }
  }, [cleLook, section, cheveux, group]) // eslint-disable-line react-hooks/exhaustive-deps
  const galerie = useRef<HTMLDivElement>(null)
  const galerieId = useId()
  // « Tout afficher » (Elisa, 3 déc.) : toutes les figurines de la catégorie, cinq par ligne ; sinon une seule ligne,
  // qui défile au doigt
  const [tout, setTout] = useState(false)
  useEffect(() => {
    galerie.current?.scrollTo({ left: 0, behavior: 'instant' })
  }, [group, section])
  // tout affiché : la fiche descend d'elle-même jusqu'à la galerie, on voit les figurines arrivées dessous
  // (Elisa, 3 déc. : « on reste sur la même zone, il y a un truc en bas, mais on ne l'a pas capté »)
  const enTete = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (tout) montrerDans(enTete.current, 'start')
  }, [tout])
  const titre = (t: string) => <p className="entete mt-5 px-1!">{t}</p>
  const accs = ACCESSORIES.map((a, i) => ({ a, i })).filter(({ a, i }) => i && owned.includes(`mode:${a}`))
  const anneau = (on: boolean) => (on ? '0 0 0 2.5px #FFFFFF, 0 0 0 4.5px #7A5AE0' : 'inset 0 0 0 1px rgba(29,26,43,0.12)')
  /** Le titre d'un nuancier, avec le nom de ce qui est choisi (« Brun foncé ») : deux bruns se ressemblent, leur nom non. */
  const teinte = (t: string, nom: string, className = 'mb-2') => (
    <p className={`${className} flex items-baseline justify-between gap-3 text-note font-semibold text-brume`}>{t}<span className="text-sous text-teinte-fonce" aria-live="polite">{nom}</span></p>
  )
  const coche = (hex: string) => <Check size={17} strokeWidth={3.6} className="anim-pop" style={{ color: clair(hex) ? '#2B2540' : '#FFFFFF' }} aria-hidden="true" />
  /** Des pastilles de couleur ; la première (0) garde la couleur d'origine de la figurine. */
  const nuancier = (labels: string[], hexes: string[], value: number, onPick: (i: number) => void, origin?: string, originLabel?: string) => (
    <div className="flex flex-wrap gap-2.5">
      {originLabel !== undefined && (
        <button
          onClick={() => onPick(0)}
          aria-pressed={value === 0}
          aria-label={originLabel}
          className={`presse flex h-11 items-center gap-1.5 rounded-full pl-1 pr-3 text-note font-semibold ${couleurPuce(value === 0)}`}
        >
          <span className="grid h-7 w-7 place-items-center rounded-full" style={{ background: origin ?? 'transparent', boxShadow: 'inset 0 0 0 1px rgba(29,26,43,0.12)' }}>{value === 0 && coche(origin ?? '#FFFFFF')}</span>
          {originLabel}
        </button>
      )}
      {hexes.map((hex, i) => (
        <button key={labels[i]} onClick={() => onPick(i + 1)} aria-pressed={value === i + 1} aria-label={labels[i]} title={labels[i]} className="presse flex h-11 w-11 items-center justify-center rounded-full"><span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: hex, boxShadow: anneau(value === i + 1) }}>{value === i + 1 && coche(hex)}</span></button>
      ))}
    </div>
  )
  const puces = (labels: string[], value: number, onPick: (i: number) => void) => (
    <div className="flex flex-wrap gap-2">
      {labels.map((label, i) => (
        <button
          key={label}
          onClick={() => onPick(i)}
          aria-pressed={value === i}
          className={`presse h-11 rounded-full px-3.5 text-sous font-semibold transition-colors ${couleurPuce(value === i)}`}
        >
          {label}
        </button>
      ))}
    </div>
  )

  return (
    <>
      <div className="mb-4" aria-label="Personnaliser le personnage">
        <Segments passage
          value={section}
          onChange={(key) => {
            setSection(key)
            // les détails (cheveux, yeux, lunettes) se voient de près ; le reste, en entier
            ed.setZoom(key === 'details')
          }}
          options={[{ key: 'personnage', label: 'Personnage' }, { key: 'details', label: 'Détails' }, { key: 'fond', label: 'Fond' }]}
        />
      </div>
      <div id={`perso-panel-${galerieId}`} role="tabpanel" aria-label={section === 'personnage' ? 'Personnage' : section === 'details' ? 'Détails' : 'Fond'}>
      {section === 'personnage' && <>
      {!enfant && <DepuisPhoto autre={autre} avatar={encodeLook(look)} choisir={(a) => {
        // tout le personnage, pas seulement ce qui change : sinon les lunettes ou la teinture d'avant restent sur le nouveau
        ed.set({ ...Object.fromEntries(Object.keys(look).map((k) => [k, 0])), ...lookOf(a) })
        ed.setZoom(false)
      }} />}
      <Segments passage value={group} onChange={(g) => ed.setGroup(g)} options={groupes} />

      <p className="mb-2 mt-4 flex items-baseline justify-between gap-3 px-1 text-sous font-semibold">Teint<span className="text-teinte-fonce" aria-live="polite">{((s) => (s ? `${nomPeau(s.lab[0])}${s.t === 0 ? ' · d’origine' : ''}` : ''))(peaux.find((x) => x.t === peau))}</span></p>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Couleur de peau">
        {peaux.map(skin => {
          const on = peau === skin.t
          return (
            <button key={skin.t} type="button" onClick={() => chooseSkin(skin.t)} aria-pressed={on}
              aria-label={`${nomPeau(skin.lab[0])}${skin.t === 0 ? ' · teint d’origine' : ''}`}
              className={`presse relative flex h-11 w-11 items-center justify-center rounded-full ${pres ? 'choix-pop' : ''}`}>
              <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: labHex(skin.lab), boxShadow: anneau(on) }}>{on && coche(labHex(skin.lab))}</span>
            </button>
          )
        })}
      </div>
      <div ref={enTete} className="mb-1 mt-4 flex min-h-11 items-center justify-between gap-3 px-1">
        <p className="text-sous font-semibold">Personnage</p>
        {list.length > 5 && (
          <button type="button" onClick={() => (tap(), setTout((v) => !v))} aria-controls={galerieId} aria-expanded={tout} className="presse -mr-1 flex min-h-11 items-center gap-0.5 rounded-lg px-1 text-sous font-semibold text-teinte-fonce">
            {tout ? 'Afficher moins' : 'Tout afficher'}
            <ChevronRight size={17} strokeWidth={2.4} aria-hidden="true" className={`transition-transform duration-200 ${tout ? '-rotate-90' : ''}`} />
          </button>
        )}
      </div>
      <div>
        <div ref={galerie} id={galerieId} className={tout ? 'grid grid-cols-5 gap-1 p-1' : 'no-bar flex min-w-0 snap-x snap-mandatory gap-1 overflow-x-auto p-1'} role="group" aria-label="Galerie de personnages">
        {list.map((p) => {
          const on = p.id === mine.id
          return (
            <button
              key={p.id}
              onClick={() => pick(p)}
              aria-pressed={on}
              aria-label={p.label}
              style={tout ? undefined : { flexBasis: 'calc((100% - 16px) / 5)', minWidth: 44 }}
              className={`presse relative shrink-0 snap-start overflow-hidden rounded-[12px] px-0.5 pb-1 pt-2 transition-shadow ${pres ? 'choix-pop' : ''} ${on ? 'bg-teinte-doux ring-[2.5px] ring-inset ring-teinte' : 'bg-carte'}`}
            >
              <Vignette p={p} look={on && peau ? { ...toutEnlever(look), x: 0, y: 0, j: 0, G: 0, L: 0 } : null} />
              {on && (
                <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-teinte text-white shadow-carte" aria-hidden="true">
                  <Check size={10} strokeWidth={3.2} />
                </span>
              )}
            </button>
          )
        })}
      </div>

      </div>


      </>}
      {section === 'details' && <>
      <div className="details-onglets grid grid-cols-4 gap-1" role="tablist" aria-label="Détails du visage">
        {(
          [
            ['cheveux', mine.c === 'voile' ? 'Voile' : 'Cheveux'],
            ['visage', 'Visage'],
            ['lunettes', 'Lunettes'],
            ['maquillage', 'Maquillage'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => (select(), setTab(k), ed.setZoom(true))}
            className={`presse min-h-11 rounded-full px-1 text-note font-semibold transition-colors ${tab === k ? couleurPuce(true) : 'bg-carte text-encre'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="groupe mt-3 p-3.5">
        {tab === 'cheveux' &&
          (vis?.ha ? (
            <>
              {teinte(mine.c === 'voile' ? 'Couleur du voile' : 'Couleur des cheveux', nomTeinte((mine.c === 'voile' ? VOILES : CHEVEUX).map((t) => t.label), look.x ?? 0))}
              {mine.c === 'voile'
                ? nuancier(VOILES.map((t) => t.label), VOILES.map((t) => labHex(t.lab)), look.x ?? 0, (i) => tune({ x: i }), labHex(vis.ha), 'D’origine')
                : nuancier(CHEVEUX.map((t) => t.label), CHEVEUX.map((t) => labHex(t.lab)), look.x ?? 0, (i) => tune({ x: i }), labHex(vis.ha), 'D’origine')}
            </>
          ) : (
            <p className="text-sous text-brume">{mine.c === 'chauve' ? 'Pas de cheveux à colorer sur cette figurine.' : 'La couleur de cette coiffure ne se change pas. Choisis une figurine qui en a une autre.'}</p>
          ))}
        {tab === 'visage' && (
          <>
            {teinte('Couleur des yeux', nomTeinte(YEUX.map((t) => t.label), look.y ?? 0))}
            {nuancier(YEUX.map((t) => t.label), YEUX.map((t) => labHex(t.lab)), look.y ?? 0, (i) => tune({ y: i }), '#2B2224', 'D’origine')}
            <p className="mb-2 mt-4 text-note font-semibold text-brume">Grain de beauté</p>
            {puces(['Sans', ...places.map((q) => q.label), ...(grain < 0 ? ['Ailleurs'] : [])], grain < 0 ? places.length + 1 : grain, (i) => i <= places.length && tune(i ? poserGrain(mine, places[i - 1].u, places[i - 1].w) : SANS_GRAIN))}
            {grain !== 0 && <p className="anim-fondu mt-2 text-note text-brume">Ou touche le visage, là où tu le veux.</p>}
            {vis?.bouche ? (
              <>
                <p className="mb-2 mt-4 text-note font-semibold text-brume">Nez</p>
                {puces(NEZ, look.n ?? 0, (i) => tune({ n: i }))}
                <p className="mb-2 mt-4 text-note font-semibold text-brume">Bouche</p>
                {puces(BOUCHES, look.u ?? 0, (i) => tune({ u: i }))}
                <p className="mb-2 mt-4 text-note font-semibold text-brume">Fossettes</p>
                {puces(['Sans', 'Avec'], look.d ?? 0, (i) => tune({ d: i }))}
              </>
            ) : (
              <p className="mt-4 text-sous text-brume">Avec la barbe, le nez, la bouche et les fossettes restent ceux de la figurine.</p>
            )}
          </>
        )}
        {tab === 'lunettes' && (
          <>
            {mine.l ? (
              <p className="text-sous text-brume">Cette figurine porte déjà ses lunettes. Pour en choisir d'autres, prends une figurine sans lunettes.</p>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-2">
                  {LUNETTES.map((label, i) => {
                    const on = (look.j ?? 0) === i
                    return (
                      <button
                        key={label}
                        onClick={() => tune({ j: i })}
                        aria-pressed={on}
                        aria-label={label}
                        className={`presse flex h-16 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-note font-semibold transition-colors ${on ? 'bg-teinte-doux text-teinte-fonce ring-2 ring-teinte' : 'bg-remplissage text-encre'}`}
                      >
                        {i ? <img src={`./art/persos/lun-${FORMES_LUNETTES[i - 1]}-${COULEURS_MONTURE[look.w ?? 0] ?? 'noire'}.webp`} alt="" className="h-6 w-auto max-w-full" draggable={false} /> : <span className="h-6 leading-6 text-brume">—</span>}
                        {label}
                      </button>
                    )
                  })}
                </div>
                {(look.j ?? 0) > 0 && (
                  <>
                    {teinte('Monture', MONTURES[look.w ?? 0]?.label ?? '', 'mb-2 mt-4')}
                    {nuancier(MONTURES.map((m) => m.label), MONTURES.map((m) => m.hex), (look.w ?? 0) + 1, (i) => tune({ w: Math.max(0, i - 1) }))}
                  </>
                )}
              </>
            )}
          </>
        )}
        {tab === 'maquillage' && (
          <>
            <p className="mb-2 text-note font-semibold text-brume">Taches de rousseur</p>
            {puces(['Sans', 'Avec'], look.f ?? 0, (i) => tune({ f: i }))}
            <p className="mb-2 mt-4 text-note font-semibold text-brume">Blush</p>
            {puces(BLUSH, look.z ?? 0, (i) => tune({ z: i }))}
          </>
        )}
      </div>
      {titre('Morphologie')}
      <div className="groupe space-y-4 px-4 pb-4 pt-3.5">
        <Curseur
          label="Taille"
          gauche="Plus petite"
          droite="Plus grande"
          valeur={look.G || 5}
          noms={['Toute petite', 'Petite', 'Plutôt petite', 'Un peu petite', 'Moyenne', 'Un peu grande', 'Plutôt grande', 'Grande', 'Très grande']}
          onToucher={() => ed.setZoom(false)}
          onChange={(v) => ed.corps({ G: v === 5 ? 0 : v })}
        />
        <Curseur
          label="Silhouette"
          gauche="Plus fine"
          droite="Plus ronde"
          valeur={look.L || 5}
          onToucher={() => ed.setZoom(false)}
          onChange={(v) => ed.corps({ L: v === 5 ? 0 : v })}
        />
      </div>
      {accs.length > 0 && (
        <>
          {titre('De la boutique')}
          <div className="flex flex-wrap gap-2">
            {[{ a: '', i: 0 }, ...accs].map(({ a, i }) => {
              // chaque chose a sa place : on en porte plusieurs à la fois ; « Rien » enlève tout
              const on = a ? portes(look).includes(a) : portes(look).length === 0
              return (
                <button
                  key={i}
                  onClick={() => set(a ? (on ? enlever(look, a) : mettre(look, a)) : toutEnlever(look))}
                  aria-pressed={on}
                  className={`presse flex h-11 items-center gap-1.5 rounded-full pl-1.5 pr-3.5 text-sous font-semibold transition-colors ${couleurPuce(on)}`}
                >
                  {a ? <img src={`./art/mode-${a}.webp`} alt="" className="h-8 w-8" /> : <span className="w-1.5" />}
                  {a ? shopItem(`mode:${a}`)?.name ?? a : 'Rien'}
                </button>
              )
            })}
          </div>
        </>
      )}

      </>}
      {section === 'fond' && <>
      <p className="mb-4 flex items-baseline justify-between gap-3 text-sous text-brume">Choisis la couleur derrière ton personnage.<span className="shrink-0 font-semibold text-teinte-fonce first-letter:uppercase" aria-live="polite">{NOMS_FONDS[color] ?? color}</span></p>
      <div className="flex flex-wrap gap-2.5 px-1">
        {COLOR_KEYS.map((k) => (
          <button
            key={k}
            onClick={() => {
              select()
              setColor(k)
            }}
            aria-pressed={color === k}
            aria-label={`Fond ${NOMS_FONDS[k] ?? k}`}
            className="presse flex h-11 w-11 items-center justify-center rounded-full"
          ><span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: `linear-gradient(160deg, ${COLORS[k].bg}, ${COLORS[k].ring})`, boxShadow: color === k ? `0 0 0 2.5px #FFFFFF, 0 0 0 4.5px ${COLORS[k].ring}` : undefined }}>{color === k && coche('#FFFFFF')}</span></button>
        ))}
      </div>
      </>}
      </div>
    </>
  )
}

type ProfileProps = { name: string; setName: (v: string) => void; avatar: string; setAvatar: (v: string) => void; color: string; setColor: (v: string) => void; placeholder?: string; owned?: string[] }

/** Dans le champ, un exemple plutôt que le titre répété (Elisa, 27 novembre : « répétition »). */
const exemplePrenom = (placeholder: string) => (placeholder.startsWith('Son') ? 'Ex. : Lina' : 'Ex. : Mamie Jo')

/** Ce que le prénom débloque, pour soi ou pour un enfant. */
const aidePrenom = (placeholder: string) => (placeholder.startsWith('Son') ? 'Il apparaît sous son personnage, pour toute la famille.' : 'Il apparaît sous ton personnage, pour toute la famille.')

function NameField({ name, setName, placeholder }: { name: string; setName: (v: string) => void; placeholder: string }) {
  const id = useId()
  return (
    <>
      <ChampRequis id={id} className="mt-5" label={placeholder} aide={aidePrenom(placeholder)}>
        <input id={id} required aria-describedby={`${id}-aide`} autoComplete="given-name" enterKeyHint="done" className={`${CHAMP_REQUIS} h-[56px]! text-center font-rond text-titre3 placeholder:font-sans placeholder:text-corps placeholder:font-normal placeholder:text-pale`} placeholder={exemplePrenom(placeholder)} maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
      </ChampRequis>
    </>
  )
}

/** Choisir son personnage dans une fenêtre déjà ouverte (Famille) : l'aperçu, le prénom, puis tous les choix. */
/** Les noms des fonds de portrait, dits à VoiceOver avec leurs accents. */
const NOMS_FONDS: Record<string, string> = { peche: 'pêche', lavande: 'lavande', menthe: 'menthe', ciel: 'ciel', soleil: 'soleil', rose: 'rose', sauge: 'sauge', corail: 'corail' }

/** Le personnage dans une fenêtre (Famille : le mien, ou celui d'un enfant). Le prénom à côté de l'aperçu, « Prénom * »,
 *  sans phrase d'explication (Elisa, 3 déc. : « les personnages doivent être au centre de l'expérience, pas les
 *  textes »). enfant : les catégories des enfants, et l'aperçu à leur échelle. */
export function ProfilePicker({ name, setName, avatar, setAvatar, color, setColor, placeholder = 'Ton prénom ou ton surnom', owned = [], enfant = false }: ProfileProps & { enfant?: boolean }) {
  const ed = usePerso(avatar, setAvatar)
  const nameId = useId()
  // celui d'avant reste sous les yeux dès qu'on change quelque chose : un toucher le remet (audit du 25 déc.)
  const [avant] = useState(() => ({ avatar, color }))
  const change = !!avant.avatar && (encodeLook(lookOf(avatar)) !== encodeLook(lookOf(avant.avatar)) || color !== avant.color)
  return (
    <>
      <div className="sticky top-0 z-10 -mx-5 mb-4 flex items-center gap-3 haut-de-feuille border-b border-trait px-5 pb-4">
        {/* sur un petit iPhone, le portrait rapetisse : le prénom se lit en entier (les familles test, 10 déc.) */}
        <Portrait ed={ed} color={color} size={typeof window !== 'undefined' && window.innerWidth < 380 ? 112 : 148} enfant={enfant} />
        <div className="min-w-0 flex-1">
          <ChampRequis id={nameId} compact etoile label={enfant || placeholder.startsWith('Son') ? 'Prénom' : 'Ton prénom ou surnom'}>
            <input id={nameId} required autoComplete="given-name" enterKeyHint="done" className={`${CHAMP_REQUIS} font-rond text-titre3 placeholder:font-sans placeholder:text-corps placeholder:font-normal placeholder:text-pale`} placeholder={!enfant && placeholder.startsWith('Son') ? 'Ex. : Papi Jo' : exemplePrenom(placeholder)} maxLength={24} value={name} onChange={e => setName(e.target.value)} />
          </ChampRequis>
          {/* la place est toujours là : le champ ne bouge pas quand il apparaît */}
          <div className="mt-2 h-[52px]">
            {change && (
              <button type="button" onClick={() => { select(); setAvatar(avant.avatar); setColor(avant.color); ed.setZoom(false) }} className="presse anim-fondu flex h-[52px] max-w-full items-center gap-2 rounded-full bg-carte py-1 pl-1 pr-3.5 text-left shadow-carte" aria-label="Reprendre le personnage d’avant">
                <Avatar m={{ avatar: avant.avatar, color: avant.color, user_id: null, id: 'avant' }} size={44} />
                <span className="min-w-0"><span className="block text-mini text-brume">Avant</span><span className="flex items-center gap-1 text-note font-bold text-teinte-fonce"><Undo2 size={13} strokeWidth={2.8} aria-hidden="true" />Reprendre</span></span>
              </button>
            )}
          </div>
        </div>
      </div>
      <div>
        <PersoOptions ed={ed} color={color} setColor={setColor} owned={owned} enfant={enfant} autre={placeholder.startsWith('Son')} />
      </div>
    </>
  )
}

/** Le premier écran du personnage : l'aperçu, le prénom, et les choix dans une fenêtre à part (l'aperçu y reste visible). */
export function ProfileStep({ name, setName, avatar, setAvatar, color, setColor, placeholder = 'Ton prénom ou ton surnom', owned = [], sansNom = false, pres }: ProfileProps & { sansNom?: boolean; pres?: Presentation }) {
  const ed = usePerso(avatar, setAvatar)
  const [open, setOpen] = useState(false)
  // la fenêtre s'ouvre par-dessus tout l'écran (data-feuilles), pas dans l'étape qui s'anime
  const here = useRef<HTMLDivElement>(null)
  const close = () => {
    setOpen(false)
    ed.setZoom(false)
  }
  const target = here.current?.closest<HTMLElement>('[data-feuilles]') ?? null
  return (
    <>
      <div ref={here} className="isolate shrink-0 overflow-hidden">
        <Portrait ed={ed} color={color} />
      </div>
      {!sansNom && <NameField name={name} setName={setName} placeholder={placeholder} />}
      <Btn kind={sansNom ? 'blanc' : 'teinte'} className="mt-4" onClick={() => setOpen(true)}>
        <Palette size={18} strokeWidth={2.4} /> Changer mon personnage
      </Btn>
      {open && target && createPortal(
        <Sheet title="Ton personnage" tall onClose={close} footer={<Btn onClick={close}>Terminer</Btn>}>
          <div className="haut-de-feuille sticky top-0 z-10 -mx-5 px-5 pb-3" style={{ boxShadow: '0 10px 12px -12px rgba(29,26,43,0.25)' }}>
            <Portrait ed={ed} color={color} size={156} />
          </div>
          <div className="pt-2">
            <PersoOptions ed={ed} color={color} setColor={setColor} owned={owned} pres={pres} />
          </div>
        </Sheet>,
        target,
      )}
    </>
  )
}

/** Le choix du décor : trois cartes compactes ; celle choisie s'illumine et sa maison fait un petit bond. */
export function HousePicker({ value, onChange }: { value: HouseType; onChange: (v: HouseType) => void }) {
  return (
    <div className="mt-2 grid grid-cols-3 gap-2.5" role="group" aria-label="L'ambiance de la maison">
      {HOUSES.map((h) => {
        const on = value === h.key
        return (
          <button
            type="button"
            key={h.key}
            onClick={(e) => {
              select()
              if (!on) petille(e.currentTarget)
              onChange(h.key)
            }}
            aria-pressed={on}
            aria-label={`${h.label} : ${h.hint}`}
            className={`choix-maison presse relative flex min-w-0 flex-col overflow-hidden rounded-[18px] bg-carte p-0 text-center text-encre ${on ? 'choix-maison-on' : ''}`}
          >
            <div className="w-full shrink-0 overflow-hidden">
              <div key={on ? 'on' : 'off'} className={on ? 'maison-hop' : ''}>
                <House type={h.key} items={[]} phase="jour" className="aspect-[1/0.8]! w-full!" bare />
              </div>
            </div>
            {on && (
              <span className="anim-pop absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-teinte text-white shadow-carte" aria-hidden="true">
                <Check size={14} strokeWidth={3.2} />
              </span>
            )}
            <span className={`mt-1.5 block w-full whitespace-nowrap px-1 text-[13px] font-extrabold leading-[17px] tracking-[-0.1px] ${on ? 'text-teinte-fonce' : 'text-encre'}`}>{h.label}</span>
            <span className="block w-full flex-1 px-1.5 pb-2.5 pt-0.5 text-[11.5px] font-semibold leading-[14px] text-brume">{h.hint}</span>
          </button>
        )
      })}
    </div>
  )
}
