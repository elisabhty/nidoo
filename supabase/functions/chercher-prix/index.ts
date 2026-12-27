// NIDOO — le code-barres d'un cadeau scanné en boutique (Elisa, 14 déc. : « on peut scanner aussi l'article en boutique ») : sa fiche
// dans des bases libres et gratuites (Open Food / Beauty / Products Facts ; pour un livre : la Bibliothèque nationale, Open Library et
// Google Livres), qui donnent le nom et une photo. Essayé en vrai le 27 déc. : sans clé, Google refuse presque toujours (« Quota exceeded »),
// et aucun livre n'était trouvé ; la BnF et Open Library répondent.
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

/** « Saint-Exupéry, Antoine de (1900-1944). Auteur du texte » → « Antoine de Saint-Exupéry ». */
export const auteurBnf = (t: string): string => {
  const [nom, prenom] = t.replace(/\s*\(.*$/, '').replace(/\.\s+\p{Lu}\p{Ll}{3,}.*$/u, '').split(',').map((x) => x.trim())
  return [prenom, nom].filter(Boolean).join(' ')
}
const sansXml = (t: string) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, '\'').replace(/&amp;/g, '&')
/** La notice de la BnF (Dublin Core) : « Le petit prince / texte et dessins de l'auteur, … » → le titre seul, puis l'auteur. */
export function livreBnf(xml: string): string {
  const champ = (n: string) => sansXml(xml.match(new RegExp(`<dc:${n}[^>]*>([\\s\\S]*?)</dc:${n}>`))?.[1] ?? '').replace(/\s+/g, ' ').trim()
  const titre = champ('title').split(/\s\/\s/)[0].replace(/\s*\[[^\]]*\]/g, '').trim()
  return titre ? [titre.charAt(0).toUpperCase() + titre.slice(1), auteurBnf(champ('creator'))].filter(Boolean).join(', ') : ''
}
/** La marque devant le nom, si elle apprend quelque chose : ni la société (« COCA-COLA SERVICES SA/NV »), ni une répétition. */
export function avecMarque(nom: string, marques: string): string {
  const plat = (t: string) => ` ${t.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^a-z0-9]+/g, ' ').trim()} `
  const l = marques.split(',').map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x && x.length < 31 && !/(?:^|\s)(?:sa\/nv|sas?|sarl|gmbh|ltd|inc|n\.?v|b\.?v|spa|services|groupe?)\.?(?:\s|$)/i.test(x)), n = plat(nom)
  // (« Ferrero, Nutella » : le nom dit déjà la marque)
  return !l.length || l.some((m) => n.includes(plat(m)) || plat(m).includes(n)) ? nom : `${l[0]} ${nom}`
}

/** La fiche d'un code-barres dans les bases libres (gratuites, sans clé) : un livre par son ISBN, sinon Open Food /
 *  Beauty / Products Facts. Chaque base a 3,5 s ; une base muette ou en panne ne compte pas. */
async function ficheLibre(code: string): Promise<Fiche | null> {
  const lire = async (url: string, texte = false): Promise<any> => {
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 3500)
    try {
      const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'NIDOO/1.0 (https://elisabhty.github.io/nidoo)', accept: texte ? 'application/xml' : 'application/json' } })
      return r.ok ? await (texte ? r.text() : r.json()) : null
    } catch {
      return null
    } finally {
      clearTimeout(minuterie)
    }
  }
  const https = (u: unknown) => (typeof u === 'string' && /^https?:\/\//.test(u) ? u.replace(/^http:/, 'https:') : null)
  if (/^97[89]\d{10}$/.test(code)) {
    const [google, bnf, ol] = await Promise.all([
      lire(`https://www.googleapis.com/books/v1/volumes?q=isbn:${code}&maxResults=1`),
      lire(`https://catalogue.bnf.fr/api/SRU?version=1.2&operation=searchRetrieve&query=${encodeURIComponent(`bib.isbn adj "${code}"`)}&recordSchema=dublincore&maximumRecords=1`, true),
      lire(`https://openlibrary.org/api/books?bibkeys=ISBN:${code}&format=json&jscmd=data`),
    ])
    const v = google?.items?.[0]?.volumeInfo, o = ol?.[`ISBN:${code}`]
    // (« J Rowling » → « J. Rowling »)
    const signe = (titre: unknown, auteur: unknown) => (propre(titre, 80) ? propre([propre(titre, 80), propre(auteur, 40).replace(/(^|\s)(\p{Lu})(?=\s)/gu, '$1$2.')].filter(Boolean).join(', '), 100) : '')
    // la BnF d'abord : c'est l'édition française, avec ses accents
    const nom = propre(livreBnf(String(bnf ?? '')), 100) || signe(v?.title, v?.authors?.[0]) || signe(o?.title, o?.authors?.[0]?.name)
    return nom ? { nom, image: https(v?.imageLinks?.thumbnail) ?? https(o?.cover?.medium) } : null
  }
  // un code qui commence par 2 est celui du magasin (le fromage à la coupe) : ailleurs, c'est un autre article
  if (/^2(?:\d{7}|\d{11,12})$/.test(code)) return null
  const essais: Promise<Fiche | null>[] = []
  for (const base of ['food', 'beauty', 'products'])
    essais.push(lire(`https://world.open${base}facts.org/api/v2/product/${code}.json?fields=product_name,product_name_fr,brands,image_front_url`).then((j) => {
      const p = j?.status === 1 ? j.product : null
      const nom = propre(p?.product_name_fr || p?.product_name, 80)
      if (!nom) return null
      return { nom: propre(avecMarque(nom, String(p.brands ?? '')), 100), image: https(p.image_front_url) }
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

  const cle = `code3|${code}`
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
