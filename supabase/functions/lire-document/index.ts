// NIDOO — « lire-document » (Elisa, 11 déc. : « le billet, ça peut être une photo, un document, un QR code… pareil dans
// la Wishlist ») : ce qui n'est pas un lien. Une photo ou une capture d'écran (un billet, une affiche, une confirmation,
// un produit en vitrine), un PDF (un billet électronique, une réservation), ou un texte collé (l'e-mail de confirmation)
// devient un événement de l'agenda pré-rempli, ou une envie (un resto, une sortie, un cadeau). Gemini lit le document et
// n'invente jamais une date, une heure, un lieu ou un prix qui ne sont pas écrits.
// Et une recette (Elisa, 15 déc.) : la page d'un livre, une fiche écrite à la main, un PDF ; jusqu'à 4 images, les pages
// d'une même recette (« fichiers »). Ses règles sont dans recette.ts.
//
// Les mêmes garde-fous que « lire-evenement » : il faut être connecté ; 30 lectures par heure et par personne, 1500 par
// jour en tout (le même compteur, liens_lus « lire ») ; un fichier de 7 Mo au plus (l'appli réduit les photos avant).
// Rien n'est gardé : ni le fichier, ni ce qu'on en a lu. La clé Gemini : le secret GEMINI_CLE, sinon le coffre.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { CONSIGNE_RECETTE, recette, SCHEMA_RECETTE } from './recette.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

const MODELES = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash', 'gemini-flash-latest']
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf']
let cle: string | null | undefined

async function cleGemini(): Promise<string | null> {
  if (cle) return cle
  const env = Deno.env.get('GEMINI_CLE')
  if (env) return (cle = env)
  const { data } = await admin.rpc('cle_gemini')
  cle = typeof data === 'string' && data.trim() ? data.trim() : null
  return cle
}

type Partie = { text: string } | { inline_data: { mime_type: string; data: string } }
async function geminiJson(parties: Partie[], schema: unknown, maxTokens: number, delai = 30000): Promise<Record<string, unknown> | null> {
  const k = await cleGemini()
  if (!k) return null
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), delai)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: parties }],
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
        if (r.status === 401 || r.status === 403) return null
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

const propre = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '')
const jourValide = (s: unknown) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : '')
const heureValide = (s: unknown) => {
  const m = typeof s === 'string' ? s.match(/^(\d{1,2})[:h](\d{2})/) : null
  return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : ''
}
const sansEmojisAuBord = (s: string) => s.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+|[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/gu, '')

// ───── Un événement de l'agenda ─────
const CONSIGNE_EVENEMENT = (aujourdhui: string) => `Une famille française note ses sorties et ses rendez-vous dans l'agenda
de son application. Un proche te montre un document : la photo ou la capture d'écran d'un billet, d'une affiche, d'une
confirmation de réservation, d'un faire-part, d'une convocation, un billet électronique en PDF, ou le texte d'un e-mail de
confirmation. Dis ce qu'il faut écrire dans l'agenda. Nous sommes le ${aujourdhui}.

"genre" : "sortie" (concert, spectacle, expo, cinéma, match, parc, visite, festival), "repas" (restaurant, brunch,
réservation à table), "activite" (atelier, cours, stage, sport), "vacances" (voyage, train, avion, hôtel, séjour,
location), "evenement" (fête, mariage, anniversaire, salon, marché, soirée), "rdv" (rendez-vous médical ou administratif,
convocation), "rien" si ce n'est pas un événement.
"titre" : un nom court, comme on l'écrirait dans un agenda (« Concert d'Angèle », « Expo Monet », « Dîner au Petit
Cambodge », « Train pour Lyon », « Mariage de Léa et Tom ») ; 50 caractères au plus, sans émoji, sans la date.
"date" : le jour de début, au format AAAA-MM-JJ, seulement s'il est écrit. Si l'année manque, la prochaine fois que ce jour
arrive. Rien d'écrit : "".
"heure" : l'heure de début HH:MM si elle est écrite (le départ d'un train, l'ouverture des portes à défaut), sinon "".
"date_fin" et "heure_fin" : la fin si elle est écrite (un séjour, un festival, l'arrivée d'un train), sinon "".
"lieu" : le nom du lieu puis la ville (« Zénith, Paris », « Gare de Lyon, Paris »), sinon "". N'invente jamais une date,
une heure ni un lieu qui ne sont pas écrits.
"note" : une ligne utile si elle est écrite (numéro de réservation ou de dossier, voiture et place, porte, placement, à
apporter), sinon "".`
const SCHEMA_EVENEMENT = {
  type: 'OBJECT',
  properties: {
    genre: { type: 'STRING', enum: ['sortie', 'repas', 'activite', 'vacances', 'evenement', 'rdv', 'rien'] },
    titre: { type: 'STRING' },
    date: { type: 'STRING' },
    heure: { type: 'STRING' },
    date_fin: { type: 'STRING' },
    heure_fin: { type: 'STRING' },
    lieu: { type: 'STRING' },
    note: { type: 'STRING' },
  },
  required: ['genre', 'titre', 'date', 'heure', 'date_fin', 'heure_fin', 'lieu', 'note'],
}
const GENRES_EVENEMENT = ['sortie', 'repas', 'activite', 'vacances', 'evenement', 'rdv']

