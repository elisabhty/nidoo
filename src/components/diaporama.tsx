// Le diaporama d'un album : on le prépare (les photos, leur cadre, un texte, un sticker, un effet, la musique), on le
// regarde en plein écran, et d'un geste on l'envoie sur la télé, on le partage, on le garde dans l'album ou on le
// publie dans le fil. Le dessin et la vidéo sont dans src/lib/diaporama.ts.
import {
  Airplay, ArrowLeft, ArrowRight, Ban, Bike, Check, ChevronLeft, ChevronRight, Circle, Crop, Heart, Images, Monitor, Moon, Music, Pause, PartyPopper, Play,
  Plus, Send, Settings2, Share2, Smartphone, Smile, Snowflake, Sparkles, Star, Sun, Trash2, Tv, Type, VolumeX, X, FolderDown, RotateCcw, House,
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { select, success, tap } from '../lib/haptic'
import { couleurPuce } from '../lib/puces'
import { reserverAudioDiaporama } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Folder, FolderItem } from '../lib/types'
import { errorText, familyLabel } from '../lib/util'
import { airPlayDisponible, connecterTele, reserverTele, type VideoAirPlay } from '../lib/lectureTele'
import { VIDEO_FIL_MAX_S } from '../lib/video'
import {
  chargerMusique, chargerRessources, musiquesDispo, COULEURS, dessiner, DUREES, dureeTotale, EFFETS, enVideo, FIN, FORMATS, garderDiaporama, INTRO,
  formatDesPhotos, instant, lireDiaporama, MAX_PHOTOS, MUSIQUES, nouveauDiaporama, ratioDe, STICKERS_DIAPO, TRANSITIONS, volumeA,
  type Diapo, type Diaporama, type Effet, type Musique, type Ressources, type StyleTexte, type Video, dureeDite, enEntier, POLICES_DIAPO,
} from '../lib/diaporama'
import { CADRE_CENTRE, coupeTrop } from '../lib/cadre'
import { Cadrage } from './cadrage'
import { Btn, Segments, Sheet } from './ui'

