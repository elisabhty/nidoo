// NIDOO — chercher sur internet le prix d'un cadeau (Elisa, 14 déc. : « on peut chercher sur internet le prix ? »).
// Dans « Nouvelle envie », un lien TikTok donne le nom et la photo, rarement le prix : un bouton « Chercher » demande
// ici le prix public en France. Gemini cherche avec Google (l'outil google_search) et répond sur une ligne, qu'on
// relit ; une réponse qui ne s'appuie sur aucune recherche est écartée (pas de prix inventé).
//
// La clé Gemini n'est jamais dans le code : le secret GEMINI_CLE s'il existe, sinon le coffre de Supabase (Vault,
// « gemini_cle »), lu par public.cle_gemini(), comme pour lire-lien.
// Le code-barres d'un article scanné en boutique (Elisa, 14 déc. : « on peut scanner aussi l'article en boutique ») passe
// par ici aussi ({ code }) : on cherche d'abord sa fiche dans des bases libres et gratuites (Open Food / Beauty /
// Products Facts, Google Livres pour un ISBN), qui donnent le nom et une photo ; sinon Gemini cherche le code sur le web.
// Le prix est ensuite cherché comme pour un nom. Sans prix trouvé, on rend quand même le nom.
// Garde-fous : il faut être connecté ; 20 recherches par heure et par personne, 150 par jour en tout (la recherche
// Google est comptée à part par Google) ; un prix trouvé est gardé 7 jours, un article reconnu avec son prix 30 jours.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })
const propre = (t: unknown, max: number) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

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

type Trouve = { prix: string; montant: number; marchand: string }

/** « 1 299,00 », « 34.5 », « 1.299,00 » → un nombre. */
function nombre(t: string): number {
  // (les espaces, insécables compris ; la ponctuation de fin de phrase ne fait pas partie du montant)
  let s = t.replace(/[\s\u00a0\u202f]/g, '').replace(/[.,]+$/, '')
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')
  else s = s.replace(',', '.')
  return Number(s)
}

type Reponse = { texte: string; source: string }

/** Une question posée à Gemini avec la recherche Google ; une réponse qui ne s'appuie sur aucune recherche est écartée. */
async function demander(consigne: string): Promise<Reponse | { erreur: 'cle' | 'recherche' }> {
  const k = await cleGemini()
  if (!k) return { erreur: 'cle' }
  for (const modele of MODELES) {
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 25000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: consigne }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
        }),
      })
      if (!r.ok) {
        console.error('Gemini prix', modele, r.status, (await r.text().catch(() => '')).slice(0, 300))
        if (r.status === 401 || r.status === 403) return { erreur: 'cle' }
        continue
      }
      const j = await r.json()
      const candidat = j?.candidates?.[0]
      const texte = ((candidat?.content?.parts ?? []) as { text?: string }[]).map((p) => p.text ?? '').join(' ')
      // une réponse sans recherche (de mémoire) ne vaut rien pour un prix
      const ancre = candidat?.groundingMetadata
      const cherche = (ancre?.groundingChunks?.length ?? 0) > 0 || (ancre?.webSearchQueries?.length ?? 0) > 0
      if (!cherche) {
        console.error('Gemini prix', modele, 'sans recherche', texte.slice(0, 120))
        continue
      }
      return { texte, source: String(ancre?.groundingChunks?.[0]?.web?.title ?? '') }
    } catch (e) {
      console.error('Gemini prix', modele, String(e).slice(0, 200))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return { erreur: 'recherche' }
}

