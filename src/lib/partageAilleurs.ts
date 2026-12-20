// Partager une envie hors de Nidoo (Elisa, 21 déc. : « pouvoir partager les trucs sur WhatsApp, Messenger, Insta
// etc. ») : la feuille de partage de l'iPhone, avec une image de la carte (Instagram ne prend que des images) et un
// petit texte (WhatsApp, Messenger, SMS le gardent sous l'image). L'image se prépare dès que la feuille s'ouvre : au
// toucher, le partage part tout de suite (l'iPhone refuse un partage qui arrive longtemps après le toucher).
import { SORTES, texteEnvie, type GenreEnvie } from './envieFil'
import { partagerTexte } from './share'

export type EnvieHors = { genre: GenreEnvie; titre: string; adresse?: string; detail?: string; lien?: string; photo?: string | null; mot?: string }

const L = 1080
const H = 1350

function chargerImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image()
    if (!src.startsWith('data:')) img.crossOrigin = 'anonymous'
    img.onload = () => ok(img)
    img.onerror = () => ok(null)
    img.src = src
    window.setTimeout(() => ok(null), 6000)
  })
}

/** Les lignes d'un texte coupé à `largeur`, `max` lignes au plus (la dernière finit par « … » si ça dépasse). */
function lignes(ctx: CanvasRenderingContext2D, texte: string, largeur: number, max: number): string[] {
  const mots = texte.replace(/\s+/g, ' ').trim().split(' ')
  const out: string[] = []
  let ligne = ''
  for (const m of mots) {
    const essai = ligne ? `${ligne} ${m}` : m
    if (ctx.measureText(essai).width <= largeur || !ligne) ligne = essai
    else {
      out.push(ligne)
      ligne = m
    }
  }
  if (ligne) out.push(ligne)
  if (out.length <= max) return out
  const coupees = out.slice(0, max)
  let der = coupees[max - 1]
  while (der.length > 1 && ctx.measureText(`${der}…`).width > largeur) der = der.slice(0, -1)
  coupees[max - 1] = `${der.trimEnd()}…`
  return coupees
}

function police(): { rond: string; sans: string } {
  const s = getComputedStyle(document.documentElement)
  return {
    rond: s.getPropertyValue('--font-rond').trim() || 'system-ui, sans-serif',
    sans: s.getPropertyValue('--font-sans').trim() || 'system-ui, sans-serif',
  }
}

/** L'image de la carte, en 1080 × 1350 (le format des publications Instagram) : la photo en grand, son nom et son
 *  adresse dessus ; sans photo, un fond lilas et sa grande image. Un cadeau se voit en entier, sur fond blanc. */
