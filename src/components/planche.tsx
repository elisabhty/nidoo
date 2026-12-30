import { useJourLocal } from '../lib/useJourLocal'
import { ArrowLeftRight, Brush, Check, Eraser, Frame, Heart, Images, LoaderCircle, Move, PaintBucket, Palette, Pencil, Rainbow, Sparkles, Sticker as StickerIcon, Trash2, Undo2, UsersRound, Wand2, X } from 'lucide-react'
import { joignables } from '../lib/attentions'
import { elideDe } from '../lib/elision'
import { ouvrirChoixPhoto } from '../lib/phototheque'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CADRES, vignettesCadres } from '../lib/cadres'
import { carteDe, CARTES, prenom } from '../lib/cartes'
import { coloriageUrl, COLORIAGES } from '../lib/coloriages'
import { changerDeForme, DRAW_H, COULEURS, DRAW_W, fit, forme, MAX_POINTS, paint, PAPERS, PHOTO_H, photoBox, pointCount, setPageCourante, strokePath, WIDTHS } from '../lib/drawing'
import { flushSync } from 'react-dom'
import { attendreAffichagePhoto } from '../lib/appareilPhoto'
import { chargerImage, photoFinale, vignettesFiltres, type FiltreKey } from '../lib/filtres'
import { select, success, tap, warn } from '../lib/haptic'
import { MAX_STICKERS } from '../lib/stickers'
import { POUR_TOUS } from '../lib/defisFil'
import { useHome } from '../lib/store'
import { AUTRE_CHOSE, jeuAuDemarrage } from '../lib/repriseJeu'
import type { Backend, DrawingData, DrawTool, LiveEvent, LiveInvite, LiveRoom, Member, Sticker, Stroke, ThoughtKind } from '../lib/types'
import { moodOf, THOUGHTS } from '../lib/data'
import { prochaineScene } from '../lib/scenesRegles'
import { compressImage, errorText, todayKey, uid } from '../lib/util'
import { DrawingCanvas } from './drawing'
import { PetitMot } from './petitMot'
import { humeurDite } from '../lib/humeurDite'
import { AttentionEnvoi, type Depart } from './attentionEnvoi'
import { prechaufferScene } from './sceneVivante'
import { JeuxPage } from './jeux'
import { PorteJeu } from './porte'
import { GrilleFiltres, nouveauSticker, StickerStage, StickerTray } from './stickers'
import { Art, Avatar, Btn, choisir, confirmer, Envol, Sheet, Switch } from './ui'
import { prendrePhoto } from './appareil'

const RATIO = `${DRAW_W} / ${DRAW_H}`

type Outil = DrawTool | 'cadrer'
const TOOLS: { key: DrawTool; label: string; icon: typeof Pencil }[] = [
  { key: 'crayon', label: 'Crayon', icon: Pencil },
  { key: 'feutre', label: 'Feutre', icon: Brush },
  { key: 'arcenciel', label: 'Arc-en-ciel', icon: Rainbow },
  { key: 'paillettes', label: 'Paillettes', icon: Sparkles },
  { key: 'coeurs', label: 'Tampon cœurs', icon: Heart },
  { key: 'gomme', label: 'Gomme', icon: Eraser },
]
const POT = { key: 'remplir' as DrawTool, label: 'Pot de peinture', icon: PaintBucket }
const ARC = 'linear-gradient(135deg, #FF6B6B, #FFC53D, #46A758, #3E9BE9, #6E56CF)'
/** Sur le blanc de la carte, un trait fin en fait le tour. */
const CLAIRES = new Set(['#FFFFFF', '#FFEB99', '#F3DCC4'])

/** La photo de fond : celle qu'on montre (filtrée), l'originale et son filtre. */
type Pic = { image: HTMLImageElement; blob: Blob; url: string; orig: Blob; f: FiltreKey }
type Brouillon = { strokes: Stroke[]; stickers: Sticker[]; pic: Pic | null; bg: string; py: number; to: string | null; fr?: string; col?: string; h: number }
const attentionDrafts = new Map<string, Brouillon>()

/** Dessiner à deux : la séance, le proche, et qui a lancé l'invitation. */
export type Live = { session: string; partner: string; hote: boolean }

type Phase = 'destinataire' | 'format' | 'mot' | 'cartes' | 'coloriages' | 'edition'

/** Le jour local suit celui des personnages de la maison, même si la fiche reste ouverte. */
function EnteteAttention({ proche }: { proche: Member | null }) {
  const jour = useJourLocal()
  const humeur = proche?.mood_at && todayKey(new Date(proche.mood_at)) === jour ? moodOf(proche.mood) : null
  if (!proche || !humeur) {
    const lui = proche ? 'lui' : 'leur'
    return (
      <>
        <h3 className="mb-2 mt-1 font-rond text-titre1">Une petite <span className="whitespace-nowrap">attention <Art name="geste-mot" size={34} className="-mt-1 ml-0.5 inline-block align-middle" /></span></h3>
        <p className="mb-5 text-corps text-brume">Un petit signe suffit pour {lui} faire plaisir.</p>
      </>
    )
  }

  const mot = proche.mood_note?.trim()
  return (
    <div className="mb-5 mt-1 flex items-start gap-3.5 rounded-[22px] bg-carte p-3.5 ring-1 ring-black/5"
      style={{ backgroundImage: `linear-gradient(110deg, ${humeur.color}18, transparent 82%)` }}>
      <Avatar m={proche} size={50} mood />
      <div className="min-w-0 flex-1">
        <p className="text-legende font-semibold text-brume">Aujourd’hui</p>
        <h3 className="font-rond text-[19px] font-bold leading-tight text-encre">{humeur.label}</h3>
        {mot ? (
          <p translate="no" dir="auto" className="mt-1.5 whitespace-pre-wrap text-corps leading-snug text-encre [overflow-wrap:anywhere]">{mot}</p>
        ) : (
          <p className="mt-1 text-sous leading-snug text-brume">{humeurDite(humeur.key)?.idee}</p>
        )}
      </div>
    </div>
  )
}

