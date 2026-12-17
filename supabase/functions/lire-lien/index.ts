// NIDOO — « lire-lien » (Elisa, 9 déc.) : on colle un lien (une recette, une vidéo TikTok, Instagram ou YouTube, une
// fiche produit) et l'appli propose ce qu'on peut en faire : les ingrédients pour la liste de courses, ou le cadeau
// pour la wishlist. La fonction lit la page (et l'oEmbed des vidéos), garde ce qu'elle dit d'elle-même (les données
// « Recipe » ou « Product » des sites), puis demande à Gemini une liste propre, comme on l'écrirait à la main.
//
// La clé Gemini n'est jamais dans le code : le secret d'Edge Function GEMINI_CLE s'il existe, sinon le coffre de
// Supabase (Vault, « gemini_cle »), lu par public.cle_gemini() (clé de service seulement). Sans clé, la fonction rend
// quand même ce que la page dit d'elle-même.
//
// Le mode « apercu » (le Fil, 9 déc.) : le titre, l'auteur et la vignette d'un lien partagé (une vidéo TikTok, un
// lien court vm.tiktok.com, YouTube, Instagram, un site), sans IA. C'est le serveur qui va les chercher : le téléphone
// ne contacte jamais TikTok ou le site avant qu'on touche la carte.
//
// Le mode « recette » (Elisa, 9 déc. : « les recettes qu'on ajoutera seront dans un filtre à part ») : une recette
// TikTok, Instagram, YouTube ou d'un site devient une vraie recette de l'appli — ses ingrédients (par personne ou pour
// un plat entier), ses étapes au tutoiement avec leurs durées (les minuteurs du mode cuisine les lisent), son temps.
// Une vidéo sans recette écrite : on peut coller le texte à la main (« texte »), lu de la même façon.
//
// Le mode « envie » (Elisa, 9 déc. : « la wishlist devient votre boîte à envies, avec les cadeaux, les restaurants et
// les lieux à faire ») : un lien du Fil, une vidéo TikTok ou Instagram, devient un resto à tester, un lieu à visiter ou
// un cadeau, avec son nom et son adresse quand la vidéo les dit (dans sa légende, ou le lieu tagué sur TikTok).
//
// Un lien Google Maps ou Plans (Elisa, 16 déc.) : le nom et le point sont dans l'adresse où il mène (lieuCarte.ts) ; la rue
// et le genre (où manger, à faire) viennent d'OpenStreetMap, avec Photon, comme les lieux de l'agenda.
//
// Garde-fous : il faut être connecté (comme dans l'appli) ; 30 liens lus par heure et par personne, 1500 par jour en tout
// (120 et 6000 pour les aperçus) ; seulement http(s) vers des adresses publiques, 5 redirections, 8 s et 1,5 Mo par page ;
// une lecture gardée 7 jours, un aperçu 30 jours.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { adresseDuPoint, carteIntegree, estCarte, genreDuLieu, lieuDansLaPage, lieuDeLaCarte, lieuDuRepere, memeLieu, pointDuRepere, repereGoogle, villeDuPoint, type LieuCarte } from './lieuCarte.ts'
import { decoder, donnees, estDeType, ingredientSimple, recetteDeLaPage, texteUtile } from './pageRecette.ts'
import { choisirProduit, imageParasite, imagesProduit, indicesVariante, photoProduitValide, preuveProduit, titreProduit } from './imagesProduit.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

type Pour = 'courses' | 'wishlist'
type Article = { nom: string; qte: string }
type Cadeau = { nom: string; prix: string }
/** devine : les ingrédients habituels du plat nommé (la vidéo ne les donne pas) — l'appli invite à vérifier. */
type Resultat = { pour: Pour | 'rien'; titre: string; site: string; lien: string; image: string | null; articles: Article[]; cadeaux: Cadeau[]; via: 'ia' | 'page'; devine?: boolean }

const NAVIGATEUR = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const APERCU = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'
const BUREAU = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

// ───── Un lien sûr : http(s), une adresse publique ─────
function lienSur(brut: string): URL | null {
  let u: URL
  try {
    u = new URL(brut.trim())
  } catch {
    return null
  }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return null
  if (u.port && !['80', '443'].includes(u.port)) return null
  const h = u.hostname.toLowerCase()
  if (!h.includes('.') || h === 'localhost' || /\.(localhost|local|internal|lan|home|corp)$/.test(h) || h.startsWith('[')) return null
  const ip = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/)
  if (ip) {
    const [a, b] = [Number(ip[1]), Number(ip[2])]
    if (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)) return null
  }
  return u
}

