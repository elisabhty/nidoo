// NIDOO — chercher sur internet le prix d'un cadeau (Elisa, 14 déc. : « on peut chercher sur internet le prix ? »).
// Dans « Nouvelle envie », un lien TikTok donne le nom et la photo, rarement le prix : un bouton « Chercher » demande
// ici le prix public en France. Gemini cherche avec Google (l'outil google_search) et répond sur une ligne, qu'on
// relit ; une réponse qui ne s'appuie sur aucune recherche est écartée (pas de prix inventé).
//
// La clé Gemini n'est jamais dans le code : le secret GEMINI_CLE s'il existe, sinon le coffre de Supabase (Vault,
// « gemini_cle »), lu par public.cle_gemini(), comme pour lire-lien.
// Garde-fous : il faut être connecté ; 20 recherches par heure et par personne, 150 par jour en tout (la recherche
// Google est comptée à part par Google) ; un prix trouvé est gardé 7 jours.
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

async function chercher(nom: string): Promise<Trouve | null | { erreur: 'cle' | 'recherche' }> {
  const k = await cleGemini()
  if (!k) return { erreur: 'cle' }
  const consigne = `Cherche sur le web le prix public actuel, en France et en euros, de ce produit : « ${nom} ».
Regarde des sites marchands français (le site de la marque, Sephora, Amazon.fr, Fnac, Darty, Decathlon…). Prends le format standard du produit, neuf, hors promotion passagère.
Réponds sur UNE seule ligne, exactement sous cette forme, sans rien d'autre :
PRIX: <montant en euros, avec deux décimales, par exemple 34,00> | MARCHAND: <nom du site>
Si tu ne trouves pas de prix fiable pour ce produit précis, réponds exactement : PRIX: inconnu`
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
      const m = texte.match(/PRIX\s*:\s*([0-9][0-9\s\u00a0\u202f.,]*)/i)
      if (!m) return null
      const n = nombre(m[1])
      if (!Number.isFinite(n) || n <= 0 || n > 100000) return null
      const marchand = propre((texte.match(/MARCHAND\s*:\s*([^|\n]+)/i)?.[1] ?? ancre?.groundingChunks?.[0]?.web?.title ?? '').replace(/[*_`]/g, ''), 40)
      return { prix: new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n), montant: Math.round(n * 100) / 100, marchand }
    } catch (e) {
      console.error('Gemini prix', modele, String(e).slice(0, 200))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return { erreur: 'recherche' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { nom?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'nom' }, 400)
  }
  // le nom du cadeau, sans guillemets ni retours à la ligne (il part dans la consigne)
  const nom = propre(String(corps.nom ?? '').replace(/[«»"“”\n\r]/g, ' '), 120)
  if (nom.length < 3) return rendre({ erreur: 'nom' }, 400)

  const cleCache = `prix1|${nom.toLowerCase()}`
  const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleCache).maybeSingle()
  if (vu && Date.now() - Date.parse(vu.at) < 7 * 86400000) return rendre(vu.resultat)

  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'prix').gte('at', heure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'prix').gte('at', jour),
  ]).then((x) => x.map((y) => y.count ?? 0))
  if (moi >= 20 || tous >= 150) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'prix' })

  const r = await chercher(nom)
  if (r && 'erreur' in r) return rendre(r, 502)
  if (!r) return rendre({ prix: '', montant: null, marchand: '' })
  await admin.from('liens_cache').upsert({ cle: cleCache, resultat: r, at: new Date().toISOString() })
  return rendre(r)
})
