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

// la lecture plus fine (22 déc. : « on va mettre une photo et ça va proposer le personnage en fonction ») : la coupe, la
// barbe, les yeux et la monture, avec les mots de src/lib/photoPersonnage.ts
const LONGUEURS = ['ras', 'court', 'milong', 'long'] as const
const NUANCES = ['clair', 'moyen', 'fonce'] as const
const TEXTURES = ['raide', 'ondule', 'boucle', 'crepu'] as const
const COIFFURES = ['libre', 'attache', 'queue', 'tresses', 'locks', 'frange'] as const
const BARBES = ['non', 'moustache', 'courte', 'longue'] as const
const YEUX = ['marron', 'noisette', 'vert', 'bleu', 'gris', 'noir'] as const
const FORMES = ['rondes', 'carrees', 'papillon'] as const
const MONTURES = ['noire', 'ecaille', 'doree', 'rouge', 'bleue', 'rose'] as const
const VOILES = ['rose', 'marine', 'beige', 'lilas', 'sauge', 'bordeaux', 'noir', 'blanc', 'moutarde', 'ciel'] as const

const CONSIGNE = `Tu aides une application familiale à choisir, pour la personne de cette photo, le personnage de dessin
animé en feutrine qui lui ressemble le plus. Regarde seulement son apparence, sans rien deviner d'autre sur elle.
Réponds en JSON :
- "personne" : true s'il y a exactement un visage humain bien visible, sinon false (et alors le reste n'a pas d'importance) ;
- "style" : "femme" ou "homme" selon l'apparence, "neutre" si ce n'est pas évident ;
- "age" : "enfant" (moins de 12 ans), "ado" (12 à 17), "jeune" (18 à 34), "adulte" (35 à 59) ou "senior" (60 et plus) ;
- "cheveux" : "blond", "roux", "brun" (châtain compris), "noir", "gris" (gris ou blancs), "voile" (cheveux couverts par
  un voile ou un foulard) ou "chauve" (rasés ou sans cheveux) ;
- "nuance" des cheveux : "clair" (châtain clair, blond clair, blancs), "moyen" ou "fonce" (brun foncé) ;
- "teint" : 0 (peau très claire), 1 (claire), 2 (mate), 3 (foncée) ou 4 (très foncée) ;
- "lunettes" : true si elle porte des lunettes de vue ;
- "longueur" des cheveux : "ras" (rasés ou presque), "court" (au-dessus des oreilles ou de la nuque), "milong" (jusqu'aux
  épaules), "long" (plus bas que les épaules ; des cheveux attachés en chignon ou en queue sont longs) ;
- "texture" des cheveux : "raide", "ondule", "boucle" ou "crepu" ;
- "coiffure" : "libre", "attache" (chignon), "queue" (queue de cheval ou couettes), "tresses" (nattes comprises), "locks"
  (locks ou vanilles) ou "frange" (cheveux lâchés avec une frange) ;
- "barbe" : "non", "moustache" (seule), "courte" (barbe de quelques jours comprise) ou "longue" (fournie) ;
- "yeux" : la couleur la plus proche ; en cas de doute, "marron" ;
- "rousseur" : true si on voit nettement des taches de rousseur ;
- "forme" et "monture" : la forme et la couleur des lunettes, les plus proches (sans lunettes : "rondes", "noire") ;
- "voile" : la couleur du voile ou du foulard, la plus proche (sans voile : "beige").`

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    personne: { type: 'BOOLEAN' },
    style: { type: 'STRING', enum: [...STYLES] },
    age: { type: 'STRING', enum: [...AGES] },
    cheveux: { type: 'STRING', enum: [...CHEVEUX] },
    nuance: { type: 'STRING', enum: [...NUANCES] },
    teint: { type: 'INTEGER' },
    lunettes: { type: 'BOOLEAN' },
    longueur: { type: 'STRING', enum: [...LONGUEURS] },
    texture: { type: 'STRING', enum: [...TEXTURES] },
    coiffure: { type: 'STRING', enum: [...COIFFURES] },
    barbe: { type: 'STRING', enum: [...BARBES] },
    yeux: { type: 'STRING', enum: [...YEUX] },
    rousseur: { type: 'BOOLEAN' },
    forme: { type: 'STRING', enum: [...FORMES] },
    monture: { type: 'STRING', enum: [...MONTURES] },
    voile: { type: 'STRING', enum: [...VOILES] },
  },
  required: ['personne', 'style', 'age', 'cheveux', 'nuance', 'teint', 'lunettes', 'longueur', 'texture', 'coiffure', 'barbe', 'yeux', 'rousseur', 'forme', 'monture', 'voile'],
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

type Lecture = { style: (typeof STYLES)[number]; age: (typeof AGES)[number]; cheveux: (typeof CHEVEUX)[number]; teint: number; lunettes: boolean
  nuance?: string; longueur?: string; texture?: string; coiffure?: string; barbe?: string; yeux?: string; rousseur: boolean; forme?: string; monture?: string; voile?: string }
/** Un mot de la liste, sinon rien (l'appli s'en passe). */
const parmi = (liste: readonly string[], v: unknown) => (typeof v === 'string' && liste.includes(v) ? v : undefined)

async function regarder(mime: string, donnees: string): Promise<Lecture | 'visage' | null> {
  const k = await cleGemini()
  if (!k) return null
  const requete = (reflechir: boolean, libre: boolean) =>
    JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: CONSIGNE }, { inline_data: { mime_type: mime, data: donnees } }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 900, responseMimeType: 'application/json', ...(libre ? {} : { responseSchema: SCHEMA }), ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
    })
  let reflechir = false, libre = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 15000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: requete(reflechir, libre),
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
        // la forme imposée n'est pas acceptée par ce modèle : la consigne seule suffit, la réponse est vérifiée ci-dessous
        if (r.status === 400 && !libre && !/api key/i.test(pourquoi)) {
          libre = true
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
        nuance: parmi(NUANCES, v.nuance),
        longueur: parmi(LONGUEURS, v.longueur),
        texture: parmi(TEXTURES, v.texture),
        coiffure: parmi(COIFFURES, v.coiffure),
        barbe: parmi(BARBES, v.barbe),
        yeux: parmi(YEUX, v.yeux),
        rousseur: v.rousseur === true,
        forme: parmi(FORMES, v.forme),
        monture: parmi(MONTURES, v.monture),
        voile: parmi(VOILES, v.voile),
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