async function lireAuPlus(r: Response, max: number): Promise<Uint8Array> {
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

/** Une page (ou une image), en suivant au plus 5 redirections, chacune vérifiée. `passe` : à chaque adresse traversée. */
async function chercher(u: URL, o: { ua?: string; accept?: string; max?: number; passe?: (u: URL) => void } = {}): Promise<{ url: URL; type: string; corps: Uint8Array } | null> {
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
      return null
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}

function enTexte(corps: Uint8Array, type: string): string {
  const tete = new TextDecoder('latin1').decode(corps.subarray(0, 3000))
  const charset = (type.match(/charset=([\w-]+)/i)?.[1] ?? tete.match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ?? 'utf-8').toLowerCase()
  try {
    return new TextDecoder(charset).decode(corps)
  } catch {
    return new TextDecoder().decode(corps)
  }
}

// ───── Ce que la page dit d'elle-même ─────
const propre = (s: unknown, max = 400) => (typeof s === 'string' ? decoder(s).replace(/\s+/g, ' ').trim().slice(0, max) : '')

function metas(html: string): Map<string, string> {
  const m = new Map<string, string>()
  for (const balise of html.match(/<meta\s[^>]*>/gi) ?? []) {
    const cle = balise.match(/\s(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase()
    const valeur = balise.match(/\scontent\s*=\s*"([^"]*)"/i)?.[1] ?? balise.match(/\scontent\s*=\s*'([^']*)'/i)?.[1]
    if (cle && valeur && !m.has(cle)) m.set(cle, decoder(valeur).trim())
  }
  return m
}

type Objet = Record<string, unknown>
const imageDe = (x: unknown): string => {
  if (typeof x === 'string') return x
  if (Array.isArray(x)) return imageDe(x[0])
  if (x && typeof x === 'object') return imageDe((x as Objet).url ?? (x as Objet).contentUrl)
  return ''
}

function texteVisible(html: string, max = 7000): string {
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
const descriptionYoutube = (html: string) => {
  const m = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)
  if (!m) return ''
  try {
    return (JSON.parse(`"${m[1]}"`) as string).slice(0, 4000)
  } catch {
    return ''
  }
}
/** Une vidéo (ou des photos) TikTok, dans la page : sa légende, son auteur, sa couverture. L'oEmbed de TikTok ne donne
 *  plus rien de tout ça (déc. 2026) ; la page d'un téléphone, si, dans ses données (« webapp.reflow.video.detail »). */
type Tiktok = { desc: string; pseudo: string; nom: string; image: string; photos: boolean; lieu: string }
function videoTiktok(html: string, id = ''): Tiktok {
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
      return { desc: s(item.desc), pseudo: s(item.author?.uniqueId), nom: s(item.author?.nickname), image, photos: !!item.imagePost, lieu }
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

async function oembed(point: string, lien: URL): Promise<Objet | null> {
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

async function imageEnDonnees(src: string, base: URL, max = 1_200_000, estProduit = false): Promise<string | null> {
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

// ───── Gemini : une liste propre, comme on l'écrirait à la main ─────
const CONSIGNE = `Tu aides une famille française à remplir sa liste de courses et sa liste de cadeaux (wishlist), à partir d'une page web : une recette, une vidéo TikTok, Instagram ou YouTube (sa légende, sa description), un article de blog ou une fiche produit.

Décide ce que la page permet :
- "courses" si on peut y lire une recette ou des ingrédients à acheter. Dans "articles", liste les ingrédients à acheter, un par élément :
  • "nom" : court, comme sur une liste de courses, en français, une majuscule, sans article ni détail de préparation (« Farine », « Œufs », « Crème fraîche épaisse », « Parmesan », « Citron vert », « Huile d'olive »).
  • "qte" : la quantité de la recette, simple (« 500 g », « 20 cl », « 3 », « 1 botte », « 2 c. à soupe ») ou "" si la page n'en dit rien. Les mesures américaines (cups, tbsp, tsp, oz, lb) deviennent des mesures françaises (g, cl, c. à soupe, c. à café).
  • N'invente rien qui ne soit pas dans la page. Pas d'ustensiles, pas d'eau du robinet. Regroupe les doublons (en additionnant les quantités quand c'est possible). Garde l'ordre de la recette.
  • Seule exception : une vidéo (ou un article) qui nomme clairement un plat sans en donner les ingrédients. Donne alors les ingrédients habituels de ce plat, sans quantités, et mets "devine" à true. Sinon "devine" vaut false.
- "wishlist" si la page présente un objet à acheter ou à offrir (un produit, une idée cadeau). Dans "cadeaux", le ou les produits : "nom" clair et court (marque et modèle si on les connaît, coloris seulement si confirmé ; retire les suffixes de boutique et répétitions comme « chaussures unisexe »), "prix" en euros comme « 29,99 € », ou "" si absent ou incertain.
- "rien" sinon (ou si la page est vide, bloquée, ou demande de se connecter).

"titre" : le nom de la recette ou du produit, court (60 caractères au plus), en français si possible, sans hashtag ni émoji.`

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    pour: { type: 'STRING', enum: ['courses', 'wishlist', 'rien'] },
    titre: { type: 'STRING' },
    devine: { type: 'BOOLEAN' },
    articles: { type: 'ARRAY', items: { type: 'OBJECT', properties: { nom: { type: 'STRING' }, qte: { type: 'STRING' } }, required: ['nom', 'qte'] } },
    cadeaux: { type: 'ARRAY', items: { type: 'OBJECT', properties: { nom: { type: 'STRING' }, prix: { type: 'STRING' } }, required: ['nom', 'prix'] } },
  },
  required: ['pour', 'titre', 'devine', 'articles', 'cadeaux'],
}
// les modèles changent : on essaie dans l'ordre, et on passe au suivant s'il est retiré (404) ou surchargé (429, 503)
const MODELES = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash', 'gemini-flash-latest']

let cle: string | null | undefined
async function cleGemini(): Promise<string | null> {
  if (cle) return cle
  const env = Deno.env.get('GEMINI_CLE')
  if (env) return (cle = env)
  const { data } = await admin.rpc('cle_gemini')
  cle = typeof data === 'string' && data.trim() ? data.trim() : null
  return cle
}

async function demanderGemini(contexte: string, prefere: Pour): Promise<{ pour: Pour | 'rien'; titre: string; devine: boolean; articles: Article[]; cadeaux: Cadeau[] } | null> {
  const k = await cleGemini()
  if (!k) return null
  const requete = (reflechir: boolean) =>
    JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${CONSIGNE}\n\n(Si les deux sont possibles, préfère « ${prefere} ».)\n\n--- LA PAGE ---\n${contexte}` }] }],
      // une extraction, pas un raisonnement : le moins de réflexion possible, pour répondre vite
      generationConfig: { temperature: 0.2, maxOutputTokens: 4096, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
    })
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const corps = requete(reflechir)
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 12000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: corps,
      })
      if (!r.ok) {
        const pourquoi = (await r.text().catch(() => '')).slice(0, 300)
        console.error('Gemini', modele, r.status, pourquoi)
        // un réglage que ce modèle ne connaît pas (la réflexion) : le même modèle, sans lui
        if (r.status === 400 && !reflechir && /thinking/i.test(pourquoi)) {
          reflechir = true
          n--
          continue
        }
        if (r.status === 400 || r.status === 401 || r.status === 403) return null
        continue // 404 (modèle retiré), 429 (quota), 5xx : on essaie le suivant
      }
      const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      const texte = d.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
      const v = JSON.parse(texte) as { pour?: string; titre?: string; devine?: boolean; articles?: Article[]; cadeaux?: Cadeau[] }
      const pour = v.pour === 'courses' || v.pour === 'wishlist' ? v.pour : 'rien'
      return {
        pour,
        titre: propre(v.titre, 80),
        devine: v.devine === true,
        articles: (v.articles ?? []).map((a) => ({ nom: propre(a.nom, 70), qte: propre(a.qte, 24) })).filter((a) => a.nom).slice(0, 40),
        cadeaux: (v.cadeaux ?? []).map((c) => ({ nom: propre(c.nom, 100), prix: propre(c.prix, 30) })).filter((c) => c.nom).slice(0, 10),
      }
    } catch (e) {
      console.error('Gemini', modele, String(e))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}

// ───── Une recette complète (le mode « recette ») ─────
const UNITES = ['g', 'kg', 'cl', 'ml', 'l', 'pce', 'tranche', 'gousse', 'botte', 'rouleau', 'boule', 'pot', 'cas', 'cac', 'aucune']
const CONSIGNE_RECETTE = `Tu aides une famille française à garder une recette dans son application de cuisine, à partir d'une page web
(un site de recettes, la légende d'une vidéo TikTok, Instagram ou YouTube) ou d'un texte collé à la main.

"assez" : true seulement si on peut vraiment cuisiner le plat avec ce qui est écrit (des ingrédients ET une façon de
faire, même courte). Une légende du genre « recette en vidéo 👇 » ou un simple titre : false (le reste n'a alors pas
d'importance). N'invente jamais d'ingrédient ni d'étape absents du texte ; tu peux seulement compléter une évidence
(« sel, poivre »).

"titre" : le nom du plat, court (50 caractères au plus), en français, une majuscule, sans hashtag ni émoji.
"emoji" : un seul émoji qui représente le plat.
"cat" : "quotidien" (plat de tous les jours), "weekend" (plat qui prend du temps), "entree" (entrée, apéro, salade,
soupe), "dessert" (dessert, gâteau, goûter, boisson sucrée) ou "fete" (plat de fête).
"plat" : true pour ce qui se fait en un plat entier qu'on partage (gâteau, tarte, quiche, cake, pizza, lasagnes au
plat) ; false pour ce qui se sert à l'assiette (pâtes, curry, salade, soupe…).
"parts" : pour combien de personnes (ou de parts) sont les quantités du texte ; 4 si le texte ne le dit pas.
"minutes" : le temps total, cuisson comprise. "difficulte" : "facile" ou "moyen".
"ingredients" : dans l'ordre de la recette, un par élément :
  • "nom" : comme sur une liste de courses, une majuscule, sans article (« Farine », « Œufs », « Crème fraîche
    épaisse », « Citron vert », « Huile d'olive ») ;
  • "qty" et "unit" : la quantité du texte pour "parts" personnes ; unit parmi g, kg, cl, ml, l, pce (à la pièce),
    tranche, gousse, botte, rouleau, boule, pot, cas (cuillère à soupe), cac (cuillère à café) ; les mesures
    américaines (cups, tbsp, tsp, oz, lb) deviennent g, cl, cas ou cac ; qty 0 et unit "aucune" si le texte n'en dit rien ;
  • "placard" : true pour ce qu'on a d'habitude chez soi (sel, poivre, huile, sucre, farine, épices, levure).
"etapes" : 3 à 12 étapes, chacune une seule action claire, au tutoiement et à l'impératif, comme « Fais revenir
l'oignon 5 min dans l'huile d'olive. » ou « Préchauffe le four à 180 °C. ». Chaque cuisson ou attente se dit avec
l'un de ces verbes, suivi de sa durée en chiffres, en « min » ou en « h » : « fais cuire 25 min au four », « fais
gratiner 10 min », « laisse mijoter 20 min », « laisse cuire 8 min », « laisse reposer 1h », « laisse lever 1h30 »,
« mets au frais 2h » (jamais « enfourne pour… » ni « 1 heure »). Pas de quantités (elles sont dans les ingrédients),
sauf une proportion utile ; ni hashtag, ni émoji, ni « abonne-toi ».`
const SCHEMA_RECETTE = {
  type: 'OBJECT',
  properties: {
    assez: { type: 'BOOLEAN' },
    titre: { type: 'STRING' },
    emoji: { type: 'STRING' },
    cat: { type: 'STRING', enum: ['quotidien', 'weekend', 'entree', 'dessert', 'fete'] },
    plat: { type: 'BOOLEAN' },
    parts: { type: 'INTEGER' },
    minutes: { type: 'INTEGER' },
    difficulte: { type: 'STRING', enum: ['facile', 'moyen'] },
    ingredients: { type: 'ARRAY', items: { type: 'OBJECT', properties: { nom: { type: 'STRING' }, qty: { type: 'NUMBER' }, unit: { type: 'STRING', enum: UNITES }, placard: { type: 'BOOLEAN' } }, required: ['nom', 'qty', 'unit', 'placard'] } },
    etapes: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['assez', 'titre', 'emoji', 'cat', 'plat', 'parts', 'minutes', 'difficulte', 'ingredients', 'etapes'],
}
type IngredientLu = { nom: string; qty: number; unit: string; placard: boolean }
type RecetteLue = { titre: string; emoji: string; cat: string; plat: boolean; parts: number; minutes: number; difficulte: 'facile' | 'moyen'; ingredients: IngredientLu[]; etapes: string[]; image: string | null; lien: string; site: string }

/** Gemini en JSON, avec un schéma : les modèles dans l'ordre, sans réflexion d'abord (une extraction, pas un problème). */
async function geminiJson(texte: string, schema: unknown, maxTokens: number): Promise<Record<string, unknown> | null> {
  const k = await cleGemini()
  if (!k) return null
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 20000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: texte }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens, responseMimeType: 'application/json', responseSchema: schema, ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
        }),
      })
      if (!r.ok) {
        const pourquoi = (await r.text().catch(() => '')).slice(0, 300)
        console.error('Gemini', modele, r.status, pourquoi)
        if (r.status === 400 && !reflechir && /thinking/i.test(pourquoi)) {
          reflechir = true
          n--
          continue
        }
        if (r.status === 400 || r.status === 401 || r.status === 403) return null
        continue
      }
      const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      return JSON.parse(d.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '') as Record<string, unknown>
    } catch (e) {
      console.error('Gemini', modele, String(e))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}

async function lireRecette(lien: URL | null, colle: string): Promise<RecetteLue | { erreur: string }> {
  let contexte = ''
  let imageSrc = ''
  let ici = lien
  let duSite: (ReturnType<typeof recetteDeLaPage> & { titre: string }) | null = null
  const hote = lien ? lien.hostname.replace(/^www\./, '').toLowerCase() : ''
  if (lien) {
    const tiktok = /(^|\.)tiktok\.com$/.test(hote)
    const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
    const instagram = /(^|\.)instagram\.com$/.test(hote)
    const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
    ici = page?.url ?? lien
    const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
    const m = metas(html)
    const site = recetteDeLaPage(html)
    const recette = site.objet
    const tt = tiktok ? videoTiktok(html, idTiktok(ici)) : null
    let vid = youtube ? await oembed('https://www.youtube.com/oembed', lien) : null
    if (!vid && ((tiktok && !tt?.desc) || youtube || instagram || !html)) vid = await oembed('https://noembed.com/embed', lien)
    const titre = propre(recette?.name, 120) || m.get('og:title') || propre(vid?.title, 120) || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120)
    const description = m.get('og:description') || m.get('description') || ''
    const legende = tiktok ? propre(tt?.desc, 4000) || propre(vid?.title, 4000) : youtube ? descriptionYoutube(html) : ''
    const { ingredients, etapes: pas } = site
    duSite = { ...site, titre }
    imageSrc = imageDe(recette?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000)
    contexte = [
      `Site : ${hote}`,
      titre && `Titre : ${titre}`,
      description && `Description : ${propre(description, 1500)}`,
      legende && `Légende de la vidéo :\n${legende}`,
      ingredients.length && `Ingrédients (donnés par le site) :\n${ingredients.map((i) => `- ${i}`).join('\n')}`,
      site.parts && `Portions : ${site.parts}`,
      pas.length && `Étapes (données par le site) :\n${pas.filter(Boolean).slice(0, 30).map((e, i) => `${i + 1}. ${e}`).join('\n')}`,
      // ce que le site n'a pas rangé (les étapes, parfois) se lit dans la page
      (!ingredients.length || !pas.length) && !legende && html && `Texte de la page (extrait) :\n${texteUtile(html)}`,
    ].filter(Boolean).join('\n\n')
    if (!titre && !description && !legende && !ingredients.length && !html && !colle) return { erreur: 'page' }
  }
  if (colle) contexte = `${contexte}\n\nTexte de la recette, collé par la famille :\n${colle}`.trim()
  const [v, image] = await Promise.all([
    geminiJson(`${CONSIGNE_RECETTE}\n\n--- LA RECETTE ---\n${contexte.slice(0, 16000)}`, SCHEMA_RECETTE, 6000),
    imageSrc && ici ? imageEnDonnees(imageSrc, ici) : Promise.resolve(null),
  ])
  if (!v) {
    // l'IA ne répond pas : la recette telle que le site la donne, si elle est complète
    if (!duSite?.ingredients.length || !duSite.etapes.length) return { erreur: 'indisponible' }
    const minutes = String(duSite.objet?.totalTime ?? duSite.objet?.cookTime ?? '').match(/^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?/)
    return {
      titre: propre(duSite.nom || duSite.titre, 60) || 'Ma recette', emoji: '🍽️', cat: 'quotidien', plat: false,
      parts: Math.max(1, Math.min(24, Number(duSite.parts.match(/\d+/)?.[0]) || 4)),
      minutes: Math.max(5, Math.min(24 * 60, (Number(minutes?.[1]) || 0) * 60 + (Number(minutes?.[2]) || 0) || 30)),
      difficulte: 'facile', ingredients: duSite.ingredients.map(ingredientSimple).filter((i) => i.nom).slice(0, 40), etapes: duSite.etapes.map((e) => e.slice(0, 400)).slice(0, 14),
      image, lien: ici?.href ?? '', site: hote,
    }
  }
  if (v.assez !== true) return { erreur: 'pas-assez', image: image ?? null, titre: propre(v.titre, 60) } as { erreur: string }
  const ingredients = (Array.isArray(v.ingredients) ? v.ingredients : [])
    .map((x) => x as Partial<IngredientLu>)
    .map((i) => ({ nom: propre(i.nom, 60), qty: Math.max(0, Math.min(100000, Number(i.qty) || 0)), unit: UNITES.includes(String(i.unit)) && i.unit !== 'aucune' ? String(i.unit) : '', placard: i.placard === true }))
    .filter((i) => i.nom)
    .slice(0, 40)
  const etapes = (Array.isArray(v.etapes) ? v.etapes : []).map((e) => propre(e, 400)).filter(Boolean).slice(0, 14)
  if (!ingredients.length || !etapes.length) return { erreur: 'pas-assez' }
  return {
    titre: propre(v.titre, 60) || 'Ma recette',
    emoji: propre(v.emoji, 8) || '🍽️',
    cat: ['quotidien', 'weekend', 'entree', 'dessert', 'fete'].includes(String(v.cat)) ? String(v.cat) : 'quotidien',
    plat: v.plat === true,
    parts: Math.max(1, Math.min(24, Math.round(Number(v.parts) || 4))),
    minutes: Math.max(5, Math.min(24 * 60, Math.round(Number(v.minutes) || 30))),
    difficulte: v.difficulte === 'moyen' ? 'moyen' : 'facile',
    ingredients,
    etapes,
    image,
    lien: ici?.href ?? '',
    site: hote,
  }
}

// ───── Une envie : un resto, un lieu à faire, ou un cadeau (le mode « envie ») ─────
const CONSIGNE_ENVIE = `Une famille française garde dans son application ses envies communes : des restaurants à tester, des lieux à
faire (sorties, visites, balades, activités, hôtels, voyages) et des cadeaux. On te donne ce qu'on sait d'un lien qu'un
proche a partagé (souvent une vidéo TikTok ou Instagram, parfois un site). Dis de quoi il s'agit.

"genre" : "resto" pour un endroit où manger ou boire (restaurant, café, brunch, boulangerie, pâtisserie, bar, glacier,
food truck) ; "lieu" pour un endroit à visiter ou une activité (musée, expo, parc, plage, hôtel, spa, balade, ville,
spectacle, atelier) ; "cadeau" pour un objet à acheter ou à offrir ; "recette" pour une recette de cuisine à refaire chez
soi ; "rien" si on ne sait pas (une vidéo drôle, rien de précis).
"titre" : pour un resto ou un lieu, son nom propre tel quel (« Le Petit Cambodge », « Musée d'Orsay ») ; s'il n'est pas
nommé, une description courte (« Rooftop avec vue sur la tour Eiffel »). Pour un cadeau, l'objet (marque et modèle si on
les connaît). 60 caractères au plus, sans hashtag ni émoji.
"adresse" : l'adresse, la rue ou le quartier écrits (« 20 rue Alibert », « Le Marais »), sinon "".
"ville" : la ville ou la région (« Paris 10e », « Lyon », « Bretagne »), sinon "". N'invente jamais une adresse ni une
ville qui ne sont pas écrites ou taguées.
"prix" : pour un cadeau, son prix en euros s'il est écrit (« 29,99 € »), sinon "".
"autres" : si la vidéo présente plusieurs restos ou lieux (un top, une sélection : « mes 3 brunchs préférés »), le
premier va dans les champs ci-dessus et les suivants ici, dans l'ordre, chacun avec son "genre" ("resto" ou "lieu"), son
"titre", son "adresse" et sa "ville" (mêmes règles) ; 7 au plus. Sinon []. Une page qui parle surtout d'un seul
endroit n'a pas d'"autres" : les adresses citées en passant, ou dans des liens vers d'autres articles, ne comptent pas.`
const SCHEMA_ENVIE = {
  type: 'OBJECT',
  properties: {
    genre: { type: 'STRING', enum: ['resto', 'lieu', 'cadeau', 'recette', 'rien'] },
    titre: { type: 'STRING' },
    adresse: { type: 'STRING' },
    ville: { type: 'STRING' },
    prix: { type: 'STRING' },
    autres: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { genre: { type: 'STRING', enum: ['resto', 'lieu'] }, titre: { type: 'STRING' }, adresse: { type: 'STRING' }, ville: { type: 'STRING' } }, required: ['genre', 'titre', 'adresse', 'ville'] },
    },
  },
  required: ['genre', 'titre', 'adresse', 'ville', 'prix', 'autres'],
}
type Endroit = { genre: 'resto' | 'lieu'; titre: string; adresse: string; lat: number | null; lon: number | null }
type EnvieLue = { genre: 'resto' | 'lieu' | 'cadeau' | 'rien'; titre: string; adresse: string; prix: string; image: string | null; lien: string; site: string; lat: number | null; lon: number | null; liste: Endroit[]; recette?: boolean }

// (l'adresse exacte et le point sur la carte : retrouvés par l'appli, avec Photon, comme les lieux de l'agenda)
const unique = (ou: string[]) => ou.filter((x, i) => ou.findIndex((y) => y.toLowerCase().includes(x.toLowerCase())) === i).join(', ')

// ───── Un lieu de Google Maps ou de Plans ─────
async function photon(chemin: string): Promise<Parameters<typeof memeLieu>[0]> {
  const ctrl = new AbortController()
  const minuterie = setTimeout(() => ctrl.abort(), 5000)
  try {
    const r = await fetch(`https://photon.komoot.io/${chemin}`, { signal: ctrl.signal, headers: { accept: 'application/json' } })
    if (!r.ok) {
      await r.body?.cancel().catch(() => undefined)
      return []
    }
    const d = (await r.json()) as { features?: Parameters<typeof memeLieu>[0] }
    return Array.isArray(d.features) ? d.features : []
  } catch {
    return []
  } finally {
    clearTimeout(minuterie)
  }
}

type LieuLu = LieuCarte & { image: string | null; categorie: string; lien: string; repere: string | null }
/** Ce que dit un lien de carte. Google ne répond pas pareil à tout le monde, et un lien ne dit pas toujours tout : à un
 *  iPhone, le lien court donne la vraie adresse (à un ordinateur, une page vide : c'était la panne du 17 déc.) ; aux aperçus
 *  de liens, la page se présente. Si le nom manque encore, il est sur la carte à intégrer. Une lecture qui ne donne rien ne
 *  gêne pas les autres. */
async function lireCarte(lien: URL): Promise<LieuLu | null> {
  const lus: Record<'adresse' | 'carte' | 'titre' | 'page', LieuCarte | null> = { adresse: null, carte: null, titre: null, page: null }
  let repere = repereGoogle(lien)
  let fin = lien
  let photo: { src: string; de: URL } | null = null
  let categorie = ''
  const vues: string[] = []
  const voir = (u: URL) => {
    const l = lieuDeLaCarte(u)
    const a = lus.adresse
    if (l) lus.adresse = { titre: a?.titre || l.titre, adresse: a?.adresse || l.adresse, lat: a?.lat ?? l.lat, lon: a?.lon ?? l.lon }
    repere ??= repereGoogle(u)
    if (estCarte(u) && (l || repereGoogle(u))) fin = u
  }
  const ouvrir = async (u: URL, ua: string) => {
    const page = await chercher(u, { ua, max: 900_000, passe: voir })
    if (!page) return
    const html = enTexte(page.corps, page.type)
    vues.push(`${page.url.hostname}${page.url.pathname.slice(0, 14)} ${html.length}`)
    const m = metas(html)
    // « Ten Belles · 10 Rue de la Grange aux Belles, 75010 Paris »
    const [nom, ...rue] = (m.get('og:title') ?? propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 200)).replace(/\s+[-–·]\s+(?:Google Maps|Plans|Apple Maps)$/i, '').split(' · ').map((x) => propre(x, 160))
    if (nom && !/google|^(?:plans|apple maps|maps|avant d|before you|sign in|connexion|erreur|error)/i.test(nom)) {
      lus.titre ??= { titre: nom.slice(0, 80), adresse: nomEtRue(rue), lat: null, lon: null }
      categorie ||= propre(m.get('og:description'), 120)
      const src = m.get('og:image') ?? ''
      // le logo de Google Maps, ou un bout de carte, n'est pas la photo du lieu
      if (src && !/staticmap|gstatic|\/maps\/vt/.test(src)) photo ??= { src, de: page.url }
    }
    if (repere) lus.carte ??= lieuDuRepere(html, repere)
    lus.page ??= lieuDansLaPage(html)
  }
  voir(lien)
  await Promise.all([ouvrir(lien, NAVIGATEUR), ouvrir(lien, APERCU)])
  const nomme = () => lus.adresse?.titre || lus.carte?.titre || lus.titre?.titre || lus.page?.titre || ''
  if (!nomme()) await Promise.all([repere ? ouvrir(carteIntegree(repere), NAVIGATEUR) : null, ouvrir(fin, BUREAU)])
  const tous = [lus.adresse, lus.carte, lus.titre, lus.page]
  const ou = tous.find((l) => l && l.lat !== null && l.lon !== null)
  const titre = nomme()
  const adresse = tous.map((l) => l?.adresse).find(Boolean) ?? ''
  console.log(titre ? 'carte lue' : 'carte muette', Object.entries(lus).filter(([, l]) => l?.titre).map(([k]) => k).join('+') || '-', repere ? 'repere' : 'sans repere', vues.join(' | '))
  if (!titre && !adresse && !ou && !repere) return null
  const vue = photo as { src: string; de: URL } | null
  return { titre, adresse, lat: ou?.lat ?? null, lon: ou?.lon ?? null, image: vue ? await imageEnDonnees(vue.src, vue.de) : null, categorie, lien: fin.href, repere }
}
const nomEtRue = (rue: string[]) => rue.join(', ').replace(/,\s*France$/i, '').slice(0, 160)

/** Le lieu partagé devient un resto ou une sortie : sa rue et son genre, retrouvés sur la carte. */
async function envieDeLaCarte(lien: URL): Promise<EnvieLue | { erreur: string }> {
  const l = await lireCarte(lien)
  if (!l) return { erreur: 'carte' }
  const ou = l.lat !== null && l.lon !== null ? { lat: l.lat, lon: l.lon } : null
  // sans point écrit quelque part : celui de son identifiant, bon pour la ville
  const vers = ou ?? (l.repere ? pointDuRepere(l.repere) : null)
  const pres = vers ? `&lat=${vers.lat}&lon=${vers.lon}` : ''
  const [memes, autour] = await Promise.all([
    l.titre ? photon(`api/?q=${encodeURIComponent([l.titre, ou ? '' : l.adresse].filter(Boolean).join(', '))}&lang=fr&limit=8${pres}`) : Promise.resolve([]),
    vers && !l.adresse ? photon(`reverse?lang=fr&limit=3${pres}`) : Promise.resolve([]),
  ])
  const trouve = memeLieu(memes, l.titre, vers, ou || !l.adresse ? 300 : 5000, l.adresse)
  const autourDuPoint = ou ? adresseDuPoint(autour) : villeDuPoint(autour)
  if (!l.titre && !l.adresse && !autourDuPoint) return { erreur: 'carte' }
  let genre: EnvieLue['genre'] = genreDuLieu([l.categorie, l.titre], trouve?.cle, trouve?.valeur) ?? 'rien'
  if (genre === 'rien' && l.titre) {
    // ni la carte ni le nom ne le disent : Gemini connaît peut-être l'endroit (il ne choisit que le genre, rien d'autre)
    const v = await geminiJson(`${CONSIGNE_ENVIE}\n\n--- LE LIEN ---\nUn lieu partagé depuis Google Maps : ${l.titre}${l.adresse ? `, ${l.adresse}` : ''}`, SCHEMA_ENVIE, 400)
    if (v?.genre === 'resto' || v?.genre === 'lieu') genre = v.genre
  }
  return {
    genre,
    titre: l.titre.slice(0, 60),
    adresse: l.adresse || (trouve && /\d/.test(trouve.adresse) ? trouve.adresse : '') || autourDuPoint || trouve?.adresse || '',
    prix: '',
    image: l.image,
    lien: l.lien,
    site: lien.hostname.replace(/^www\./, '').toLowerCase(),
    lat: ou?.lat ?? trouve?.lat ?? null,
    lon: ou?.lon ?? trouve?.lon ?? null,
    liste: [],
  }
}

async function lireEnvie(lien: URL): Promise<EnvieLue | { erreur: string }> {
  if (estCarte(lien)) return envieDeLaCarte(lien)
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
  const instagram = /(^|\.)instagram\.com$/.test(hote)
  const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
  const ici = page?.url ?? lien
  const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  const m = metas(html)
  const ld = donnees(html)
  const produit = ld.find((o) => estDeType(o, 'Product'))
  const etablissement = ld.find((o) => ['Restaurant', 'FoodEstablishment', 'CafeOrCoffeeShop', 'LocalBusiness', 'TouristAttraction', 'Museum', 'Hotel', 'Place'].some((t) => estDeType(o, t)))
  const tt = tiktok ? videoTiktok(html, idTiktok(ici)) : null
  let vid = youtube ? await oembed('https://www.youtube.com/oembed', lien) : null
  if (!vid && ((tiktok && !tt?.desc) || youtube || instagram || !html)) vid = await oembed('https://noembed.com/embed', lien)
  const titre = propre(etablissement?.name, 120) || propre(produit?.name, 120) || m.get('og:title') || propre(vid?.title, 120) || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120)
  const description = m.get('og:description') || m.get('description') || ''
  const legende = tiktok ? propre(tt?.desc, 3000) || propre(vid?.title, 3000) : youtube ? descriptionYoutube(html) : ''
  const adresseSite = (() => {
    const a = etablissement?.address as Objet | string | undefined
    if (!a) return ''
    if (typeof a === 'string') return propre(a, 160)
    return [a.streetAddress, a.postalCode, a.addressLocality].map((x) => propre(x, 80)).filter(Boolean).join(' ')
  })()
  const offre = produit ? ([produit.offers].flat()[0] as Objet | undefined) : undefined
  const prixSite = prixLisible(offre?.price ?? offre?.lowPrice ?? m.get('product:price:amount'), offre?.priceCurrency ?? m.get('product:price:currency'))
  if (!titre && !description && !legende && !html) return { erreur: 'page' }
  const contexte = [
    `Site : ${hote}`,
    titre && `Titre : ${titre}`,
    (tt?.nom || vid?.author_name) && `Compte : ${propre(tt?.nom || vid?.author_name, 80)}${tt?.pseudo ? ` (@${tt.pseudo})` : ''}`,
    tt?.lieu && `Lieu tagué sur la vidéo : ${tt.lieu}`,
    adresseSite && `Adresse donnée par le site : ${adresseSite}`,
    description && `Description : ${propre(description, 1500)}`,
    legende && `Légende de la vidéo :\n${legende}`,
    prixSite && `Prix donné par le site : ${prixSite}`,
    !legende && html && `Texte de la page (extrait) :\n${texteVisible(html, 4000)}`,
  ].filter(Boolean).join('\n\n')
  const imageSrc = imageDe(etablissement?.image) || imageDe(produit?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000)
  const [v, image] = await Promise.all([
    geminiJson(`${CONSIGNE_ENVIE}\n\n--- LE LIEN ---\n${contexte.slice(0, 9000)}`, SCHEMA_ENVIE, 1600),
    imageSrc ? imageEnDonnees(imageSrc, ici) : Promise.resolve(null),
  ])
  const genre = v && ['resto', 'lieu', 'cadeau'].includes(String(v.genre)) ? (v.genre as EnvieLue['genre']) : 'rien'
  const premierTitre = (v && propre(v.titre, 60)) || titreProduit(propre(titre, 60)) || ''
  const lieu = genre === 'resto' || genre === 'lieu'
  const brut: { genre: 'resto' | 'lieu'; titre: string; adresse: string }[] = []
  if (lieu && v) {
    brut.push({ genre, titre: premierTitre, adresse: (unique([propre(v.adresse, 100), propre(v.ville, 60)].filter(Boolean)) || adresseSite).slice(0, 160) })
    for (const a of (Array.isArray(v.autres) ? v.autres : []).slice(0, 7) as Objet[]) {
      const t = propre(a.titre, 60)
      if (t && !brut.some((b) => simple(b.titre) === simple(t))) brut.push({ genre: a.genre === 'lieu' ? 'lieu' : 'resto', titre: t, adresse: unique([propre(a.adresse, 100), propre(a.ville, 60)].filter(Boolean)).slice(0, 160) })
    }
  }
  const liste: Endroit[] = brut.map((b) => ({ ...b, lat: null, lon: null }))
  return {
    genre,
    titre: premierTitre,
    adresse: liste[0]?.adresse ?? '',
    prix: genre === 'cadeau' ? prixSite || (v ? propre(v.prix, 30) : '') : '',
    image,
    lien: ici.href,
    site: hote,
    lat: liste[0]?.lat ?? null,
    lon: liste[0]?.lon ?? null,
    liste: liste.length > 1 ? liste : [],
    // une recette n'est pas une envie : l'appli propose de l'ajouter aux recettes
    ...(genre === 'rien' && (v?.genre === 'recette' || ld.some((o) => estDeType(o, 'Recipe'))) ? { recette: true } : {}),
  }
}

const prixLisible = (p: unknown, devise: unknown): string => {
  const n = Number(String(p ?? '').replace(',', '.'))
  if (!Number.isFinite(n) || n <= 0) return ''
  const d = typeof devise === 'string' && /^[A-Z]{3}$/.test(devise) ? devise : 'EUR'
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: d }).format(n)
  } catch {
    return `${n} €`
  }
}