export async function imageEnvie(x: EnvieHors): Promise<File | null> {
  try {
    const { rond, sans } = police()
    await Promise.all([document.fonts?.load(`800 72px ${rond}`), document.fonts?.load(`600 40px ${sans}`)].filter(Boolean)).catch(() => undefined)
    const toile = document.createElement('canvas')
    toile.width = L
    toile.height = H
    const ctx = toile.getContext('2d')
    if (!ctx) return null
    const photo = x.photo ? await chargerImage(x.photo) : null
    const cadeau = x.genre === 'cadeau'
    const s = SORTES[x.genre]
    const dessiner = (avecPhoto: boolean) => {
      ctx.clearRect(0, 0, L, H)
      const grande = avecPhoto && photo && !cadeau
      if (grande) {
        // la photo, en couvrant tout, et un dégradé sombre sous le texte
        const r = Math.max(L / photo.width, H / photo.height)
        const w = photo.width * r
        const h = photo.height * r
        ctx.drawImage(photo, (L - w) / 2, (H - h) / 2, w, h)
        const g = ctx.createLinearGradient(0, H * 0.38, 0, H)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(0.55, 'rgba(0,0,0,0.45)')
        g.addColorStop(1, 'rgba(0,0,0,0.82)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, L, H)
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, H)
        g.addColorStop(0, cadeau ? '#FFFFFF' : '#F1EBFF')
        g.addColorStop(1, cadeau ? '#F4F0FF' : '#DCCFFF')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, L, H)
        if (avecPhoto && photo) {
          // un cadeau : l'image entière, dans une carte blanche
          const boite = { x: 140, y: 120, w: L - 280, h: 760 }
          ctx.fillStyle = '#FFFFFF'
          ctx.beginPath()
          ctx.roundRect(boite.x - 30, boite.y - 30, boite.w + 60, boite.h + 60, 56)
          ctx.fill()
          const r = Math.min(boite.w / photo.width, boite.h / photo.height)
          const w = photo.width * r
          const h = photo.height * r
          ctx.drawImage(photo, boite.x + (boite.w - w) / 2, boite.y + (boite.h - h) / 2, w, h)
        } else {
          ctx.font = `360px ${sans}`
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(s.emoji, L / 2, 470)
        }
      }
      const clair = !!grande
      const encre = clair ? '#FFFFFF' : '#201B2E'
      const doux = clair ? 'rgba(255,255,255,0.86)' : '#6B6680'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      // de bas en haut : la marque, l'adresse (ou pour qui), le nom, ce que c'est
      let y = H - 84
      ctx.font = `700 34px ${rond}`
      ctx.fillStyle = clair ? 'rgba(255,255,255,0.75)' : '#7A5CE0'
      ctx.fillText('Partagé depuis Nidoo', 84, y)
      y -= 70
      const sous = (cadeau ? x.detail : x.adresse)?.trim()
      if (sous) {
        ctx.font = `600 40px ${sans}`
        ctx.fillStyle = doux
        const ls = lignes(ctx, `${cadeau ? '' : '📍 '}${sous}`, L - 168, 2)
        for (const l of ls.reverse()) {
          ctx.fillText(l, 84, y)
          y -= 54
        }
        y -= 20
      }
      ctx.font = `800 76px ${rond}`
      ctx.fillStyle = encre
      const titre = lignes(ctx, x.titre, L - 168, 3)
      for (const l of titre.reverse()) {
        ctx.fillText(l, 84, y)
        y -= 88
      }
      ctx.font = `700 38px ${rond}`
      ctx.fillStyle = clair ? 'rgba(255,255,255,0.9)' : '#5B3FC4'
      ctx.fillText(`${s.emoji} ${s.nom}`, 84, y + 12)
    }
    dessiner(true)
    const enBlob = () => new Promise<Blob | null>((ok) => toile.toBlob((b) => ok(b), 'image/jpeg', 0.9))
    let blob: Blob | null = null
    try {
      blob = await enBlob()
    } catch {
      // une photo d'un autre site que le navigateur refuse de recopier : la carte sans elle
      dessiner(false)
      blob = await enBlob()
    }
    if (!blob) return null
    const nom = `${x.titre}`.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Nidoo'
    return new File([blob], `${nom}.jpg`, { type: 'image/jpeg' })
  } catch {
    return null
  }
}

/** Le texte qui accompagne l'image : ce que c'est, son nom, son adresse, le mot, le lien. */
export const texteHors = (x: EnvieHors) => texteEnvie({ genre: x.genre, titre: x.titre, adresse: x.adresse, detail: x.detail, mot: x.mot, lien: x.lien })

/** La feuille de partage de l'iPhone (WhatsApp, Messenger, Instagram, Messages…) : l'image et le texte ; si l'image
 *  ne passe pas, le texte seul (avec son lien) ; sans feuille de partage, le texte est copié. */
export async function partagerAilleurs(x: EnvieHors, fichier: File | null): Promise<'partage' | 'copie' | 'annule'> {
  const texte = texteHors(x)
  if (fichier && typeof navigator.canShare === 'function' && navigator.canShare({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], text: texte })
      return 'partage'
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return 'annule'
      // (refusé : le texte seul, par le partage de l'appli)
    }
  }
  return partagerTexte(texte)
}
