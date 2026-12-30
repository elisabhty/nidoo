// NIDOO — « lire-lien », le mode « texte » (Elisa, 26 déc. : « on peut aussi éviter Gemini pour les TikTok, Insta, YouTube ») : ce
// qu'un lien dit de lui-même, sans aucune IA. La légende de la vidéo, ce qui y est dit (les sous-titres que TikTok a déjà écrits), la
// description YouTube, les données que les sites rangent pour les moteurs de recherche. L'appli en fait une recette, une envie ou un
// événement dans le téléphone (src/lib/lecture/lien.ts).
import { donnees, estDeType, recetteDeLaPage, texteUtile, menuDeLaPage } from './pageRecette.ts'
import { choisirProduit, imagesProduit, indicesVariante, preuveProduit, titreProduit } from './imagesProduit.ts'
import { descriptionYoutube, imageDe, metas, type Objet, propre, texteVisible, videoTiktok } from './reseau.ts'

export type TexteLien = {
  site: string; lien: string; titre: string; auteur: string; image: string | null
  /** la légende, ou la description ; ce qui est dit dans la vidéo ; le lieu tagué */
  legende: string; paroles: string; /** les photos d'un diaporama TikTok, dix au plus */ photos?: string[]; lieu: { nom: string; adresse: string } | null
  /** le texte de la page, quand il n'y a ni légende ni recette rangée */
  page: string
  /** une adresse écrite dans la page, avec les lignes juste au-dessus (le nom du lieu) */
  adresse: string
  recette: { nom: string; ingredients: string[]; etapes: string[]; parts: string; minutes: number } | null
  produit: { nom: string; prix: string } | null
  menu?: { nom: string; jour?: number }[]
  endroit: { nom: string; adresse: string; genre: 'resto' | 'lieu' } | null
  evenement: { nom: string; debut: string; fin: string; lieu: string; genre: string } | null
}

const RESTO = ['Restaurant', 'FoodEstablishment', 'CafeOrCoffeeShop', 'Bakery', 'BarOrPub', 'FastFoodRestaurant', 'IceCreamShop']
const LIEU = ['TouristAttraction', 'Museum', 'Hotel', 'LodgingBusiness', 'Zoo', 'AmusementPark', 'Park', 'EntertainmentBusiness', 'SportsActivityLocation', 'HealthAndBeautyBusiness', 'DaySpa', 'LocalBusiness', 'Place']
const EVENEMENT = /(?:Event|Festival|Reservation)$/

