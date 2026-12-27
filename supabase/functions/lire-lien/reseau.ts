// NIDOO — « lire-lien » : aller chercher une page, un oEmbed ou une image (adresses publiques, 5 redirections, 8 s, 1,5 Mo
// par page), et lire ce que la page dit d'elle-même. Séparé d'index.ts le 23 déc. (rien n'y a changé).
import { lienSur } from './acces.ts'
import { imageParasite, photoProduitValide } from './imagesProduit.ts'
import { decoder } from './pageRecette.ts'

export const NAVIGATEUR = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
export const APERCU = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'
export const BUREAU = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export async function lireAuPlus(r: Response, max: number): Promise<Uint8Array> {
  const lecteur = r.body?.getReader()
  if (!lecteur) return new Uint8Array()
  const morceaux: Uint8Array[] = []
  let n = 0
  while (n < max) {
    const { done, value } = await lecteur.read()
    if (done || !value) break
    morceaux.push(value)
    n += value.length
  }
  await lecteur.cancel().catch(() => undefined)
  const out = new Uint8Array(Math.min(n, max))
  let k = 0
  for (const m of morceaux) {
    const part = m.subarray(0, Math.min(m.length, out.length - k))
    out.set(part, k)
    k += part.length
    if (k >= out.length) break
  }
  return out
}

/** Une page (ou une image), en suivant au plus 5 redirections, chacune vérifiée. `passe` : à chaque adresse traversée ;
 *  `rate` : pourquoi le réseau n'a rien donné. */
export async function chercher(u: URL, o: { ua?: string; accept?: string; max?: number; passe?: (u: URL) => void; rate?: (raison: string) => void } = {}): Promise<{ url: URL; type: string; corps: Uint8Array } | null> {
  let ici = u
  for (let i = 0; i < 6; i++) {
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 8000)
    try {
      const r = await fetch(ici, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'user-agent': o.ua ?? NAVIGATEUR, accept: o.accept ?? 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8', 'accept-language': 'fr-FR,fr;q=0.9,en;q=0.6' },
      })
      if (r.status >= 300 && r.status < 400) {
        const ou = r.headers.get('location')
        await r.body?.cancel().catch(() => undefined)
        const suite = ou ? lienSur(new URL(ou, ici).href) : null
        if (!suite) return null
        ici = suite
        o.passe?.(suite)
        continue
      }
      if (!r.ok) {
        console.log('page', r.status, ici.hostname)
        await r.body?.cancel().catch(() => undefined)
        return null
      }
      return { url: ici, type: r.headers.get('content-type') ?? '', corps: await lireAuPlus(r, o.max ?? 1_500_000) }
    } catch (e) {
      console.log('page', ici.hostname, String(e).slice(0, 120))
      o.rate?.(String(e))
      return null
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}

export function enTexte(corps: Uint8Array, type: string): string {
  const tete = new TextDecoder('latin1').decode(corps.subarray(0, 3000))
  const charset = (type.match(/charset=([\w-]+)/i)?.[1] ?? tete.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ?? 'utf-8').toLowerCase()
  try {
    return new TextDecoder(charset).decode(corps)
  } catch {
    return new TextDecoder().decode(corps)
  }
}

// ───── Ce que la page dit d'elle-même ─────
export const propre = (s: unknown, max = 400) => (typeof s === 'string' ? decoder(s).replace(/\s+/g, ' ').trim().slice(0, max) : '')