function evenement(v: Record<string, unknown>) {
  const genre = GENRES_EVENEMENT.includes(String(v.genre)) ? String(v.genre) : 'rien'
  return {
    genre,
    titre: sansEmojisAuBord(propre(v.titre, 50)),
    date: jourValide(v.date),
    heure: heureValide(v.heure),
    date_fin: jourValide(v.date_fin),
    heure_fin: heureValide(v.heure_fin),
    lieu: propre(v.lieu, 160),
    note: propre(v.note, 200),
    image: null,
    lien: '',
    site: '',
  }
}

// ───── Une envie : un resto, une sortie, un cadeau ─────
const CONSIGNE_ENVIE = `Une famille française garde ses envies dans son application : les restos à tester, les sorties à
faire (un musée, un parc, une expo, une balade, une activité), et les cadeaux qu'on aimerait recevoir. Un proche te montre
une photo, une capture d'écran (une publication Instagram, une fiche produit, une carte de restaurant, une affiche, une
vitrine), un PDF ou un texte. Dis ce que c'est.

"genre" : "resto" (restaurant, café, brunch, bar, boulangerie), "lieu" (une sortie : musée, parc, expo, spectacle, plage,
balade, activité), "cadeau" (un objet, un livre, un jouet, un vêtement, un produit qu'on peut acheter), "rien" si ce n'est
rien de tout ça.
"titre" : le nom du resto, du lieu ou du produit, court (« Holybelly », « Musée d'Orsay », « Lego Fleurs sauvages »), 60
caractères au plus, sans émoji.
"adresse" : l'adresse ou au moins la ville si elle est écrite ou visible, sinon "". Pour un cadeau : "".
"prix" : le prix s'il est écrit (« 29,99 € »), sinon "". N'invente jamais un nom, une adresse ni un prix.`
const SCHEMA_ENVIE = {
  type: 'OBJECT',
  properties: {
    genre: { type: 'STRING', enum: ['resto', 'lieu', 'cadeau', 'rien'] },
    titre: { type: 'STRING' },
    adresse: { type: 'STRING' },
    prix: { type: 'STRING' },
  },
  required: ['genre', 'titre', 'adresse', 'prix'],
}
function envie(v: Record<string, unknown>) {
  const genre = ['resto', 'lieu', 'cadeau'].includes(String(v.genre)) ? String(v.genre) : 'rien'
  return { genre, titre: sansEmojisAuBord(propre(v.titre, 60)), adresse: genre === 'cadeau' ? '' : propre(v.adresse, 160), prix: propre(v.prix, 30), image: null, lien: '', site: '' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)
  if (Number(req.headers.get('content-length') ?? 0) > 10_000_000) return rendre({ erreur: 'gros' }, 413)

  type Fichier = { type?: string; donnees?: string }
  let corps: { pour?: string; texte?: string; fichier?: Fichier; fichiers?: Fichier[] }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'document' }, 400)
  }
  const pour = corps.pour === 'envie' ? 'envie' : corps.pour === 'evenement' ? 'evenement' : corps.pour === 'recette' ? 'recette' : null
  if (!pour) return rendre({ erreur: 'document' }, 400)
  const texte = typeof corps.texte === 'string' ? corps.texte.slice(0, 12000).trim() : ''
  // une recette peut tenir sur plusieurs pages ; un billet ou une envie, un seul fichier
  const fichiers = (pour === 'recette' && Array.isArray(corps.fichiers) ? corps.fichiers.slice(0, 4) : [corps.fichier])
    .map((f) => ({ type: String(f?.type ?? '').toLowerCase(), donnees: typeof f?.donnees === 'string' ? f.donnees : '' }))
    .filter((f) => f.donnees)
  if (fichiers.some((f) => !TYPES.includes(f.type) || !/^[A-Za-z0-9+/=]+$/.test(f.donnees.slice(0, 200)))) return rendre({ erreur: 'document' }, 400)
  if (fichiers.reduce((n, f) => n + f.donnees.length, 0) > 9_400_000) return rendre({ erreur: 'gros' }, 413)
  if (!fichiers.length && (pour === 'recette' || texte.length < 8)) return rendre({ erreur: 'document' }, 400)

  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'lire').gte('at', heure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'lire').gte('at', jour),
  ]).then(([a, b]) => [a.count ?? 0, b.count ?? 0])
  if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })

  const images: Partie[] = fichiers.map((f) => ({ inline_data: { mime_type: f.type, data: f.donnees } }))
  if (pour === 'recette') {
    const v = await geminiJson([...images, { text: CONSIGNE_RECETTE }], SCHEMA_RECETTE, 6000, 45000)
    if (!v) return rendre({ erreur: 'indisponible' }, 503)
    const r = recette(v, fichiers.length)
    return r ? rendre(r) : rendre({ erreur: 'pas-assez' }, 422)
  }

  const aujourdhui = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })
  const consigne = pour === 'evenement' ? CONSIGNE_EVENEMENT(aujourdhui) : CONSIGNE_ENVIE
  const parties: Partie[] = [...images]
  parties.push({ text: `${consigne}${texte ? `\n\n--- LE TEXTE ${images.length ? '(lu dans un QR code ou ajouté) ' : ''}---\n${texte}` : ''}` })
  const v = await geminiJson(parties, pour === 'evenement' ? SCHEMA_EVENEMENT : SCHEMA_ENVIE, 900)
  if (!v) return rendre({ erreur: 'indisponible' }, 503)
  return rendre(pour === 'evenement' ? evenement(v) : envie(v))
})
