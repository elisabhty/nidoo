// Le diaporama d'un album : on le prépare (les photos, leur cadre, un texte, un sticker, un effet, la musique), on le
// regarde en plein écran, et d'un geste on l'envoie sur la télé, on le partage, on le garde dans l'album ou on le
// publie dans le fil. Le dessin et la vidéo sont dans src/lib/diaporama.ts.
import {
  Airplay, Ban, Bike, Check, ChevronDown, ChevronLeft, ChevronRight, Circle, Crop, Heart, Images, Maximize2, Monitor, Moon, Music, Pause, PartyPopper, Play,
  Plus, Settings2, Share2, Smartphone, Smile, Snowflake, Sparkles, Star, Sun, Trash2, Tv, Type, VolumeX, X, FolderDown, RotateCcw, House,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { select, success, tap } from '../lib/haptic'
import { BoutonAnnuler, Repli, useAnnuler } from './gestes'
import { couleurPuce } from '../lib/puces'
import { reserverAudioDiaporama } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Folder, FolderItem } from '../lib/types'
import { errorText, familyLabel } from '../lib/util'
import { airPlayDisponible, connecterTele, reserverTele, type VideoAirPlay } from '../lib/lectureTele'
import { VIDEO_FIL_MAX_S } from '../lib/video'
import { pont, pontSait } from '../lib/pont'
import {
  chargerMusique, chargerRessources, musiquesDispo, COULEURS, dessiner, DUREES, dureeTotale, EFFETS, enVideo, FIN, FORMATS, garderDiaporama, INTRO,
  formatDesPhotos, instant, lireDiaporama, MAX_PHOTOS, MUSIQUES, nouveauDiaporama, ratioDe, STICKERS_DIAPO, TRANSITIONS, volumeA,
  type Diapo, type Diaporama, type Effet, type Musique, type Ressources, type StyleTexte, type Video, dureeDite, cadreReel, POLICES_DIAPO, tirages,
} from '../lib/diaporama'
import { CADRE_CENTRE, partVisible, placeCadre } from '../lib/cadre'
import { Cadrage } from './cadrage'
import { Btn, Segments, Sheet } from './ui'

const ICONES_EFFETS: Record<string, ReactNode> = {
  aucun: <Ban size={28} />,
  confettis: <PartyPopper size={28} />,
  coeurs: <Heart size={28} />,
  etoiles: <Star size={28} />,
  bulles: <Circle size={28} />,
  neige: <Snowflake size={28} />,
}
const STYLES: { cle: StyleTexte; nom: string }[] = [
  { cle: 'simple', nom: 'Simple' },
  { cle: 'surligne', nom: 'Surligné' },
  { cle: 'etiquette', nom: 'Étiquette' },
]
const PLACES = [
  { y: 0.16, nom: 'En haut' },
  { y: 0.5, nom: 'Au milieu' },
  { y: 0.82, nom: 'En bas' },
]
const TAILLES = [
  { v: 0.16, nom: 'Petit' },
  { v: 0.24, nom: 'Moyen' },
  { v: 0.34, nom: 'Grand' },
]

/** Le bouton qui ouvre le diaporama d'un album (à partir de deux photos). */
export function BoutonDiaporama({ folder, photos }: { folder: Folder; photos: FolderItem[] }) {
  const [ouvert, setOuvert] = useState(false)
  const pretes = photos.filter((p) => p.image_url && !p.id.startsWith('envoi-'))
  if (pretes.length < 2) return null
  return (
    <>
      <button onClick={() => { tap(); setOuvert(true) }} className="presse flex min-h-11 items-center gap-1.5 rounded-full bg-teinte-doux px-3.5 text-sous font-semibold text-teinte-fonce">
        <Play size={15} fill="currentColor" strokeWidth={0} /> Diaporama
      </button>
      {ouvert && <EditeurDiaporama folder={folder} photos={pretes} onClose={() => setOuvert(false)} />}
    </>
  )
}