const ICONES_EFFETS: Record<string, ReactNode> = {
  aucun: <Ban size={20} />,
  confettis: <PartyPopper size={20} />,
  coeurs: <Heart size={20} />,
  etoiles: <Star size={20} />,
  bulles: <Circle size={20} />,
  neige: <Snowflake size={20} />,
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

/** La vignette d'une photo, comme dans le diaporama : entière sur son fond flou quand elle y perdrait trop. */
function PhotoDiapo({ x, ratio }: { x: Diapo; ratio: number }) {
  const [t, setT] = useState<{ w: number; h: number } | null>(null)
  const entiere = !!t && enEntier(x, t.w, t.h, ratio)
  return (
    <>
      <img src={x.url} alt="" onLoad={(e) => setT({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} className={`h-full w-full object-cover ${entiere ? 'scale-125 blur-md brightness-75' : ''}`} loading="lazy" />
      {entiere && <img src={x.url} alt="" className="absolute inset-0 h-full w-full object-contain" />}
    </>
  )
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

  const { res, version } = useRessources(d)
  const [dispo, setDispo] = useState<Set<string> | null>(null)
  useEffect(() => {
    void musiquesDispo().then(setDispo)
  }, [])
  const diapo = d?.diapos[Math.min(sel, (d?.diapos.length ?? 1) - 1)]
  const changer = (f: (x: Diapo) => Diapo) => setD((v) => (v ? { ...v, diapos: v.diapos.map((x, k) => (k === sel ? f(x) : x)) } : v))
  const regler = (p: Partial<Diaporama>) => setD((v) => (v ? { ...v, ...p } : v))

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
      <div className="flex items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--sat) + 8px)' }}>
        <button onClick={() => { tap(); onClose() }} className="presse glass-control flex h-11 w-11 items-center justify-center rounded-full" aria-label="Fermer le diaporama (il reste gardé)">
          <X size={20} />
        </button>
        <div className="min-w-0 flex-1 text-center" aria-live="polite">
          <p className="truncate text-corps font-semibold">Diaporama</p>
          <p className="truncate text-note text-brume">{d.diapos.length} photo{d.diapos.length > 1 ? 's' : ''} · {dureeDite(total)}</p>
        </div>
        <button onClick={() => { tap(); setLecture(true) }} className="presse flex h-11 items-center gap-1.5 rounded-full bg-teinte px-4 text-sous font-bold text-white">
          <Play size={15} fill="currentColor" strokeWidth={0} /> Regarder
        </button>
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
                  <span className="block truncate text-sous font-semibold">{musique ? musique.nom : 'Sans musique'} · {TRANSITIONS.find((x) => x.cle === d.transition)?.nom} · {d.duree} s par photo</span>
                  <span className="block truncate text-note text-brume">{FORMATS[d.format].nom} · {d.titre.trim() ? `« ${d.titre.trim()} »` : 'sans titre'}</span>
                </span>
                <Settings2 size={18} className="shrink-0 text-brume" />
              </button>

              {/* toutes les photos, dans l'ordre du film, en grand */}
              <div className="mb-2 mt-4 flex items-baseline justify-between gap-2 px-1">
                <p className="shrink-0 whitespace-nowrap text-sous font-bold">Les photos <span className="font-normal text-brume">· {d.diapos.length}</span></p>
                <p className="min-w-0 truncate text-note text-brume max-[359px]:hidden">Touche une photo pour la modifier</p>
              </div>
              <div className={`grid gap-2.5 ${ratio >= 1 ? 'grid-cols-2' : 'grid-cols-3'}`} role="listbox" aria-label="Les photos du diaporama">
                {d.diapos.map((x, k) => (
                  <button
                    key={x.id}
                    role="option"
                    aria-selected={k === sel}
                    aria-label={`Photo ${k + 1}${k === sel ? ', choisie' : ''}`}
                    onClick={() => { select(); setSel(k) }}
                    className={`relative overflow-hidden rounded-[14px] bg-remplissage transition-shadow duration-200 ${k === sel ? 'ring-[3px] ring-teinte ring-offset-2 ring-offset-fond' : ''}`}
                    style={{ aspectRatio: ratio >= 1 ? '16 / 10' : '3 / 4' }}
                  >
                    <PhotoDiapo x={x} ratio={ratio} />
                    <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-2 py-px text-mini font-bold tabular-nums text-white">{k + 1}</span>
                    {(x.texte?.t || x.sticker || x.effet) && (
                      <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-teinte" aria-hidden="true">
                        <Sparkles size={13} strokeWidth={2.4} />
                      </span>
                    )}
                  </button>
                ))}
                <button
                  onClick={() => { tap(); setFeuille('photos') }}
                  className="presse flex flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-teinte/35 bg-teinte-doux text-note font-semibold text-teinte-fonce"
                  style={{ aspectRatio: ratio >= 1 ? '16 / 10' : '3 / 4' }}
                >
                  <Plus size={22} /> Ajouter
                </button>
              </div>
            </div>

            {/* ce qu'on fait sur la photo choisie : en bas, sous le pouce, tout visible d'un coup */}
            <div className="shrink-0 border-t border-trait bg-fond px-1.5 pt-1" style={{ paddingBottom: 'calc(var(--sab) + 6px)' }} role="group" aria-label={`Photo ${sel + 1}`}>
              <div className="flex">
                <OutilBarre icone={<Crop size={19} />} nom="Cadrer" onClick={() => setCadrer(true)} />
                <OutilBarre icone={<Type size={19} />} nom="Texte" actif={!!diapo.texte?.t} onClick={() => setMode('texte')} />
                <OutilBarre icone={<Smile size={19} />} nom="Sticker" actif={!!diapo.sticker} onClick={() => setMode('sticker')} />
                <OutilBarre icone={<Sparkles size={19} />} nom="Effet" actif={!!diapo.effet} onClick={() => setMode('effet')} />
                <OutilBarre icone={<ArrowLeft size={19} />} nom="Avant" disabled={sel === 0} onClick={() => deplacer(-1)} />
                <OutilBarre icone={<ArrowRight size={19} />} nom="Après" disabled={sel === d.diapos.length - 1} onClick={() => deplacer(1)} />
                <OutilBarre
                  icone={<Trash2 size={19} />}
                  nom="Retirer"
                  disabled={d.diapos.length <= 1}
                  onClick={() => {
                    regler({ diapos: d.diapos.filter((_, k) => k !== sel) })
                    setSel((x) => Math.max(0, Math.min(x, d.diapos.length - 2)))
                  }}
                />
              </div>
            </div>
          </>
        )}
      </div>

      {mode ? (
        <div className="anim-fondu flex min-h-0 flex-1 flex-col px-4 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 12px)' }}>
          <div className="mb-0.5 flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate font-rond text-titre3">{mode === 'texte' ? 'Texte sur la photo' : mode === 'sticker' ? 'Un sticker' : 'Un effet'}</p>
            <button onClick={() => { tap(); setMode(null) }} className="presse flex h-11 items-center gap-1 rounded-full bg-teinte px-4 text-sous font-bold text-white">
              <Check size={16} strokeWidth={3} /> OK
            </button>
          </div>
          {/* la zone qui défile déborde jusqu'aux bords de l'écran, avec un peu d'air en haut : le contour du champ, l'ombre
              des cases et l'anneau de la couleur choisie ne sont plus rognés (Elisa, 19 déc.) */}
          <div className="no-bar -mx-4 min-h-0 flex-1 overflow-y-auto px-4 pb-2 pt-1.5">
            {mode === 'texte' && <PanneauTexte diapo={diapo} onChange={changer} onFini={() => setMode(null)} />}
            {mode === 'sticker' && <PanneauSticker diapo={diapo} onChange={changer} onFini={() => setMode(null)} />}
            {mode === 'effet' && <PanneauEffet diapo={diapo} onChange={changer} />}
          </div>
        </div>
      ) : null}
      {feuille === 'reglages' && <FeuilleReglages d={d} onChange={regler} onClose={() => setFeuille(null)} onRegarder={() => { setFeuille(null); setLecture(true) }} />}
      {feuille === 'photos' && (
        <FeuillePhotos
          album={album}
          choisies={d.diapos}
          onChange={(diapos) => {
            regler({ diapos })
            setSel((s) => Math.min(s, diapos.length - 1))
          }}
          onClose={() => setFeuille(null)}
        />
      )}
      {cadrer && (
        <Cadrage
          src={diapo.url}
          ratio={ratio}
          titre={`Cadrer la photo ${sel + 1}`}
          initial={diapo.cadre}
          onClose={() => setCadrer(false)}
          onCadre={(c) => {
            changer((v) => ({ ...v, cadre: c, plein: true }))
            setCadrer(false)
          }}
          entiere={(nw, nh) => (coupeTrop(nw, nh, ratio) ? () => { changer((v) => ({ ...v, cadre: CADRE_CENTRE, plein: false })); setCadrer(false) } : undefined)}
        />
      )}
      {lecture && <LecteurDiaporama d={d} res={res} folder={folder} onClose={() => setLecture(false)} />}
    </div>,
    document.body,
  )
}

