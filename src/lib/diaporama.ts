// Le diaporama d'un album (Elisa, 29 nov.) : les photos qui se fondent les unes dans les autres en avançant doucement,
// un titre pour le présenter, sur chaque photo un texte (simple, surligné ou en étiquette), un sticker, un effet
// (confettis, cœurs, étoiles, bulles, neige), et une musique Nidoo derrière. Tout se dessine ici, image par image, à
// partir du temps : le même dessin sert à l'aperçu, à la lecture et à la vidéo qu'on envoie sur la télé, qu'on partage,
// qu'on garde dans l'album ou qu'on publie dans le fil.
import { CADRE_CENTRE, coupeTrop, partVisible, placeCadre, rectangleCadre, type Cadre } from './cadre'

export type Format = 'tele' | 'telephone'
export const FORMATS: Record<Format, { w: number; h: number; nom: string }> = {
  tele: { w: 1280, h: 720, nom: 'Paysage' },
  telephone: { w: 720, h: 1280, nom: 'Portrait' },
}
export const ratioDe = (f: Format) => FORMATS[f].w / FORMATS[f].h

export type StyleTexte = 'simple' | 'surligne' | 'etiquette'
export type Effet = 'confettis' | 'coeurs' | 'etoiles' | 'bulles' | 'neige'
export type Transition = 'fondu' | 'glisse' | 'zoom'
export type Musique = 'doux' | 'joyeux' | 'fete' | 'souvenirs' | 'balade'

export type TexteDiapo = { t: string; style: StyleTexte; couleur: string; y: number }
export type StickerDiapo = { cle: string; x: number; y: number; taille: number }
/** `plein` : cadrée à la main, on ne touche plus à son cadre. */
export type Diapo = { id: string; url: string; cadre: Cadre; plein?: boolean; texte?: TexteDiapo | null; sticker?: StickerDiapo | null; effet?: Effet | null }
export type Diaporama = {
  id: string
  albumId: string
  titre: string
  /** « Les Blanchart » : sous le titre, au début et à la fin */
  famille?: string
  diapos: Diapo[]
  musique: Musique | null
  /** secondes par photo */
  duree: number
  transition: Transition
  format: Format
  maj: number
}

export const MUSIQUES: { cle: Musique; nom: string; src: string }[] = [
  { cle: 'doux', nom: 'Tout doux', src: './sons/diapo-doux.mp3' },
  { cle: 'joyeux', nom: 'Joyeux', src: './sons/diapo-joyeux.mp3' },
  { cle: 'fete', nom: 'La fête', src: './sons/diapo-fete.mp3' },
  { cle: 'souvenirs', nom: 'Souvenirs', src: './sons/diapo-souvenirs.mp3' },
  { cle: 'balade', nom: 'En balade', src: './sons/diapo-balade.mp3' },
]
export const EFFETS: { cle: Effet | null; nom: string }[] = [
  { cle: null, nom: 'Aucun' },
  { cle: 'confettis', nom: 'Confettis' },
  { cle: 'coeurs', nom: 'Cœurs' },
  { cle: 'etoiles', nom: 'Étoiles' },
  { cle: 'bulles', nom: 'Bulles' },
  { cle: 'neige', nom: 'Neige' },
]
export const TRANSITIONS: { cle: Transition; nom: string }[] = [
  { cle: 'fondu', nom: 'Fondu' },
  { cle: 'glisse', nom: 'Glissé' },
  { cle: 'zoom', nom: 'Zoom' },
]
export const DUREES = [3, 4, 5, 6]
export const COULEURS = ['#FFFFFF', '#7A5AF8', '#E8508A', '#F5B63B', '#2FB57C', '#1D1A2B']
/** Les stickers qu'on peut poser sur une photo : les émotions, le panda, quelques objets. */
export const STICKERS_DIAPO = ['emo-amoureux', 'emo-mdr', 'emo-fete', 'emo-bravo', 'emo-bisou', 'emo-calin', 'emo-cool', 'emo-surpris', 'emo-ange', 'emo-coucou', 'panda-heureux', 'panda-amour', 'panda-fete', 'panda-bravo', 'panda-rire', 'panda-nostalgique', 'coeur', 'coeurs', 'ballons', 'arcenciel', 'soleil', 'etoile']
export const MAX_PHOTOS = 30

/** Le titre qui ouvre le diaporama, la transition d'une photo à l'autre, le pêle-mêle de la fin (secondes). */
export const INTRO = 2.6
export const FONDU = 0.9
export const FIN = 4.6

export function dureeTotale(d: Pick<Diaporama, 'titre' | 'diapos' | 'duree'>, duree = d.duree) {
  return (d.titre.trim() ? INTRO : 0) + d.diapos.length * duree + FIN
}

/** « 28 s », « 1 min 05 » */
export function dureeDite(total: number) {
  const s = Math.round(total)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${String(s % 60).padStart(2, '0')}` : ''}`
}

/** Un diaporama tout neuf : les photos de l'album dans l'ordre où on les a prises (les plus anciennes d'abord). */
export function nouveauDiaporama(albumId: string, titre: string, photos: { id: string; url: string }[]): Diaporama {
  return {
    id: `diapo-${albumId}`,
    albumId,
    titre,
    diapos: photos.slice(0, MAX_PHOTOS).map((p) => ({ id: p.id, url: p.url, cadre: { z: 1, x: 0, y: 0 } })),
    musique: 'doux',
    duree: 4,
    transition: 'fondu',
    format: 'tele',
    maj: Date.now(),
  }
}

/** Des photos surtout debout (prises au téléphone) : un diaporama debout, sinon les visages étaient coupés (Elisa, 24 déc.).
 *  À égalité, ou sans mesure : couché, pour la télé. On peut toujours changer. */
