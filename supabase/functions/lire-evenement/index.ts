// NIDOO — « lire-evenement » (Elisa, 11 déc. : « le mécanisme de coller le lien, mets-le dans l'agenda ») : un billet,
// un concert, une expo, une réservation, ou une vidéo TikTok / Instagram qui annonce un événement devient un événement
// de l'agenda pré-rempli : son nom, sa date, son heure, son lieu. Les données « Event » des sites passent d'abord ;
// Gemini lit le reste et n'invente jamais une date, une heure ou un lieu qui ne sont pas écrits.
//
// Les mêmes garde-fous que « lire-lien » (dont les outils de lecture sont repris ici, sans le reste) : il faut être
// connecté ; 30 liens lus par heure et par personne, 1500 par jour en tout (le même compteur, liens_lus « lire ») ;
// seulement http(s) vers des adresses publiques, 5 redirections, 8 s et 1,5 Mo par page ; une lecture gardée un jour
// (une date change de sens avec le temps). La clé Gemini : le secret GEMINI_CLE, sinon le coffre (public.cle_gemini()).
import { createClient } from 'jsr:@supabase/supabase-js@2'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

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

/** Une page, en suivant au plus 5 redirections, chacune vérifiée. */
async function chercher(u: URL, o: { ua?: string; accept?: string; max?: number } = {}): Promise<{ url: URL; type: string; corps: Uint8Array } | null> {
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
const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', euro: '€', oelig: 'œ' }
const decoder = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m
    }
    return ENTITES[e.toLowerCase()] ?? m
  })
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
function donnees(html: string): Objet[] {
  const out: Objet[] = []
  const aplatir = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(aplatir)
    else if (x && typeof x === 'object') {
      const o = x as Objet
      out.push(o)
      if (o['@graph']) aplatir(o['@graph'])
      if (o.mainEntity) aplatir(o.mainEntity)
      if (o.subEvent) aplatir(o.subEvent)
    }
  }
  for (const m of html.matchAll(/<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      aplatir(JSON.parse(m[1].trim()))
    } catch {
      /* un bloc mal formé : on passe */
    }
  }
  return out
}
const estDeType = (o: Objet, t: string) => [o['@type']].flat().some((x) => typeof x === 'string' && x.toLowerCase() === t.toLowerCase())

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

const descriptionYoutube = (html: string) => {
  const m = html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/)
  if (!m) return ''
  try {
    return (JSON.parse(`"${m[1]}"`) as string).slice(0, 4000)
  } catch {
    return ''
  }
}