const adresseDe = (a: unknown): string => {
  if (typeof a === 'string') return propre(a, 160)
  if (!a || typeof a !== 'object') return ''
  const o = a as Objet
  return [propre(o.streetAddress, 90), [propre(o.postalCode, 12), propre(o.addressLocality, 60)].filter(Boolean).join(' ')].filter(Boolean).join(', ')
}
/** « PT1H20M » → 80. */
const minutesDe = (x: unknown) => {
  const m = String(x ?? '').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/)
  return m ? (Number(m[1]) || 0) * 1440 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0) : 0
}
/** Les sous-titres (WebVTT) : le texte dit, sans les temps ; une pause devient une nouvelle ligne. */
export function parolesDe(vtt: string): string {
  const s = (t: string) => t.split(':').reduce((a, x) => a * 60 + Number(x.replace(',', '.')), 0)
  let fin = 0, r = ''
  for (const bloc of vtt.replace(/\r/g, '').split(/\n\n+/)) {
    const m = bloc.match(/([\d:.,]+)\s*-->\s*([\d:.,]+)[^\n]*\n([\s\S]+)/)
    if (!m) continue
    const t = m[3].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    if (t) r += (r ? (s(m[1]) - fin > 0.9 ? '\n' : ' ') : '') + t
    fin = s(m[2])
  }
  return r.slice(0, 9000)
}
/** Les sous-titres d'une vidéo TikTok : ceux de sa langue, écrits par TikTok ou par l'auteur ; en français s'il y en a. */
export function sousTitresTiktok(html: string, id: string): string {
  const bloc = html.match(/<script[^>]+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  try {
    // deno-lint-ignore no-explicit-any
    const portee = ((JSON.parse(bloc ?? '') as any)?.__DEFAULT_SCOPE__ ?? {}) as Record<string, any>
    // deno-lint-ignore no-explicit-any
    const v = Object.values(portee).map((x: any) => x?.itemInfo?.itemStruct).find((x) => x && (!id || String(x.id) === id))?.video
    const l = (Array.isArray(v?.subtitleInfos) ? v.subtitleInfos : []) as { LanguageCodeName?: string; Url?: string; Source?: string; Format?: string }[]
    const bons = l.filter((x) => x.Url && (x.Format ?? 'webvtt') === 'webvtt')
    return (bons.find((x) => /^fr/i.test(x.LanguageCodeName ?? '')) ?? bons.find((x) => x.Source === 'ASR') ?? bons[0])?.Url ?? ''
  } catch {
    return ''
  }
}
/** Instagram ne donne sa légende que dans ses balises : « Prénom sur Instagram : "la légende" ». */
const legendeInstagram = (m: Map<string, string>) => {
  const titre = m.get('og:title') ?? '', d = m.get('og:description') ?? ''
  const dans = (t: string) => t.match(/^[\s\S]{0,200}?:\s*["“«]\s*([\s\S]*?)\s*["”»]?\.?\s*$/)?.[1] ?? ''
  const a = dans(titre), b = dans(d)
  return { legende: a.length >= b.length ? a : b, auteur: titre.match(/^(.+?) (?:on|sur) Instagram/i)?.[1] ?? '' }
}

/** Carrousel Instagram public : le JSON de la publication exacte, jamais ses suggestions.
 * Seules les photos fixes sont lues ; les vidéos d'un carrousel restent dans Instagram. */
export function photosInstagram(html: string, id: string): string[] {
  if (!id || !/^[\w-]{5,32}$/.test(id)) return []
  const image = (brut: unknown) => {
    if (typeof brut !== 'string') return ''
    try {
      const u = new URL(brut)
      return u.protocol === 'https:' && !u.username && !u.password && /(^|\.)(?:cdninstagram\.com|fbcdn\.net)$/.test(u.hostname) ? u.href : ''
    } catch { return '' }
  }
  const enfant = (o: Objet) => {
    if (o.media_type === 2 || o.is_video === true || /video/i.test(String(o.__typename ?? ''))) return ''
    // Lire uniquement les variantes d'image de cette photo, jamais la vignette d'une vidéo.
    const variantes = ((o.image_versions2 as Objet | undefined)?.candidates ?? []) as Objet[]
    const candidates = Array.isArray(variantes) ? variantes.flatMap((x) => {
      const url = image(x.url)
      return url ? [{ url, width: Number(x.width) || 0 }] : []
    }) : []
    const petites = candidates.filter(x => x.width > 0 && x.width <= 1440)
    const meilleure = petites.sort((a,b) => b.width - a.width)[0] ?? candidates.sort((a,b) => a.width - b.width)[0]
    return meilleure?.url || image(o.display_url) || image(o.display_uri)
  }
  for (const script of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    if (!script[1].includes(id)) continue
    let racine: unknown
    try { racine = JSON.parse(script[1]) } catch { continue }
    const aVoir = [racine]
    let visites = 0
    while (aVoir.length && visites++ < 100_000) {
      const x = aVoir.pop()
      if (!x || typeof x !== 'object') continue
      if (Array.isArray(x)) { aVoir.push(...x); continue }
      const o = x as Objet
      if ((o.code === id || o.shortcode === id)) {
        const c = o.carousel_media ?? (o.edge_sidecar_to_children as Objet | undefined)?.edges
        if (Array.isArray(c) && c.length > 1) {
          const photos = c.flatMap((v: unknown) => {
            if (!v || typeof v !== 'object') return []
            const e = v as Objet
            const u = enfant((e.node as Objet | undefined) ?? e)
            return u ? [u] : []
          })
          if (photos.length) return [...new Set(photos)].slice(0, 10)
        }
      }
      for (const v of Object.values(o)) if (v && typeof v === 'object') aVoir.push(v)
    }
  }
  return []
}

/** Une adresse, souvent tout en bas de la page : « Bouillon Pigalle / 22 boulevard de Clichy / 75018 Paris 18 ». */
function adresses(html: string): string {
  const l = texteVisible(html, 400_000).split('\n').map((x) => x.trim()).filter(Boolean)
  const i = l.findIndex((x) => /(?<!\d)\d{5}\s+\p{Lu}[\p{L}'-]+/u.test(x) && x.length < 140)
  return i < 0 ? '' : l.slice(Math.max(0, i - 2), i + 1).join('\n').slice(0, 300)
}
/** « Just a moment… », « Accès refusé » : le site demande qui on est, il ne dit rien. */
const PORTE = /^(?:just a moment|un instant|attention required|access denied|acc[èe]s refus[ée]|are you a robot|robot check|403|404|error|erreur|page introuvable|connexion|log ?in|sign ?in)/i

/** Tout ce que la page dit ; l'image et les sous-titres restent à aller chercher (`srcImage`, `srcParoles`). Une fiche produit donne ses
 *  meilleures photos (`srcProduit`), jamais le logo ni le mauvais coloris. */
export function texteDeLaPage(html: string, lien: URL, ici: URL, vid: Objet | null, prix: (p: unknown, devise: unknown) => string): Omit<TexteLien, 'image' | 'paroles'> & { srcImage: string; srcProduit: string[]; srcParoles: string } {
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote), youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote), instagram = /(^|\.)instagram\.com$/.test(hote)
  const id = tiktok ? ici.pathname.match(/\/(?:video|photo)\/(\d+)/)?.[1] ?? '' : ''
  const m = metas(html), ld = donnees(html), r = recetteDeLaPage(html, ld)
  const variantes = indicesVariante(lien, ici), produits = ld.filter((o) => estDeType(o, 'Product')), p = choisirProduit(produits, variantes)
  const produit = p && (!variantes.length || preuveProduit(p, variantes) > 0) ? p : undefined
  const offre = produit ? ([produit.offers].flat()[0] as Objet | undefined) : undefined
  const tt = tiktok ? videoTiktok(html, id) : null, ig = instagram ? legendeInstagram(m) : null
  const photos = tt?.images?.length ? tt.images : instagram ? photosInstagram(html, ici.pathname.match(/\/(?:p|reel|tv)\/([\w-]+)/)?.[1] ?? '') : []
  const etablissement = ld.find((o) => RESTO.some((t) => estDeType(o, t))) ?? ld.find((o) => LIEU.some((t) => estDeType(o, t)) && !!o.name)
  const evt = ld.find((o) => [o['@type']].flat().some((t) => typeof t === 'string' && EVENEMENT.test(t)) && !!(o.startDate ?? o.checkinTime ?? o.startTime ?? o.reservationFor))
  const sujet = (evt?.reservationFor ?? evt) as Objet | undefined, ou = [sujet?.location ?? evt?.location].flat()[0] as Objet | string | undefined
  const titre = propre(r.nom, 120) || propre(produit?.name, 120) || (tiktok ? propre(tt?.titre, 120) : instagram ? '' : propre(vid?.title, 200) || propre(m.get('og:title') ?? m.get('twitter:title'), 200) || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200)).replace(/^\s*-?\s*YouTube$/i, '')
  const legende = tiktok ? (tt?.desc || String(vid?.title ?? '')) : youtube ? descriptionYoutube(html) : ig ? ig.legende : ''
  const range = r.ingredients.length > 0
  const page = tiktok || youtube || instagram || (range && r.etapes.length) || !html ? '' : texteUtile(html)
  // Une page produit peut omettre l'offre de son JSON-LD. Seul un prix actuel explicite et unique
  // (pas un ancien prix, ni un article associé) est alors assez fiable.
  const prixActuels = [...new Set([...page.matchAll(/\b(?:prix actuel|prix de vente)\s*:?\s*(\d{1,5}(?:[.,]\d{2})?)\s*€/gi)].map((m) => m[1].replace(',', '.')))]
  const typeProduit = !tiktok && !instagram && !youtube && !variantes.length && /^product$/i.test(m.get('og:type') ?? '') && !!titre && !PORTE.test(titre) && !etablissement && !range
  const menu = !tiktok && !youtube && !instagram && !produit && !etablissement && !range ? menuDeLaPage(html, titre, ici) : []
  // Certaines pages d'événements mettent par erreur le nom du lieu dans Event.name.
  // Le vrai titre affiché, non le nom du lieu, doit alors accompagner la date déjà structurée.
  const nomEvt = propre(sujet?.name ?? evt?.name, 120), nomLieuEvt = typeof ou === 'string' ? propre(ou, 120) : propre(ou?.name, 120)
  const titreVisible = !tiktok && !instagram && !youtube ? propre(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, ' '), 120) : ''
  const nomEvenement = nomLieuEvt && nomEvt.toLowerCase() === nomLieuEvt.toLowerCase() && titreVisible && !PORTE.test(titreVisible) ? titreVisible : nomEvt
  const tarif = prix(offre?.price ?? offre?.lowPrice ?? m.get('product:price:amount') ?? m.get('og:price:amount'), offre?.priceCurrency ?? m.get('product:price:currency') ?? m.get('og:price:currency'))
  const prixActuel = (produit || typeProduit) && !variantes.length && prixActuels.length === 1 ? prix(prixActuels[0], 'EUR') : ''
  return {
    site: hote, lien: ici.href, titre: PORTE.test(titre) ? '' : titre,
    auteur: propre(tt?.nom || ig?.auteur || vid?.author_name, 60),
    legende: (legende || (tiktok || youtube || instagram ? '' : m.get('og:description') || m.get('description') || '')).slice(0, 5000),
    ...(photos.length ? { photos } : {}),
    lieu: tt?.lieu ? { nom: tt.poi?.nom ?? '', adresse: tt.poi?.adresse ?? '' } : null,
    page,
    adresse: tiktok || youtube || instagram || !html ? '' : adresses(html),
    recette: range || r.etapes.length ? { nom: propre(r.nom, 120), ingredients: r.ingredients, etapes: r.etapes, parts: r.parts, minutes: minutesDe(r.objet?.totalTime) || minutesDe(r.objet?.prepTime) + minutesDe(r.objet?.cookTime) } : null,
    ...(menu.length ? { menu } : {}),
    produit: produit || typeProduit || m.get('product:price:amount') || m.get('og:price:amount') ? { nom: titreProduit(propre(produit?.name, 120) || propre(m.get('og:title'), 120)), prix: variantes.length && !produit ? '' : tarif || prixActuel } : null,
    endroit: etablissement ? { nom: propre(etablissement.name, 80), adresse: adresseDe(etablissement.address), genre: RESTO.some((t) => estDeType(etablissement, t)) ? 'resto' : 'lieu' } : null,
    evenement: evt ? {
      nom: nomEvenement, debut: propre(evt.checkinTime ?? sujet?.startDate ?? evt.startTime, 40), fin: propre(evt.checkoutTime ?? sujet?.endDate, 40),
      lieu: typeof ou === 'string' ? propre(ou, 160) : ou ? [propre(ou.name, 80), adresseDe(ou.address)].filter(Boolean).join(', ') : '',
      genre: String([evt['@type']].flat()[0] ?? ''),
    } : null,
    srcProduit: (produits.length || m.get('product:price:amount')) && !range ? imagesProduit(html, ici, produits, [m.get('og:image'), m.get('og:image:url'), m.get('twitter:image')].filter((x): x is string => !!x), variantes).slice(0, 3).map((c) => c.url) : [],
    srcImage: produits.length && !range ? '' : imageDe(r.objet?.image) || imageDe(etablissement?.image) || imageDe(produit?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000),
    srcParoles: tiktok ? sousTitresTiktok(html, id) : '',
  }
}