export const formatSelon = (tailles: readonly { w: number; h: number }[]): Format => (tailles.filter((t) => t.h > t.w * 1.05).length * 2 > tailles.length ? 'telephone' : 'tele')
/** Le format des photos de l'album, sans faire attendre : elles viennent d'être affichées. */
export async function formatDesPhotos(urls: readonly string[]): Promise<Format> {
  const mesure = (u: string) => new Promise<{ w: number; h: number } | null>((ok) => { const i = new Image(); i.onload = () => ok({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => ok(null); i.src = u })
  const lues: { w: number; h: number }[] = []
  await Promise.race([Promise.all(urls.slice(0, 12).map(async (u) => { const t = await mesure(u); if (t) lues.push(t) })), new Promise((ok) => setTimeout(ok, 700))])
  return formatSelon(lues)
}

/** Ce qu'on voit à l'instant `t` : le titre, ou une photo (et celle d'avant pendant la transition), et le fondu final. */
export type Instant = {
  /** la photo affichée et son temps à elle (0 quand elle commence à apparaître) */
  i: number
  u: number
  /** pendant la transition : la photo d'avant (-1 : le titre), et où en est la transition (0 à 1) */
  avant: number | null
  p: number
  /** le titre seul (avant la première photo) */
  titre: boolean
  /** le pêle-mêle de la fin, 0 à 1 */
  fin: number
}

export function instant(d: Pick<Diaporama, 'titre' | 'diapos' | 'duree'>, t: number, duree = d.duree): Instant {
  const intro = d.titre.trim() ? INTRO : 0
  const n = d.diapos.length
  const total = intro + n * duree
  const fin = t > total ? Math.min(1, (t - total) / FIN) : 0
  if (t < intro || n === 0) return { i: 0, u: 0, avant: null, p: 0, titre: true, fin }
  const i = Math.min(n - 1, Math.floor((t - intro) / duree))
  const u = t - intro - i * duree
  const premiere = i === 0
  if (u < FONDU && (!premiere || intro > 0)) return { i, u, avant: premiere ? -1 : i - 1, p: u / FONDU, titre: false, fin }
  return { i, u, avant: null, p: 1, titre: false, fin }
}

// ───────────── le dessin ─────────────

export type Ressources = {
  images: Map<string, CanvasImageSource & { width: number; height: number }>
  stickers: Map<string, CanvasImageSource & { width: number; height: number }>
}
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

const lisse = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const sortie = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3)
// les polices de l'appli : les textes, et le titre
const POLICE = '"Plus Jakarta Sans Variable", -apple-system, system-ui, sans-serif'
const POLICE_TITRE = '"Bricolage Grotesque Variable", "Plus Jakarta Sans Variable", system-ui, sans-serif'
export const POLICES_DIAPO = [`800 40px ${POLICE}`, `800 40px ${POLICE_TITRE}`]

/** Dessine le diaporama à l'instant `t` (secondes) sur toute la toile. */
export function dessiner(ctx: Ctx, d: Diaporama, t: number, r: Ressources, duree = d.duree) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  ctx.save()
  ctx.fillStyle = '#17141F'
  ctx.fillRect(0, 0, W, H)
  const k = instant(d, t, duree)
  if (k.titre) dessinerTitre(ctx, d, t, r, 1)
  else {
    // la photo d'avant (ou le titre), puis la nouvelle par-dessus, selon la transition
    if (k.avant !== null) {
      ctx.save()
      if (k.avant === -1) dessinerTitre(ctx, d, INTRO + k.u, r, 1)
      else {
        if (d.transition === 'glisse') ctx.translate(-W * sortie(k.p) * 0.35, 0)
        dessinerDiapo(ctx, d, k.avant, duree + k.u, r, duree)
      }
      ctx.restore()
    }
    ctx.save()
    const p = k.avant === null ? 1 : k.p
    if (d.transition === 'glisse' && k.avant !== null) {
      ctx.translate(W * (1 - sortie(p)), 0)
      ctx.globalAlpha = Math.min(1, 0.4 + p)
    } else if (d.transition === 'zoom' && k.avant !== null) {
      const s = 1.18 - 0.18 * sortie(p)
      ctx.translate(W / 2, H / 2)
      ctx.scale(s, s)
      ctx.translate(-W / 2, -H / 2)
      ctx.globalAlpha = lisse(p)
    } else ctx.globalAlpha = lisse(p)
    dessinerDiapo(ctx, d, k.i, k.u, r, duree)
    ctx.restore()
  }
  if (k.fin > 0) dessinerFin(ctx, d, k.fin * FIN, r)
  ctx.restore()
}

type ImageDiapo = CanvasImageSource & { width: number; height: number }

/** Le cadre d'une photo dans un film de rapport `ratio` : celui qu'on a réglé ; sinon la photo entière, quand elle y
 *  perdrait trop. Jamais plus petite qu'entière (un film passé de couché à debout). */
export function cadreReel(x: Pick<Diapo, 'cadre' | 'plein'>, nw: number, nh: number, ratio: number): Cadre {
  const entiere = Math.min(1, partVisible(nw, nh, ratio))
  if (!x.plein && x.cadre.z === 1 && x.cadre.x === 0 && x.cadre.y === 0) return coupeTrop(nw, nh, ratio) ? { z: entiere, x: 0, y: 0 } : CADRE_CENTRE
  return x.cadre.z < entiere ? { ...x.cadre, z: entiere } : x.cadre
}

/** La photo en tout petit, puis agrandie en trois fois : floue sans le filtre des toiles, que l'iPhone n'a pas partout. */
const flous = new WeakMap<object, HTMLCanvasElement>()
function flou(img: ImageDiapo) {
  const deja = flous.get(img)
  if (deja) return deja
  let c: ImageDiapo = img
  for (const cote of [120, 14, 44, 150]) {
    const n = document.createElement('canvas')
    const k = cote / Math.max(img.width, img.height)
    n.width = Math.max(2, Math.round(img.width * k))
    n.height = Math.max(2, Math.round(img.height * k))
    const x = n.getContext('2d')!
    x.imageSmoothingQuality = 'high'
    x.drawImage(c, 0, 0, n.width, n.height)
    c = n
  }
  flous.set(img, c as HTMLCanvasElement)
  return c as HTMLCanvasElement
}

