// NIDOO — « lire-emploi-du-temps » (Elisa, 10 déc. : les plannings scolaires) : on prend en photo l'emploi du temps
// papier ou la capture d'écran de Pronote, et Gemini en tire les cours de la semaine (jour, heures, matière, salle,
// semaine A ou B). Rien n'est rangé ici : l'appli montre ce qui a été lu, et c'est la famille qui garde ou corrige.
//
// La photo n'est ni gardée ni journalisée. La clé Gemini n'est jamais dans le code : le secret GEMINI_CLE s'il existe,
// sinon le coffre (Vault, « gemini_cle »). Garde-fous : il faut être connecté ; 8 photos par heure et par personne,
// 200 par jour en tout ; une image JPEG, PNG ou WebP de 1,5 Mo au plus.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

const CONSIGNE = `Cette image est l'emploi du temps scolaire d'un enfant (photo d'une feuille, d'un carnet ou capture d'écran
d'un logiciel comme Pronote). Relève chaque cours de la semaine. Réponds en JSON :
- "emploi" : true si l'image est bien un emploi du temps lisible, sinon false ;
- "cours" : la liste des cours, chacun avec
  - "jour" : 1 lundi, 2 mardi, 3 mercredi, 4 jeudi, 5 vendredi, 6 samedi, 7 dimanche ;
  - "debut" et "fin" : l'heure au format HH:MM sur 24 heures ;
  - "titre" : la matière, en français courant, avec une majuscule au début (« Mathématiques », « Anglais », « EPS ») ;
    sans le nom du professeur ;
  - "salle" : la salle si elle est écrite, sinon "" ;
  - "semaine" : "A" ou "B" si le cours n'a lieu qu'une semaine sur deux (ou « Sem. 1 »/« Sem. 2 », « S1 »/« S2 »,
    « Q1 »/« Q2 » : la première est A), sinon "toutes".
Ne compte pas la récréation, la pause de midi, la cantine ou les cases vides. N'invente rien : en cas de doute sur une
case, laisse-la de côté.`

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    emploi: { type: 'BOOLEAN' },
    cours: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          jour: { type: 'INTEGER' },
          debut: { type: 'STRING' },
          fin: { type: 'STRING' },
          titre: { type: 'STRING' },
          salle: { type: 'STRING' },
          semaine: { type: 'STRING', enum: ['toutes', 'A', 'B'] },
        },
        required: ['jour', 'debut', 'fin', 'titre', 'semaine'],
      },
    },
  },
  required: ['emploi', 'cours'],
}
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

type Creneau = { jour: number; debut: string; fin: string; titre: string; salle: string; semaine: 'toutes' | 'A' | 'B' }

const heure = (s: unknown): string | null => {
  const m = /^(\d{1,2})\s*[:hH]\s*(\d{2})?$/.exec(String(s ?? '').trim())
  if (!m) return null
  const h = Number(m[1])
  const mi = Number(m[2] ?? 0)
  if (h < 6 || h > 21 || mi > 59) return null
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`
}

/** Ce que Gemini a lu, remis au propre : les heures possibles, sans doublon, 80 cours au plus. */
function nettoyer(brut: unknown[]): Creneau[] {
  const vus = new Set<string>()
  const res: Creneau[] = []
  for (const x of brut) {
    const c = x as Partial<Record<keyof Creneau, unknown>>
    const jour = Math.round(Number(c.jour))
    const debut = heure(c.debut)
    const fin = heure(c.fin)
    const titre = String(c.titre ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)
    if (!(jour >= 1 && jour <= 7) || !debut || !fin || fin <= debut || !titre) continue
    const semaine = c.semaine === 'A' || c.semaine === 'B' ? c.semaine : 'toutes'
    const cle = `${jour}|${debut}|${semaine}|${titre.toLowerCase()}`
    if (vus.has(cle)) continue
    vus.add(cle)
    res.push({ jour, debut, fin, titre, salle: String(c.salle ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), semaine })
    if (res.length >= 80) break
  }
  return res.sort((a, b) => a.jour - b.jour || a.debut.localeCompare(b.debut))
}

async function lire(mime: string, donnees: string): Promise<Creneau[] | 'pas-emploi' | null> {
  const k = await cleGemini()
  if (!k) return null
  const requete = (reflechir: boolean) =>
    JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: CONSIGNE }, { inline_data: { mime_type: mime, data: donnees } }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 6000, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
    })
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 40000)
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
        body: requete(reflechir),
      })
      if (!r.ok) {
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
      const v = JSON.parse(texte) as { emploi?: boolean; cours?: unknown[] }
      const cours = nettoyer(Array.isArray(v.cours) ? v.cours : [])
      if (v.emploi !== true || cours.length === 0) return 'pas-emploi'
      return cours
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
  if (!m || m[2].length > 1_500_000 * 1.37) return rendre({ erreur: 'photo' }, 400)

  const uneHeure = new Date(Date.now() - 3600000).toISOString()
  const unJour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'edt').gte('at', uneHeure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'edt').gte('at', unJour),
  ]).then(([a, b]) => [a.count ?? 0, b.count ?? 0])
  if (moi >= 8 || tous >= 200) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'edt' })

  const r = await lire(m[1], m[2])
  if (r === 'pas-emploi') return rendre({ erreur: 'pas-emploi' }, 422)
  if (!r) return rendre({ erreur: 'indisponible' }, 503)
  return rendre({ cours: r })
})