function useRessources(d: Diaporama | null) {
  const res = useRef<Ressources>({ images: new Map(), stickers: new Map() })
  const [version, setVersion] = useState(0)
  const cle = d ? `${d.format}|${d.diapos.map((x) => x.url + (x.sticker?.cle ?? '')).join(',')}` : ''
  useEffect(() => {
    if (!d) return
    let vivant = true
    void (async () => {
      // les polices de l'appli, avant de dessiner le moindre texte
      await Promise.all(POLICES_DIAPO.map((f) => document.fonts?.load(f).catch(() => undefined)))
      await chargerRessources(d, res.current)
      if (vivant) setVersion((v) => v + 1)
    })()
    return () => {
      vivant = false
    }
  }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  return { res: res.current, version }
}

/** La vignette d'une photo, cadrée comme dans le film : entière sur son fond flou, ou là où on l'a placée. */
function PhotoDiapo({ x, ratio }: { x: Diapo; ratio: number }) {
  const [t, setT] = useState<{ w: number; h: number } | null>(null)
  const p = t && placeCadre(t.w, t.h, 100, 100 / ratio, cadreReel(x, t.w, t.h, ratio))
  const fond = !!p && (p.w < 99.5 || p.h < 99.5 / ratio)
  return (
    <>
      {fond && <img src={x.url} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover blur-md brightness-75" />}
      <img src={x.url} alt="" draggable={false} onLoad={(e) => setT({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} loading="lazy"
        className={p ? 'absolute max-w-none' : 'h-full w-full object-cover'}
        style={p ? { left: `${p.x}%`, top: `${p.y * ratio}%`, width: `${p.w}%`, height: `${p.h * ratio}%` } : undefined} />
    </>
  )
}

/** Ranger les photos : un appui long en soulève une, elle suit le doigt, les autres lui font de la place (l'expert design,
 *  26 déc. : « Avant / Après » se lisait comme une comparaison). Avant l'appui long, le doigt fait défiler la page. */
function useRanger(grille: RefObject<HTMLDivElement | null>, /** la grille est à l'écran */ la: boolean, ids: string[], deplacer: (de: number, vers: number) => void) {
  type Porte = { id: string; url: string; x: number; y: number; dx: number; dy: number; w: number; h: number }
  const [porte, setPorte] = useState<Porte | null>(null)
  const g = useRef<Porte | null>(null)
  const etat = useRef<{ x: number; y: number; timer: number; pid: number } | null>(null)
  const pose = useRef(false)
  const vu = useRef({ ids, deplacer })
  vu.current = { ids, deplacer }
  const maj = (p: Porte | null) => { g.current = p; setPorte(p) }
  // Safari n'écoute, pour un geste, que ce qui était branché quand il a commencé (voir deplacerRepas.tsx)
  useEffect(() => {
    const el = grille.current
    if (!el) return
    const bloque = (e: TouchEvent) => void ((g.current || pose.current) && e.cancelable && e.preventDefault())
    el.addEventListener('touchmove', bloque, { passive: false })
    el.addEventListener('touchend', bloque, { passive: false })
    return () => { el.removeEventListener('touchmove', bloque); el.removeEventListener('touchend', bloque) }
  }, [grille, la])
  useEffect(() => () => window.clearTimeout(etat.current?.timer), [])
  const viser = (x: number, y: number) => {
    const c = document.elementsFromPoint(x, y).map((e) => (e as HTMLElement).closest<HTMLElement>('[data-diapo]')).find(Boolean)
    const p = g.current
    if (!p || !c || c.dataset.diapo === p.id) return
    const { ids: l, deplacer: f } = vu.current
    const de = l.indexOf(p.id), vers = l.indexOf(c.dataset.diapo!)
    if (de < 0 || vers < 0) return
    select()
    f(de, vers)
  }
  const enCours = !!porte
  useEffect(() => {
    if (!enCours) return
    // près du bord, la page défile toute seule
    const defile = window.setInterval(() => {
      const p = g.current, z = grille.current?.parentElement
      if (!p || !z) return
      const r = z.getBoundingClientRect()
      const v = p.y < r.top + 56 ? -9 : p.y > r.bottom - 56 ? 9 : 0
      if (v) { z.scrollTop += v; viser(p.x, p.y) }
    }, 16)
    const bouge = (e: PointerEvent) => {
      const p = g.current
      if (!p) return
      maj({ ...p, x: e.clientX, y: e.clientY })
      viser(e.clientX, e.clientY)
    }
    const fin = () => {
      pose.current = true
      window.setTimeout(() => (pose.current = false), 60)
      tap()
      maj(null)
    }
    window.addEventListener('pointermove', bouge)
    window.addEventListener('pointerup', fin)
    window.addEventListener('pointercancel', fin)
    return () => { window.clearInterval(defile); window.removeEventListener('pointermove', bouge); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin) }
  }, [enCours]) // eslint-disable-line react-hooks/exhaustive-deps
  // les autres glissent jusqu'à leur nouvelle place
  const avant = useRef(new Map<string, DOMRect>())
  useLayoutEffect(() => {
    const el = grille.current
    if (!el) return
    const places = new Map<string, DOMRect>()
    el.querySelectorAll<HTMLElement>('[data-diapo]').forEach((c) => {
      const r = c.getBoundingClientRect(), a = avant.current.get(c.dataset.diapo!)
      places.set(c.dataset.diapo!, r)
      if (g.current && a && (a.left !== r.left || a.top !== r.top) && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        c.animate([{ transform: `translate(${a.left - r.left}px, ${a.top - r.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' })
    })
    avant.current = places
  })
  const proprietes = (id: string, url: string) => ({
    'data-diapo': id,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !e.isPrimary || vu.current.ids.length < 2) return
      const el = e.currentTarget, x = e.clientX, y = e.clientY
      etat.current = { x, y, pid: e.pointerId, timer: window.setTimeout(() => {
        etat.current = null
        const r = el.getBoundingClientRect()
        tap()
        maj({ id, url, x, y, dx: x - r.left, dy: y - r.top, w: r.width, h: r.height })
      }, e.pointerType === 'mouse' ? 180 : 320) }
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = etat.current
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 9) { window.clearTimeout(s.timer); etat.current = null }
    },
    onPointerUp: () => { window.clearTimeout(etat.current?.timer); etat.current = null },
    onPointerCancel: () => { window.clearTimeout(etat.current?.timer); etat.current = null },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClickCapture: (e: React.MouseEvent) => { if (pose.current) { e.preventDefault(); e.stopPropagation() } },
  })
  return { porte, proprietes }
}

type Feuille = null | 'reglages' | 'photos'
type Mode = null | 'texte' | 'sticker' | 'effet'

function EditeurDiaporama({ folder, photos, onClose }: { folder: Folder; photos: FolderItem[]; onClose: () => void }) {
  useLayoutEffect(() => {
    // Arrêter aussi une vidéo du fil ou de l'album restée en lecture derrière l'éditeur.
    window.dispatchEvent(new CustomEvent('nidoo-video-joue', { detail: null }))
    return reserverAudioDiaporama()
  }, [])
  const [d, setD] = useState<Diaporama | null>(null)
  const [sel, setSel] = useState(0)
  const [feuille, setFeuille] = useState<Feuille>(null)
  // régler le texte, le sticker ou l'effet de la photo : sous l'aperçu, qui reste visible
  const [mode, setMode] = useState<Mode>(null)
  const [cadrer, setCadrer] = useState(false)
  const [lecture, setLecture] = useState(false)
  // les photos de l'album, des plus anciennes aux plus récentes (l'ordre de l'histoire)
  const album = useMemo(() => [...photos].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((p) => ({ id: p.id, url: p.image_url! })), [photos])

  // le brouillon de cet album, s'il y en a un (ses photos remises à jour : les liens changent) ; sinon un nouveau
  useEffect(() => {
    let vivant = true
    void lireDiaporama(folder.id).then(async (b) => {
      if (!vivant) return
      const urls = new Map(album.map((p) => [p.id, p.url]))
      const repris = b ? { ...b, diapos: b.diapos.filter((x) => urls.has(x.id)).map((x) => ({ ...x, url: urls.get(x.id)! })) } : null
      if (repris && repris.diapos.length >= 1) return setD(repris)
      const format = await formatDesPhotos(album.map((p) => p.url))
      if (vivant) setD({ ...nouveauDiaporama(folder.id, folder.name, album), format })
    })
    return () => {
      vivant = false
    }
  }, [folder.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // gardé sur le téléphone à chaque changement (un instant après, pour ne pas écrire à chaque lettre)
  const aGarder = useRef<Diaporama | null>(null)
  useEffect(() => {
    if (!d) return
    aGarder.current = d
    const t = window.setTimeout(() => {
      aGarder.current = null
      void garderDiaporama(d)
    }, 400)
    return () => window.clearTimeout(t)
  }, [d])
  // on ferme, ou l'appli passe en arrière-plan : le dernier changement est gardé tout de suite. Avant, un texte écrit
  // juste avant de fermer était perdu : en rouvrant, la photo n'avait plus rien (Elisa, 19 déc.)
  useEffect(() => {
    const vite = () => {
      const x = aGarder.current
      aGarder.current = null
      if (x) void garderDiaporama(x)
    }
    const cachee = () => document.hidden && vite()
    document.addEventListener('visibilitychange', cachee)
    return () => {
      document.removeEventListener('visibilitychange', cachee)
      vite()
    }
  }, [])

  // « Les Blanchart », sous le titre du film et à la fin
  const { state } = useHome()
  const famille = familyLabel(state.family.name)
  useEffect(() => setD((v) => (v && v.famille !== famille ? { ...v, famille } : v)), [famille, d?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const { res, version } = useRessources(d)
  const [dispo, setDispo] = useState<Set<string> | null>(null)
  useEffect(() => {
    void musiquesDispo().then(setDispo)
  }, [])
  const diapo = d?.diapos[Math.min(sel, (d?.diapos.length ?? 1) - 1)]
  const changer = (f: (x: Diapo) => Diapo) => setD((v) => (v ? { ...v, diapos: v.diapos.map((x, k) => (k === sel ? f(x) : x)) } : v))
  const regler = (p: Partial<Diaporama>) => setD((v) => (v ? { ...v, ...p } : v))
  const { geste, proposer, oublier, duree: dureeAnnuler } = useAnnuler()
  // une photo retirée garde son décor et sa place : elle les retrouve si on la remet (l'expert design, 26 déc.)
  const retirees = useRef(new Map<string, { x: Diapo; k: number }>())
  const remettre = (id: string, url: string) => {
    const g = retirees.current.get(id)
    retirees.current.delete(id)
    setD((v) => {
      if (!v || v.diapos.some((x) => x.id === id) || v.diapos.length >= MAX_PHOTOS) return v
      const l = [...v.diapos]
      l.splice(g ? Math.min(g.k, l.length) : l.length, 0, g ? { ...g.x, url } : { id, url, cadre: CADRE_CENTRE })
      return { ...v, diapos: l }
    })
  }
  const retirer = (id: string) => {
    const k = d?.diapos.findIndex((x) => x.id === id) ?? -1
    if (!d || k < 0 || d.diapos.length <= 1) return
    const x = d.diapos[k]
    retirees.current.set(id, { x, k })
    regler({ diapos: d.diapos.filter((y) => y.id !== id) })
    setSel((s) => Math.max(0, Math.min(s > k ? s - 1 : s, d.diapos.length - 2)))
    return () => { remettre(id, x.url); setSel(k) }
  }
  const grille = useRef<HTMLDivElement>(null)
  const { porte, proprietes } = useRanger(grille, !!d && !mode, d?.diapos.map((x) => x.id) ?? [], (de, vers) => {
    setD((v) => {
      if (!v) return v
      const l = [...v.diapos]
      l.splice(vers, 0, ...l.splice(de, 1))
      return { ...v, diapos: l }
    })
    setSel(vers)
  })

  // l'aperçu : la photo choisie, qui se joue en boucle (figée pendant qu'on la règle, pour bien voir son texte)
  const toile = useRef<HTMLCanvasElement>(null)
  const fige = mode === 'texte' || mode === 'sticker'
  const glisse = useRef<null | 'sticker' | 'texte'>(null)
  useEffect(() => {
    const c = toile.current
    if (!c || !d || lecture) return
    const ctx = c.getContext('2d')!
    const intro = d.titre.trim() ? INTRO : 0
    const debut = intro + sel * d.duree
    const t0 = performance.now()
    let id = 0
    const image = () => {
      const u = fige || glisse.current ? Math.min(d.duree - 0.1, 2.2) : 0.35 + (((performance.now() - t0) / 1000) % (d.duree - 0.35))
      dessiner(ctx, d, debut + u, res)
      id = requestAnimationFrame(image)
    }
    image()
    return () => cancelAnimationFrame(id)
  }, [d, sel, fige, version, res, lecture])

  // faire glisser le sticker ou le texte sur la photo
  const pointer = (e: React.PointerEvent<HTMLCanvasElement>, phase: 'debut' | 'bouge' | 'fin') => {
    if (!diapo) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    if (phase === 'debut') {
      const s = diapo.sticker
      if (s && Math.hypot((x - s.x) * r.width, (y - s.y) * r.height) < Math.min(r.width, r.height) * s.taille * 0.7) glisse.current = 'sticker'
      else if (diapo.texte?.t && Math.abs(y - diapo.texte.y) < 0.14) glisse.current = 'texte'
      else glisse.current = null
      if (glisse.current) {
        e.currentTarget.setPointerCapture(e.pointerId)
        select()
      }
      return
    }
    if (phase === 'fin') {
      glisse.current = null
      return
    }
    const cx = Math.max(0.06, Math.min(0.94, x))
    const cy = Math.max(0.08, Math.min(0.92, y))
    if (glisse.current === 'sticker') changer((v) => (v.sticker ? { ...v, sticker: { ...v.sticker, x: cx, y: cy } } : v))
    if (glisse.current === 'texte') changer((v) => (v.texte ? { ...v, texte: { ...v.texte, y: cy } } : v))
  }

  if (!d || !diapo) {
    return createPortal(<div className="anim-fondu fixed inset-0 z-80 bg-fond" />, document.body)
  }
  const ratio = ratioDe(d.format)
  const total = dureeTotale(d)
  // « Cadrer » s'ouvre sur ce qu'on voit dans le film, et recule jusqu'à la photo entière
  const image = res.images.get(diapo.url)
  const cadreActuel = image ? cadreReel(diapo, image.width, image.height, ratio) : diapo.cadre
  const cadreMini = image ? Math.min(1, partVisible(image.width, image.height, ratio)) : 1
  const musique = MUSIQUES.find((m) => m.cle === d.musique && (!dispo || dispo.has(m.cle)))
  const deplacer = (sens: -1 | 1) => {
    const j = sel + sens
    if (j < 0 || j >= d.diapos.length) return
    select()
    const l = [...d.diapos]
    ;[l[sel], l[j]] = [l[j], l[sel]]
    regler({ diapos: l })
    setSel(j)
  }

  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-80 flex flex-col bg-fond text-encre" role="dialog" aria-modal="true" aria-label="Diaporama">
      {/* une seule barre à la fois : pendant un réglage, « ‹ » et « OK » remplacent la croix et « Regarder » (la croix fermait
          tout le diaporama alors qu'on croyait fermer le texte) */}
      <div className="flex items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--sat) + 8px)' }}>
        {mode ? (
          <button key="retour" onClick={() => { tap(); setMode(null) }} className="presse glass-control flex h-11 w-11 items-center justify-center rounded-full" aria-label="Revenir aux photos">
            <ChevronLeft size={22} />
          </button>
        ) : (
          <button key="fermer" onClick={() => { tap(); onClose() }} className="presse glass-control flex h-11 w-11 items-center justify-center rounded-full" aria-label="Fermer le diaporama (il reste gardé)">
            <X size={20} />
          </button>
        )}
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="truncate text-corps font-semibold">{mode === 'texte' ? 'Texte' : mode === 'sticker' ? 'Sticker' : mode === 'effet' ? 'Effet' : 'Diaporama'}</p>
          <p className="truncate text-note text-brume">{mode ? `Photo ${sel + 1} sur ${d.diapos.length}` : <>{d.diapos.length} photo{d.diapos.length > 1 ? 's' : ''} · {dureeDite(total)}</>}</p>
        </div>
        {mode ? (
          <button key="ok" onClick={() => { tap(); setMode(null) }} className="presse flex h-11 items-center gap-1 rounded-full bg-teinte px-4 text-sous font-bold text-white">
            <Check size={16} strokeWidth={3} /> OK
          </button>
        ) : (
          <button key="regarder" onClick={() => { tap(); setLecture(true) }} className="presse flex h-11 items-center gap-1.5 rounded-full bg-teinte px-4 text-sous font-bold text-white">
            <Play size={15} fill="currentColor" strokeWidth={0} /> Regarder
          </button>
        )}
      </div>

      {/* un vrai petit éditeur (Elisa, 1er déc. : « réfléchis pour que ce soit pratique ») : l'aperçu en haut ; dessous,
          les réglages du film et toutes ses photos en grand (on voit l'histoire d'un coup d'œil, on en touche une pour
          la travailler) ; en bas, sous le pouce, ce qu'on fait sur la photo choisie. En écrivant un texte ou en
          choisissant un sticker, l'aperçu reste en haut et le panneau prend la place du reste. */}
      <div className={mode ? 'shrink-0' : 'flex min-h-0 flex-1 flex-col'}>
        <div className="flex shrink-0 justify-center px-4 pt-3">
          <canvas
            ref={toile}
            width={ratio >= 1 ? 640 : 360}
            height={ratio >= 1 ? 360 : 640}
            className={`${mode ? 'max-h-[40dvh]' : 'max-h-[36dvh]'} w-auto max-w-full touch-none rounded-[18px] shadow-carte`}
            style={{ aspectRatio: String(ratio), height: ratio >= 1 ? undefined : mode ? '40dvh' : '36dvh', width: ratio >= 1 ? '100%' : undefined }}
            onPointerDown={(e) => pointer(e, 'debut')}
            onPointerMove={(e) => glisse.current && pointer(e, 'bouge')}
            onPointerUp={(e) => pointer(e, 'fin')}
            onPointerCancel={(e) => pointer(e, 'fin')}
            aria-label={`Photo ${sel + 1} sur ${d.diapos.length}${diapo.texte?.t ? `, texte : ${diapo.texte.t}` : ''}`}
            role="img"
          />
        </div>
        {!mode && (
          <>
            <div className="no-bar min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3">
              {/* le film entier : sa musique, son rythme, son format, son titre */}
              <button onClick={() => { tap(); setFeuille('reglages') }} className="presse flex min-h-[52px] w-full items-center gap-3 rounded-[18px] bg-carte px-4 text-left shadow-carte">
                <Music size={19} className="shrink-0 text-teinte" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sous font-semibold">{d.titre.trim() || 'Sans titre'}</span>
                  <span className="block truncate text-note text-brume">{musique ? musique.nom : 'Sans musique'} · {TRANSITIONS.find((x) => x.cle === d.transition)?.nom} · {d.duree} s</span>
                </span>
                <Settings2 size={18} className="shrink-0 text-brume" />
              </button>

              {/* toutes les photos, dans l'ordre du film, en grand */}
              <div className="mb-2 mt-4 flex items-baseline justify-between gap-2 px-1">
                <p className="shrink-0 whitespace-nowrap text-sous font-bold">Les photos</p>
                {geste
                  ? <span className="-my-3"><BoutonAnnuler key={geste.n} dit={geste.dit} duree={dureeAnnuler} onClick={() => { geste.annuler(); oublier() }} /></span>
                  : d.diapos.length > 1 && <p className="anim-fondu min-w-0 truncate text-note text-brume">Reste appuyé pour déplacer</p>}
              </div>
              <div ref={grille} className={`grid select-none gap-2.5 [-webkit-touch-callout:none] ${ratio >= 1 ? 'grid-cols-2' : 'grid-cols-3'}`} role="listbox" aria-label="Les photos du diaporama">
                {d.diapos.map((x, k) => (
                  <button
                    key={x.id}
                    role="option"
                    aria-selected={k === sel}
                    aria-label={`Photo ${k + 1}${k === sel ? ', choisie' : ''}`}
                    {...proprietes(x.id, x.url)}
                    onClick={() => { select(); setSel(k) }}
                    className={`relative overflow-hidden rounded-[14px] bg-remplissage transition-[box-shadow,opacity] duration-200 ${porte?.id === x.id ? 'opacity-30' : ''} ${k === sel ? 'ring-[3px] ring-teinte ring-offset-2 ring-offset-fond' : ''}`}
                    style={{ aspectRatio: ratio >= 1 ? '16 / 10' : '3 / 4' }}
                  >
                    <PhotoDiapo x={x} ratio={ratio >= 1 ? 1.6 : 0.75} />
                    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-2 py-px text-mini font-bold tabular-nums text-white">{k + 1}</span>
                    {(x.texte?.t || x.sticker || x.effet) && (
                      <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-teinte" aria-hidden="true">
                        <Sparkles size={13} strokeWidth={2.4} />
                      </span>
                    )}
                  </button>
                ))}
                {/* (tout l'album y est déjà : rien à ajouter) */}
                {d.diapos.length < Math.min(album.length, MAX_PHOTOS) && <button
                  onClick={() => { tap(); setFeuille('photos') }}
                  className="presse flex flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-teinte/35 bg-teinte-doux text-note font-semibold text-teinte-fonce"
                  style={{ aspectRatio: ratio >= 1 ? '16 / 10' : '3 / 4' }}
                >
                  <Plus size={22} /> Ajouter
                </button>}
              </div>
            </div>

            {/* ce qu'on fait sur la photo choisie : en bas, sous le pouce, tout visible d'un coup */}
            <div className="shrink-0 border-t border-trait bg-fond px-1.5 pt-1" style={{ paddingBottom: 'calc(var(--sab) + 6px)' }} role="group" aria-label={`Photo ${sel + 1}`}>
              <div className="flex">
                <OutilBarre icone={<Crop size={19} />} nom="Cadrer" onClick={() => setCadrer(true)} />
                <OutilBarre icone={<Type size={19} />} nom="Texte" actif={!!diapo.texte?.t} onClick={() => setMode('texte')} />
                <OutilBarre icone={<Smile size={19} />} nom="Sticker" actif={!!diapo.sticker} onClick={() => setMode('sticker')} />
                <OutilBarre icone={<Sparkles size={19} />} nom="Effet" actif={!!diapo.effet} onClick={() => setMode('effet')} />
                <OutilBarre icone={<Trash2 size={19} />} nom="Retirer" disabled={d.diapos.length <= 1} onClick={() => { const annuler = retirer(diapo.id); if (annuler) proposer('Photo retirée', annuler) }} />
                {/* déplacer sans appui long : pour qui écoute l'écran */}
                <span className="sr-only">
                  <button disabled={sel === 0} onClick={() => deplacer(-1)}>Avancer la photo d’une place</button>
                  <button disabled={sel === d.diapos.length - 1} onClick={() => deplacer(1)}>Reculer la photo d’une place</button>
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {mode ? (
        <div className="anim-fondu flex min-h-0 flex-1 flex-col px-4 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}>
          {/* la zone qui défile déborde jusqu'aux bords de l'écran, avec un peu d'air en haut : le contour du champ, l'ombre
              des cases et l'anneau de la couleur choisie ne sont plus rognés (Elisa, 19 déc.) */}
          <div className="no-bar -mx-4 min-h-0 flex-1 overflow-y-auto px-4 pb-2 pt-1.5">
            {mode === 'texte' && <PanneauTexte diapo={diapo} onChange={changer} />}
            {mode === 'sticker' && <PanneauSticker diapo={diapo} onChange={changer} />}
            {mode === 'effet' && <PanneauEffet diapo={diapo} onChange={changer} />}
          </div>
          {/* passer à une autre photo sans quitter le réglage */}
          {d.diapos.length > 1 && <BandePhotos d={d} sel={sel} onSel={setSel} />}
        </div>
      ) : null}
      {feuille === 'reglages' && <FeuilleReglages d={d} onChange={regler} onClose={() => setFeuille(null)} onRegarder={() => { setFeuille(null); setLecture(true) }} />}
      {feuille === 'photos' && (
        <FeuillePhotos
          album={album}
          choisies={d.diapos}
          onAjouter={(p) => remettre(p.id, p.url)}
          onRetirer={(id) => void retirer(id)}
          onClose={() => setFeuille(null)}
        />
      )}
      {cadrer && (
        <Cadrage
          src={diapo.url}
          ratio={ratio}
          titre={`Cadrer la photo ${sel + 1}`}
          initial={cadreActuel}
          mini={cadreMini}
          onClose={() => setCadrer(false)}
          onCadre={(c) => {
            // reculée au plus, au milieu : la photo entière, comme au départ (elle le reste si on change de format)
            const entiere = cadreMini < 0.8 && c.z <= cadreMini + 0.005
            changer((v) => ({ ...v, cadre: entiere ? CADRE_CENTRE : c, plein: !entiere }))
            setCadrer(false)
          }}
        />
      )}
      {porte && (
        <div className="pointer-events-none fixed z-[90] overflow-hidden rounded-[14px] shadow-[0_18px_40px_-10px_rgba(40,20,90,0.55)] ring-[3px] ring-white" style={{ left: porte.x - porte.dx, top: porte.y - porte.dy, width: porte.w, height: porte.h, transform: 'scale(1.06) rotate(-1.5deg)' }} aria-hidden="true">
          <img src={porte.url} alt="" className="h-full w-full object-cover" />
        </div>
      )}
      {lecture && <LecteurDiaporama d={d} res={res} folder={folder} onClose={() => setLecture(false)} />}
    </div>,
    document.body,
  )
}

/** Un outil de la barre du bas : l'icône (cerclée de lilas quand la photo l'utilise déjà) et son nom. */
function OutilBarre({ icone, nom, onClick, actif = false, disabled = false }: { icone: ReactNode; nom: string; onClick: () => void; actif?: boolean; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={() => { tap(); onClick() }}
      aria-pressed={actif || undefined}
      className="presse flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] text-mini font-semibold text-encre/80 disabled:opacity-30"
    >
      <span className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors duration-200 ${actif ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_1.5px_#6840CC]' : 'text-teinte'}`}>{icone}</span>
      <span className="max-w-full truncate">{nom}</span>
    </button>
  )
}

/** Les photos en petit, sous un réglage : on décore la suivante sans repasser par la page. */
function BandePhotos({ d, sel, onSel }: { d: Diaporama; sel: number; onSel: (k: number) => void }) {
  const bande = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const b = bande.current, c = b?.children[sel] as HTMLElement | undefined
    if (b && c) b.scrollTo({ left: c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' })
  }, [sel])
  return (
    <div ref={bande} className="no-bar relative -mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 pb-1 pt-2" role="listbox" aria-label="Changer de photo">
      {d.diapos.map((x, k) => (
        <button key={x.id} type="button" data-garde-clavier role="option" aria-selected={k === sel} aria-label={`Photo ${k + 1}`} onClick={() => { select(); onSel(k) }}
          className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-remplissage transition-shadow duration-200 ${k === sel ? 'ring-[3px] ring-teinte ring-offset-2 ring-offset-fond' : ''}`}>
          <img src={x.url} alt="" loading="lazy" className="h-full w-full object-cover" />
          {(x.texte?.t || x.sticker || x.effet) && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-teinte ring-2 ring-white" aria-hidden="true" />}
        </button>
      ))}
    </div>
  )
}

function Choix<T extends string | number | null>({ valeurs, valeur, onChange, label }: { valeurs: { v: T; nom: string }[]; valeur: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label={label}>
      {valeurs.map((x) => (
        <button
          key={String(x.v)}
          data-garde-clavier
          role="radio"
          aria-checked={x.v === valeur}
          onClick={() => { select(); onChange(x.v) }}
          className={`presse min-h-11 flex-1 rounded-full px-2 text-sous font-semibold ${couleurPuce(x.v === valeur, true)}`}
        >
          {x.nom}
        </button>
      ))}
    </div>
  )
}

/** Le titre d'une partie : une phrase simple, plus de majuscules partout (Elisa, 30 nov.). */
function Titre({ children }: { children: ReactNode }) {
  return <p className="mb-2 mt-5 px-1 text-sous font-semibold text-encre first:mt-0">{children}</p>
}

function PanneauTexte({ diapo, onChange }: { diapo: Diapo; onChange: (f: (x: Diapo) => Diapo) => void }) {
  const tx = diapo.texte ?? { t: '', style: 'surligne' as StyleTexte, couleur: COULEURS[1], y: 0.82 }
  const poser = (p: Partial<typeof tx>) => onChange((v) => ({ ...v, texte: { ...tx, ...p } }))
  return (
    <>
      <div className="relative">
      <input
        autoFocus
        maxLength={90}
        value={tx.t}
        onChange={(e) => poser({ t: e.target.value })}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        enterKeyHint="done"
        placeholder="Un mot, une date, un souvenir…"
        aria-label="Le texte"
        className="min-h-[50px] w-full rounded-[16px] bg-carte pl-4 pr-12 text-corps outline-hidden ring-1 ring-trait focus:ring-2 focus:ring-teinte"
      />
      {tx.t && (
        <button type="button" data-garde-clavier onClick={() => { tap(); onChange((v) => ({ ...v, texte: null })) }} className="absolute inset-y-0 right-0 grid w-12 place-items-center" aria-label="Effacer le texte">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-neutre text-brume"><X size={14} strokeWidth={3} /></span>
        </button>
      )}
      </div>
      <div className="mt-3"><Choix label="Style du texte" valeurs={STYLES.map((s) => ({ v: s.cle, nom: s.nom }))} valeur={tx.style} onChange={(style) => poser({ style })} /></div>
      <div className="mt-2 flex justify-between" role="radiogroup" aria-label="Couleur du texte">
        {COULEURS.map((c) => (
          <button key={c} data-garde-clavier role="radio" aria-checked={tx.couleur === c} aria-label={NOMS_COULEURS[c] ?? c} onClick={() => { select(); poser({ couleur: c }) }} className="flex h-11 w-11 items-center justify-center">
            <span className={`flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-black/10 ${tx.couleur === c ? 'ring-[3px] ring-teinte ring-offset-2' : ''}`} style={{ background: c }}>
              {tx.couleur === c && <Check size={16} strokeWidth={3} className={c === '#FFFFFF' || c === '#F5B63B' ? 'text-encre' : 'text-white'} />}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-2"><Choix label="Place du texte" valeurs={PLACES.map((p) => ({ v: p.y, nom: p.nom }))} valeur={PLACES.reduce((a, p) => (Math.abs(p.y - tx.y) < Math.abs(a.y - tx.y) ? p : a)).y} onChange={(y) => poser({ y })} /></div>
      <p className="mt-2 px-1 text-note text-brume">Fais-le monter ou descendre sur la photo.</p>
    </>
  )
}
const NOMS_COULEURS: Record<string, string> = { '#FFFFFF': 'Blanc', '#7A5AF8': 'Violet', '#E8508A': 'Rose', '#F5B63B': 'Jaune', '#2FB57C': 'Vert', '#1D1A2B': 'Noir' }

function PanneauSticker({ diapo, onChange }: { diapo: Diapo; onChange: (f: (x: Diapo) => Diapo) => void }) {
  const s = diapo.sticker
  return (
    <>
      {s && (
        <>
          <Choix label="Taille du sticker" valeurs={TAILLES.map((t) => ({ v: t.v, nom: t.nom }))} valeur={TAILLES.reduce((a, t) => (Math.abs(t.v - s.taille) < Math.abs(a.v - s.taille) ? t : a)).v} onChange={(taille) => onChange((v) => (v.sticker ? { ...v, sticker: { ...v.sticker, taille } } : v))} />
          <p className="mb-2 mt-2 px-1 text-note text-brume">Fais-le glisser sur la photo.</p>
        </>
      )}
      <div className="grid grid-cols-5 gap-2">
        {STICKERS_DIAPO.map((cle) => (
          <button
            key={cle}
            onClick={() => { select(); onChange((v) => ({ ...v, sticker: v.sticker?.cle === cle ? null : { cle, x: v.sticker?.x ?? 0.78, y: v.sticker?.y ?? 0.26, taille: v.sticker?.taille ?? 0.24 } })) }}
            className={`presse relative flex aspect-square items-center justify-center rounded-[16px] ${s?.cle === cle ? 'bg-teinte-doux ring-2 ring-teinte' : 'bg-carte'}`}
            aria-label={`${cle.replace(/^(emo|panda)-/, '')}${s?.cle === cle ? ' : toucher pour l’enlever' : ''}`}
            aria-pressed={s?.cle === cle}
          >
            <img src={`./art/stickers/${cle}.webp`} alt="" className="h-[76%] w-[76%] object-contain" loading="lazy" />
            {s?.cle === cle && <span className="anim-pop absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-carte text-brume shadow-carte" aria-hidden="true"><X size={14} strokeWidth={3} /></span>}
          </button>
        ))}
      </div>
    </>
  )
}

function PanneauEffet({ diapo, onChange }: { diapo: Diapo; onChange: (f: (x: Diapo) => Diapo) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {EFFETS.map((e) => {
        const actif = (diapo.effet ?? null) === e.cle
        return (
          <button
            key={e.nom}
            onClick={() => { select(); onChange((v) => ({ ...v, effet: e.cle as Effet | null })) }}
            className={`presse flex min-h-[clamp(72px,13.5dvh,116px)] flex-col items-center justify-center gap-2.5 rounded-[22px] text-sous font-semibold ${couleurPuce(actif, true)}`}
            aria-pressed={actif}
          >
            {ICONES_EFFETS[e.cle ?? 'aucun']}
            {e.nom}
          </button>
        )
      })}
    </div>
  )
}

/** Les petits dessins des transitions : on voit ce que fait chacune avant de la choisir (Elisa, 30 nov.). */
const DESSINS_TRANSITIONS: Record<string, ReactNode> = {
  fondu: (
    <svg viewBox="0 0 64 40" className="h-9 w-14" aria-hidden="true">
      <rect x="9" y="5" width="28" height="22" rx="5" fill="#6840CC" opacity=".3" />
      <rect x="25" y="13" width="28" height="22" rx="5" fill="#6840CC" opacity=".6" />
    </svg>
  ),
  glisse: (
    <svg viewBox="0 0 64 40" className="h-9 w-14" aria-hidden="true">
      <rect x="5" y="10" width="18" height="20" rx="4" fill="#6840CC" opacity=".3" />
      <path d="M27 20h9m-3.5-4 4 4-4 4" fill="none" stroke="#6840CC" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="41" y="8" width="18" height="24" rx="4" fill="#6840CC" />
    </svg>
  ),
  zoom: (
    <svg viewBox="0 0 64 40" className="h-9 w-14" aria-hidden="true">
      <rect x="13" y="3" width="38" height="34" rx="5" fill="#6840CC" opacity=".2" />
      <rect x="24" y="13" width="16" height="14" rx="3" fill="#6840CC" />
      <path d="M17 7l4 4M47 7l-4 4M17 33l4-4M47 33l-4-4" stroke="#6840CC" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
}

/** Une carte à choisir (transition, format) : blanche, lilas quand elle est choisie. */
function Carte({ actif, onClick, children, label }: { actif: boolean; onClick: () => void; children: ReactNode; label: string }) {
  return (
    <button
      data-garde-clavier
      role="radio"
      aria-checked={actif}
      aria-label={label}
      onClick={() => { select(); onClick() }}
      className={`presse flex min-h-[92px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[18px] px-2 py-3 transition-colors duration-200 ${actif ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_2px_#6840CC]' : 'bg-carte text-encre shadow-carte'}`}
    >
      {children}
    </button>
  )
}

/** L'image de chaque ambiance, dans le sélecteur. */
const ICONES_MUSIQUE: Record<Musique, typeof Music> = { doux: Moon, joyeux: Sun, fete: PartyPopper, souvenirs: Images, balade: Bike }

function FeuilleReglages({ d, onChange, onClose, onRegarder }: { d: Diaporama; onChange: (p: Partial<Diaporama>) => void; onClose: () => void; onRegarder: () => void }) {
  // écouter une musique avant de la choisir
  const [ecoute, setEcoute] = useState<string | null>(null)
  const [dispo, setDispo] = useState<Set<string> | null>(null)
  useEffect(() => {
    void musiquesDispo().then(setDispo)
  }, [])
  const proposees = MUSIQUES.filter((m) => !dispo || dispo.has(m.cle))
  const audio = useRef<HTMLAudioElement | null>(null)
  const arreterExtrait = () => {
    const a = audio.current
    if (!a) return
    audio.current = null
    a.onended = null
    a.pause()
    a.removeAttribute('src')
    a.load()
  }
  useEffect(() => arreterExtrait, [])
  const ecouter = (src: string) => {
    arreterExtrait()
    if (ecoute === src) return setEcoute(null)
    const a = new Audio()
    a.disableRemotePlayback = true
    a.setAttribute('x-webkit-airplay', 'deny')
    a.src = src
    audio.current = a
    a.onended = () => setEcoute(null)
    void a.play().then(() => { if (audio.current === a) setEcoute(src) }).catch(() => { if (audio.current === a) setEcoute(null) })
  }
  // un petit film de famille plutôt qu'un panneau de réglages (Elisa, 30 nov.) : des titres simples, des cartes
  // illustrées, et le bouton du bas le fait regarder tout de suite (c'est là qu'on le garde, le partage ou le publie)
  return (
    <Sheet
      title="Ton diaporama"
      onClose={onClose}
      tall
      footer={<Btn onClick={() => { audio.current?.pause(); onRegarder() }}><Play size={17} fill="currentColor" strokeWidth={0} />Regarder le diaporama</Btn>}
    >
      <p className="mb-5 text-sous text-brume">Fais revivre vos plus beaux souvenirs.</p>
      <Titre><label htmlFor="titre-diaporama">Titre du diaporama <span className="font-normal text-brume">(facultatif)</span></label></Titre>
      <input id="titre-diaporama" value={d.titre} maxLength={50} onChange={(e) => onChange({ titre: e.target.value })} enterKeyHint="done" onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} placeholder="Ex. : Nos vacances en famille" className="champ" />
      {/* un sélecteur, comme les transitions (Elisa, 19 déc.) : toucher une ambiance la choisit et la fait entendre ;
          la toucher encore l'arrête ou la relance */}
      <Titre>Ambiance musicale</Titre>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Ambiance musicale">
        {[...proposees, null].map((m) => {
          const actif = (m?.cle ?? null) === d.musique
          const joue = !!m && ecoute === m.src
          const Icone = m ? ICONES_MUSIQUE[m.cle] : VolumeX
          return (
            <button
              key={m?.cle ?? 'aucune'}
              data-garde-clavier
              role="radio"
              aria-checked={actif}
              aria-label={m ? `${m.nom}${joue ? ', en écoute : toucher pour arrêter' : actif ? ' : toucher pour écouter' : ''}` : 'Sans musique'}
              onClick={() => {
                select()
                if (!m) {
                  audio.current?.pause()
                  setEcoute(null)
                  return onChange({ musique: null })
                }
                if (!actif) onChange({ musique: m.cle })
                ecouter(m.src)
              }}
              className={`presse relative flex min-h-[84px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[18px] px-1.5 py-2.5 transition-colors duration-200 ${actif ? 'bg-teinte-doux text-teinte-fonce shadow-[inset_0_0_0_2px_#6840CC]' : 'bg-carte text-encre shadow-carte'}`}
            >
              <span className={`flex h-9 w-9 items-center justify-center rounded-[11px] transition-colors duration-200 ${actif ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte'}`}>
                {joue ? <span className="musique-barres" aria-hidden="true"><span /><span /><span /></span> : <Icone size={18} strokeWidth={2.2} />}
              </span>
              <span className={`max-w-full text-center text-sous leading-tight ${actif ? 'font-semibold' : 'font-medium'}`}>{m?.nom ?? 'Sans musique'}</span>
            </button>
          )
        })}
      </div>
      <Titre>Transition entre les photos</Titre>
      <div className="flex gap-2" role="radiogroup" aria-label="Transition entre les photos">
        {TRANSITIONS.map((t) => (
          <Carte key={t.cle} actif={d.transition === t.cle} onClick={() => onChange({ transition: t.cle })} label={t.nom}>
            {DESSINS_TRANSITIONS[t.cle]}
            <span className="text-sous font-semibold">{t.nom}</span>
          </Carte>
        ))}
      </div>
      <Titre>Durée par photo</Titre>
      <Segments value={String(d.duree)} onChange={(v) => onChange({ duree: Number(v) })} options={DUREES.map((s) => ({ key: String(s), label: `${s} s` }))} />
      <Titre>Format d’affichage</Titre>
      <div className="flex gap-2" role="radiogroup" aria-label="Format d’affichage">
        {(['tele', 'telephone'] as const).map((f) => (
          <Carte key={f} actif={d.format === f} onClick={() => onChange({ format: f })} label={f === 'tele' ? 'Paysage, 16:9, pour la télé' : 'Portrait, 9:16, pour le téléphone'}>
            {f === 'tele' ? <Monitor size={26} strokeWidth={2} /> : <Smartphone size={26} strokeWidth={2} />}
            <span className="text-sous font-semibold">{FORMATS[f].nom}</span>
            <span className="-mt-1 text-note tabular-nums text-brume">{f === 'tele' ? '16:9' : '9:16'}</span>
          </Carte>
        ))}
      </div>
    </Sheet>
  )
}

function FeuillePhotos({ album, choisies, onAjouter, onRetirer, onClose }: { album: { id: string; url: string }[]; choisies: Diapo[]; onAjouter: (p: { id: string; url: string }) => void; onRetirer: (id: string) => void; onClose: () => void }) {
  const rang = new Map(choisies.map((x, k) => [x.id, k]))
  return (
    <Sheet title="Les photos du diaporama" onClose={onClose} tall footer={<Btn onClick={onClose}>OK · {choisies.length} photo{choisies.length > 1 ? 's' : ''}</Btn>}>
      <p className="-mt-1 mb-3 px-1 text-note text-brume">Touche une photo pour l’ajouter ou la retirer ({MAX_PHOTOS} au plus). Elles passent dans l’ordre des numéros.</p>
      <div className="grid grid-cols-4 gap-1.5">
        {album.map((p) => {
          const k = rang.get(p.id)
          const dedans = k !== undefined
          return (
            <button
              key={p.id}
              onClick={() => {
                select()
                if (dedans) {
                  if (choisies.length > 1) onRetirer(p.id)
                } else if (choisies.length < MAX_PHOTOS) onAjouter(p)
              }}
              className="relative aspect-square overflow-hidden rounded-[12px] bg-remplissage"
              aria-pressed={dedans}
              aria-label={dedans ? `Photo ${k! + 1} du diaporama` : 'Ajouter cette photo'}
            >
              <img src={p.url} alt="" loading="lazy" className={`h-full w-full object-cover transition-opacity ${dedans ? '' : 'opacity-55'}`} />
              <span className={`absolute right-1 top-1 flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12px] font-bold tabular-nums ${dedans ? 'bg-teinte text-white ring-2 ring-white' : 'bg-white/80 ring-2 ring-white'}`}>{dedans ? k! + 1 : ''}</span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

// ═════════════════════════ La lecture ═════════════════════════

type Pret = { cle: number; v: Video; url: string }

function LecteurDiaporama({ d, res, folder, onClose }: { d: Diaporama; res: Ressources; folder: Folder; onClose: () => void }) {
  const { state, api, reload } = useHome()
  const toile = useRef<HTMLCanvasElement>(null)
  const total = dureeTotale(d)
  const [t, setT] = useState(0)
  const [joue, setJoue] = useState(false)
  /** « droit » : tel quel ; « recopie » : pareil, pour la télé ; « tourne » : dessiné couché, pour les applis d'avant, qui ne
   *  savent pas tourner l'écran (alors la télé, elle, le reçoit tel quel) */
  const [pleinEcran, setPleinEcran] = useState<false | 'tourne' | 'droit' | 'recopie'>(false)
  // l'iPhone se couche pour de vrai avec un film couché, et reste allumé tant qu'il joue (la télé aussi, quand on recopie)
  const saitTourner = pontSait('ecran')
  const seCouche = saitTourner && !!pleinEcran && d.format === 'tele'
  useEffect(() => {
    if (saitTourner) void pont?.ecran({ couche: seCouche, allume: joue }).catch(() => undefined)
  }, [saitTourner, seCouche, joue])
  useEffect(() => () => { if (pontSait('ecran')) void pont?.ecran({ couche: false, allume: false }).catch(() => undefined) }, [])
  const lueur = useRef<HTMLCanvasElement>(null)
  const horloge = useRef<{ debut: number; t0: number } | null>(null)
  const son = useRef<{ ac: AudioContext; src: AudioBufferSourceNode | null; gain: GainNode } | null>(null)
  const lectureSon = useRef(0)
  const tRef = useRef(0)
  const { w: W, h: H } = FORMATS[d.format]

  const couperSon = () => {
    lectureSon.current++
    try {
      son.current?.src?.stop()
    } catch {
      /* déjà arrêtée */
    }
    if (son.current) son.current.src = null
  }
  const libererSon = () => {
    couperSon()
    const ancien = son.current
    son.current = null
    void ancien?.ac.close().catch(() => undefined)
  }
  const lancerSon = useCallback(async (depuis: number) => {
    couperSon()
    if (!d.musique) return
    const tour = lectureSon.current
    const ac = son.current?.ac ?? new (window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (!son.current) {
      const gain = ac.createGain()
      gain.connect(ac.destination)
      son.current = { ac, src: null, gain }
    }
    await ac.resume().catch(() => undefined)
    if (tour !== lectureSon.current) return
    const buf = await chargerMusique(ac, d.musique)
    if (!buf || tour !== lectureSon.current || son.current?.ac !== ac) return
    const s = ac.createBufferSource()
    s.buffer = buf
    s.loop = true
    s.connect(son.current.gain)
    const g = son.current.gain.gain
    const now = ac.currentTime
    g.cancelScheduledValues(now)
    g.setValueAtTime(volumeA(depuis, total), now)
    if (depuis < 1.2) g.linearRampToValueAtTime(0.85, now + (1.2 - depuis))
    const avantFin = total - 1.6 - depuis
    if (avantFin > 0) g.setValueAtTime(0.85, now + avantFin)
    g.linearRampToValueAtTime(0, now + Math.max(0.05, total - depuis))
    s.start(now, depuis % buf.duration)
    son.current.src = s
  }, [d.musique, total]) // eslint-disable-line react-hooks/exhaustive-deps

  const jouer = (depuis = tRef.current >= total - 0.05 ? 0 : tRef.current) => {
    tRef.current = depuis
    setT(depuis)
    horloge.current = { debut: performance.now(), t0: depuis }
    setJoue(true)
    void lancerSon(depuis).catch(() => undefined)
  }
  const pause = () => {
    horloge.current = null
    setJoue(false)
    libererSon()
  }
  const aller = (nt: number) => {
    const v = Math.max(0, Math.min(total, nt))
    tRef.current = v
    setT(v)
    if (joue) jouer(v)
  }
  // on démarre tout de suite (on vient de toucher « Regarder » : la musique a le droit de jouer)
  useEffect(() => {
    jouer(0)
    return libererSon
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = toile.current
    if (!c) return
    const ctx = c.getContext('2d')!
    let id = 0
    let derniere = tRef.current
    // la lumière du film autour de lui, à la place du noir : ses couleurs en tout petit, étirées sur l'écran
    // (d'abord cinq points sur sept, puis agrandis en deux fois : des nappes de couleur, sans filtre ni marches)
    const halo = lueur.current?.getContext('2d')
    const goutte = document.createElement('canvas')
    goutte.width = 5
    goutte.height = 7
    const g = goutte.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    if (halo) halo.imageSmoothingQuality = 'high'
    let premier = true
    const posees = tirages(d).map((x) => total - FIN + x.a + 0.3)
    const image = () => {
      const h = horloge.current
      if (h) {
        const nt = h.t0 + (performance.now() - h.debut) / 1000
        if (nt >= total) {
          tRef.current = total
          setT(total)
          pause()
        } else {
          // chaque tirage du pêle-mêle se pose avec un petit cran
          if (posees.some((x) => x > tRef.current && x <= nt)) select()
          tRef.current = nt
          if (Math.abs(nt - derniere) > 0.2) { derniere = nt; setT(nt) }
        }
      }
      dessiner(ctx, d, tRef.current, res)
      if (halo) {
        g.globalAlpha = premier || !horloge.current ? 1 : 0.09
        g.drawImage(c, 0, 0, 5, 7)
        halo.drawImage(goutte, 0.5, 0.5, 4, 6, 0, 0, halo.canvas.width, halo.canvas.height)
        premier = false
      }
      if (horloge.current) id = requestAnimationFrame(image)
    }
    image()
    return () => cancelAnimationFrame(id)
  }, [d, res, total, joue, joue ? 0 : t]) // eslint-disable-line react-hooks/exhaustive-deps

  const k = instant(d, t)
  const intro = d.titre.trim() ? INTRO : 0
  const debutDe = (i: number) => intro + i * d.duree + (i === 0 && !intro ? 0 : 0.01)

  // ── la vidéo : pour la télé, le partage, l'album, le fil ──
  const [prete, setPrete] = useState<Pret | null>(null)
  const [prepa, setPrepa] = useState<{ p: number; pour: string; transfert?: boolean } | null>(null)
  const [panneau, setPanneau] = useState<null | 'tele' | 'choix' | 'partager'>(null)
  const [fait, setFait] = useState<{ album?: boolean; fil?: boolean }>({})
  const [erreur, setErreur] = useState<string | null>(null)
  /** ce qui vient d'être fait, et où ; s'en va tout seul */
  const [dit, setDit] = useState<string | null>(null)
  useEffect(() => { if (!dit) return; const t = window.setTimeout(() => setDit(null), 3200); return () => window.clearTimeout(t) }, [dit])
  const chezNous = familyLabel(state.family.name)
  const [lien, setLien] = useState<string | null>(null)
  const [echecTele, setEchecTele] = useState(false)
  const ctrl = useRef<AbortController | null>(null)
  useLayoutEffect(() => {
    const quitter = () => {
      ctrl.current?.abort()
      setLien(null)
      setPanneau(null)
      setPrepa(null)
      setPleinEcran(false)
      pause()
    }
    window.addEventListener('pagehide', quitter)
    return () => {
      window.removeEventListener('pagehide', quitter)
      ctrl.current?.abort()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void (prete && URL.revokeObjectURL(prete.url)), [prete])
  // le fil garde 30 secondes : on y met une version plus rapide (le même diaporama, chaque photo un peu moins longtemps)
  const dureeFil = Math.max(1.6, Math.min(d.duree, (VIDEO_FIL_MAX_S - intro - FIN) / Math.max(1, d.diapos.length)))
  const filPossible = intro + d.diapos.length * 1.6 + FIN <= VIDEO_FIL_MAX_S
  const annuler = () => {
    ctrl.current?.abort()
    ctrl.current = null
    setPrepa(null)
  }
  const commencer = () => {
    annuler()
    pause()
    setErreur(null)
    const c = new AbortController()
    ctrl.current = c
    return c.signal
  }
  const preparer = async (duree: number, pour: string, signal = commencer()): Promise<Pret | null> => {
    if (prete && prete.cle === duree) return prete
    setPrepa({ p: 0, pour })
    try {
      const v = await enVideo(d, (p) => !signal.aborted && setPrepa({ p, pour }), signal, duree, res)
      if (signal.aborted) return null
      const p = { cle: duree, v, url: URL.createObjectURL(v.blob) }
      setPrete(p)
      return p
    } catch (e) {
      if (!signal.aborted) {
        const message = errorText(e)
        setErreur(e instanceof Error && e.message === 'DIAPO_PHOTO_ABSENTE'
          ? 'Une photo n’a pas pu être chargée. Vérifie ta connexion puis réessaie.'
          : message === 'Petit souci, réessaie dans un instant.' ? 'Impossible de créer la vidéo. Essaie la recopie de l’écran dans « Sur la télé ».' : message)
      }
      return null
    } finally {
      if (!signal.aborted) setPrepa(null)
    }
  }
  const garder = async () => {
    const p = await preparer(d.duree, 'l’album')
    if (!p) return
    // l'erreur s'affiche ici, au-dessus du diaporama (un message de l'appli resterait caché dessous)
    try {
      await api.addFolderItem(folder, state.me.id, { kind: 'video', blob: p.v.blob, title: `Diaporama · ${d.titre.trim() || folder.name}` })
      await reload().catch(() => undefined)
      success()
      setFait((f) => ({ ...f, album: true }))
    } catch (e) {
      setErreur(errorText(e))
    }
  }
  const publier = async () => {
    setPanneau(null)
    const p = await preparer(dureeFil, 'le fil')
    if (!p) return
    try {
      await api.postMoment(state.family.id, state.me.id, { body: d.titre.trim() || undefined, video: { blob: p.v.blob, affiche: p.v.affiche, duree: p.v.duree } })
      await reload().catch(() => undefined)
      success()
      setFait((f) => ({ ...f, fil: true }))
      setDit(`Publié dans le fil · ${chezNous}`)
    } catch (e) {
      setErreur(errorText(e))
    }
  }
  const fermerTele = () => {
    annuler()
    setLien(null)
    setPanneau(null)
  }
  const ouvrirTele = () => {
    pause()
    setEchecTele(false)
    setPanneau('tele')
  }
  const versLaTele = async () => {
    const signal = commencer()
    setPanneau(null)
    const p = await preparer(d.duree, 'la télé', signal)
    if (!p || signal.aborted) return
    setPrepa({ p: 1, pour: 'la télé', transfert: true })
    const hls = !!document.createElement('video').canPlayType('application/vnd.apple.mpegurl')
    const url = await reserverTele(signal, () => api.lienTele(folder, p.v.blob, { hls, signal })).catch(() => null)
    if (signal.aborted) return
    setPrepa(null)
    setEchecTele(!url)
    setLien(url)
    setPanneau('tele')
  }
  const recopier = () => {
    fermerTele()
    setPleinEcran('recopie')
    jouer(0)
  }
  const partager = async () => {
    setPanneau(null)
    if (await preparer(d.duree, 'le partage')) setPanneau('partager')
  }

  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-90 flex flex-col bg-[#0B0A10] text-white" role="dialog" aria-modal="true" aria-label={`Diaporama ${d.titre}`}>
      <canvas ref={lueur} width={90} height={195} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
      <span className="pointer-events-none absolute inset-0 bg-[#0B0A10]/55" aria-hidden="true" />
      <div hidden={!!pleinEcran} className="relative flex items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--sat) + 8px)' }}>
        <button onClick={() => { tap(); onClose() }} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Fermer">
          <X size={21} />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-corps font-semibold">{d.titre.trim() || 'Diaporama'}</p>
        <button onClick={() => { tap(); setPleinEcran(d.format === 'tele' && !saitTourner && window.innerHeight > window.innerWidth ? 'tourne' : 'droit'); if (!joue) jouer() }} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Plein écran">
          <Maximize2 size={19} />
        </button>
      </div>
      <div className={pleinEcran ? 'absolute inset-0 z-10 flex items-center justify-center bg-black' : 'relative flex min-h-0 flex-1 items-center justify-center px-2 py-3'}
        role="button" tabIndex={0} aria-label={pleinEcran ? 'Quitter le plein écran' : joue ? 'Suspendre le diaporama' : 'Lire le diaporama'}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || (pleinEcran && e.key === 'Escape')) { e.preventDefault(); e.currentTarget.click() } }}
        onClick={() => { tap(); if (pleinEcran) { if (pleinEcran === 'recopie') pause(); setPleinEcran(false) } else if (joue) pause(); else jouer() }}>
        <canvas ref={toile} width={W} height={H} className={pleinEcran === 'tourne' ? 'absolute left-1/2 top-1/2 max-w-none object-contain' : pleinEcran ? 'h-full w-full object-contain' : 'max-h-full max-w-full rounded-[14px] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]'}
          style={pleinEcran === 'tourne' ? { width: '100dvh', height: '100dvw', transform: 'translate(-50%, -50%) rotate(90deg)' } : { aspectRatio: `${W} / ${H}` }} role="img" aria-label={k.titre ? 'Le titre du diaporama' : k.fin > 0 ? 'Toutes les photos, posées comme sur une table' : `Photo ${k.i + 1}`} />
        {/* couché : on dit de tourner l'iPhone, écrit droit ; puis comment revenir, dans le sens du film. À la fin, on le redit :
            le pêle-mêle reste à l'écran jusqu'au toucher */}
        {pleinEcran === 'tourne' && joue && <span className="diapo-revenir pointer-events-none absolute flex items-center gap-2 rounded-full bg-black/65 px-5 py-2.5 text-corps font-bold" style={{ bottom: 'calc(var(--sab) + 14px)' }}><RotateCcw size={20} strokeWidth={2.4} /> Tourne ton iPhone</span>}
        {pleinEcran && (
          <span key={`${pleinEcran}-${joue}`} className={`diapo-revenir pointer-events-none absolute rounded-full bg-black/60 px-4 py-2 text-sous font-semibold ${pleinEcran === 'tourne' && joue ? 'diapo-apres' : ''}`} style={pleinEcran === 'tourne' ? { left: 26, top: '50%', transform: 'translate(-50%, -50%) rotate(90deg)' } : { bottom: 'calc(var(--sab) + 24px)' }}>Touche pour revenir</span>
        )}
      </div>
      {!pleinEcran && <div className="relative">
      {/* où on en est */}
      <div className="flex items-center gap-2.5 px-5">
        <span className="text-note font-semibold tabular-nums text-white/85">{chrono(t)}</span>
        <input
          type="range"
          min={0}
          max={total}
          step={0.05}
          value={Math.min(t, total)}
          onChange={(e) => aller(Number(e.target.value))}
          className="video-trait h-9 min-w-0 flex-1"
          style={{ ['--fini' as string]: `${(t / total) * 100}%` }}
          aria-label="Avancer ou reculer dans le diaporama"
        />
        <span className="text-note font-semibold tabular-nums text-white/65">{chrono(total)}</span>
      </div>
      {/* d'une photo à l'autre, et la pause : plus de rond posé sur les visages (l'expert design, 26 déc.) */}
      <div className="flex items-center justify-center gap-7 pt-1">
        <button onClick={() => { tap(); aller(k.titre ? 0 : debutDe(Math.max(0, k.i - (k.u < 1 ? 1 : 0)))) }} className="presse flex h-12 w-12 items-center justify-center rounded-full bg-white/15" aria-label="Photo précédente">
          <ChevronLeft size={24} />
        </button>
        <button onClick={() => { tap(); if (joue) pause(); else jouer() }} className="presse flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#2A2154]" aria-label={joue ? 'Pause' : t >= total - 0.05 ? 'Revoir' : 'Lecture'}>
          {joue ? <Pause size={27} fill="currentColor" strokeWidth={0} /> : t >= total - 0.05 ? <RotateCcw size={26} strokeWidth={2.4} /> : <Play size={27} fill="currentColor" strokeWidth={0} className="ml-1" />}
        </button>
        <button onClick={() => { tap(); aller(k.titre ? debutDe(0) : k.i + 1 < d.diapos.length ? debutDe(k.i + 1) : total - FIN + 0.01) }} className="presse flex h-12 w-12 items-center justify-center rounded-full bg-white/15" aria-label="Photo suivante">
          <ChevronRight size={24} />
        </button>
      </div>
      {/* regarder ensemble, partager (dans le fil ou ailleurs, on choisit), garder : trois gestes, trois endroits (l'audit
          du 25 déc.), sur une seule ligne */}
      <div className="grid grid-cols-3 gap-2 px-4 pt-4" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
        <Rapide icone={<Tv size={20} />} nom="Sur la télé" onClick={ouvrirTele} />
        <Rapide icone={<Share2 size={20} />} nom="Partager" onClick={() => (pause(), setPanneau('choix'))} />
        <Rapide icone={fait.album ? <Check size={20} strokeWidth={2.6} /> : <FolderDown size={20} />} nom={fait.album ? 'Dans l’album' : 'Garder'} dit={fait.album ? `Gardé dans ${folder.name}` : 'Garder dans l’album'} disabled={fait.album} onClick={() => void garder()} />
      </div>
      </div>}
      {prepa && (
        <div data-sortie="carte" className="anim-fondu absolute inset-0 z-10 flex items-center justify-center bg-black/55 p-6" role="status" aria-live="polite">
          <div className="anim-pop w-full max-w-[290px] rounded-[24px] bg-carte px-5 pb-5 pt-4 text-center text-encre shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
            <img src="./art/stickers/panda-heureux.webp" alt="" className="anim-flotte mx-auto h-14 w-14 object-contain" />
            <p className="mt-1 font-rond text-corps font-bold">{prepa.transfert ? 'Création du lien pour la télé…' : `On prépare la vidéo pour ${prepa.pour}…`}</p>
            {prepa.transfert ? <span className="mx-auto mt-3 block h-6 w-6 animate-spin rounded-full border-[3px] border-teinte-doux border-t-teinte" aria-hidden="true" /> : <>
            <span className="mt-3 block h-2 overflow-hidden rounded-full bg-teinte-doux">
              <span className="block h-full rounded-full bg-teinte transition-[width] duration-300" style={{ width: `${Math.max(4, Math.round(prepa.p * 100))}%` }} />
            </span>
            <p className="mt-1.5 text-note tabular-nums text-brume">{Math.round(prepa.p * 100)} %</p>
            </>}
            <button onClick={() => { tap(); annuler() }} className="presse mt-2 min-h-11 text-sous font-semibold text-teinte-fonce">Annuler</button>
          </div>
        </div>
      )}
      {erreur && (
        <div className="anim-fondu absolute inset-x-4 z-10 rounded-[18px] bg-carte p-4 text-encre shadow-carte" style={{ bottom: 'calc(var(--sab) + 84px)' }} role="alert">
          <p className="text-sous">{erreur}</p>
          <button onClick={() => setErreur(null)} className="presse mt-1 min-h-11 text-sous font-semibold text-teinte-fonce">OK</button>
        </div>
      )}
      {dit && !erreur && (
        <p className="anim-fondu pointer-events-none absolute inset-x-6 z-10 mx-auto flex w-fit max-w-full items-center gap-2 rounded-full bg-carte py-2.5 pl-3 pr-4 text-sous font-bold text-encre shadow-carte" style={{ bottom: 'calc(var(--sab) + 184px)' }} role="status">
          <span className="verre-vert grid h-6 w-6 shrink-0 place-items-center rounded-full"><Check size={14} strokeWidth={3.2} aria-hidden="true" /></span> <span className="min-w-0">{dit}</span>
        </p>
      )}
      {panneau === 'choix' && (
        <Sheet title="Partager le diaporama" onClose={() => setPanneau(null)}>
          <div className="space-y-2.5 pb-1">
            <Destination icone={fait.fil ? <Check size={22} strokeWidth={2.6} /> : <House size={22} strokeWidth={2.2} />} nom={fait.fil ? 'Publié dans le fil' : 'Publier dans le fil'} disabled={fait.fil || !filPossible} onClick={() => void publier()}
              dit={filPossible ? `Pour toute la maison · ${chezNous}` : `${Math.floor((VIDEO_FIL_MAX_S - intro - FIN) / 1.6)} photos au plus dans le fil : tu en as ${d.diapos.length}`} />
            <Destination icone={<Share2 size={21} strokeWidth={2.2} />} nom="Partager ailleurs" dit="Un message, Photos ou un autre appareil" onClick={() => void partager()} />
          </div>
        </Sheet>
      )}
      {panneau === 'partager' && prete && <PartageVideo p={prete} titre={d.titre.trim() || folder.name} onClose={() => setPanneau(null)} />}
      {panneau === 'tele' && <Sheet title="Sur la télé" onClose={fermerTele}>
        {lien && prete
          ? <Diffusion url={lien} video={prete.v} fermer={fermerTele} echec={() => { annuler(); setLien(null); setEchecTele(true) }} />
          : <ChoixTele echec={echecTele} preparer={() => void versLaTele()} recopier={recopier} />}
      </Sheet>}
    </div>,
    document.body,
  )
}

/** Où part le diaporama : chaque choix dit qui le verra. */
function Destination({ icone, nom, dit, onClick, disabled = false }: { icone: ReactNode; nom: string; dit: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={() => (tap(), onClick())} className="presse flex min-h-[72px] w-full items-center gap-3.5 rounded-[22px] bg-carte p-3.5 text-left shadow-carte disabled:opacity-100">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-[16px] ${disabled ? 'bg-neutre text-brume' : 'bg-teinte-doux text-teinte-fonce'}`} aria-hidden="true">{icone}</span>
      <span className="min-w-0 flex-1"><span className="block text-corps font-bold leading-tight">{nom}</span><span className="mt-0.5 block text-note leading-snug text-brume">{dit}</span></span>
      {!disabled && <ChevronRight size={18} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />}
    </button>
  )
}

function Rapide({ icone, nom, dit, onClick, disabled = false }: { icone: ReactNode; nom: string; /** ce que lit VoiceOver, quand le mot est trop court */ dit?: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button disabled={disabled} aria-label={dit} onClick={() => { tap(); onClick() }} className="presse flex min-h-[62px] min-w-0 flex-col items-center justify-center gap-1 rounded-[20px] bg-white/15 px-1 text-note font-semibold text-white ring-1 ring-white/15 disabled:opacity-100">
      {icone}
      <span className="max-w-full truncate">{nom}</span>
    </button>
  )
}

/** « 0:28 » : les deux temps arrondis pareil (à la fin, on lisait 0:27 sur 0:28). */
const chrono = (s: number) => { const n = Math.round(s); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` }

function PartageVideo({ p, titre, onClose }: { p: Pret; titre: string; onClose: () => void }) {
  const fichier = useMemo(() => new File([p.v.blob], `diaporama-${titre.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'nidoo'}.${p.v.blob.type.includes('webm') ? 'webm' : 'mp4'}`, { type: p.v.blob.type }), [p, titre])
  const peutPartager = typeof navigator.canShare === 'function' && navigator.canShare({ files: [fichier] })
  const [info, setInfo] = useState<string | null>(null)
  return (
    <Sheet title="Partager le diaporama" onClose={onClose}>
      <p className="px-1 text-sous text-brume">La vidéo est prête ({Math.round(p.v.duree)} s). Envoie-la par message, garde-la dans Photos ou envoie-la sur un autre appareil.</p>
      <Btn
        className="mt-4"
        onClick={async () => {
          if (peutPartager) {
            await navigator.share({ files: [fichier], title: titre }).catch(() => undefined)
            return
          }
          // sans partage (un ordinateur) : on la télécharge
          const a = document.createElement('a')
          a.href = p.url
          a.download = fichier.name
          a.click()
          setInfo('La vidéo est dans tes téléchargements.')
        }}
      >
        <Share2 size={18} /> {peutPartager ? 'Partager la vidéo' : 'Télécharger la vidéo'}
      </Btn>
      {info && <p className="mt-2 text-center text-note text-brume" role="status">{info}</p>}
    </Sheet>
  )
}

function ChoixTele({ echec, preparer, recopier }: { echec: boolean; preparer: () => void; recopier: () => void }) {
  const { api } = useHome()
  const disponible = api.mode !== 'local' && airPlayDisponible()
  // la recopie de l'écran ne sert que si la télé ne répond pas : repliée, elle ne fait plus hésiter
  const [recopie, setRecopie] = useState(!disponible)
  const ouverte = recopie || echec
  return (
    <div>
      {disponible && <>
        <p className="px-1 text-sous text-brume">{echec ? <span role="alert" className="font-semibold text-encre">La télé n’a pas répondu. Réessaie, ou recopie ton écran.</span> : 'Mets ta télé et ton iPhone sur le même Wi-Fi.'}</p>
        <Btn className="mt-3" onClick={preparer}><Airplay size={18} /> {echec ? 'Réessayer' : 'Préparer la vidéo'}</Btn>
        <button onClick={() => { tap(); setRecopie(!recopie) }} aria-expanded={ouverte} className="presse mx-auto mt-1 flex min-h-11 items-center gap-1 text-sous font-semibold text-teinte-fonce">Ça ne marche pas ? <ChevronDown size={17} className={`transition-transform duration-300 ${ouverte ? 'rotate-180' : ''}`} /></button>
      </>}
      <Repli ferme={!ouverte}>
        <div className="rounded-groupe bg-carte p-4 shadow-carte">
          <ol className="space-y-3">
            {['Ouvre le centre de contrôle de ton iPhone.', 'Touche « Recopie de l’écran », puis choisis ta télé.', 'Reviens ici et lance le diaporama.'].map((x, n) => (
              <li key={x} className="flex items-center gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teinte-doux text-sous font-bold text-teinte-fonce" aria-hidden="true">{n + 1}</span>
                <span className="min-w-0 text-sous">{x}</span>
              </li>
            ))}
          </ol>
          <Btn className="mt-4" kind={disponible ? 'gris' : 'plein'} onClick={recopier}><Monitor size={18} /> Lancer en plein écran</Btn>
        </div>
      </Repli>
    </div>
  )
}

function Diffusion({ url, video, fermer, echec }: { url: string; video: Video; fermer: () => void; echec: () => void }) {
  const ref = useRef<VideoAirPlay>(null)
  const session = useRef<ReturnType<typeof connecterTele> | null>(null)
  const [connectee, connecter] = useState(false)
  const [manuel, montrerLecture] = useState(false)
  // Les rappels du parent changent à chaque rendu, sans que cela doive recréer le lecteur.
  const actions = useRef({ fermer, echec })
  actions.current = { fermer, echec }
  useLayoutEffect(() => {
    const v = ref.current!
    const affiche = video.affiche ? URL.createObjectURL(video.affiche) : null
    if (affiche) v.poster = affiche
    const lecture = connecterTele(v, url, {
      connectee: () => connecter(true),
      finir: () => actions.current.fermer(),
      erreur: () => actions.current.echec(),
      lectureManuelle: () => montrerLecture(true),
    })
    session.current = lecture
    return () => {
      session.current = null
      lecture.detacher()
      if (affiche) URL.revokeObjectURL(affiche)
    }
  }, [url, video.affiche])
  return (
    <div className="space-y-3">
      <video ref={ref} playsInline disablePictureInPicture controls={connectee} preload="metadata"
        style={{ aspectRatio: video.largeur / video.hauteur }} className="block max-h-[34vh] w-full rounded-[16px] bg-black object-contain" />
      {connectee ? <>
        <p role="status" className="text-sous font-semibold">{manuel ? 'Touche Lecture sur la vidéo pour démarrer.' : 'Télé connectée'}</p>
        <Btn onClick={fermer}>Arrêter la diffusion</Btn>
      </> : <>
        <p className="text-sous text-brume">La vidéo est prête. Choisis une télé AirPlay sur le même Wi-Fi.</p>
        <Btn onClick={() => session.current?.choisir()}><Airplay size={18} /> Choisir la télé</Btn>
        <Btn kind="gris" onClick={fermer}>Annuler</Btn>
      </>}
    </div>
  )
}