function dessinerFond(ctx: Ctx, img: ImageDiapo) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const f = flou(img)
  const rc = rectangleCadre(f.width, f.height, W / H, CADRE_CENTRE)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(f, rc.sx, rc.sy, rc.sw, rc.sh, 0, 0, W, H)
  ctx.fillStyle = 'rgba(23,20,31,0.3)'
  ctx.fillRect(0, 0, W, H)
}

function dessinerPhoto(ctx: Ctx, img: ImageDiapo | undefined, diapo: Pick<Diapo, 'cadre' | 'plein'>, zoom: number, fondSeul = false) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  if (!img || !img.width) {
    const g = ctx.createLinearGradient(0, 0, W, H)
    g.addColorStop(0, '#3A3358')
    g.addColorStop(1, '#17141F')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    return
  }
  const c = cadreReel(diapo, img.width, img.height, W / H)
  const p = placeCadre(img.width, img.height, W, H, c)
  // entière, ou presque : elle ne remplit pas l'image, on la pose sur son fond flou
  const fond = p.w < W - 1 || p.h < H - 1
  if (fond) dessinerFond(ctx, img)
  if (fond && fondSeul) return
  // le lent mouvement de la photo, vers le centre ; plus petit quand elle est entière : rien ne sort de l'image
  const z = fond ? 1 + (zoom - 1) * 0.4 : zoom
  ctx.drawImage(img, W / 2 + (p.x - W / 2) * z, H / 2 + (p.y - H / 2) * z, p.w * z, p.h * z)
}

function dessinerDiapo(ctx: Ctx, d: Diaporama, i: number, u: number, r: Ressources, duree: number) {
  const diapo = d.diapos[i]
  if (!diapo) return
  // une photo sur deux avance, l'autre recule : ça vit, sans donner le tournis
  const a = lisse((u + FONDU) / (duree + 2 * FONDU))
  const zoom = i % 2 === 0 ? 1 + 0.1 * a : 1.1 - 0.1 * a
  dessinerPhoto(ctx, r.images.get(diapo.url), diapo, zoom)
  if (diapo.effet) dessinerEffet(ctx, diapo.effet, u, i)
  if (diapo.sticker) dessinerSticker(ctx, diapo.sticker, u, r)
  if (diapo.texte?.t.trim()) dessinerTexte(ctx, diapo.texte, u)
}

function dessinerTitre(ctx: Ctx, d: Diaporama, t: number, r: Ressources, alpha: number) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const premiere = d.diapos[0]
  ctx.save()
  ctx.globalAlpha = alpha
  dessinerPhoto(ctx, premiere ? r.images.get(premiere.url) : undefined, premiere ?? { cadre: CADRE_CENTRE }, 1.12 - 0.04 * lisse(t / INTRO), true)
  // un voile lavande, comme la maison
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, 'rgba(36,16,110,0.55)')
  g.addColorStop(1, 'rgba(122,90,248,0.62)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  const m = Math.min(W, H)
  // le panda arrive en sautillant
  const panda = r.stickers.get('panda-heureux')
  const pp = sortie((t - 0.15) / 0.6)
  if (panda && pp > 0) {
    const s = m * 0.26 * (pp < 1 ? 0.6 + 0.55 * pp - 0.15 * Math.sin(pp * Math.PI) : 1)
    ctx.save()
    ctx.globalAlpha = alpha * Math.min(1, pp * 1.5)
    ctx.translate(W / 2, H / 2 - m * 0.2 + Math.sin(t * 3) * m * 0.01)
    ctx.drawImage(panda, -s / 2, -s / 2, s, s)
    ctx.restore()
  }
  const tp = sortie((t - 0.45) / 0.7)
  ctx.globalAlpha = alpha * tp
  ctx.fillStyle = '#FFFFFF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // la taille suit la longueur du titre : il tient toujours dans le cadre (sur 3 lignes au plus)
  const { taille, lignes } = ajuster(ctx, d.titre.trim(), W * 0.82, Math.round(m * 0.1), Math.round(m * 0.05), 3, 800, POLICE_TITRE)
  ctx.shadowColor = 'rgba(20,10,60,0.35)'
  ctx.shadowBlur = m * 0.03
  // les lignes descendent sous le panda (centrées autour de lui, un titre de 3 lignes le recouvrait)
  const y1 = Math.max(H / 2 + m * 0.06 - ((lignes.length - 1) / 2) * taille * 1.12, H / 2 - m * 0.04 + taille * 0.6) + (1 - tp) * m * 0.03
  const y0 = y1 + ((lignes.length - 1) / 2) * taille * 1.12
  lignes.forEach((l, n) => ctx.fillText(l, W / 2, y1 + n * taille * 1.12))
  ctx.font = `700 ${Math.round(m * 0.05)}px ${POLICE}`
  ctx.globalAlpha = alpha * sortie((t - 0.9) / 0.6) * 0.92
  ctx.fillText(d.famille || 'Nidoo', W / 2, y0 + (lignes.length / 2) * taille * 1.12 + m * 0.055)
  ctx.restore()
}

// ── le pêle-mêle de la fin ──
// Après la dernière photo, elles reviennent toutes en petits tirages, posés un par un comme sur une table, autour du titre
// (l'idée de l'expert design, 26 déc. : avant, le film finissait dans le noir). Dessiné ici, il est donc aussi dans la
// vidéo, sur la télé et dans le fil.

