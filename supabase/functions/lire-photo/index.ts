// NIDOO — « lire-photo » (Elisa, 9 déc. : « créer mon personnage depuis une photo ») : on choisit une photo de soi à
// l'étape « Ton personnage », et l'appli propose la figurine en feutrine qui lui ressemble le plus. Gemini regarde la
// photo et dit seulement ce qui sert à choisir parmi nos figurines : le style, la tranche d'âge, les cheveux, la peau
// (une des cinq teintes de la galerie) et les lunettes. On ne fabrique pas de nouvelle image : la figurine reste une des
// nôtres, avec ses habits, ses peaux et ses couleurs de cheveux, et tout reste modifiable.
//
// La photo n'est ni gardée ni journalisée : elle part chez Gemini pour cette seule lecture, puis elle est oubliée.
// La clé Gemini n'est jamais dans le code : le secret GEMINI_CLE s'il existe, sinon le coffre (Vault, « gemini_cle »).
// Garde-fous : il faut être connecté (le compte invisible de l'accueil suffit) ; 10 photos par heure et par personne,
// 300 par jour en tout ; une image JPEG, PNG ou WebP de 700 ko au plus.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

const STYLES = ['femme', 'homme', 'neutre'] as const
const AGES = ['enfant', 'ado', 'jeune', 'adulte', 'senior'] as const
const CHEVEUX = ['blond', 'roux', 'brun', 'noir', 'gris', 'voile', 'chauve'] as const

const CONSIGNE = `Tu aides une application familiale à choisir, pour la personne de cette photo, le personnage de dessin
animé en feutrine qui lui ressemble le plus. Regarde seulement son apparence, sans rien deviner d'autre sur elle.
Réponds en JSON :
- "personne" : true s'il y a exactement un visage humain bien visible, sinon false (et alors le reste n'a pas d'importance) ;
- "style" : "femme" ou "homme" selon l'apparence, "neutre" si ce n'est pas évident ;
- "age" : "enfant" (moins de 12 ans), "ado" (12 à 17), "jeune" (18 à 34), "adulte" (35 à 59) ou "senior" (60 et plus) ;
- "cheveux" : "blond", "roux", "brun" (châtain compris), "noir", "gris" (gris ou blancs), "voile" (cheveux couverts par
  un voile ou un foulard) ou "chauve" (rasés ou sans cheveux) ;
- "teint" : 0 (peau très claire), 1 (claire), 2 (mate), 3 (foncée) ou 4 (très foncée) ;
- "lunettes" : true si elle porte des lunettes de vue.`

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    personne: { type: 'BOOLEAN' },
    style: { type: 'STRING', enum: [...STYLES] },
    age: { type: 'STRING', enum: [...AGES] },
    cheveux: { type: 'STRING', enum: [...CHEVEUX] },
    teint: { type: 'INTEGER' },
    lunettes: { type: 'BOOLEAN' },
  },
  required: ['personne', 'style', 'age', 'cheveux', 'teint', 'lunettes'],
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

type Lecture = { style: (typeof STYLES)[number]; age: (typeof AGES)[number]; cheveux: (typeof CHEVEUX)[number]; teint: number; lunettes: boolean }

async function regarder(mime: string, donnees: string): Promise<Lecture | 'visage' | null> {
  const k = await cleGemini()
  if (!k) return null
  const requete = (reflechir: boolean) =>
    JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: CONSIGNE }, { inline_data: { mime_type: mime, data: donnees } }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 400, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
    })
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 15000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: requete(reflechir),
      })
      if (!r.ok) {
        // seulement le code et le début de la raison : jamais la photo
        const pourquoi = (await r.text().catch(() => '')).slice(0, 200)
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
      const texte = d.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
      const v = JSON.parse(texte) as Partial<Lecture> & { personne?: boolean }
      if (v.personne !== true) return 'visage'
      return {
        style: STYLES.includes(v.style as never) ? v.style! : 'neutre',
        age: AGES.includes(v.age as never) ? v.age! : 'adulte',
        cheveux: CHEVEUX.includes(v.cheveux as never) ? v.cheveux! : 'brun',
        teint: Math.max(0, Math.min(4, Math.round(Number(v.teint) || 0))),
        lunettes: v.lunettes === true,
      }
    } catch (e) {
      console.error('Gemini', modele, String(e).slice(0, 200))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { image?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'photo' }, 400)
  }
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(corps.image ?? ''))
  if (!m || m[2].length > 700_000 * 1.37) return rendre({ erreur: 'photo' }, 400)

  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'photo').gte('at', heure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'photo').gte('at', jour),
  ]).then(([a, b]) => [a.count ?? 0, b.count ?? 0])
  if (moi >= 10 || tous >= 300) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'photo' })

  const r = await regarder(m[1], m[2])
  if (r === 'visage') return rendre({ erreur: 'visage' }, 422)
  if (!r) return rendre({ erreur: 'indisponible' }, 503)
  return rendre(r)
})