// ───── Lire un lien ─────
async function lire(lien: URL, prefere: Pour): Promise<Resultat | { erreur: string }> {
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
  const instagram = /(^|\.)instagram\.com$/.test(hote)

  // un resto ou un spa dans une liste de cadeaux : le nom du lieu
  if (estCarte(lien)) {
    const l = await lireCarte(lien)
    if (!l?.titre) return { erreur: 'page' }
    const nom = l.titre.slice(0, 80)
    return { site: hote, lien: l.lien, image: l.image, pour: prefere === 'wishlist' ? 'wishlist' : 'rien', titre: nom, articles: [], cadeaux: prefere === 'wishlist' ? [{ nom, prix: '' }] : [], via: 'page' }
  }

  // Instagram ne montre sa légende qu'aux aperçus de liens ; YouTube en dit plus à un ordinateur
  const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
  const ici = page?.url ?? lien
  const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  const m = metas(html)
  const ld = donnees(html)
  const { objet: recette, ingredients, parts } = recetteDeLaPage(html, ld)
  const variantes = indicesVariante(lien, ici)
  const produits = ld.filter((o) => estDeType(o, 'Product'))
  const produit = choisirProduit(produits, variantes)
  const produitConfirme = !!produit && (!variantes.length || preuveProduit(produit, variantes) > 0)
  // TikTok : ses données dans la page ; YouTube : son oEmbed ; sinon celui de noembed.com, qui les relaie
  const tt = tiktok ? videoTiktok(html, idTiktok(ici)) : null
  let vid = youtube ? await oembed('https://www.youtube.com/oembed', lien) : null
  if (!vid && ((tiktok && !tt?.desc) || youtube || instagram || !html)) vid = await oembed('https://noembed.com/embed', lien)

  const titrePage = propre(recette?.name, 120) || propre(produitConfirme ? produit?.name : undefined, 120) || m.get('og:title') || m.get('twitter:title') || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120) || propre(vid?.title, 120)
  const description = m.get('og:description') || m.get('description') || m.get('twitter:description') || ''
  const legende = tiktok ? propre(tt?.desc, 3000) || propre(vid?.title, 3000) : youtube ? descriptionYoutube(html) : ''
  const offre = produit ? [produit.offers].flat()[0] as Objet | undefined : undefined
  const prixProduit = variantes.length && !produitConfirme ? '' : prixLisible(offre?.price ?? offre?.lowPrice ?? m.get('product:price:amount') ?? m.get('og:price:amount'), offre?.priceCurrency ?? m.get('product:price:currency') ?? m.get('og:price:currency'))
  const imageSrc = imageDe(recette?.image) || imageDe(produit?.image) || tt?.image || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || propre(vid?.thumbnail_url, 2000)
  // Les vidéos et les recettes conservent leurs vignettes ; pour les produits, une variante non confirmée
  // reste sans photo plutôt que d'afficher le logo ou le mauvais coloris.
  const ficheProduit = !recette && !ingredients.length && !tiktok && !youtube && !instagram
  const candidates = ficheProduit ? imagesProduit(html, ici, produits, [m.get('og:image'), m.get('og:image:url'), m.get('twitter:image')].filter((x): x is string => !!x), variantes) : []
  const imageProduit = async () => {
    // Les trois meilleures photos, en parallèle : vitesse bornée, priorité conservée, aucun choix inventé par l'IA.
    const photos = await Promise.all(candidates.slice(0, 3).map(c => imageEnDonnees(c.url, ici, 1_200_000, true)))
    return photos.find(p => !!p) ?? null
  }
  const contexteVariante = variantes.map(v => {
    const pos = html.toLowerCase().indexOf(v.valeur.toLowerCase())
    return pos < 0 ? '' : texteVisible(html.slice(Math.max(0, pos - 400), pos + 700), 700)
  }).filter(Boolean).join('\n').slice(0, 1500)

  if (!titrePage && !description && !legende && !ingredients.length && !html) return { erreur: 'page' }

  const contexte = [
    `Site : ${hote}`,
    titrePage && `Titre : ${titrePage}`,
    variantes.length && `Variante demandée : ${variantes.map(v => v.valeur).join(', ')}. Ne pas inventer le coloris ni le prix ; privilégie les données du style demandé.`,
    contexteVariante && `Contexte de la variante : ${contexteVariante}`,
    (tt?.nom || vid?.author_name) && `Auteur : ${propre(tt?.nom || vid?.author_name, 80)}`,
    description && `Description : ${propre(description, 1500)}`,
    legende && `Légende de la vidéo :\n${legende}`,
    ingredients.length && `Ingrédients (donnés par le site) :\n${ingredients.map((i) => `- ${i}`).join('\n')}`,
    parts && `Portions : ${parts}`,
    produitConfirme && produit && `Produit (donné par le site) : ${propre(produit.name, 160)}${prixProduit ? ` — ${prixProduit}` : ''}`,
    !ingredients.length && html && `Texte de la page (extrait) :\n${texteUtile(html)}`,
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 14000)

  const [ia, image] = await Promise.all([demanderGemini(contexte, prefere), ficheProduit ? imageProduit() : imageSrc ? imageEnDonnees(imageSrc, ici) : Promise.resolve(null)])
  // Une redirection marchande peut retirer le paramètre de coloris : conserver le lien partagé qui le contient.
  const base = { site: hote, lien: indicesVariante(lien).length ? lien.href : ici.href, image }
  if (ia && (ia.pour !== 'rien' || (!ingredients.length && !produit))) {
    // le prix donné par le site passe avant celui que l'IA a lu dans le texte
    const cadeaux = ia.cadeaux.map((c, i) => ({ ...c, nom: titreProduit(c.nom) || c.nom, prix: i === 0 && prixProduit ? prixProduit : c.prix }))
    return { ...base, pour: ia.pour, titre: ia.pour === 'wishlist' ? titreProduit(ia.titre || titrePage) || titrePage : ia.titre || titrePage, articles: ia.articles, cadeaux, via: 'ia', devine: ia.pour === 'courses' && ia.devine }
  }
  // sans IA : ce que la page dit d'elle-même (l'appli comprend « 200 g de farine » toute seule)
  if (ingredients.length) return { ...base, pour: 'courses', titre: propre(titrePage, 80), articles: ingredients.map((i) => ({ nom: i, qte: '' })), cadeaux: [], via: 'page' }
  if (produit || prefere === 'wishlist') {
    const nom = titreProduit(propre(produitConfirme ? produit?.name : undefined, 100) || propre(titrePage, 100))
    if (nom) return { ...base, pour: 'wishlist', titre: propre(nom, 80), articles: [], cadeaux: [{ nom, prix: prixProduit }], via: 'page' }
  }
  return { ...base, pour: 'rien', titre: propre(titrePage, 80), articles: [], cadeaux: [], via: 'page' }
}