/** Où se pose chaque tirage (centre, en part de l'image), de combien il penche, et sa taille. D'abord les quatre coins, en
 *  grand ; puis le haut et le bas, plus petits : aucun ne sort de l'image ni ne touche le titre. */
type Pose = [x: number, y: number, penche: number, taille: number]
const POSES: Record<Format, Pose[]> = {
  tele: [[0.147, 0.27, -6, 290], [0.853, 0.73, 6, 290], [0.853, 0.26, 5, 290], [0.147, 0.74, -4, 290], [0.35, 0.175, 4, 200], [0.65, 0.825, -5, 200], [0.65, 0.175, -4, 200], [0.35, 0.825, 5, 200]],
  telephone: [[0.27, 0.13, -6, 275], [0.73, 0.875, 6, 275], [0.735, 0.135, 5, 275], [0.265, 0.87, -5, 275], [0.2, 0.33, 4, 190], [0.8, 0.684, -4, 176], [0.8, 0.335, -5, 190], [0.2, 0.682, 6, 176]],
}
/** Une, deux ou trois photos : plus grandes, et rien ne manque dans un coin. */
const PEU: Record<Format, Pose[][]> = {
  tele: [[[0.15, 0.5, -5, 300]], [[0.15, 0.5, -5, 300], [0.85, 0.5, 5, 300]], [[0.15, 0.42, -5, 300], [0.85, 0.42, 5, 300], [0.5, 0.84, -3, 190]]],
  telephone: [[[0.5, 0.19, -4, 400]], [[0.5, 0.19, -4, 400], [0.5, 0.82, 4, 400]], [[0.27, 0.16, -6, 320], [0.735, 0.17, 5, 320], [0.5, 0.82, -3, 400]]],
}
const POSE = 0.2
/** Les photos du pêle-mêle (huit au plus, réparties dans le film) et le moment où chacune se pose, depuis le début de la fin. */
export function tirages(d: Pick<Diaporama, 'diapos' | 'format'>) {
  const n = Math.min(d.diapos.length, POSES[d.format].length)
  const poses = PEU[d.format][n - 1] ?? POSES[d.format]
  return Array.from({ length: n }, (_, k) => ({ diapo: d.diapos[Math.round((k * (d.diapos.length - 1)) / Math.max(1, n - 1))], pose: poses[k], a: 0.45 + k * POSE }))
}

/** Une photo tirée sur papier : bord blanc et ombre douce, dessinée une fois pour toutes (une ombre à chaque image coûte cher). */
const TIRAGE = 380
const papiers = new WeakMap<object, HTMLCanvasElement>()
function papier(img: ImageDiapo, cote: number) {
  const deja = papiers.get(img)
  if (deja) return deja
  const k = cote / Math.max(img.width, img.height)
  const w = img.width * k
  const h = img.height * k
  const bord = cote * 0.045
  const air = cote * 0.16
  const c = document.createElement('canvas')
  c.width = Math.round(w + 2 * (bord + air))
  c.height = Math.round(h + 2 * (bord + air))
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.shadowColor = 'rgba(46,26,100,0.34)'
  x.shadowBlur = cote * 0.1
  x.shadowOffsetY = cote * 0.03
  x.fillStyle = '#FFFFFF'
  arrondi(x, air, air, w + 2 * bord, h + 2 * bord, cote * 0.02)
  x.fill()
  x.shadowColor = 'transparent'
  x.drawImage(img, air + bord, air + bord, w, h)
  papiers.set(img, c)
  return c
}

function dessinerFin(ctx: Ctx, d: Diaporama, u: number, r: Ressources) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const m = Math.min(W, H)
  ctx.save()
  // la table : une lumière claire, lavande sur les bords
  ctx.globalAlpha = lisse(u / 0.55)
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 2)
  g.addColorStop(0, '#FFFFFF')
  g.addColorStop(0.45, '#F6F1FF')
  g.addColorStop(1, '#DCCFF8')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  for (const { diapo, pose, a } of tirages(d)) {
    const img = r.images.get(diapo.url)
    const p = (u - a) / 0.42
    if (!img || p <= 0) continue
    const q = sortie(p)
    // toujours tiré à la même taille : le papier est le même dans l'aperçu et dans la vidéo
    const c = papier(img, TIRAGE)
    const s = (m / 720) * (pose[3] / TIRAGE) * (1.45 - 0.45 * q)
    ctx.save()
    ctx.globalAlpha = Math.min(1, p * 2.2)
    ctx.translate(W * pose[0], H * pose[1])
    ctx.rotate(((pose[2] + 7 * (1 - q)) * Math.PI) / 180)
    ctx.drawImage(c, (-c.width / 2) * s, (-c.height / 2) * s, c.width * s, c.height * s)
    ctx.restore()
  }
  // au milieu : Mochi, le titre, la famille
  const e = sortie((u - 0.5) / 0.6)
  if (e > 0) {
    const titre = d.titre.trim() || d.famille || ''
    ctx.globalAlpha = e
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#2A2154'
    const { taille, lignes } = ajuster(ctx, titre, W * (d.format === 'tele' ? 0.42 : 0.82), Math.round(m * 0.1), Math.round(m * 0.055), 2, 800, POLICE_TITRE)
    const signe = d.famille && d.famille !== titre ? d.famille : ''
    const y0 = H / 2 + m * (signe ? 0.045 : 0.07) + (1 - e) * m * 0.03
    lignes.forEach((l, n) => ctx.fillText(l, W / 2, y0 + (n - (lignes.length - 1) / 2) * taille * 1.08))
    if (signe) {
      ctx.fillStyle = '#6B579F'
      ctx.font = `700 ${Math.round(m * 0.05)}px ${POLICE}`
      ctx.fillText(signe, W / 2, y0 + ((lignes.length - 1) / 2) * taille * 1.08 + taille * 0.5 + m * 0.05)
    }
    const panda = r.stickers.get('panda-heureux')
    const pp = sortie((u - 0.75) / 0.5)
    if (panda && pp > 0) {
      const s = m * 0.16 * (0.6 + 0.4 * pp + 0.12 * Math.sin(pp * Math.PI))
      ctx.globalAlpha = Math.min(1, pp * 1.6)
      ctx.drawImage(panda, W / 2 - s / 2, y0 - ((lignes.length - 1) / 2) * taille * 1.08 - taille * 0.5 - m * 0.092 + Math.sin(u * 3) * m * 0.006 - s / 2, s, s)
    }
  }
  ctx.restore()
}