/** La légende d'une vidéo TikTok et le lieu tagué, dans la page d'un téléphone. */
function videoTiktok(html: string): { desc: string; nom: string; lieu: string } {
  const bloc = html.match(/<script[^>]+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  try {
    // deno-lint-ignore no-explicit-any
    const portee = ((JSON.parse(bloc ?? '') as any)?.__DEFAULT_SCOPE__ ?? {}) as Record<string, any>
    // deno-lint-ignore no-explicit-any
    const item = Object.values(portee).map((x: any) => x?.itemInfo?.itemStruct).find(Boolean)
    if (item) {
      const s = (x: unknown) => (typeof x === 'string' ? x : '')
      const poi = item.poi ?? item.poiInfo ?? {}
      return { desc: s(item.desc), nom: s(item.author?.nickname), lieu: [s(poi.name), s(poi.address), s(poi.city) || s(poi.cityName)].filter(Boolean).join(', ') }
    }
  } catch {
    /* pas de bloc */
  }
  return { desc: '', nom: '', lieu: '' }
}

async function oembed(lien: URL): Promise<Objet | null> {
  const u = new URL('https://noembed.com/embed')
  u.searchParams.set('url', lien.href)
  const r = await chercher(u, { accept: 'application/json', max: 200_000, ua: BUREAU })
  if (!r) return null
  try {
    const o = JSON.parse(new TextDecoder().decode(r.corps)) as Objet
    return o && !o.error && o.title ? o : null
  } catch {
    return null
  }
}

// ───── Gemini ─────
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

// ───── L'événement ─────
const CONSIGNE = (aujourdhui: string) => `Une famille française note ses sorties et ses rendez-vous dans l'agenda de son
application. On te donne ce qu'on sait d'un lien qu'un proche a collé : un billet, un concert, un spectacle, une expo, un
match, un atelier, une réservation de restaurant ou d'hôtel, une vidéo TikTok ou Instagram qui annonce un événement. Dis
ce qu'il faut écrire dans l'agenda. Nous sommes le ${aujourdhui}.

"genre" : "sortie" (concert, spectacle, expo, cinéma, match, parc, visite, festival), "repas" (restaurant, brunch,
réservation à table), "activite" (atelier, cours, stage, sport), "vacances" (voyage, hôtel, séjour, location), "evenement"
(fête, salon, marché, soirée), "rdv" (rendez-vous médical ou administratif), "rien" si ce n'est pas un événement (une
recette, une vidéo drôle, un produit).
"titre" : un nom court, comme on l'écrirait dans un agenda (« Concert d'Angèle », « Expo Monet », « Dîner au Petit
Cambodge », « Week-end à Étretat ») ; 50 caractères au plus, sans hashtag ni émoji, sans la date.
"date" : le jour de début, au format AAAA-MM-JJ, seulement s'il est écrit. Si l'année manque, la prochaine fois que ce jour
arrive. Plusieurs dates possibles (une tournée, plusieurs séances) : la prochaine à venir. Rien d'écrit : "".
"heure" : l'heure de début HH:MM si elle est écrite (l'ouverture des portes à défaut), sinon "".
"date_fin" et "heure_fin" : la fin si elle est écrite (un festival sur plusieurs jours, un séjour, « jusqu'au 4 mai »),
sinon "". Une expo ouverte des semaines : "date" vide et "date_fin" son dernier jour.
"lieu" : le nom du lieu puis la ville (« Zénith, Paris », « Musée d'Orsay, Paris »), sinon "". N'invente jamais une date,
une heure ni un lieu qui ne sont pas écrits.
"note" : une ligne utile si elle est écrite (numéro de réservation, porte, placement, à apporter), sinon "".`
const SCHEMA = {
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
const GENRES = ['sortie', 'repas', 'activite', 'vacances', 'evenement', 'rdv']
const TYPES_EVENEMENT = ['Event', 'MusicEvent', 'TheaterEvent', 'SportsEvent', 'ExhibitionEvent', 'Festival', 'ComedyEvent', 'DanceEvent', 'ScreeningEvent', 'EducationEvent', 'FoodEvent', 'SocialEvent', 'ChildrensEvent', 'LodgingReservation', 'FoodEstablishmentReservation', 'EventReservation']

const jourValide = (s: unknown) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : '')
const heureValide = (s: unknown) => {
  const m = typeof s === 'string' ? s.match(/^(\d{1,2})[:h](\d{2})/) : null
  return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : ''
}
/** « 2027-03-14T20:30:00+01:00 » (les données « Event ») : le jour et l'heure, tels qu'écrits. */
const dateDuSite = (s: unknown) => {
  const t = typeof s === 'string' ? s.trim() : ''
  return { date: jourValide(t.slice(0, 10)), heure: t.length > 10 ? heureValide(t.slice(11, 16)) : '' }
}
const sansHashtags = (s: string) => s.replace(/(^|\s)#[\p{L}\p{N}_.]+/gu, ' ').replace(/\s+/g, ' ').trim()
const sansEmojisAuBord = (s: string) => s.replace(/^[\p{Extended_Pictographic}️‍\s]+|[\p{Extended_Pictographic}️‍\s]+$/gu, '')

type Lu = { genre: string; titre: string; date: string; heure: string; date_fin: string; heure_fin: string; lieu: string; note: string; image: null; lien: string; site: string }

async function lireEvenement(lien: URL): Promise<Lu | { erreur: string }> {
  const hote = lien.hostname.replace(/^www\./, '').toLowerCase()
  const tiktok = /(^|\.)tiktok\.com$/.test(hote)
  const youtube = /(^|\.)(youtube\.com|youtu\.be)$/.test(hote)
  const instagram = /(^|\.)instagram\.com$/.test(hote)
  const page = await chercher(lien, { ua: instagram ? APERCU : youtube ? BUREAU : NAVIGATEUR })
  const ici = page?.url ?? lien
  const html = page && /html|xml|text\/plain/i.test(page.type || 'text/html') ? enTexte(page.corps, page.type) : ''
  const m = metas(html)
  const evt = donnees(html).find((o) => TYPES_EVENEMENT.some((t) => estDeType(o, t)))
  const tt = tiktok ? videoTiktok(html) : null
  const vid = (tiktok && !tt?.desc) || youtube || instagram || !html ? await oembed(lien) : null
  const titre = propre(evt?.name, 120) || m.get('og:title') || propre(vid?.title, 120) || propre(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1], 120)
  const description = m.get('og:description') || m.get('description') || ''
  const legende = tiktok ? propre(tt?.desc, 3000) || propre(vid?.title, 3000) : youtube ? descriptionYoutube(html) : ''
  const lieuSite = (() => {
    const l = [evt?.location ?? (evt?.reservationFor as Objet | undefined)?.location].flat()[0] as Objet | string | undefined
    if (!l) return ''
    if (typeof l === 'string') return propre(l, 160)
    const a = l.address as Objet | string | undefined
    const ville = typeof a === 'string' ? propre(a, 100) : a ? [a.streetAddress, a.addressLocality].map((x) => propre(x, 80)).filter(Boolean).join(', ') : ''
    return [propre(l.name, 80), ville].filter(Boolean).join(', ')
  })()
  const debutSite = dateDuSite(evt?.startDate ?? evt?.checkinTime ?? evt?.startTime ?? (evt?.reservationFor as Objet | undefined)?.startDate)
  const finSite = dateDuSite(evt?.endDate ?? evt?.checkoutTime ?? (evt?.reservationFor as Objet | undefined)?.endDate)
  if (!titre && !description && !legende && !html) return { erreur: 'page' }
  const aujourdhui = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })
  const contexte = [
    `Site : ${hote}`,
    titre && `Titre : ${titre}`,
    (tt?.nom || vid?.author_name) && `Compte : ${propre(tt?.nom || vid?.author_name, 80)}`,
    tt?.lieu && `Lieu tagué sur la vidéo : ${tt.lieu}`,
    debutSite.date && `Début donné par le site : ${debutSite.date}${debutSite.heure ? ' ' + debutSite.heure : ''}`,
    finSite.date && `Fin donnée par le site : ${finSite.date}${finSite.heure ? ' ' + finSite.heure : ''}`,
    lieuSite && `Lieu donné par le site : ${lieuSite}`,
    description && `Description : ${propre(description, 1500)}`,
    legende && `Légende de la vidéo :\n${legende}`,
    !legende && html && `Texte de la page (extrait) :\n${texteVisible(html, 5000)}`,
  ].filter(Boolean).join('\n\n')
  const v = await geminiJson(`${CONSIGNE(aujourdhui)}\n\n--- LE LIEN ---\n${contexte.slice(0, 10000)}`, SCHEMA, 900)
  // ce que le site dit de lui-même passe avant ce que Gemini a lu
  const genre = v && GENRES.includes(String(v.genre)) ? String(v.genre) : evt ? 'sortie' : 'rien'
  return {
    genre,
    titre: (v && sansEmojisAuBord(sansHashtags(propre(v.titre, 50)))) || sansHashtags(propre(titre, 50)),
    date: debutSite.date || jourValide(v?.date),
    heure: debutSite.heure || heureValide(v?.heure),
    date_fin: finSite.date || jourValide(v?.date_fin),
    heure_fin: finSite.heure || heureValide(v?.heure_fin),
    lieu: lieuSite || (v ? propre(v.lieu, 160) : ''),
    note: v ? propre(v.note, 200) : '',
    image: null,
    lien: ici.href,
    site: hote,
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { url?: string }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'lien' }, 400)
  }
  const lien = lienSur(String(corps.url ?? '').slice(0, 2000))
  if (!lien) return rendre({ erreur: 'lien' }, 400)
  lien.hash = ''

  const cleCache = `evt1|${lien.href}`
  const { data: vu } = await admin.from('liens_cache').select('resultat, at').eq('cle', cleCache).maybeSingle()
  if (vu && Date.now() - Date.parse(vu.at) < 86400000) return rendre(vu.resultat)

  const heure = new Date(Date.now() - 3600000).toISOString()
  const jour = new Date(Date.now() - 86400000).toISOString()
  const [moi, tous] = await Promise.all([
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('user_id', qui.user.id).eq('genre', 'lire').gte('at', heure),
    admin.from('liens_lus').select('*', { count: 'exact', head: true }).eq('genre', 'lire').gte('at', jour),
  ]).then(([a, b]) => [a.count ?? 0, b.count ?? 0])
  if (moi >= 30 || tous >= 1500) return rendre({ erreur: 'limite' }, 429)
  await admin.from('liens_lus').insert({ user_id: qui.user.id, genre: 'lire' })

  const r = await lireEvenement(lien)
  if ('erreur' in r) return rendre(r, 422)
  if (r.genre !== 'rien') await admin.from('liens_cache').upsert({ cle: cleCache, resultat: r, at: new Date().toISOString() })
  return rendre(r)
})