/** `pourTous` : une attention pour toute la famille, sans passer par « À qui penses-tu ? » (on l'a déjà choisi). */
/** `photo` : l'appareil s'ouvre dès qu'on sait à qui l'envoyer (le widget « Photos et dessins », Elisa, 25 déc.). */
export function DrawSheet({ to: initialTo = null, onClose, carte, live: liveInit, pourTous = false, photo = false, mot = false, onInvite, menuWidget = false, onChoixWidget }: { menuWidget?: boolean; onChoixWidget?: (id: string | null) => void; to?: string | null; onClose: () => void; carte?: string; live?: Live; pourTous?: boolean; photo?: boolean; mot?: boolean; onInvite?: () => void }) {
  const { state, run, toast, api } = useHome()
  const { me, members, family } = state
  const others = joignables(members, me.id)
  const cleInitiale = `${family.id}:${me.id}:${initialTo ?? (pourTous ? 'famille' : 'choisir')}`
  // Un ancien dessin a pu changer de destinataire. Le conserver sans l’ouvrir pour le mauvais proche.
  const [draftKey] = useState(() => {
    // « Mot » et « Photo » ne doivent ni reprendre ni écraser un dessin en cours.
    if (menuWidget && (mot || photo)) return cleInitiale + (mot ? ':mot' : ':photo')
    const ancien = attentionDrafts.get(cleInitiale)
    return menuWidget && ancien && ancien.to !== initialTo ? cleInitiale + ':widget' : cleInitiale
  })
  const ancien = attentionDrafts.get(draftKey)
  const draft = liveInit || carte || onChoixWidget || (menuWidget && (mot || photo || ancien?.to !== initialTo)) ? undefined : ancien
  const nomDe = (id: string | null) => (id ? members.find((m) => m.id === id)?.display_name : undefined)
  const modele = carte ? carteDe(carte)?.data(initialTo ? prenom(nomDe(initialTo) ?? '') : undefined) : undefined

  // (quelqu'un sans téléphone : la carte garde son prénom, et part à toute la maison)
  const [to, setTo] = useState<string | null>(() => { const id = liveInit?.partner ?? draft?.to ?? initialTo; return liveInit || !id || others.some((m) => m.id === id) ? id : null })
  const [phase, setPhase] = useState<Phase>(() =>
    menuWidget ? (to || pourTous ? 'format' : 'destinataire') :
    liveInit || modele || draft?.strokes.length || draft?.stickers.length || draft?.pic ? 'edition' : to || pourTous ? 'format' : 'destinataire',
  )
  /** elle part, ou elle est partie : la même feuille le dit (attentionEnvoi.tsx) */
  const [depart, setDepart] = useState<Depart | null>(null)
  const la = useRef(true)
  useEffect(() => { la.current = true; return () => void (la.current = false) }, [])
  const [rate, setRate] = useState(false)
  /** le doigt trace : l'aide s'efface dès qu'il touche la feuille, sans attendre qu'il se lève */
  const [trace, setTrace] = useState(false)
  /** le petit mot qu'on écrit (gardé si on change de proche, ou d'avis) */
  const [petitMot, setPetitMot] = useState('')
  const [strokes, setStrokes] = useState<Stroke[]>(() => draft?.strokes ?? [])
  const [stickers, setStickers] = useState<Sticker[]>(() => draft?.stickers ?? modele?.k ?? [])
  const [sel, setSel] = useState<number | null>(null)
  const [panel, setPanel] = useState<null | 'stickers' | 'cadres' | 'filtres'>(null)
  const [tool, setTool] = useState<Outil>('feutre')
  const [pic, setPic] = useState<Pic | null>(() => draft?.pic ?? null)
  const [vignettes, setVignettes] = useState<Record<FiltreKey, string> | null>(null)
  const [filtering, setFiltering] = useState(false)
  const [py, setPy] = useState(draft?.py ?? 0.5)
  // la hauteur de la feuille : une bande pour un dessin, une carte ou un coloriage ; la forme d'un tirage dès qu'il y a une photo
  const [H, setH] = useState(draft?.h ?? DRAW_H)
  const [fr, setFr] = useState<string | undefined>(draft?.fr ?? modele?.fr)
  const [col, setCol] = useState<string | undefined>(draft?.col)
  const img = pic?.image ?? null
  const versionPhoto = useRef(0)
  const retirerPhoto = () => {
    versionPhoto.current++
    if (pic) URL.revokeObjectURL(pic.url)
    setFiltering(false)
    setPic(null)
  }
  const camera = useRef<HTMLInputElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const drag = useRef<{ id: number; y: number; py: number } | null>(null)

  const [size, setSize] = useState<0 | 1 | 2>(1)
  const [color, setColor] = useState(COULEURS[0].c)
  const [bg, setBg] = useState(draft?.bg ?? modele?.bg ?? PAPERS[0].bg)
  const base = useRef<HTMLCanvasElement>(null)
  const remote = useRef<HTMLCanvasElement>(null)
  const liveCanvas = useRef<HTMLCanvasElement>(null)
  const current = useRef<{ id: number; s: Stroke } | null>(null)
  const raf = useRef(0)
  const total = useMemo(() => pointCount({ s: strokes }), [strokes])
  const full = useRef(false)
  const [charge, bump] = useState(0)

  // Toile du dessous : la photo ou le papier, le cadre, les traits terminés, le trait du coloriage
  // (les stickers sont posés par-dessus, à part, pour qu'on puisse les déplacer).
  useEffect(() => {
    const data: DrawingData = { v: 1, bg, s: strokes, py, h: H, ...(fr ? { fr } : {}), ...(col ? { col } : {}) }
    const repaint = () => base.current && paint(fit(base.current, H), data, Infinity, true, img, { stickers: false, onLoad: () => bump((n) => n + 1) })
    repaint()
    const ro = new ResizeObserver(() => repaint())
    if (base.current) ro.observe(base.current)
    return () => ro.disconnect()
  }, [strokes, bg, img, py, fr, col, phase, charge, H])

  // Annuler : on garde les états précédents (traits et stickers ensemble).
  const hist = useRef<{ s: Stroke[]; k: Sticker[] }[]>([])
  const [histN, setHistN] = useState(0)
  const now = useRef({ s: strokes, k: stickers })
  now.current = { s: strokes, k: stickers }
  const snap = () => {
    hist.current.push(now.current)
    if (hist.current.length > 100) hist.current.shift()
    setHistN(hist.current.length)
  }

  // ───────── Dessiner à deux ─────────
  // ouvert seulement en rejoignant une invitation reçue (on ne lance plus « Dessiner à deux » d'ici, Elisa, 4 déc.)
  const [live] = useState<Live | null>(liveInit ?? null)
  const [partnerHere, setPartnerHere] = useState(false)
  const room = useRef<LiveRoom | null>(null)
  const ids = useRef(new WeakMap<Stroke, string>())
  const miens = useRef<string[]>([])
  const autres = useRef(new Map<string, Stroke>())
  const curseur = useRef<[number, number, string] | null>(null)
  const envoi = useRef<{ id: string; from: number; timer: number } | null>(null)
  const partner = live ? members.find((m) => m.id === live.partner) : null
  const send = (e: LiveEvent) => room.current?.send(e)
  const etat = (): LiveEvent => ({
    t: 'state',
    who: me.id,
    s: now.current.s.map((s) => ({ ...s, id: ids.current.get(s) ?? uid() })),
    k: now.current.k,
    bg: bgRef.current,
    ...(frRef.current ? { fr: frRef.current } : {}),
    ...(colRef.current ? { col: colRef.current } : {}),
  })
  const bgRef = useRef(bg)
  bgRef.current = bg
  const frRef = useRef(fr)
  frRef.current = fr
  const colRef = useRef(col)
  colRef.current = col

  const drawRemote = () => {
    const c = remote.current
    if (!c) return
    const ctx = fit(c)
    ctx.clearRect(0, 0, DRAW_W, DRAW_H)
    setPageCourante(colRef.current)
    for (const s of autres.current.values()) if (s.p.length) strokePath(ctx, s, bgRef.current, undefined, true)
    const k = curseur.current
    if (k) {
      ctx.beginPath()
      ctx.arc(k[0], k[1], 13, 0, Math.PI * 2)
      ctx.fillStyle = k[2]
      ctx.strokeStyle = '#FFFFFF'
      ctx.lineWidth = 5
      ctx.fill()
      ctx.stroke()
    }
  }

  useEffect(() => {
    if (!live) return
    const r = api.joinLive(family.id, live.session, me.id, (e) => {
      if (e.who === me.id) return
      switch (e.t) {
        case 'hello':
          setPartnerHere(true)
          success()
          // celui qui a invité (ou qui a déjà quelque chose sur la feuille) la renvoie en entier
          if (live.hote || now.current.s.length || now.current.k.length) r.send(etat())
          break
        case 'bye':
          setPartnerHere(false)
          break
        case 'pt': {
          setPartnerHere(true)
          let s = autres.current.get(e.id)
          if (!s) {
            s = { o: e.s?.o ?? 'feutre', c: e.s?.c ?? '#1D1A2B', w: e.s?.w ?? 22, p: [] }
            autres.current.set(e.id, s)
          }
          s.p.push(...e.p)
          curseur.current = [s.p[s.p.length - 2], s.p[s.p.length - 1], s.o === 'gomme' ? '#B9B4C8' : s.c]
          requestAnimationFrame(drawRemote)
          break
        }
        case 'end': {
          const s = autres.current.get(e.id)
          autres.current.delete(e.id)
          curseur.current = null
          if (s) {
            ids.current.set(s, e.id)
            setStrokes((x) => [...x, s])
          }
          requestAnimationFrame(drawRemote)
          break
        }
        case 'undo':
          setStrokes((x) => x.filter((s) => ids.current.get(s) !== e.id))
          break
        case 'k':
          setStickers(e.k)
          setSel(null)
          break
        case 'fond':
          setBg(e.bg)
          setFr(e.fr)
          break
        case 'state':
          setStrokes(
            e.s.map(({ id, ...s }) => {
              ids.current.set(s, id)
              return s
            }),
          )
          setStickers(e.k)
          setBg(e.bg)
          setFr(e.fr)
          setCol(e.col)
          if (e.col) setTool('remplir')
          break
        case 'fin':
          setDepart({ etat: 'parti', part: '', parti: `${partner?.display_name ?? 'Ton proche'} a envoyé votre dessin`, dessin: { data: dessinActuel.current() } })
          break
      }
    })
    room.current = r
    r.send({ t: 'hello', who: me.id })
    return () => {
      r.send({ t: 'bye', who: me.id })
      r.leave()
      room.current = null
    }
  }, [live?.session]) // eslint-disable-line react-hooks/exhaustive-deps

  // les points du trait en cours partent par petits paquets
  const flush = () => {
    const env = envoi.current
    const cur = current.current
    if (!env || !cur) return
    const p = cur.s.p
    if (p.length > env.from) {
      send({ t: 'pt', who: me.id, id: env.id, p: p.slice(env.from) })
      env.from = p.length
    }
  }
  const envoyerStickers = () => requestAnimationFrame(() => send({ t: 'k', who: me.id, k: now.current.k }))

  const undo = () => {
    if (live) {
      // à deux, on retire seulement son dernier trait
      const id = miens.current.pop()
      if (id) {
        setStrokes((x) => x.filter((s) => ids.current.get(s) !== id))
        send({ t: 'undo', who: me.id, id })
      }
      setHistN((n) => n + 1)
      return
    }
    const h = hist.current.pop()
    if (h) {
      setStrokes(h.s)
      setStickers(h.k)
      setSel(null)
    }
    setHistN(hist.current.length)
  }

  // Les vignettes des filtres, une fois par photo ; celles des cadres, sur la photo ou le papier.
  useEffect(() => {
    if (!pic) return setVignettes(null)
    let on = true
    vignettesFiltres(pic.orig).then((v) => on && setVignettes(v)).catch(() => undefined)
    return () => {
      on = false
    }
  }, [pic?.orig]) // eslint-disable-line react-hooks/exhaustive-deps
  const [vCadres, setVCadres] = useState<Record<string, string> | null>(null)
  useEffect(() => {
    if (panel !== 'cadres') return
    let on = true
    vignettesCadres(DRAW_W, H, img ?? (col ? '#FFFFFF' : bg), 150).then((v) => on && setVCadres(v))
    return () => {
      on = false
    }
  }, [panel, img, bg, col, H])

  const filtrer = async (f: FiltreKey) => {
    if (!pic || pic.f === f || filtering) return
    const version = ++versionPhoto.current
    setFiltering(true)
    try {
      const blob = await photoFinale(pic.orig, f)
      const image = await chargerImage(blob)
      if (!la.current || version !== versionPhoto.current) return URL.revokeObjectURL(image.src)
      URL.revokeObjectURL(pic.url)
      setPic({ ...pic, blob, image, url: image.src, f })
    } catch (e) {
      if (la.current && version === versionPhoto.current) toast(errorText(e), 'err')
    } finally {
      if (la.current && version === versionPhoto.current) setFiltering(false)
    }
  }

  // la feuille pleine (traits ou stickers) : elle tremble un peu et le dit sur elle-même, le temps de le lire (la
  // relecture du 6 déc. : pas de bannière)
  const [pleine, setPleine] = useState<{ texte: string; n: number } | null>(null)
  const feuille = useRef<HTMLDivElement>(null)
  const direPleine = (texte: string) => {
    warn()
    setPleine((x) => ({ texte, n: (x?.n ?? 0) + 1 }))
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      feuille.current?.animate([{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' })
    }
  }
  useEffect(() => {
    if (!pleine) return
    const t = window.setTimeout(() => setPleine(null), 2400)
    return () => window.clearTimeout(t)
  }, [pleine])
  // Annuler : la flèche tourne à chaque toucher ; juste après « Tout effacer », elle fait signe (on peut revenir)
  const [tourAnnuler, setTourAnnuler] = useState(0)
  const [rappelAnnuler, setRappelAnnuler] = useState(0)
  const [tourEffacer, setTourEffacer] = useState(0)
  // une carte ou un coloriage choisi : il se soulève, liseré violet, un instant avant que la feuille s'ouvre
  const [choisi, setChoisi] = useState<string | null>(null)
  const ouvrirApres = (cle: string, ouvrir: () => void) => {
    if (choisi) return
    tap()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return ouvrir()
    setChoisi(cle)
    window.setTimeout(() => {
      setChoisi(null)
      ouvrir()
    }, 240)
  }

  const addSticker = (key: string, t?: string, c?: number) => {
    if (stickers.length >= MAX_STICKERS) {
      direPleine('Ta feuille est couverte de stickers : envoie-la !')
      return
    }
    snap()
    setStickers([...stickers, nouveauSticker(key, DRAW_W, H, stickers.length, t, c)])
    setSel(stickers.length)
    setPanel(null)
    if (tool === 'cadrer') setTool('feutre')
    if (live) envoyerStickers()
  }
  const choisirCadre = (k: string) => {
    select()
    const v = k === 'aucun' ? undefined : k
    setFr(v)
    if (live) send({ t: 'fond', who: me.id, bg, ...(v ? { fr: v } : {}) })
  }
  const choisirFond = (b: string) => {
    select()
    setBg(b)
    if (live) send({ t: 'fond', who: me.id, bg: b, ...(fr ? { fr } : {}) })
  }

  const pick = async (file?: File, depuisViseur = false): Promise<boolean> => {
    if (!file || !la.current) return false
    const version = ++versionPhoto.current
    setFiltering(true)
    try {
      // La prise Nidoo est déjà réduite. Garder la photo précédente jusqu'au chargement de la nouvelle.
      const blob = depuisViseur ? file : await compressImage(file, 1400, 0.82)
      const image = await chargerImage(blob)
      if (!la.current || version !== versionPhoto.current) {
        URL.revokeObjectURL(image.src)
        return false
      }
      flushSync(() => {
        if (H !== PHOTO_H) {
          const r = changerDeForme(now.current.s, now.current.k, H, PHOTO_H)
          setStrokes(r.s)
          setStickers(r.k)
          hist.current = hist.current.map((x) => changerDeForme(x.s, x.k, H, PHOTO_H))
        }
        setH(PHOTO_H)
        setPic({ blob, image, url: image.src, orig: blob, f: 'aucun' })
        setVignettes(null)
        setPy(0.5)
        setCol(undefined)
        setPanel(null)
        setPhase('edition')
        if (tool === 'gomme' || tool === 'remplir') setTool('feutre')
      })
      if (pic) URL.revokeObjectURL(pic.url)
      if (depuisViseur) await attendreAffichagePhoto()
      else success()
      return true
    } catch (e) {
      if (!depuisViseur && la.current && version === versionPhoto.current) toast(errorText(e), 'err')
      return false
    } finally {
      if (la.current && version === versionPhoto.current) setFiltering(false)
    }
  }
  const photographier = async () => {
    const r = await prendrePhoto({ titre: pic ? 'Une autre photo' : 'Une photo à décorer', galerie: true, preparerPhoto: (file) => pick(file, true) })
    if (r === 'galerie') ouvrirChoixPhoto(gallery.current)
    else if (r === 'natif') camera.current?.click()
  }
  const motDirect = useRef(mot)
  const directe = useRef(photo)
  useEffect(() => {
    if (phase !== 'format') return
    if (motDirect.current) {
      motDirect.current = false
      setPhase('mot')
      return
    }
    if (!directe.current) return
    directe.current = false
    void photographier()
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps
  const photoMenu = async () => {
    const actions = [{ label: 'Prendre une photo' }, { label: 'Choisir dans la photothèque', fichier: gallery }, ...(pic ? [{ label: 'Retirer la photo', destructive: true }] : [])]
    const i = await choisir({ title: pic ? 'Photo de fond' : 'Ajouter une photo', actions })
    if (i === 0) await photographier()
    if (i === 1) gallery.current?.click()
    if (i === 2) {
      retirerPhoto()
      // (déjà décorée : elle garde sa hauteur, rien de ce qu'on a posé en haut ou en bas ne se perd)
      if (!strokes.length && !stickers.length) setH(DRAW_H)
      if (tool === 'cadrer') setTool('feutre')
    }
  }

  // Toile du dessus : le trait en cours, redessiné à chaque image.
  const drawLive = () => {
    raf.current = 0
    const c = liveCanvas.current
    if (!c) return
    const ctx = fit(c, H)
    ctx.clearRect(0, 0, DRAW_W, H)
    if (current.current) strokePath(ctx, current.current.s, bg, undefined, true)
  }
  const pos = (c: HTMLCanvasElement, e: { clientX: number; clientY: number }) => {
    const r = c.getBoundingClientRect()
    return [Math.round(((e.clientX - r.left) / r.width) * DRAW_W), Math.round(((e.clientY - r.top) / r.height) * H)] as const
  }

  useEffect(() => {
    if (!onChoixWidget && !depart && !live) attentionDrafts.set(draftKey, { strokes, stickers, pic, bg, py, to, fr, col, h: H })
  }, [onChoixWidget, draftKey, strokes, stickers, pic, bg, py, to, depart, fr, col, live, H])

  const recipient = to ? members.find((m) => m.id === to) : null
  // un signe part d'un toucher : leur scène est déjà prête. Repoussé après l'ouverture de la feuille : lancé tout de
  // suite, il concurrençait la montée et la feuille semblait lente (Elisa, 27 déc.).
  useEffect(() => {
    if (!recipient) return
    let annule = false
    const lancer = () => { if (!annule) prechaufferScene(me, recipient) }
    const idle = window.requestIdleCallback?.(lancer, { timeout: 900 })
    const minuteur = idle === undefined ? window.setTimeout(lancer, 650) : undefined
    return () => { annule = true; if (idle !== undefined) window.cancelIdleCallback?.(idle); if (minuteur !== undefined) window.clearTimeout(minuteur) }
  }, [recipient?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const empty = !strokes.length && !stickers.length && !pic
  // à toute la famille : une seule question avant de partir, la garder dans le fil ou non ; à une seule personne, aucune, ça
  // reste entre vous (Elisa, 25 déc. : « il faut un toggle, est-ce que tu veux publier ça dans le fil ? […] si c'est que à
  // moi, ne pas avoir ce toggle »)
  const [demande, setDemande] = useState(false)
  const [dansFil, setDansFil] = useState(false)
  const dessinActuel = useRef<() => DrawingData>(() => ({ v: 1, bg, s: [] }))
  dessinActuel.current = () => ({ v: 1, bg, s: strokes, ...(stickers.length ? { k: stickers } : {}), ...(pic ? { py: Math.round(py * 1000) / 1000 } : {}), ...(H !== DRAW_H ? { h: H } : {}), ...(fr ? { fr } : {}), ...(col ? { col } : {}) })

  /** Elle part : on le voit au toucher, sans attendre le serveur. On peut fermer la feuille, l'envoi continue ; s'il rate, on
   *  retrouve ce qu'on préparait (ou, feuille fermée, un message propose de réessayer). */
  const partir = (d: Omit<Depart, 'etat'>, op: (api: Backend) => Promise<unknown>, reussi?: () => void, rateDe?: () => void) => {
    setDepart({ ...d, etat: 'part' })
    const lancer = async () => {
      // (l'image de la feuille d'abord : préparer une photo occupe le téléphone un instant)
      await new Promise((r) => window.setTimeout(r, 60))
      let pourquoi = ''
      const ok = await run(op, undefined, undefined, { relireApres: true, erreur: (texte) => (pourquoi = texte) })
      if (ok) {
        reussi?.()
        if (la.current) (success(), setDepart((x) => x && { ...x, etat: 'parti' }))
        else toast(d.parti)
        return
      }
      rateDe?.()
      if (la.current) (setDepart(null), toast(pourquoi, 'err'))
      else toast('Ton attention n’est pas partie.', 'err', { label: 'Réessayer', run: () => void lancer() })
    }
    void lancer()
  }

  const envoyer = (sur = false) => {
    if (empty || depart || filtering) return
    if (to && !recipient) {
      toast('Ce proche ne fait plus partie de la maison. Choisis un autre destinataire.', 'err')
      setPhase('destinataire')
      return
    }
    if (!to && !sur) return setDemande(true)
    const data = dessinActuel.current(), photo = pic?.blob ?? null
    const garde: Brouillon = { strokes, stickers, pic, bg, py, to, fr, col, h: H }
    setDemande(false)
    setRate(false)
    // (parti de la feuille : rouverte tout de suite, elle est vierge)
    attentionDrafts.delete(draftKey)
    partir(
      { part: recipient ? `Envoi à ${recipient.display_name}` : 'Envoi à toute la famille', parti: live ? `Votre dessin est envoyé à ${recipient?.display_name ?? 'ton proche'}` : recipient ? `Envoyé à ${recipient.display_name}` : 'Envoyé à toute la famille', dessin: { data, photo: pic?.url } },
      async (api) => {
        await api.sendDrawing(family.id, me.id, to, data, photo)
        // pour tous : elle va aussi dans les photos du jour (la carte du défi) et sur le widget, où chacun peut l'aimer ; le fil,
        // seulement si on l'a demandé (src/lib/photosDuJour.ts)
        if (to || !(dansFil || state.defiHorsFil)) return
        try {
          const { estNue, vignetteDe } = await import('../lib/vignette')
          const blob = photo && estNue(data) ? photo : await vignetteDe(data, photo)
          if (blob) await api.postMoment(family.id, me.id, { blob, challenge: POUR_TOUS[photo ? 'photo' : fr && !strokes.length ? 'carte' : 'dessin'], horsFil: !dansFil, widget: true })
        } catch (e) {
          // (l'attention est partie, elle : seule la publication a raté)
          toast(errorText(e), 'err')
        }
      },
      () => send({ t: 'fin', who: me.id }),
      // pas parti : le dessin reste là, et le bouton propose de réessayer
      () => { setRate(true); if (!live) attentionDrafts.set(draftKey, garde) },
    )
  }

  const titre = recipient ? `Pour ${recipient.display_name}` : 'Pour toute la famille'
  if (depart) return <AttentionEnvoi titre={live ? 'Dessiner à deux' : titre} d={depart} pour={recipient ? [recipient] : others} onFini={onClose} />

  if (phase === 'destinataire')
    return (
      <Sheet title="À qui penses-tu ?" onClose={onClose} rapide>
        <p className="mb-5 text-corps text-brume">Choisis à qui laisser une petite attention.</p>
        <div className="space-y-2">
          {others.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                if (onChoixWidget) return onChoixWidget(m.id)
                setTo(m.id)
                // (« Changer », la feuille déjà commencée : on y revient)
                setPhase(!empty ? 'edition' : petitMot ? 'mot' : 'format')
              }}
              className="presse flex min-h-[72px] w-full items-center gap-4 rounded-groupe bg-white p-3 text-left"
            >
              <Avatar m={m} size={46} />
              <span className="text-corps font-semibold">{m.display_name}</span>
            </button>
          ))}
          <button
            onClick={() => {
              if (onChoixWidget) return onChoixWidget(null)
              setTo(null)
              setPhase(!empty ? 'edition' : petitMot ? 'mot' : 'format')
            }}
            className="presse flex min-h-[72px] w-full items-center gap-4 rounded-groupe bg-teinte-doux p-3 text-left"
          >
            <UsersRound size={34} className="text-teinte-fonce" />
            <span>
              <span className="block text-corps font-semibold">Toute la maison</span>
              <span className="text-note text-brume">Visible par les membres de cette maison</span>
            </span>
          </button>
          {onInvite && (
            <button type="button" onClick={onInvite} className="presse flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sous font-bold text-teinte-fonce">
              Inviter un proche
            </button>
          )}
        </div>
      </Sheet>
    )

  // le destinataire est choisi : « Changer », en petit à côté de son nom, laisse respirer le titre (Elisa, 18 déc.)
  const changer = (
    <button type="button" onClick={() => (tap(), setPhase('destinataire'))} aria-label="Changer de destinataire" className="presse -my-2 flex min-h-11 shrink-0 items-center">
      <span className="flex items-center gap-1 rounded-full border border-teinte/35 bg-white px-3 py-1.5 text-note font-extrabold text-teinte-fonce shadow-[0_2px_8px_-4px_rgba(87,55,182,0.45)]"><ArrowLeftRight size={13} strokeWidth={2.6} aria-hidden="true" />Changer</span>
    </button>
  )
  const prenomCarte = recipient ? prenom(recipient.display_name) : undefined

  // une nouvelle feuille, quand on choisit ce qu'on veut faire
  const vierge = () => {
    setStrokes([])
    setStickers([])
    setFr(undefined)
    setCol(undefined)
    retirerPhoto()
    setH(DRAW_H)
    setBg(PAPERS[0].bg)
    setSel(null)
    setPanel(null)
    hist.current = []
    setHistN(0)
  }

  // un signe d'un toucher, pour ce proche ou pour toute la famille (ce que faisait « Faire signe »)
  const envoyerGeste = (k: ThoughtKind, message?: string) => {
    if (depart) return
    const ids = to ? [to] : others.map((m) => m.id)
    // celle qu'on lui montre, là et dans son widget : la suivante, à tour de rôle
    const scenes = Object.fromEntries(ids.map((id) => [id, prochaineScene(state.thoughts, me.id, id, k, message)]))
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    partir(
      { part: recipient ? `Envoi à ${recipient.display_name}` : 'Envoi à toute la famille', parti: recipient ? `Envoyé à ${recipient.display_name}` : 'Envoyé à toute la famille', geste: { k, scene: recipient ? { k, de: me, a: recipient, mot: message, n: scenes[recipient.id] } : null } },
      (api) => api.sendThoughts(family.id, me.id, ids, k, message, scenes),
    )
  }

  if (phase === 'format') {
    const lui = recipient ? 'lui' : 'leur'
    // revenu de la feuille avec un dessin commencé : « Un dessin » le rend, il ne se perd pas
    const entame = !empty && (histN > 0 || strokes.length > 0 || stickers.length > 0)
    // les images de Nidoo, plus des icônes ; le petit mot a pris la place du coloriage, qui attend sur la feuille du dessin
    const tuiles: { k: string; label: string; hint: string; art: string; go: () => void }[] = [
      { k: 'mot', label: 'Un petit mot', hint: `Ton message apparaîtra aussi sur ${recipient ? 'son' : 'leur'} widget.`, art: 'geste-mot', go: () => setPhase('mot') },
      { k: 'dessin', label: 'Un dessin', hint: entame ? 'Reprends là où tu en étais.' : 'Laisse parler ton imagination.', art: 'geste-dessin', go: () => (entame || (vierge(), setTool('feutre')), setPhase('edition')) },
      { k: 'photo', label: 'Une photo', hint: pic ? 'Reprends ta photo.' : 'Ajoute ta touche personnelle.', art: 'picto-photo', go: () => pic ? setPhase('edition') : (vierge(), void photoMenu()) },
      { k: 'carte', label: 'Une carte', hint: 'Pour toutes les occasions.', art: 'picto-cadeau', go: () => setPhase('cartes') },
      // « Dessiner à deux » n'est plus proposé ici (Elisa, 4 déc. : « enlève le dessin à deux »)
    ]
    return (
      <Sheet title={titre} onClose={onClose} aCote={changer} rapide>
        <EnteteAttention proche={recipient ?? null} />
        {/* d'un toucher : c'est envoyé (Elisa, 29 nov. : « Touche un proche pour lui faire signe » fusionné ici) */}
        <p className="mb-2 text-sous font-bold">Envoie-{lui} une pensée en un geste</p>
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Envoyer un signe">
          {THOUGHTS.map((t) => (
            <button
              key={t.key}
              onClick={() => (tap(), envoyerGeste(t.key))}
              aria-label={`${t.label} : l’envoyer ${recipient ? `à ${recipient.display_name}` : 'à toute la famille'}`}
              className="presse geste-touche flex flex-col items-center gap-1 rounded-[18px] bg-carte px-0.5 pb-2 pt-2.5 shadow-carte disabled:opacity-60"
            >
              <Art name={`geste-${t.key}`} size={42} />
              <span className="text-center text-mini font-semibold leading-tight">{t.label}</span>
            </button>
          ))}
        </div>
        <p className="mb-2 mt-5 text-sous font-bold">Ou prépare-{lui} une surprise</p>
        <div className="grid grid-cols-2 gap-2.5">
          {tuiles.map((t) => (
            <button key={t.k} type="button" onClick={() => (tap(), t.go())} className="presse geste-touche flex min-w-0 flex-col items-start rounded-groupe bg-carte p-3.5 text-left shadow-carte">
              <span className="flex h-[54px] items-center"><Art name={t.art} size={t.k === 'dessin' ? 64 : 54} /></span>
              <span className="mt-2 block text-appel font-semibold">{t.label}</span>
              <span className="mt-0.5 block text-pretty text-note leading-snug text-brume">{t.hint}</span>
            </button>
          ))}
        </div>
        <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) void pick(file); e.target.value = '' }} />
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) void pick(file); e.target.value = '' }} />
      </Sheet>
    )
  }

  if (phase === 'mot') {
    const envoyerLeMot = () => { if (petitMot.trim()) envoyerGeste('mot', petitMot.trim()) }
    return (
      <Sheet
        title={titre}
        onClose={onClose}
        retour={() => (tap(), setPhase('format'))}
        aCote={recipient ? changer : undefined}
        footer={<Btn onClick={envoyerLeMot} manque={petitMot.trim() ? null : 'ton petit mot'}>{recipient ? `Envoyer à ${recipient.display_name}` : 'Envoyer à toute la famille'}</Btn>}
      >
        <PetitMot de={me} a={recipient ?? others[0] ?? me} gestes={state.thoughts} valeur={petitMot} onChange={setPetitMot} onEnvoyer={envoyerLeMot} />
      </Sheet>
    )
  }

  if (phase === 'cartes')
    return (
      <Sheet title="Une carte" onClose={onClose} retour={() => (tap(), setPhase('format'))} tall>
        <p className="mb-4 text-corps text-brume">{prenomCarte ? `Le prénom ${elideDe(prenomCarte)} s’écrit tout seul quand il le faut. ` : ''}Tu pourras tout bouger, ajouter une photo ou dessiner dessus.</p>
        <div className="cascade grid grid-cols-2 gap-3">
          {CARTES.map((c) => {
            const d = c.data(prenomCarte)
            return (
              <button
                key={c.key}
                data-pris={choisi === c.key}
                onClick={() => ouvrirApres(c.key, () => {
                  setBg(d.bg)
                  setFr(d.fr)
                  setStickers(d.k ?? [])
                  setStrokes([])
                  setCol(undefined)
                  retirerPhoto()
                  setH(DRAW_H)
                  setTool('feutre')
                  setPhase('edition')
                })}
                className="presse modele text-left"
              >
                <span className="modele-image block overflow-hidden rounded-[16px] shadow-carte ring-1 ring-black/5" style={{ aspectRatio: RATIO, background: d.bg }}>
                  <DrawingCanvas data={d} label={`Carte ${c.label}`} />
                </span>
                <span className={`mt-1 block px-1 text-note font-semibold transition-colors duration-200 ${choisi === c.key ? 'text-teinte-fonce' : ''}`}>{c.label}</span>
              </button>
            )
          })}
        </div>
      </Sheet>
    )

  if (phase === 'coloriages')
    return (
      <Sheet title="Un coloriage" onClose={onClose} retour={() => (tap(), setPhase('edition'))} tall>
        <p className="mb-4 text-corps text-brume">Touche une zone avec le pot de peinture pour la remplir, ou colorie au feutre.</p>
        <div className="cascade grid grid-cols-2 gap-3">
          {COLORIAGES.map((c) => (
            <button
              key={c.key}
              data-pris={choisi === c.key}
              onClick={() => ouvrirApres(c.key, () => {
                setCol(c.key)
                setBg('#FFFFFF')
                setFr(undefined)
                setStrokes([])
                setStickers([])
                retirerPhoto()
                setH(DRAW_H)
                setTool('remplir')
                setColor('#FFB3D1')
                setPhase('edition')
              })}
              className="presse modele text-left last:odd:col-span-2"
            >
              <span className="modele-image block overflow-hidden rounded-[16px] bg-white shadow-carte ring-1 ring-black/5" style={{ aspectRatio: RATIO }}>
                <img src={coloriageUrl(c.key)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </span>
              <span className={`mt-1 block px-1 text-note font-semibold transition-colors duration-200 ${choisi === c.key ? 'text-teinte-fonce' : ''}`}>{c.label}</span>
            </button>
          ))}
        </div>
      </Sheet>
    )

  // annuler, tout effacer : à côté du nom de l'outil ; avec une photo, posés sur elle
  const annulerOuEffacer = (
    <>
      <button
        onClick={() => {
          tap()
          setTourAnnuler((n) => n + 1)
          setRappelAnnuler(0)
          undo()
        }}
        disabled={live ? !miens.current.length : !hist.current.length}
        className={`presse flex h-9 w-9 items-center justify-center rounded-full bg-carte text-encre shadow-carte transition-opacity disabled:opacity-35 ${rappelAnnuler ? 'annuler-appelle' : ''}`}
        aria-label={live ? 'Retirer mon dernier trait' : 'Annuler'}
      >
        <Undo2 key={tourAnnuler} size={17} strokeWidth={2.4} className={tourAnnuler ? 'annuler-tourne' : ''} />
      </button>
      <button
        onClick={async () => {
          // seul, plus de fenêtre « Tout effacer ? » : « Annuler » rend tout d'un toucher (et le montre) ; à deux, on
          // demande encore, la feuille se vide aussi chez l'autre
          if (live && (strokes.length > 3 || stickers.length > 1) && !(await confirmer({ title: 'Tout effacer ?', message: 'La feuille sera vide chez vous deux.', confirm: 'Tout effacer', destructive: true }))) return
          setTourEffacer((n) => n + 1)
          snap()
          setStrokes([])
          setStickers([])
          setSel(null)
          miens.current = []
          if (!live) setRappelAnnuler(Date.now())
          if (live) send({ t: 'state', who: me.id, s: [], k: [], bg, ...(fr ? { fr } : {}), ...(col ? { col } : {}) })
        }}
        disabled={!strokes.length && !stickers.length}
        className="presse flex h-9 w-9 items-center justify-center rounded-full bg-carte text-rouge shadow-carte transition-opacity disabled:opacity-35"
        aria-label="Tout effacer"
      >
        <Trash2 key={tourEffacer} size={16} strokeWidth={2.4} className={tourEffacer ? 'corbeille-secoue' : ''} />
      </button>
    </>
  )

  const sansPapier = !!pic || !!col
  const outils = col ? [POT, ...TOOLS] : TOOLS
  const outilNom = tool === 'cadrer' ? 'Glisse la photo pour la cadrer' : outils.find((t) => t.key === tool)?.label

  return (
    <>
    <Sheet
      title={live ? 'Dessiner à deux' : titre}
      aCote={live ? undefined : changer}
      onClose={onClose}
      retour={live ? undefined : () => (tap(), setPanel(null), setSel(null), setPhase(col ? 'coloriages' : 'format'))}
      tall
      footer={
        <>
          <Btn onClick={() => envoyer()} disabled={empty || filtering}>
            {rate ? 'Réessayer' : live ? `Envoyer notre dessin à ${recipient?.display_name ?? 'ton proche'}` : recipient ? `Envoyer à ${recipient.display_name}` : 'Envoyer à toute la famille'}
          </Btn>
          {/* (à qui, c'est déjà le titre et le bouton) */}
          {(live || rate) && <p className={`pt-2 text-center text-note ${rate ? 'font-semibold text-encre' : 'text-brume'}`}>{rate ? 'Pas encore envoyé. Ton dessin est gardé.' : 'Vous dessinez sur la même feuille, en direct.'}</p>}
        </>
      }
    >
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void pick(e.target.files?.[0]).then(() => (e.target.value = ''))} />
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0]).then(() => (e.target.value = ''))} />

      {live && (
        <div className={`flex items-center gap-3 rounded-[18px] px-3 py-2.5 ${partnerHere ? 'bg-[#E6F7F4]' : 'bg-remplissage'}`}>
          {partner && <Avatar m={partner} size={36} />}
          <p className="min-w-0 flex-1 text-sous font-semibold">
            {partnerHere ? `${partner?.display_name ?? 'Ton proche'} dessine avec toi` : `On attend ${partner?.display_name ?? 'ton proche'}…`}
            <span className="block text-note font-normal text-brume">{partnerHere ? 'Tout ce que vous tracez apparaît chez l’autre.' : 'L’invitation est partie, la feuille est déjà ouverte.'}</span>
          </p>
          {partnerHere ? <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-[#12A594]" /> : <LoaderCircle size={18} className="shrink-0 animate-spin text-brume" />}
        </div>
      )}

      {/* photo, filtres, stickers, cadres : des touches égales ; celle dont le panneau est ouvert se colore */}
      <div className="planche-touches mt-1">
        {!live && !col && (
          <button type="button" onClick={() => { tap(); setPanel(null); void photoMenu() }} className="presse">
            <Images size={19} strokeWidth={2.2} aria-hidden="true" /> Photo
          </button>
        )}
        {(
          [
            ...(pic ? [['filtres', 'Filtres', Wand2] as const] : []),
            ['stickers', 'Stickers', StickerIcon] as const,
            ['cadres', 'Cadres', Frame] as const,
          ]
        ).map(([k, label, Icon]) => (
          <button key={k} type="button" className="presse" aria-pressed={panel === k}
            onClick={() => {
              select()
              setPanel(panel === k ? null : k)
              setSel(null)
              if (tool === 'cadrer') setTool('feutre')
            }}>
            <Icon size={19} strokeWidth={2.2} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {/* la feuille ; avec une photo, à la forme de son tirage dans le widget « Photos et dessins » */}
      <div ref={feuille} data-photo={pic ? '' : undefined} className="planche-feuille relative -mx-1.5 mt-3 overflow-hidden rounded-[26px] shadow-carte ring-1 ring-black/5" style={{ aspectRatio: forme({ h: H }), background: pic ? '#1D1A2B' : bg }}>
        <canvas ref={base} className="absolute inset-0 h-full w-full" />
        {live && <canvas ref={remote} className="pointer-events-none absolute inset-0 h-full w-full" />}
        <canvas
          ref={liveCanvas}
          className="absolute inset-0 h-full w-full touch-none"
          aria-label="Feuille de dessin"
          onPointerDown={(e) => {
            if (sel !== null) setSel(null)
            if (panel) setPanel(null)
            if (tool === 'cadrer') {
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { id: e.pointerId, y: e.clientY, py }
              return
            }
            if (current.current) return
            if (total >= MAX_POINTS) {
              direPleine('Ta feuille est pleine : envoie-la !')
              return
            }
            const [x, y] = pos(e.currentTarget, e)
            const t = tool as DrawTool
            if (t === 'remplir') {
              // pot de peinture : la zone se remplit tout de suite
              const s: Stroke = { o: 'remplir', c: color, w: 1, p: [x, y] }
              const id = uid()
              ids.current.set(s, id)
              snap()
              setStrokes((x) => [...x, s])
              if (live) {
                miens.current.push(id)
                send({ t: 'pt', who: me.id, id, s: { o: 'remplir', c: color, w: 1 }, p: [x, y] })
                send({ t: 'end', who: me.id, id })
              }
              select()
              return
            }
            e.currentTarget.setPointerCapture(e.pointerId)
            const s: Stroke = { o: t, c: color, w: WIDTHS[t][size], p: [x, y] }
            current.current = { id: e.pointerId, s }
            setTrace(true)
            full.current = false
            if (live) {
              const id = uid()
              ids.current.set(s, id)
              send({ t: 'pt', who: me.id, id, s: { o: s.o, c: s.c, w: s.w }, p: [x, y] })
              envoi.current = { id, from: 2, timer: window.setInterval(flush, 60) }
            }
            drawLive()
          }}
          onPointerMove={(e) => {
            const dg = drag.current
            if (dg && dg.id === e.pointerId && img) {
              // glisser vers le bas montre le haut de la photo
              const over = photoBox(img, 0.5, H).overflow
              if (over > 0) setPy(Math.max(0, Math.min(1, dg.py - (e.clientY - dg.y) / e.currentTarget.getBoundingClientRect().height / over)))
              return
            }
            const cur = current.current
            if (!cur || cur.id !== e.pointerId) return
            const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent]
            for (const ev of evs.length ? evs : [e.nativeEvent]) {
              const [x, y] = pos(e.currentTarget, ev)
              const p = cur.s.p
              if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 2.5) continue
              if (total + p.length / 2 >= MAX_POINTS) {
                if (!full.current) direPleine('Ta feuille est pleine : envoie-la !')
                full.current = true
                break
              }
              p.push(x, y)
            }
            if (!raf.current) raf.current = requestAnimationFrame(drawLive)
          }}
          onPointerUp={(e) => {
            if (drag.current?.id === e.pointerId) {
              drag.current = null
              return
            }
            const cur = current.current
            if (!cur || cur.id !== e.pointerId) return
            if (envoi.current) {
              flush()
              window.clearInterval(envoi.current.timer)
              send({ t: 'end', who: me.id, id: envoi.current.id })
              miens.current.push(envoi.current.id)
              envoi.current = null
            }
            current.current = null
            setTrace(false)
            snap()
            setStrokes((s) => [...s, cur.s])
            requestAnimationFrame(drawLive)
          }}
          onPointerCancel={() => {
            drag.current = null
            if (envoi.current) {
              window.clearInterval(envoi.current.timer)
              send({ t: 'end', who: me.id, id: envoi.current.id })
              envoi.current = null
            }
            current.current = null
            setTrace(false)
            requestAnimationFrame(drawLive)
          }}
        />
        <StickerStage
          W={DRAW_W}
          H={H}
          k={stickers}
          setK={setStickers}
          sel={sel}
          setSel={setSel}
          begin={snap}
          end={(changed) => {
            if (!changed) {
              hist.current.pop()
              setHistN(hist.current.length)
            } else if (live) envoyerStickers()
          }}
        />
        {/* l'aide s'efface en fondu dès le premier trait (ou sticker, ou photo), et revient si la feuille redevient vide */}
        {!col && (
          <p aria-hidden={!empty || trace} className={`pointer-events-none absolute inset-0 flex items-center justify-center px-6 ${live || pic ? '' : 'pb-[52px]'} text-center text-sous font-medium transition-opacity duration-150 ${empty && !trace ? 'opacity-100' : 'opacity-0'} ${bg === '#1E1B33' ? 'text-white/75' : 'text-brume'}`}>
            {live ? 'Dessinez ici, chacun avec son doigt' : 'Dessine ici avec ton doigt, ajoute une photo ou des stickers'}
          </p>
        )}
        {/* le coloriage attend ici, tant que la feuille est vide (Elisa, 27 déc. : « un petit mot au lieu du coloriage ») */}
        {!live && !col && !pic && (
          <button type="button" onClick={() => (tap(), setPhase('coloriages'))} {...(empty && !trace ? {} : { 'aria-hidden': true, tabIndex: -1 })} className={`presse absolute bottom-3 left-1/2 z-2 flex min-h-11 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-carte px-4 text-sous font-semibold text-teinte-fonce shadow-carte ring-1 ring-black/5 transition-opacity duration-150 ${empty && !trace ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
            <Palette size={17} strokeWidth={2.3} aria-hidden="true" /> Choisir un coloriage
          </button>
        )}
        {pleine && (
          <p role="status" className="verre anim-pop pointer-events-none absolute left-1/2 top-2.5 z-3 w-max max-w-[90%] -translate-x-1/2 rounded-full px-3.5 py-1.5 text-center text-legende font-semibold text-encre">
            {pleine.texte}
          </p>
        )}
        {/* avec une photo, la page est plus haute : annuler et effacer se posent sur elle, et seulement quand il y a de quoi */}
        {pic && (
          <div className={`absolute bottom-2.5 left-2.5 z-3 flex gap-2 transition-opacity duration-200 ${(live ? miens.current.length : hist.current.length) && !trace ? '' : 'pointer-events-none opacity-0'}`} aria-hidden={!(live ? miens.current.length : hist.current.length) || undefined}>
            {annulerOuEffacer}
          </div>
        )}
        {pic && (
          <button type="button" aria-pressed={tool === 'cadrer'} aria-label="Cadrer la photo"
            onClick={() => {
              select()
              setTool(tool === 'cadrer' ? 'feutre' : 'cadrer')
              setSel(null)
              setPanel(null)
            }}
            className={`presse cible absolute bottom-2.5 right-2.5 z-3 flex h-9 w-9 items-center justify-center rounded-full shadow-carte transition-colors ${tool === 'cadrer' ? 'bg-teinte text-white' : 'bg-white/90 text-encre'}`}>
            <Move size={16} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}
        {tool === 'cadrer' && (
          <p className="verre pointer-events-none absolute left-1/2 top-2.5 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-legende font-semibold text-encre">
            <Move size={13} strokeWidth={2.4} /> Glisse pour cadrer la photo
          </p>
        )}
      </div>

      {panel === 'stickers' ? (
        <StickerTray onPick={addSticker} onClose={() => setPanel(null)} hauteurGrille="max(200px, calc(100dvh - 543px - var(--sat) - var(--sab)))" />
      ) : panel === 'cadres' ? (
        <div className="anim-fondu mt-3 rounded-groupe bg-carte p-2.5 shadow-carte">
          <div className="flex items-center justify-between px-1">
            <p className="text-sous font-bold text-encre">Cadres</p>
            <button onClick={() => (tap(), setPanel(null))} aria-label="Fermer les cadres" className="presse flex h-8 w-8 items-center justify-center rounded-full bg-doux text-encre/70">
              <X size={15} strokeWidth={2.8} />
            </button>
          </div>
          <div className="no-bar mt-1.5 grid grid-cols-3 gap-2 overflow-y-auto p-[3px]" style={{ maxHeight: 'max(230px, calc(100dvh - 492px - var(--sat) - var(--sab)))' }}>
            {CADRES.map((c) => {
              const on = (fr ?? 'aucun') === c.key
              return (
                <button key={c.key} onClick={() => choisirCadre(c.key)} aria-pressed={on} className="presse flex flex-col items-center gap-1">
                  <span className={`block w-full overflow-hidden rounded-[10px] bg-remplissage ${on ? 'ring-[2.5px] ring-teinte' : 'ring-1 ring-black/5'}`} style={{ aspectRatio: forme({ h: H }) }}>
                    {vCadres ? <img src={vCadres[c.key]} alt="" className="h-full w-full object-cover" /> : null}
                  </span>
                  <span className={`text-legende ${on ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{c.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ) : panel === 'filtres' && pic ? (
        <div className="anim-fondu mt-3 rounded-groupe bg-carte p-2.5 shadow-carte" role="group" aria-label="Filtre">
          <div className="flex items-center justify-between px-1">
            <p className="text-sous font-bold text-encre">Filtres</p>
            <button onClick={() => (tap(), setPanel(null))} aria-label="Fermer les filtres" className="presse flex h-8 w-8 items-center justify-center rounded-full bg-doux text-encre/70">
              <X size={15} strokeWidth={2.8} />
            </button>
          </div>
          <GrilleFiltres f={pic.f} setF={(f) => void filtrer(f)} vignettes={vignettes} busy={filtering} />
        </div>
      ) : (
        <>
          {/* outils */}
          <div className="mt-4 flex items-center gap-2">
            <div className="no-bar flex min-w-0 overflow-x-auto rounded-full bg-remplissage p-[3px]">
              {outils.map((t) => {
                const on = tool === t.key
                return (
                  <button
                    key={t.key}
                    onClick={() => {
                      select()
                      setTool(t.key)
                      setSel(null)
                    }}
                    aria-pressed={on}
                    aria-label={t.label}
                    title={t.label}
                    className={`appui-grossit flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-[background-color,color,box-shadow] max-[350px]:w-[30px] duration-200 ${on ? 'bg-white text-teinte-fonce shadow-[0_2px_6px_rgba(0,0,0,0.1)]' : 'text-brume'}`}
                  >
                    <span key={String(on)} className={`flex ${on ? 'icone-saute' : ''}`}><t.icon size={17} strokeWidth={2.3} /></span>
                  </button>
                )
              })}
            </div>
            <div className={`flex flex-1 items-center justify-end ${tool === 'remplir' ? 'invisible' : ''}`}>
              {([0, 1, 2] as const).map((i) => (
                <button
                  key={i}
                  onClick={() => {
                    select()
                    setSize(i)
                  }}
                  aria-label={['Fin', 'Moyen', 'Épais'][i]}
                  aria-pressed={size === i}
                  className={`appui-grossit flex h-9 ${col ? 'w-7' : 'w-8 max-[350px]:w-7'} items-center justify-center rounded-full transition-[background-color,box-shadow] duration-200 ${size === i ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_rgba(104,64,204,0.35)]' : ''}`}
                >
                  <span
                    key={size === i ? 'on' : 'off'}
                    className={`rounded-full ${size === i ? 'icone-saute' : ''}`}
                    style={{ width: [6, 11, 17][i], height: [6, 11, 17][i], background: tool === 'gomme' ? '#B9B4C8' : tool === 'arcenciel' ? ARC : color, boxShadow: color === '#FFFFFF' && tool !== 'gomme' && tool !== 'arcenciel' ? 'inset 0 0 0 1px #CFCADB' : undefined }}
                  />
                </button>
              ))}
            </div>
          </div>
          {!pic && <div className="mt-1.5 flex items-center gap-2">
            <p className="min-w-0 flex-1 px-1 text-note font-medium text-brume">
              {tool === 'arcenciel' ? 'Les couleurs changent toutes seules' : tool === 'remplir' ? 'Touche une zone pour la remplir' : outilNom}
            </p>
            {annulerOuEffacer}
          </div>}

          {/* toutes les couleurs d'un coup d'œil ; et dessous, sur les mêmes colonnes, le papier */}
          <div className={`palette ${pic ? 'mt-3.5' : 'mt-2.5'}`}>
            <div className="palette-rang" role="group" aria-label="Couleur">
              {COULEURS.map(({ nom, c }) => {
                const on = color === c && tool !== 'gomme' && tool !== 'arcenciel'
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      select()
                      setColor(c)
                      if (tool === 'gomme' || tool === 'cadrer' || tool === 'arcenciel') setTool(col ? 'remplir' : 'feutre')
                    }}
                    aria-label={nom}
                    aria-pressed={on}
                    className="appui-grossit"
                    style={{ '--c': c } as CSSProperties}
                  ><i data-clair={CLAIRES.has(c) || undefined} /></button>
                )
              })}
            </div>
            {!sansPapier && (
              <>
                <p className="palette-titre">Fond</p>
                <div className="palette-rang" role="group" aria-label="Fond">
                  {PAPERS.map((p) => (
                    <button key={p.key} type="button" onClick={() => choisirFond(p.bg)} aria-label={`Fond ${p.label}`} aria-pressed={bg === p.bg} className="appui-grossit" style={{ '--c': p.bg, ...(p.key === 'nuit' ? {} : { '--anneau': 'var(--color-teinte)' }) } as CSSProperties}>
                      <i data-clair={p.key !== 'nuit' || undefined} />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </Sheet>
    {demande && (
      <Sheet
        title="Pour toute la famille"
        onClose={() => setDemande(false)}
        footer={<Btn onClick={() => envoyer(true)}>Envoyer</Btn>}
      >
        <div className="mx-auto w-[min(78%,270px)] rotate-[-1.5deg] rounded-[18px] bg-[#FFFDF8] p-2 shadow-[0_14px_30px_-14px_rgba(49,32,83,0.4),0_1px_3px_rgba(49,32,83,0.12)]">
          <DrawingCanvas data={{ v: 1, bg, s: strokes, k: stickers, py, h: H, fr, col }} photo={pic?.url} className="overflow-hidden rounded-[11px]" label="Ce que tu envoies" />
        </div>
        <div className="mt-5 flex items-center gap-3 rounded-[18px] bg-carte py-3 pl-4 pr-3 shadow-carte">
          <span className="min-w-0 flex-1">
            <span className="block text-sous font-semibold">Publier aussi dans le fil</span>
            <span className="block text-note text-brume">{dansFil ? 'La famille pourra y revenir' : 'Sinon, 24 h dans les photos du jour'}</span>
          </span>
          <Switch on={dansFil} label="Publier aussi dans le fil" onChange={setDansFil} />
        </div>
      </Sheet>
    )}
    </>
  )
}

// ═════════════════════════ L'invitation à dessiner à deux ═════════════════════════

/** Partout dans l'appli : un proche nous invite à dessiner à deux, on le rejoint d'un geste. */
export function LiveInvites({ pause = false }: { /** l'arrivée dans la maison, les questions de départ : l'invitation attend qu'elles soient finies */ pause?: boolean }) {
  const { state, api } = useHome()
  const [inv, setInv] = useState<LiveInvite | null>(null)
  const [open, setOpen] = useState<Live | null>(null)
  const fid = state.family.id
  const me = state.me.id
  // les invitations déjà vues (« de:jeu » → quand) : celle reçue en direct ne revient pas à la prochaine ouverture
  const vues = useRef(new Map<string, number>())
  const noter = (de: string, jeu: string) => vues.current.set(`${de}:${jeu}`, Date.now())
  useEffect(() => api.onLiveInvite(fid, me, (i) => {
    if (i.salle) noter(i.from, i.salle.id)
    setInv(i)
  }), [api, fid, me])
  // invité pendant que l'appli était fermée (21 déc. : l'invitation d'une partie, envoyée 50 secondes avant d'ouvrir
  // Nidoo, n'arrivait jamais) : à l'ouverture et à chaque retour, on demande la dernière encore valable
  useEffect(() => {
    if (pause || !api.invitationJeu) return
    let fini = false
    const CLE = 'nidoo.invitation-vue'
    const demander = () => {
      if (document.visibilityState !== 'visible') return
      void api.invitationJeu!(fid).then((i) => {
        if (fini || !i) return
        let derniere: string | null = null
        try { derniere = localStorage.getItem(CLE) } catch { /* rien */ }
        if (derniere === i.id) return
        try { localStorage.setItem(CLE, i.id) } catch { /* rien */ }
        // déjà reçue en direct il y a un instant, ou touchée depuis sa notification
        const vue = Math.max(vues.current.get(`${i.de}:${i.jeu}`) ?? 0, vues.current.get(`*:${i.jeu}`) ?? 0)
        if (vue && Date.parse(i.cree) < vue + 5000) return
        setInv({ session: i.id, from: i.de, to: me, at: Date.now(), jeu: 'salle', salle: { id: i.jeu, nom: i.nom } })
      }).catch(() => undefined)
    }
    const t = window.setTimeout(demander, 900)
    document.addEventListener('visibilitychange', demander)
    return () => {
      fini = true
      window.clearTimeout(t)
      document.removeEventListener('visibilitychange', demander)
    }
  }, [api, fid, me, pause])
  useEffect(() => {
    if (inv) success()
  }, [inv])
  const [porte, setPorte] = useState<{ session: string; avec: Member } | null>(null)
  // le jeu où on était, si l'appli est repartie de zéro pendant qu'on était ailleurs (lib/repriseJeu.ts) : il est là dès le départ
  const [reprise, setReprise] = useState<string | null>(() => {
    const jeu = pause ? null : jeuAuDemarrage(fid, me)
    const la = !jeu || !jeu.includes('-') || state.games.some((g) => g.id === jeu) || state.parties.some((p) => p.id === jeu)
    return la ? jeu : null
  })
  useEffect(() => {
    // l'appli s'est ouverte pour autre chose (une notification, un widget) : elle passe devant
    const autre = () => setReprise(null)
    window.addEventListener(AUTRE_CHOSE, autre)
    return () => window.removeEventListener(AUTRE_CHOSE, autre)
  }, [])
  const [salle, setSalle] = useState<string | null>(null)
  // une notification d'invitation touchée (App.tsx) : la même salle
  useEffect(() => {
    const ouvrir = (e: Event) => {
      const jeu = (e as CustomEvent<string>).detail
      try { sessionStorage.removeItem('nidoo.jeu-invite') } catch { /* rien */ }
      if (typeof jeu === 'string' && jeu) { noter('*', jeu); setInv(null); setSalle(jeu) }
    }
    try {
      const enAttente = sessionStorage.getItem('nidoo.jeu-invite')
      if (enAttente) { sessionStorage.removeItem('nidoo.jeu-invite'); vues.current.set(`*:${enAttente}`, Date.now()); setSalle(enAttente) }
    } catch { /* rien */ }
    window.addEventListener('nidoo-ouvrir-jeu', ouvrir)
    return () => window.removeEventListener('nidoo-ouvrir-jeu', ouvrir)
  }, [])
  if (salle) return <JeuxPage key={salle} start={salle === 'catalogue' ? undefined : salle} onClose={() => setSalle(null)} />
  if (reprise) return <JeuxPage key={`reprise-${reprise}`} start={reprise} reprise onClose={() => setReprise(null)} />
  if (porte) return <PorteJeu mode={{ k: 'direct', avec: porte.avec, session: porte.session, hote: false }} niveau={0} onClose={() => setPorte(null)} autresJeux={() => { setPorte(null); setSalle('catalogue') }} />
  if (open) return <DrawSheet live={open} to={open.partner} onClose={() => setOpen(null)} />
  if (!inv) return null
  const from = state.members.find((m) => m.id === inv.from)
  if (!from) return null
  // un proche nous attend dans la salle d'une partie (Puissance 4, la tour…) : on la rejoint d'un toucher
  if (inv.jeu === 'salle' && inv.salle) {
    const id = inv.salle.id
    return (
      <div data-sortie="carte" className="absolute inset-0 z-50 flex items-center justify-center px-5" role="dialog" aria-modal="true" aria-label="Invitation à rejoindre une partie">
        <div className="anim-fondu absolute inset-0 bg-black/40 backdrop-blur-md" />
        <div className="anim-pop relative w-full max-w-[360px] rounded-feuille bg-fond px-5 pb-5 pt-6 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]">
          <span className="anim-bat mx-auto flex w-fit">
            <Avatar m={from} size={84} />
          </span>
          <p className="mt-4 font-rond text-titre2">{from.display_name} t’attend pour jouer</p>
          <p className="mt-1 text-sous text-brume">{from.display_name} t’invite à jouer à « {inv.salle.nom} » en direct.</p>
          <Btn className="mt-5" onClick={() => { setSalle(id); setInv(null) }}>
            <UsersRound size={18} strokeWidth={2.4} /> Rejoindre la partie
          </Btn>
          <Btn kind="gris" className="mt-2" onClick={() => setInv(null)}>
            Pas maintenant
          </Btn>
        </div>
      </div>
    )
  }
  // une invitation à jouer en direct (« À deux, on porte ! »), pas à dessiner
  if (inv.jeu === 'porte')
    return (
      <div data-sortie="carte" className="absolute inset-0 z-50 flex items-center justify-center px-5" role="dialog" aria-modal="true" aria-label="Invitation à jouer à deux">
        <div className="anim-fondu absolute inset-0 bg-black/40 backdrop-blur-md" />
        <div className="anim-pop relative w-full max-w-[360px] rounded-feuille bg-fond px-5 pb-5 pt-6 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]">
          <span className="anim-bat mx-auto flex w-fit">
            <Avatar m={from} size={84} />
          </span>
          <p className="mt-4 font-rond text-titre2">{from.display_name} a besoin de toi pour porter !</p>
          <p className="mt-1 text-sous text-brume">« À deux, on porte ! » : vous transportez ensemble quelque chose de fragile, chacun sur son téléphone, en direct.</p>
          <Btn
            className="mt-5"
            onClick={() => {
              setPorte({ session: inv.session, avec: from })
              setInv(null)
            }}
          >
            <UsersRound size={18} strokeWidth={2.4} /> Porter avec {from.display_name}
          </Btn>
          <Btn kind="gris" className="mt-2" onClick={() => setInv(null)}>
            Pas maintenant
          </Btn>
        </div>
      </div>
    )
  return (
    <div data-sortie="carte" className="absolute inset-0 z-50 flex items-center justify-center px-5" role="dialog" aria-modal="true" aria-label="Invitation à dessiner à deux">
      <div className="anim-fondu absolute inset-0 bg-black/40 backdrop-blur-md" />
      <div className="anim-pop relative w-full max-w-[360px] rounded-feuille bg-fond px-5 pb-5 pt-6 text-center shadow-[0_30px_80px_-20px_rgba(29,26,43,0.5)]">
        <span className="anim-bat mx-auto flex w-fit">
          <Avatar m={from} size={84} />
        </span>
        <p className="mt-4 font-rond text-titre2">{from.display_name} t’invite à dessiner à deux</p>
        <p className="mt-1 text-sous text-brume">Vous dessinez sur la même feuille, chacun sur son téléphone, et vous voyez les traits de l’autre en direct.</p>
        <Btn
          className="mt-5"
          onClick={() => {
            setOpen({ session: inv.session, partner: inv.from, hote: false })
            setInv(null)
          }}
        >
          <UsersRound size={18} strokeWidth={2.4} /> Dessiner avec {from.display_name}
        </Btn>
        <Btn kind="gris" className="mt-2" onClick={() => setInv(null)}>
          Pas maintenant
        </Btn>
      </div>
    </div>
  )
}