/** Les lignes d'un texte qui tiennent dans `largeur`. Un mot plus long que la ligne (« Zlozkiziezkekzkzkkz ») est
 *  coupé là où il déborde : rien ne sort jamais du cadre. */
export function couper(ctx: Ctx, texte: string, largeur: number): string[] {
  const lignes: string[] = []
  for (const para of texte.split('\n')) {
    let l = ''
    for (const brut of para.split(/\s+/).filter(Boolean)) {
      // le mot trop long : en morceaux qui tiennent chacun sur une ligne
      const morceaux: string[] = []
      let m = ''
      for (const c of Array.from(brut)) {
        if (m && ctx.measureText(m + c).width > largeur) {
          morceaux.push(m)
          m = c
        } else m += c
      }
      if (m) morceaux.push(m)
      for (const mot of morceaux) {
        const essai = l ? `${l} ${mot}` : mot
        if (ctx.measureText(essai).width <= largeur || !l) l = essai
        else {
          lignes.push(l)
          l = mot
        }
      }
    }
    if (l) lignes.push(l)
  }
  return lignes
}

/** La plus grande taille (de `max` à `min`) à laquelle le texte tient en `maxLignes` lignes sans couper de mot ;
 *  sinon la plus petite, les mots trop longs coupés. Un titre court reste grand, un long se fait plus petit. */
export function ajuster(ctx: Ctx, texte: string, largeur: number, max: number, min: number, maxLignes: number, poids = 800, police = POLICE) {
  for (let taille = max; taille >= min; taille = Math.floor(taille * 0.92)) {
    ctx.font = `${poids} ${taille}px ${police}`
    const mots = texte.split(/\s+/).filter(Boolean)
    if (mots.some((m) => ctx.measureText(m).width > largeur)) continue
    const lignes = couper(ctx, texte, largeur)
    if (lignes.length <= maxLignes) return { taille, lignes }
  }
  ctx.font = `${poids} ${min}px ${police}`
  return { taille: min, lignes: couper(ctx, texte, largeur).slice(0, maxLignes) }
}

const clair = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 170
}

function arrondi(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function dessinerTexte(ctx: Ctx, tx: TexteDiapo, u: number) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const m = Math.min(W, H)
  const e = sortie((u - FONDU * 0.6) / 0.55)
  if (e <= 0) return
  ctx.save()
  ctx.globalAlpha *= e
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const { taille, lignes } = ajuster(ctx, tx.t.trim(), W * 0.78, Math.round(m * (tx.style === 'simple' ? 0.086 : 0.074)), Math.round(m * 0.045), 4)
  const hl = taille * 1.28
  const y0 = H * tx.y - ((lignes.length - 1) * hl) / 2 + (1 - e) * m * 0.03
  if (tx.style === 'etiquette') {
    // une étiquette blanche, le texte de la couleur choisie
    const larg = Math.max(...lignes.map((l) => ctx.measureText(l).width)) + taille * 1.3
    const haut = lignes.length * hl + taille * 0.7
    ctx.save()
    ctx.shadowColor = 'rgba(20,10,60,0.28)'
    ctx.shadowBlur = m * 0.03
    ctx.shadowOffsetY = m * 0.008
    ctx.fillStyle = '#FFFFFF'
    arrondi(ctx, W / 2 - larg / 2, y0 - hl / 2 - taille * 0.35, larg, haut, taille * 0.6)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = tx.couleur === '#FFFFFF' ? '#24106E' : tx.couleur
    lignes.forEach((l, n) => ctx.fillText(l, W / 2, y0 + n * hl))
  } else if (tx.style === 'surligne') {
    // surligné, ligne par ligne, comme au feutre
    lignes.forEach((l, n) => {
      const lw = ctx.measureText(l).width + taille * 0.7
      ctx.fillStyle = tx.couleur
      arrondi(ctx, W / 2 - lw / 2, y0 + n * hl - taille * 0.62, lw * e, taille * 1.24, taille * 0.28)
      ctx.fill()
      ctx.fillStyle = clair(tx.couleur) ? '#1D1A2B' : '#FFFFFF'
      ctx.fillText(l, W / 2, y0 + n * hl)
    })
  } else {
    ctx.fillStyle = tx.couleur
    ctx.shadowColor = clair(tx.couleur) ? 'rgba(10,5,30,0.55)' : 'rgba(255,255,255,0.6)'
    ctx.shadowBlur = m * 0.025
    lignes.forEach((l, n) => ctx.fillText(l, W / 2, y0 + n * hl))
  }
  ctx.restore()
}

function dessinerSticker(ctx: Ctx, s: StickerDiapo, u: number, r: Ressources) {
  const img = r.stickers.get(s.cle)
  if (!img) return
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const m = Math.min(W, H)
  const a = (u - FONDU * 0.8) / 0.5
  if (a <= 0) return
  // il arrive en rebondissant, puis se balance un peu
  const pop = a >= 1 ? 1 : 0.2 + 1.05 * sortie(a) - 0.25 * Math.sin(Math.min(1, a) * Math.PI)
  const taille = m * s.taille * pop
  ctx.save()
  ctx.globalAlpha *= Math.min(1, a * 2)
  ctx.translate(W * s.x, H * s.y)
  ctx.rotate(Math.sin(u * 2.2) * 0.07)
  ctx.drawImage(img, -taille / 2, -taille / 2, taille, taille)
  ctx.restore()
}