// ───── Un aperçu pour le Fil : titre, auteur, vignette — sans IA ─────
type Apercu = { titre: string; auteur: string; image: string | null; lien: string }
const sansRequete = (u: URL) => {
  const v = new URL(u.href)
  v.search = ''
  v.hash = ''
  return v
}
const sansHashtags = (s: string) => s.replace(/(^|\s)#[\p{L}\p{N}_.]+/gu, ' ').replace(/\s+/g, ' ').trim()
const SOCIAUX = /(^|\.)(instagram\.com|instagr\.am|facebook\.com|fb\.watch|x\.com|twitter\.com|threads\.net)$/
// le titre d'une page d'accueil (« TikTok - Make Your Day ») ne dit rien du lien
const GENERIQUE = /^(tiktok|instagram|youtube|facebook|x|twitter|threads|spotify)(\s*[-–|:].*)?$/i
const idTiktok = (u: URL) => u.pathname.match(/\/(?:video|photo)\/(\d+)/)?.[1] ?? ''
const sansEmojisAuBord = (s: string) => s.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+|[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, '')
const simple = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

function idYoutube(u: URL): string | null {
  const h = u.hostname.replace(/^(www|m)\./, '').toLowerCase()
  const id = h === 'youtu.be' ? u.pathname.split('/')[1] : u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/)?.[1]
  return id && /^[\w-]{11}$/.test(id) ? id : null
}