export function metas(html: string): Map<string, string> {
  const m = new Map<string, string>()
  for (const balise of html.match(/<meta\s[^>]*>/gi) ?? []) {
    const cle = balise.match(/\s(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase()
    const valeur = balise.match(/\scontent\s*=\s*"([^"]*)"/i)?.[1] ?? balise.match(/\scontent\s*=\s*'([^']*)'/i)?.[1]
    if (cle && valeur && !m.has(cle)) m.set(cle, decoder(valeur).trim())
  }
  return m
}

export type Objet = Record<string, unknown>
export const imageDe = (x: unknown): string => {
  if (typeof x === 'string') return x
  if (Array.isArray(x)) return imageDe(x[0])
  if (x && typeof x === 'object') return imageDe((x as Objet).url ?? (x as Objet).contentUrl)
  return ''
}

export function texteVisible(html: string, max = 7000): string {
  return decoder(
    html
      .replace(/<(script|style|noscript|svg|template|iframe|head|nav|footer|form)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<br\s*\/?>|<\/(p|li|h[1-6]|div|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\f\r]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
    .slice(0, max)
}

/** La description d'une vidéo YouTube (souvent la liste des ingrédients), dans la page. */
export const descriptionYoutube = (html: string) => {
  // « attributedDescription » : la même, sur la page qui montre la vidéo sans la lancer
  const m = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/) ?? html.match(/"attributedDescription(?:BodyText)?":\{"content":"((?:[^"\\]|\\.)*)"/)
  if (!m) return ''
  try {
    return (JSON.parse(`"${m[1]}"`) as string).slice(0, 4000)
  } catch {
    return ''
  }
}
/** Une vidéo (ou des photos) TikTok, dans la page : sa légende, son auteur, sa couverture. L'oEmbed de TikTok ne donne
 *  plus rien de tout ça (déc. 2026) ; la page d'un téléphone, si, dans ses données (« webapp.reflow.video.detail »). */
export type Tiktok = { desc: string; pseudo: string; nom: string; image: string; photos: boolean; /** le titre d'un diaporama photo (une vidéo n'en a pas), et ses photos */ titre?: string; images?: string[]; lieu: string; poi?: { nom: string; adresse: string } }
export function videoTiktok(html: string, id = ''): Tiktok {
  const bloc = html.match(/<script[^>]+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  try {
    // deno-lint-ignore no-explicit-any
    const portee = ((JSON.parse(bloc ?? '') as any)?.__DEFAULT_SCOPE__ ?? {}) as Record<string, any>
    // deno-lint-ignore no-explicit-any
    const item = Object.values(portee).map((x: any) => x?.itemInfo?.itemStruct).find((x) => x && (!id || String(x.id) === id))
    if (item) {
      const s = (x: unknown) => (typeof x === 'string' ? x : '')
      const v = item.video ?? {}
      const zoom = v.zoomCover ?? {}
      const photo = item.imagePost?.cover?.imageURL?.urlList?.[0] ?? item.imagePost?.images?.[0]?.imageURL?.urlList?.[0]
      // la couverture carrée de 480 px (~30 Ko) plutôt que l'originale (un PNG de 1,5 Mo)
      const image = s(zoom['480']) || s(zoom['720']) || s(zoom['240']) || s(photo) || s(v.cover) || s(v.originCover)
      // le lieu tagué sur la vidéo (un restaurant, un musée…), quand il y en a un
      const poi = item.poi ?? item.poiInfo ?? {}
      const lieu = [s(poi.name), s(poi.address), s(poi.city) || s(poi.cityName)].filter(Boolean).join(', ')
      return { desc: s(item.desc), pseudo: s(item.author?.uniqueId), nom: s(item.author?.nickname), image, photos: !!item.imagePost, titre: s(item.imagePost?.title), images: ((item.imagePost?.images ?? []) as { imageURL?: { urlList?: unknown[] } }[]).map((x) => s(x?.imageURL?.urlList?.[0])).filter((x) => /^https:\/\//.test(x)).slice(0, 10), lieu, poi: { nom: s(poi.name), adresse: s(poi.address) } }
    }
  } catch {
    /* pas de bloc, ou mal formé : les valeurs qui suivent l'identifiant de la vidéo dans la page */
  }
  const i = id ? html.indexOf(`"id":"${id}"`) : -1
  const apres = i >= 0 ? html.slice(i) : html
  const champ = (k: string) => {
    const m = apres.match(new RegExp(`"${k}":"((?:[^"\\\\]|\\\\.)*)"`))
    if (!m) return ''
    try {
      return JSON.parse(`"${m[1]}"`) as string
    } catch {
      return ''
    }
  }
  return { desc: champ('desc'), pseudo: i >= 0 ? champ('uniqueId') : '', nom: i >= 0 ? champ('nickname') : '', image: champ('cover') || champ('originCover'), photos: false, lieu: '' }
}

export async function oembed(point: string, lien: URL): Promise<Objet | null> {
  const u = new URL(point)
  u.searchParams.set('url', lien.href)
  if (!point.includes('noembed')) u.searchParams.set('format', 'json')
  const r = await chercher(u, { accept: 'application/json', max: 200_000, ua: BUREAU })
  if (!r) return null
  try {
    const o = JSON.parse(new TextDecoder().decode(r.corps)) as Objet
    return o && !o.error && (o.title || o.thumbnail_url) ? o : null
  } catch {
    return null
  }
}

export async function imageEnDonnees(src: string, base: URL, max = 1_200_000, estProduit = false): Promise<string | null> {
  let u: URL | null = null
  try {
    u = lienSur(new URL(src, base).href)
  } catch {
    return null
  }
  if (!u || (estProduit && imageParasite(u))) return null
  // une vignette : au-delà de 1,2 Mo, on s'en passe (l'appli la réduit de toute façon)
  const r = await chercher(u, { accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8', max })
  if (!r || !/^image\/(jpeg|jpg|png|webp|gif)/i.test(r.type) || r.corps.length < 200 || r.corps.length >= max) return null
  if (estProduit && (imageParasite(r.url) || !photoProduitValide(r.corps))) return null
  let s = ''
  for (let i = 0; i < r.corps.length; i += 0x8000) s += String.fromCharCode(...r.corps.subarray(i, i + 0x8000))
  return `data:${r.type.split(';')[0].trim()};base64,${btoa(s)}`
}