/** Un nombre au hasard, toujours le même pour une même graine : les effets se rejouent à l'identique. */
const hasard = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}

function coeur(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath()
  ctx.moveTo(x, y + s * 0.3)
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3)
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.78, x, y + s)
  ctx.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3)
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3)
  ctx.fill()
}

function etoile(ctx: Ctx, x: number, y: number, s: number) {
  ctx.beginPath()
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    const rr = k % 2 === 0 ? s : s * 0.28
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
}

const TEINTES_CONFETTIS = ['#7A5AF8', '#E8508A', '#F5B63B', '#2FB57C', '#4CB4F0', '#FF8A3D']

export function dessinerEffet(ctx: Ctx, effet: Effet, u: number, graine = 0) {
  const W = ctx.canvas.width
  const H = ctx.canvas.height
  const m = Math.min(W, H)
  const entree = Math.min(1, u / 0.6)
  ctx.save()
  ctx.globalAlpha *= entree
  const n = effet === 'confettis' ? 70 : effet === 'neige' ? 80 : effet === 'etoiles' ? 26 : 22
  for (let k = 0; k < n; k++) {
    const g = graine * 1000 + k * 7
    const h1 = hasard(g)
    const h2 = hasard(g + 1)
    const h3 = hasard(g + 2)
    const h4 = hasard(g + 3)
    if (effet === 'confettis') {
      const v = 0.22 + 0.25 * h2
      const y = (((u * v + h3 * 1.2) % 1.2) - 0.1) * H
      const x = h1 * W + Math.sin(u * (1.5 + h4 * 2) + k) * m * 0.03
      const s = m * (0.012 + 0.012 * h4)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(u * (2 + 4 * h2) + k)
      ctx.scale(1, Math.cos(u * (3 + 3 * h3) + k))
      ctx.fillStyle = TEINTES_CONFETTIS[k % TEINTES_CONFETTIS.length]
      ctx.fillRect(-s, -s * 0.5, s * 2, s)
      ctx.restore()
    } else if (effet === 'coeurs') {
      const v = 0.12 + 0.12 * h2
      const y = (1.1 - ((u * v + h3 * 1.2) % 1.2)) * H
      const x = h1 * W + Math.sin(u * 1.6 + k) * m * 0.025
      const s = m * (0.035 + 0.035 * h4)
      ctx.globalAlpha = entree * (0.55 + 0.4 * h2)
      ctx.fillStyle = k % 3 === 0 ? '#FF7AA8' : k % 3 === 1 ? '#E8508A' : '#FFB3CB'
      coeur(ctx, x, y, s)
    } else if (effet === 'etoiles') {
      const x = h1 * W
      const y = h3 * H
      const sc = Math.max(0, Math.sin(u * (2 + 2 * h2) + h4 * 6.28))
      ctx.globalAlpha = entree * sc
      ctx.fillStyle = k % 2 ? '#FFE27A' : '#FFFFFF'
      ctx.shadowColor = 'rgba(255,230,140,0.9)'
      ctx.shadowBlur = m * 0.02
      etoile(ctx, x, y, m * (0.012 + 0.02 * h4) * (0.4 + 0.6 * sc))
    } else if (effet === 'bulles') {
      const v = 0.08 + 0.1 * h2
      const y = (1.1 - ((u * v + h3 * 1.2) % 1.2)) * H
      const x = h1 * W + Math.sin(u * 1.2 + k) * m * 0.03
      const s = m * (0.02 + 0.04 * h4)
      ctx.globalAlpha = entree * 0.85
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = Math.max(1, m * 0.003)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.beginPath()
      ctx.arc(x, y, s, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.beginPath()
      ctx.arc(x - s * 0.35, y - s * 0.35, s * 0.18, 0, Math.PI * 2)
      ctx.fill()
    } else {
      const v = 0.05 + 0.07 * h2
      const y = (((u * v + h3 * 1.2) % 1.2) - 0.1) * H
      const x = h1 * W + Math.sin(u * (0.8 + h4) + k) * m * 0.04
      ctx.globalAlpha = entree * (0.6 + 0.4 * h4)
      ctx.fillStyle = '#FFFFFF'
      ctx.beginPath()
      ctx.arc(x, y, m * (0.004 + 0.008 * h4), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

// ───────────── les images et la musique ─────────────

/** Charge les photos et les stickers du diaporama (toutes en même temps), réduites à ce qu'on affichera. */
export async function chargerRessources(d: Diaporama, r: Ressources = { images: new Map(), stickers: new Map() }): Promise<Ressources> {
  const cote = Math.max(FORMATS[d.format].w, FORMATS[d.format].h) * 1.4
  const image = (src: string, reduire: boolean) =>
    new Promise<(CanvasImageSource & { width: number; height: number }) | null>((res) => {
      const i = new Image()
      if (!src.startsWith('blob:') && !src.startsWith('data:') && !src.startsWith('./')) i.crossOrigin = 'anonymous'
      i.decoding = 'async'
      i.onload = async () => {
        if (!reduire || Math.max(i.naturalWidth, i.naturalHeight) <= cote) return res(i)
        const k = cote / Math.max(i.naturalWidth, i.naturalHeight)
        const c = document.createElement('canvas')
        c.width = Math.round(i.naturalWidth * k)
        c.height = Math.round(i.naturalHeight * k)
        c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height)
        res(c)
      }
      i.onerror = () => res(null)
      i.src = src
    })
  const urls = [...new Set(d.diapos.map((x) => x.url))].filter((u) => !r.images.has(u))
  const cles = [...new Set(['panda-heureux', ...d.diapos.map((x) => x.sticker?.cle).filter((c): c is string => !!c)])].filter((c) => !r.stickers.has(c))
  await Promise.all([
    ...urls.map(async (u) => {
      const i = await image(u, true)
      if (i) r.images.set(u, i)
    }),
    ...cles.map(async (c) => {
      const i = await image(`./art/stickers/${c}.webp`, false)
      if (i) r.stickers.set(c, i)
    }),
  ])
  return r
}

/** Les musiques proposées : toutes, elles sont dans l'appli (public/sons). On ne les cherche plus une à une sur le
 *  réseau : dans l'appli iPhone, la page les trouvait toutes absentes, et ne proposait que « Sans musique » (Elisa,
 *  19 déc.). */
export function musiquesDispo(): Promise<Set<Musique>> {
  return Promise.resolve(new Set(MUSIQUES.map((m) => m.cle)))
}

const musiques = new Map<Musique, Promise<AudioBuffer | null>>()
/** La musique, décodée une fois pour toutes. */
export function chargerMusique(ctx: BaseAudioContext, m: Musique): Promise<AudioBuffer | null> {
  let p = musiques.get(m)
  if (!p) {
    const src = MUSIQUES.find((x) => x.cle === m)?.src
    p = src
      ? fetch(src)
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('MUSIQUE'))))
          .then((b) => new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(b, res, rej)))
          .catch(() => null)
      : Promise.resolve(null)
    musiques.set(m, p)
    // une musique qui n'a pas pu se charger : on réessaiera la prochaine fois
    void p.then((b) => {
      if (!b) musiques.delete(m)
    })
  }
  return p
}