/** Un outil de la barre du bas : l'icône (pleine quand la photo l'utilise déjà) et son nom, tout petit. */
function OutilBarre({ icone, nom, onClick, actif = false, disabled = false }: { icone: ReactNode; nom: string; onClick: () => void; actif?: boolean; disabled?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={() => { tap(); onClick() }}
      aria-pressed={actif || undefined}
      className="presse flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold text-encre/80 disabled:opacity-30"
    >
      <span className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors duration-200 ${actif ? 'bg-teinte text-white' : 'text-teinte'}`}>{icone}</span>
      <span className="max-w-full truncate">{nom}</span>
    </button>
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

function PanneauTexte({ diapo, onChange, onFini }: { diapo: Diapo; onChange: (f: (x: Diapo) => Diapo) => void; onFini: () => void }) {
  const tx = diapo.texte ?? { t: '', style: 'surligne' as StyleTexte, couleur: COULEURS[1], y: 0.82 }
  const poser = (p: Partial<typeof tx>) => onChange((v) => ({ ...v, texte: { ...tx, ...p } }))
  return (
    <>
      <input
        autoFocus
        maxLength={90}
        value={tx.t}
        onChange={(e) => poser({ t: e.target.value })}
        onKeyDown={(e) => e.key === 'Enter' && onFini()}
        enterKeyHint="done"
        placeholder="Un mot, une date, un souvenir…"
        aria-label="Le texte"
        className="min-h-[50px] w-full rounded-[16px] bg-carte px-4 text-corps outline-hidden ring-1 ring-ligne focus:ring-2 focus:ring-teinte"
      />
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
      <p className="mt-2 px-1 text-note text-brume">Tu peux aussi le faire glisser sur la photo.</p>
      {diapo.texte?.t && (
        <button onClick={() => { tap(); onChange((v) => ({ ...v, texte: null })); onFini() }} className="presse mt-1 min-h-11 w-full text-sous font-semibold text-rouge">
          Retirer le texte
        </button>
      )}
    </>
  )
}
const NOMS_COULEURS: Record<string, string> = { '#FFFFFF': 'Blanc', '#7A5AF8': 'Violet', '#E8508A': 'Rose', '#F5B63B': 'Jaune', '#2FB57C': 'Vert', '#1D1A2B': 'Noir' }

function PanneauSticker({ diapo, onChange, onFini }: { diapo: Diapo; onChange: (f: (x: Diapo) => Diapo) => void; onFini: () => void }) {
  const s = diapo.sticker
  return (
    <>
      {s && (
        <>
          <Choix label="Taille du sticker" valeurs={TAILLES.map((t) => ({ v: t.v, nom: t.nom }))} valeur={TAILLES.reduce((a, t) => (Math.abs(t.v - s.taille) < Math.abs(a.v - s.taille) ? t : a)).v} onChange={(taille) => onChange((v) => (v.sticker ? { ...v, sticker: { ...v.sticker, taille } } : v))} />
          <p className="mb-2 mt-2 px-1 text-note text-brume">Fais-le glisser sur la photo pour le placer.</p>
        </>
      )}
      <div className="grid grid-cols-6 gap-1.5">
        {STICKERS_DIAPO.map((cle) => (
          <button
            key={cle}
            onClick={() => { select(); onChange((v) => ({ ...v, sticker: { cle, x: v.sticker?.x ?? 0.78, y: v.sticker?.y ?? 0.26, taille: v.sticker?.taille ?? 0.24 } })) }}
            className={`presse flex aspect-square items-center justify-center rounded-[14px] ${s?.cle === cle ? 'bg-teinte-doux ring-2 ring-teinte' : 'bg-carte'}`}
            aria-label={cle.replace(/^(emo|panda)-/, '')}
            aria-pressed={s?.cle === cle}
          >
            <img src={`./art/stickers/${cle}.webp`} alt="" className="h-[78%] w-[78%] object-contain" loading="lazy" />
          </button>
        ))}
      </div>
      {s && (
        <button onClick={() => { tap(); onChange((v) => ({ ...v, sticker: null })); onFini() }} className="presse mt-2 min-h-11 w-full text-sous font-semibold text-rouge">
          Retirer le sticker
        </button>
      )}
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
            className={`presse flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-[18px] text-sous font-semibold ${couleurPuce(actif, true)}`}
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

function FeuillePhotos({ album, choisies, onChange, onClose }: { album: { id: string; url: string }[]; choisies: Diapo[]; onChange: (d: Diapo[]) => void; onClose: () => void }) {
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
                  if (choisies.length > 1) onChange(choisies.filter((x) => x.id !== p.id))
                } else if (choisies.length < MAX_PHOTOS) onChange([...choisies, { id: p.id, url: p.url, cadre: { z: 1, x: 0, y: 0 } }])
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
  const [pleinEcran, setPleinEcran] = useState(false)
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
    const image = () => {
      const h = horloge.current
      if (h) {
        const nt = h.t0 + (performance.now() - h.debut) / 1000
        if (nt >= total) {
          tRef.current = total
          setT(total)
          pause()
          setPleinEcran(false)
        } else {
          tRef.current = nt
          if (Math.abs(nt - derniere) > 0.2) { derniere = nt; setT(nt) }
        }
      }
      dessiner(ctx, d, tRef.current, res)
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
    setPleinEcran(true)
    jouer(0)
  }
  const partager = async () => {
    setPanneau(null)
    if (await preparer(d.duree, 'le partage')) setPanneau('partager')
  }

  return createPortal(
    <div data-sortie="fondu" className="anim-fondu fixed inset-0 z-90 flex flex-col bg-[#0B0A10] text-white" role="dialog" aria-modal="true" aria-label={`Diaporama ${d.titre}`}>
      <div hidden={pleinEcran} className="flex items-center gap-2 px-4" style={{ paddingTop: 'calc(var(--sat) + 8px)' }}>
        <button onClick={() => { tap(); onClose() }} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15" aria-label="Fermer">
          <X size={21} />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-corps font-semibold">{d.titre.trim() || 'Diaporama'}</p>
        <span className="w-11" />
      </div>
      <div className={pleinEcran ? 'absolute inset-0 z-10 flex items-center justify-center bg-black' : 'relative flex min-h-0 flex-1 items-center justify-center px-2 py-3'}
        role="button" tabIndex={0} aria-label={pleinEcran ? 'Quitter le plein écran' : joue ? 'Suspendre le diaporama' : 'Lire le diaporama'}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || (pleinEcran && e.key === 'Escape')) { e.preventDefault(); e.currentTarget.click() } }}
        onClick={() => { tap(); if (pleinEcran) { pause(); setPleinEcran(false) } else if (joue) pause(); else jouer() }}>
        <canvas ref={toile} width={W} height={H} className={pleinEcran ? "h-full w-full object-contain" : "max-h-full max-w-full rounded-[14px]"} style={{ aspectRatio: `${W} / ${H}` }} role="img" aria-label={k.titre ? 'Le titre du diaporama' : `Photo ${k.i + 1} sur ${d.diapos.length}`} />
        {!joue && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="anim-pop flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-teinte shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
              {t >= total - 0.05 ? <RotateCcw size={26} /> : <Play size={28} fill="currentColor" strokeWidth={0} className="ml-1" />}
            </span>
          </span>
        )}
      </div>
      {!pleinEcran && <>
      {/* où on en est, et d'une photo à l'autre */}
      <div className="flex items-center gap-2 px-4">
        <button onClick={() => { tap(); aller(k.titre ? 0 : debutDe(Math.max(0, k.i - (k.u < 1 ? 1 : 0)))) }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label="Photo précédente">
          <ChevronLeft size={21} />
        </button>
        <span className="w-10 text-right text-note font-semibold tabular-nums text-white/85">{Math.floor(t / 60)}:{String(Math.floor(t % 60)).padStart(2, '0')}</span>
        <input
          type="range"
          min={0}
          max={total}
          step={0.05}
          value={Math.min(t, total)}
          onChange={(e) => aller(Number(e.target.value))}
          className="video-trait h-11 min-w-0 flex-1"
          style={{ ['--fini' as string]: `${(t / total) * 100}%` }}
          aria-label="Avancer ou reculer dans le diaporama"
        />
        <span className="w-10 text-note font-semibold tabular-nums text-white/55">{Math.floor(total / 60)}:{String(Math.round(total % 60)).padStart(2, '0')}</span>
        <button onClick={() => { tap(); aller(k.titre ? debutDe(0) : debutDe(Math.min(d.diapos.length - 1, k.i + 1))) }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10" aria-label="Photo suivante">
          <ChevronRight size={21} />
        </button>
      </div>
      {/* les commandes rapides */}
      <div className="grid grid-cols-2 gap-2 px-4 pt-3" style={{ paddingBottom: 'calc(var(--sab) + 14px)' }}>
        {/* regarder ensemble, partager (dans le fil ou ailleurs, on choisit), garder : trois gestes, trois endroits (l'audit
            du 25 déc.) */}
        <Rapide icone={<Tv size={18} />} nom="Sur la télé" onClick={ouvrirTele} />
        <Rapide icone={<Share2 size={18} />} nom="Partager" onClick={() => (pause(), setPanneau('choix'))} />
        <Rapide icone={fait.album ? <Check size={18} /> : <FolderDown size={18} />} large nom={fait.album ? `Enregistré dans ${folder.name}` : 'Enregistrer le diaporama'} disabled={fait.album} onClick={() => void garder()} />
      </div>

      </>}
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

function Rapide({ icone, nom, onClick, disabled = false, large = false }: { icone: ReactNode; nom: string; onClick: () => void; disabled?: boolean; large?: boolean }) {
  return (
    <button disabled={disabled} onClick={(e) => { e.stopPropagation(); tap(); onClick() }} className={`presse flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-full bg-white/15 px-3 text-sous font-semibold text-white ring-1 ring-white/20 disabled:opacity-80 ${large ? 'col-span-2' : ''}`}>
      {icone}
      <span className="truncate">{nom}</span>
    </button>
  )
}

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
  return (
    <div className="space-y-3">
      {disponible && <div className="space-y-2 rounded-groupe bg-carte p-4 shadow-carte">
        <p className="font-bold">AirPlay</p>
        <p className="text-sous text-brume">Connecte les deux appareils au même Wi-Fi. Nidoo prépare un lien vidéo temporaire pour ta télé.</p>
        {echec && <p role="alert" className="text-sous font-semibold">La vidéo n’a pas pu être diffusée. Tu peux réessayer ou utiliser la recopie d’écran.</p>}
        <Btn onClick={preparer}><Airplay size={18} /> {echec ? 'Réessayer' : 'Préparer la vidéo'}</Btn>
      </div>}
      <div className="space-y-2 rounded-groupe bg-carte p-4 shadow-carte">
        <p className="font-bold">Recopie de l’écran</p>
        <p className="text-sous text-brume">Sur iPhone, ouvre le centre de contrôle, touche « Recopie de l’écran » et choisis ta télé. Reviens ici pour lancer le diaporama.</p>
        <p className="text-sous text-brume">Tout l’écran sera visible sur la télé. Pour quitter, touche l’image puis arrête la recopie dans le centre de contrôle.</p>
        <Btn kind={disponible ? 'gris' : 'plein'} onClick={recopier}><Monitor size={18} /> Lire en plein écran</Btn>
      </div>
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