const PLAN_DE = (u: URL) => (/apple/.test(u.hostname) ? 'Plans' : 'Google Maps')

async function apercu(lien: URL): Promise<Apercu | { erreur: string }> {
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const yt = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote) ? idYoutube(lien) : null
  let titre = ''
  let auteur = ''
  let imageSrc = ''
  let ici = lien

  if (estCarte(lien)) {
    const l = await lireCarte(lien)
    if (!l?.titre && !l?.adresse) return { erreur: 'page' }
    return { titre: l.titre || l.adresse, auteur: PLAN_DE(lien), image: l.image, lien: l.lien }
  }
  if (tiktok) {
    // la page d'un téléphone (un lien court vm.tiktok.com y mène tout seul) : la légende, l'auteur, la couverture
    const page = await chercher(lien, { ua: NAVIGATEUR })
    if (page) {
      ici = page.url
      const v = videoTiktok(enTexte(page.corps, page.type), idTiktok(ici))
      // le pseudo de l'adresse d'abord : la page en cite d'autres (suggestions, commentaires)
      const pseudo = propre(ici.pathname.match(/^\/@([^/]+)/)?.[1], 60) || propre(v.pseudo, 60)
      auteur = pseudo ? `@${pseudo}` : propre(v.nom, 60)
      titre = sansEmojisAuBord(sansHashtags(propre(v.desc, 400))) || (auteur && v.image ? `${v.photos || /\/photo\//.test(ici.pathname) ? 'Photos' : 'Vidéo'} de ${auteur}` : '')
      imageSrc = propre(v.image, 3000)
    }
  } else if (yt) {
    const o = (await oembed('https://www.youtube.com/oembed', lien)) ?? (await oembed('https://noembed.com/embed', lien))
    titre = propre(o?.title, 300)
    auteur = propre(o?.author_name, 60)
    imageSrc = `https://i.ytimg.com/vi/${yt}/mqdefault.jpg`
  }

  if (!titre && !imageSrc) {
    // les réseaux ne montrent leurs balises qu'aux aperçus de liens ; un site, à un téléphone
    const page = await chercher(lien, { ua: SOCIAUX.test(hote) || tiktok ? APERCU : NAVIGATEUR, max: 500_000 })
    if (page) {
      ici = page.url
      const html = /html|xml/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
      const m = metas(html)
      titre = m.get('og:title') || m.get('twitter:title') || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 300)
      imageSrc = m.get('og:image:secure_url') || m.get('og:image') || m.get('og:image:url') || m.get('twitter:image') || m.get('twitter:image:src') || ''
      const tiktokNom = titre.match(/TikTok\s*·\s*(.+)$/)
      if (tiktok && tiktokNom) {
        auteur = auteur || propre(tiktokNom[1], 60)
        titre = ''
      }
      // « Prénom on Instagram: "la légende" », « Prénom sur X : « … » »
      const reseau = titre.match(/^(.+?) (?:on|sur) (?:Instagram|X|Twitter|Threads|Facebook)\s*:\s*["“«]?\s*([\s\S]*?)\s*["”»]?\s*$/i)
      if (reseau) {
        auteur = propre(reseau[1], 60)
        titre = reseau[2] || `Publication de ${auteur}`
      } else {
        const site = propre(m.get('og:site_name'), 60)
        if (site && !simple(hote).includes(simple(site)) && !simple(site).includes(simple(hote.split('.')[0]))) auteur = site
      }
      titre = sansHashtags(propre(titre, 400))
    }
    if (!titre && !imageSrc) {
      const o = await oembed('https://noembed.com/embed', lien)
      titre = sansHashtags(propre(o?.title, 300))
      auteur = auteur || propre(o?.author_name, 60)
      imageSrc = propre(o?.thumbnail_url, 3000)
    }
  }
  if (GENERIQUE.test(titre)) titre = ''
  const image = imageSrc ? await imageEnDonnees(imageSrc, ici, 900_000) : null
  if (!titre && !image) return { erreur: 'page' }
  return { titre: propre(titre, 200), auteur, image, lien: ici.href }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { url?: string; pour?: string; mode?: string; texte?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'lien' }, 400)
  }
  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const compter = (genre: string) =>
    Promise.all([
      admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user!.id).eq('genre', genre).gte('at', heure),
      admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', genre).gte('at', jour),
    ]).then(([moi, tous]) => [moi.count ?? 0, tous.count ?? 0])

  if (corps.mode === 'recette') {
    // un lien, un texte collé, ou les deux (le texte complète une vidéo qui n'en dit pas assez)
    const colle = String(corps.texte ?? '').replace(/\s+\n/g, '\n').trim().slice(0, 8000)
    const brut = String(corps.url ?? '').trim()
    const lienR = brut ? lienSur(brut.slice(0, 2000)) : null
    if (brut && !lienR) return rendre({ erreur: 'lien' }, 400)
    if (!lienR && colle.length < 20) return rendre({ erreur: 'lien' }, 400)
    if (lienR) lienR.hash = ''
    const cleR = lienR && !colle ? `recette1|${lienR.href}` : null
    if (cleR) {
      const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleR).maybeSingle()
      if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)
    }
    const [moi, tous] = await compter('lire')
    if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })
    const r = await lireRecette(lienR, colle)
    if ('erreur' in r) return rendre(r, 422)
    if (cleR) await admin.from('liens_cache').upsert({ cle: cleR, resultat: r, at: new Date().toISOString() })
    return rendre(r)
  }

  const lien = lienSur(String(corps.url ?? '').slice(0, 2000))
  if (!lien) return rendre({ erreur: 'lien' }, 400)
  lien.hash = ''

  if (corps.mode === 'envie') {
    const cleE = `envie3|${lien.href}`
    const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleE).maybeSingle()
    if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)
    const [moi, tous] = await compter('lire')
    if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })
    const r = await lireEnvie(lien)
    if ('erreur' in r) return rendre(r, 422)
    if (r.genre !== 'rien' || (estCarte(lien) && r.titre)) await admin.from('liens_cache').upsert({ cle: cleE, resultat: r, at: new Date().toISOString() })
    return rendre(r)
  }

  if (corps.mode === 'apercu') {
    // déjà vu (par un proche, ou tout à l'heure) : tout de suite, sans compter
    // (les lieux de Google Maps, lus autrement depuis le 16 déc. : les anciens « Google Maps » gardés ne servent plus)
    const cle = `${estCarte(lien) ? 'apercu2' : 'apercu'}|${lien.href}`
    const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cle).maybeSingle()
    if (vu && Date.now() - Date.parse(vu.at) < 30 * 86400000) return rendre(vu.resultat)
    const [moi, tous] = await compter('apercu')
    if (moi >= 120 || tous >= 6000) return rendre({ erreur: 'limite' }, 429)
    await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'apercu' })
    const a = await apercu(lien)
    if ('erreur' in a) return rendre(a, 422)
    await admin.from('liens_cache').upsert({ cle, resultat: a, at: new Date().toISOString() })
    return rendre(a)
  }

  const prefere: Pour = corps.pour === 'wishlist' ? 'wishlist' : 'courses'
  // déjà lu (par un proche, ou tout à l'heure) : tout de suite, sans compter
  const cleCache = `v2|${prefere}|${lien.href}`
  const { data: garde } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleCache).maybeSingle()
  if (garde && Date.now() - Date.parse(garde.at) < 7 * 86400000 && (garde.resultat as Resultat).via === 'ia') return rendre(garde.resultat)

  const [moi, tous] = await compter('lire')
  if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })

  const r = await lire(lien, prefere)
  if ('erreur' in r) return rendre(r, 422)
  // gardée seulement si Gemini a répondu (une panne passagère ne reste pas 7 jours)
  if (r.pour !== 'rien' && r.via === 'ia') await admin.from('liens_cache').upsert({ cle: cleCache, resultat: r, at: new Date().toISOString() })
  return rendre(r)
})