/** Le volume de la musique à l'instant `t` : elle monte au début, descend à la fin. */
export function volumeA(t: number, total: number) {
  return 0.85 * Math.min(1, t / 1.2, Math.max(0, (total - t) / 1.6))
}

/** La musique du diaporama entier (en boucle, avec sa montée et sa descente), pour la vidéo. */
export async function bandeSon(m: Musique, total: number): Promise<AudioBuffer | null> {
  const OAC = (window as unknown as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext }).OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext
  if (!OAC) return null
  const rate = 44100
  const off = new OAC(2, Math.ceil(total * rate), rate)
  const buf = await chargerMusique(off, m)
  if (!buf) return null
  const src = off.createBufferSource()
  src.buffer = buf
  src.loop = true
  const g = off.createGain()
  g.gain.setValueAtTime(0, 0)
  g.gain.linearRampToValueAtTime(0.85, Math.min(1.2, total / 3))
  g.gain.setValueAtTime(0.85, Math.max(1.2, total - 1.6))
  g.gain.linearRampToValueAtTime(0, total)
  src.connect(g).connect(off.destination)
  src.start(0)
  return off.startRendering()
}

// ───────────── la vidéo ─────────────

export type Video = { blob: Blob; duree: number; largeur: number; hauteur: number; affiche: Blob | null }

/** La vidéo du diaporama. Avec WebCodecs (iPhone récent), image par image, plus vite que la lecture ; sinon, on
 *  l'enregistre en la jouant. `duree` : secondes par photo (le fil veut une version plus courte). */
export async function enVideo(d: Diaporama, onProgres: (p: number) => void, signal?: AbortSignal, duree = d.duree, apercu?: Ressources): Promise<Video> {
  const { w: W, h: H } = FORMATS[d.format]
  // Réutiliser les photos décodées de l'aperçu. Deux jeux de 30 photos à pleine taille
  // peuvent épuiser la mémoire du téléphone pendant la création du film.
  const r = await chargerRessources(d, apercu)
  if (signal?.aborted) throw new Error('ANNULEE')
  if (d.diapos.some((x) => !r.images.has(x.url))) throw new Error('DIAPO_PHOTO_ABSENTE')
  const total = dureeTotale(d, duree)
  const toile = document.createElement('canvas')
  toile.width = W
  toile.height = H
  const ctx = toile.getContext('2d')!
  const son = d.musique ? await bandeSon(d.musique, total).catch(() => null) : null
  if (signal?.aborted) throw new Error('ANNULEE')
  // l'affiche : le titre, une fois arrivé (sinon la première photo)
  dessiner(ctx, d, d.titre.trim() ? INTRO * 0.85 : Math.min(total, duree * 0.6), r, duree)
  const affiche = await new Promise<Blob | null>((res) => toile.toBlob(res, 'image/jpeg', 0.86))
  // un album garde 25 Mo au plus par vidéo : le débit suit la durée
  const debit = Math.round(Math.max(700_000, Math.min(2_600_000, (22 * 8 * 1024 * 1024) / total - 140_000)))
  try {
    const blob = await avecWebCodecs(d, ctx, toile, r, total, duree, son, debit, onProgres, signal)
    return { blob, duree: total, largeur: W, hauteur: H, affiche }
  } catch (e) {
    if (signal?.aborted) throw e
    const blob = await enLaJouant(d, ctx, toile, r, total, duree, son, debit, onProgres, signal)
    return { blob, duree: total, largeur: W, hauteur: H, affiche }
  }
}

