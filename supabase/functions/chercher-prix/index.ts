// NIDOO — le code-barres d'un cadeau scanné en boutique (Elisa, 14 déc. : « on peut scanner aussi l'article en boutique ») : sa fiche
// dans des bases libres et gratuites (Open Food / Beauty / Products Facts, Google Livres pour un ISBN), qui donnent le nom et une photo.
//
// Sans IA depuis le 27 déc. (Elisa : « on enlève Gemini de l'appli complète ») : le prix n'est plus cherché sur internet. Il se remplit
// quand il est écrit sur la page du lien, ou dit dans la vidéo (lire-lien) ; ces bases ne le connaissent pas.
// Garde-fous : il faut être connecté ; 20 recherches par heure et par personne, 1500 par jour en tout ; une fiche gardée 30 jours.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })
const propre = (t: unknown, max: number) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, max)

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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { code?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'nom' }, 400)
  }
  // 8, 12, 13 ou 14 chiffres ; une appli pas encore à jour qui envoie un nom : pas de prix trouvé
  const code = String(corps.code ?? '').replace(/\D/g, '')
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return rendre({ prix: '', montant: null, marchand: '' })

  const cle = `code2|${code}`
  const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cle).maybeSingle()
  if (vu && Date.now() - Date.parse(vu.at) < 30 * 86400000) return rendre(vu.resultat)

  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'prix').gte('at', heure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'prix').gte('at', jour),
  ]).then((x) => x.map((y) => y.count ?? 0))
  if (moi >= 20 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'prix' })

  const fiche = await ficheLibre(code)
  const r = { nom: fiche?.nom ?? '', prix: '', montant: null, marchand: '', image: fiche?.image ?? null }
  if (fiche) await admin.from('liens_cache').upsert({ cle, resultat: r, at: new Date().toISOString() })
  return rendre(r)
})