/** Le prix écrit dans une réponse (« PRIX: 34,00 | MARCHAND: Sephora ») ; null s'il n'y en a pas de plausible. */
function prixDans(r: Reponse): Trouve | null {
  const m = r.texte.match(/PRIX\s*:\s*([0-9][0-9\s\u00a0\u202f.,]*)/i)
  if (!m) return null
  const n = nombre(m[1])
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return null
  const marchand = propre((r.texte.match(/MARCHAND\s*:\s*([^|\n]+)/i)?.[1] ?? r.source).replace(/[*_`]/g, ''), 40)
  return { prix: new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n), montant: Math.round(n * 100) / 100, marchand: /^inconnu/i.test(marchand) ? '' : marchand }
}

async function chercher(nom: string): Promise<Trouve | null | { erreur: 'cle' | 'recherche' }> {
  const r = await demander(`Cherche sur le web le prix public actuel, en France et en euros, de ce produit : « ${nom} ».
Regarde des sites marchands français (le site de la marque, Sephora, Amazon.fr, Fnac, Darty, Decathlon…). Prends le format standard du produit, neuf, hors promotion passagère.
Réponds sur UNE seule ligne, exactement sous cette forme, sans rien d'autre :
PRIX: <montant en euros, avec deux décimales, par exemple 34,00> | MARCHAND: <nom du site>
Si tu ne trouves pas de prix fiable pour ce produit précis, réponds exactement : PRIX: inconnu`)
  return 'erreur' in r ? r : prixDans(r)
}

type Fiche = { nom: string; image: string | null }

/** La fiche d'un code-barres dans les bases libres (gratuites, sans clé) : un livre par son ISBN, sinon Open Food /
 *  Beauty / Products Facts. Chaque base a 3,5 s ; une base muette ou en panne ne compte pas. */
async function ficheLibre(code: string): Promise<Fiche | null> {
  const lire = async (url: string): Promise<any> => {
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 3500)
    try {
      const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'NIDOO/1.0 (https://elisabhty.github.io/nidoo)', accept: 'application/json' } })
      return r.ok ? await r.json() : null
    } catch {
      return null
    } finally {
      clearTimeout(minuterie)
    }
  }
  const https = (u: unknown) => (typeof u === 'string' && /^https?:\/\//.test(u) ? u.replace(/^http:/, 'https:') : null)
  const essais: Promise<Fiche | null>[] = []
  if (/^97[89]\d{10}$/.test(code))
    essais.push(lire(`https://www.googleapis.com/books/v1/volumes?q=isbn:${code}&maxResults=1`).then((j) => {
      const v = j?.items?.[0]?.volumeInfo
      const titre = propre(v?.title, 80)
      return titre ? { nom: propre([titre, Array.isArray(v.authors) ? v.authors[0] : ''].filter(Boolean).join(', '), 100), image: https(v.imageLinks?.thumbnail) } : null
    }))
  for (const base of ['food', 'beauty', 'products'])
    essais.push(lire(`https://world.open${base}facts.org/api/v2/product/${code}.json?fields=product_name,product_name_fr,brands,image_front_url`).then((j) => {
      const p = j?.status === 1 ? j.product : null
      const nom = propre(p?.product_name_fr || p?.product_name, 80)
      if (!nom) return null
      const marque = propre(String(p.brands ?? '').split(',')[0], 30)
      return { nom: marque && !nom.toLowerCase().includes(marque.toLowerCase()) ? `${marque} ${nom}` : nom, image: https(p.image_front_url) }
    }))
  return (await Promise.all(essais)).find((f) => f) ?? null
}

type Produit = { nom: string; prix: string; montant: number | null; marchand: string; image: string | null }
const INCONNU: Produit = { nom: '', prix: '', montant: null, marchand: '', image: null }

/** L'article d'un code-barres : sa fiche libre et son prix cherché par son nom, sinon le code cherché sur le web. */
async function identifier(code: string): Promise<Produit | { erreur: 'cle' | 'recherche' }> {
  const fiche = await ficheLibre(code)
  if (fiche) {
    const p = await chercher(fiche.nom)
    // le nom est acquis : sans prix (rien trouvé, clé sans recherche Google), on le rend quand même
    return { ...INCONNU, ...fiche, ...(p && !('erreur' in p) ? p : {}) }
  }
  const r = await demander(`Cherche sur le web le produit dont le code-barres (EAN ou GTIN) est exactement « ${code} ».
Donne son nom commercial court (la marque puis le produit, 80 caractères au plus) et son prix public actuel en France, en euros, neuf.
Réponds sur UNE seule ligne, exactement sous cette forme, sans rien d'autre :
NOM: <marque et produit> | PRIX: <montant avec deux décimales, par exemple 34,00, ou inconnu> | MARCHAND: <nom du site, ou inconnu>
Si aucune page ne mentionne ce code précis, n'invente rien et réponds exactement : NOM: inconnu`)
  if ('erreur' in r) return r
  const nom = propre((r.texte.match(/NOM\s*:\s*([^|\n]+)/i)?.[1] ?? '').replace(/[*_`«»"]/g, ''), 100)
  if (!nom || /^inconnu/i.test(nom)) return INCONNU
  return { ...INCONNU, nom, ...(prixDans(r) ?? {}) }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { nom?: string; code?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'nom' }, 400)
  }
  // le nom du cadeau, sans guillemets ni retours à la ligne (il part dans la consigne)
  const nom = propre(String(corps.nom ?? '').replace(/[«»"“”\n\r]/g, ' '), 120)
  // ou le code-barres d'un article : 8, 12, 13 ou 14 chiffres
  const code = String(corps.code ?? '').replace(/\D/g, '')
  const parCode = /^(\d{8}|\d{12,14})$/.test(code)
  if (!parCode && nom.length < 3) return rendre({ erreur: 'nom' }, 400)

  const cleCache = parCode ? `code1|${code}` : `prix1|${nom.toLowerCase()}`
  const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleCache).maybeSingle()
  if (vu && Date.now() - Date.parse(vu.at) < (parCode ? 30 : 7) * 86400000) return rendre(vu.resultat)

  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'prix').gte('at', heure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'prix').gte('at', jour),
  ]).then((x) => x.map((y) => y.count ?? 0))
  if (moi >= 20 || tous >= 150) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'prix' })

  if (parCode) {
    const p = await identifier(code)
    if ('erreur' in p) return rendre(p, 502)
    // un article reconnu avec son prix est gardé 30 jours ; sans prix, on recherchera la prochaine fois
    if (p.nom && p.prix) await admin.from('liens_cache').upsert({ cle: cleCache, resultat: p, at: new Date().toISOString() })
    return rendre(p)
  }
  const r = await chercher(nom)
  if (r && 'erreur' in r) return rendre(r, 502)
  if (!r) return rendre({ prix: '', montant: null, marchand: '' })
  await admin.from('liens_cache').upsert({ cle: cleCache, resultat: r, at: new Date().toISOString() })
  return rendre(r)
})