let encodeurAac: Promise<void> | undefined
async function avecWebCodecs(d: Diaporama, ctx: CanvasRenderingContext2D, toile: HTMLCanvasElement, r: Ressources, total: number, duree: number, son: AudioBuffer | null, debit: number, onProgres: (p: number) => void, signal?: AbortSignal) {
  if (typeof VideoEncoder === 'undefined') throw new Error('WEBCODECS_ABSENT')
  const mb = await import('mediabunny')
  const W = toile.width
  const H = toile.height
  const codec = (await mb.canEncodeVideo('avc', { width: W, height: H, bitrate: debit })) ? 'avc' : null
  if (!codec) throw new Error('ENCODEUR_ABSENT')
  // Sans encodeur AAC, certains navigateurs produisent un MP4 VP9/Opus illisible par la télé.
  if (son && !(await mb.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: son.sampleRate, bitrate: 128_000 }))) {
    encodeurAac ??= import('@mediabunny/aac-encoder').then((m) => m.registerAacEncoder())
    await encodeurAac
  }
  if (signal?.aborted) throw new Error('ANNULEE')
  const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new mb.BufferTarget() })
  const video = new mb.CanvasSource(toile, { codec, bitrate: debit, keyFrameInterval: 2 })
  output.addVideoTrack(video, { frameRate: 30 })
  const piste = son ? new mb.AudioBufferSource({ codec: 'aac', bitrate: 128_000 }) : null
  if (piste) output.addAudioTrack(piste)
  await output.start()
  const n = Math.ceil(total * 30)
  for (let f = 0; f < n; f++) {
    if (signal?.aborted) {
      await output.cancel()
      throw new Error('ANNULEE')
    }
    dessiner(ctx, d, f / 30, r, duree)
    await video.add(f / 30, 1 / 30)
    if (f % 6 === 0) onProgres(Math.min(0.97, f / n))
  }
  if (piste && son) await piste.add(son)
  await output.finalize()
  const buf = output.target.buffer
  if (!buf) throw new Error('VIDEO_VIDE')
  onProgres(1)
  void W
  void H
  return new Blob([buf], { type: 'video/mp4' })
}

async function enLaJouant(d: Diaporama, ctx: CanvasRenderingContext2D, toile: HTMLCanvasElement, r: Ressources, total: number, duree: number, son: AudioBuffer | null, debit: number, onProgres: (p: number) => void, signal?: AbortSignal) {
  if (typeof MediaRecorder === 'undefined' || !('captureStream' in toile)) throw new Error('VIDEO_IMPOSSIBLE')
  // la toile garde encore l'affiche (le titre déjà arrivé) : la première image enregistrée la montrait, puis la vidéo
  // repartait au début, titre absent (Elisa, 19 déc. : « ça saute un peu au début de la vidéo »). On pose d'abord la
  // toute première image.
  dessiner(ctx, d, 0, r, duree)
  const flux = toile.captureStream(30)
  let ac: AudioContext | null = null
  let musique: AudioBufferSourceNode | null = null
  let rec: MediaRecorder | undefined
  try {
    if (son) {
      ac = new AudioContext()
      const dest = ac.createMediaStreamDestination()
      musique = ac.createBufferSource()
      musique.buffer = son
      musique.connect(dest)
      dest.stream.getAudioTracks().forEach((t) => flux.addTrack(t))
    }
    const type = ['video/mp4;codecs=avc1.42E01F' + (son ? ',mp4a.40.2' : ''), 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
    const enregistreur = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: debit })
    rec = enregistreur
    const morceaux: Blob[] = []
    enregistreur.ondataavailable = (e) => e.data.size && morceaux.push(e.data)
    let echec = false
    enregistreur.onerror = () => { echec = true }
    const fini = new Promise<void>((res) => (enregistreur.onstop = () => res()))
    const demarre = new Promise<void>((res) => {
      enregistreur.onstart = () => res()
      setTimeout(res, 600)
    })
    enregistreur.start(500)
    await demarre
    if (signal?.aborted) throw new Error('ANNULEE')
    const attente = 0.2
    const t0 = performance.now() + attente * 1000
    if (ac && musique) musique.start(ac.currentTime + attente)
    await new Promise<void>((res, rej) => {
      let id = 0
      const arreter = () => {
        cancelAnimationFrame(id)
        signal?.removeEventListener('abort', arreter)
        res()
      }
      const image = () => {
        const t = Math.max(0, (performance.now() - t0) / 1000)
        if (signal?.aborted || echec || t >= total) return arreter()
        try {
          dessiner(ctx, d, t, r, duree)
          onProgres(Math.min(0.97, t / total))
          id = requestAnimationFrame(image)
        } catch (e) {
          signal?.removeEventListener('abort', arreter)
          rej(e)
        }
      }
      signal?.addEventListener('abort', arreter, { once: true })
      image()
    })
    if (signal?.aborted) throw new Error('ANNULEE')
    if (enregistreur.state !== 'inactive') enregistreur.stop()
    await fini
    if (echec || !morceaux.length) throw new Error('VIDEO_VIDE')
    onProgres(1)
    return new Blob(morceaux, { type: (enregistreur.mimeType || type || 'video/webm').split(';')[0] })
  } finally {
    if (rec && rec.state !== 'inactive') rec.stop()
    flux.getTracks().forEach((t) => t.stop())
    musique?.disconnect()
    void ac?.close().catch(() => undefined)
  }
}

// ───────────── le brouillon, gardé sur le téléphone ─────────────

const BASE = 'nidoo-diaporamas'
function base(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const o = indexedDB.open(BASE, 1)
    o.onupgradeneeded = () => o.result.createObjectStore('d', { keyPath: 'albumId' })
    o.onsuccess = () => res(o.result)
    o.onerror = () => rej(o.error)
  })
}
export async function lireDiaporama(albumId: string): Promise<Diaporama | null> {
  try {
    const db = await base()
    return await new Promise((res) => {
      const q = db.transaction('d').objectStore('d').get(albumId)
      q.onsuccess = () => res((q.result as Diaporama | undefined) ?? null)
      q.onerror = () => res(null)
    })
  } catch {
    return null
  }
}
export async function garderDiaporama(d: Diaporama) {
  try {
    const db = await base()
    await new Promise<void>((res) => {
      const tr = db.transaction('d', 'readwrite')
      tr.objectStore('d').put({ ...d, maj: Date.now() })
      tr.oncomplete = () => res()
      tr.onerror = () => res()
    })
  } catch {
    /* sans brouillon, le diaporama marche quand même */
  }
}
