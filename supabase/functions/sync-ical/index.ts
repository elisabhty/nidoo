// NIDOO — « sync-ical » (Elisa, 10 déc. : les plannings scolaires ; 28 déc. : ceux du monde entier) : lit le lien iCal de l'emploi du
// temps d'un enfant (Pronote, WebUntis, ManageBac, Canvas, Moodle, Google Agenda…) et range ses séances des 7 derniers jours et des
// 8 semaines à venir, cours annulés et journées entières (sortie, examen, école fermée) compris. Les sites des écoles refusent qu'une page web lise leur calendrier : c'est le serveur qui le lit.
// Certains (pare-feux académiques, hébergeurs Pronote) refusent aussi les serveurs du cloud : le parent peut alors
// envoyer le fichier .ics téléchargé dans Pronote ou ÉcoleDirecte, lu par la même fonction, une fois (il ne se relit pas).
//
// Le lien contient un jeton du compte de l'élève : il est gardé dans cours_liens, que l'appli ne peut pas relire.
// Il faut être de la maison de l'enfant. L'emploi du temps d'un élève qui a son compte est à lui (migration
// 20261211120000_cours_partage.sql) : lui seul relie, remplace ou retire son lien ; ceux à qui il le montre peuvent le
// faire relire. Un enfant sans téléphone : toute la maison. Une lecture par minute et par enfant au plus.
// Sans notification : on lit quand quelqu'un ouvre les cours, rien ne part tout seul (Elisa, 10 déc.).
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { lienValide, lireCalendrier, sourceDuCalendrier, type SeanceLue } from './ical.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

/** Le calendrier, en suivant au plus 3 redirections, chacune vers un vrai nom de site ; 3 Mo au plus, 12 s au plus. */
async function telecharger(url: string): Promise<string> {
  let ici = url
  for (let n = 0; n < 4; n++) {
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 12000)
    try {
      // text/calendar annoncé clairement : certains serveurs d'emplois du temps (ADE, Celcat) refusent sinon
      const r = await fetch(ici, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'user-agent': 'NIDOO-agenda-familial/1.0', accept: 'text/calendar, text/plain;q=0.9, */*;q=0.5', 'accept-language': 'fr-FR, fr;q=0.9' },
      })
      if (r.status >= 300 && r.status < 400) {
        const suite = lienValide(new URL(r.headers.get('location') ?? '', ici).toString())
        if (!suite) throw new Error('lien')
        ici = suite
        continue
      }
      // seulement le site et le code (jamais le lien : il contient le jeton de l'élève)
      if (!r.ok) console.error('sync-ical', new URL(ici).hostname, r.status, (r.headers.get('server') ?? '').slice(0, 40))
      // 404, 410 : le lien n'existe plus ; 401, 403 : le site refuse (jeton changé, ou lecture par un serveur interdite)
      if (r.status === 404 || r.status === 410) throw new Error('perime')
      if (r.status === 401 || r.status === 403) throw new Error('refuse')
      if (!r.ok || !r.body) throw new Error('injoignable')
      const lecteur = r.body.getReader()
      const morceaux: Uint8Array[] = []
      let total = 0
      for (;;) {
        const { done, value } = await lecteur.read()
        if (done) break
        total += value.length
        if (total > 3_000_000) throw new Error('trop-gros')
        morceaux.push(value)
      }
      const tout = new Uint8Array(total)
      let k = 0
      for (const m of morceaux) (tout.set(m, k), (k += m.length))
      const annonce = r.headers.get('content-type')?.match(/charset\s*=\s*["']?([\w.-]+)/i)?.[1]
      const encodage = tout[0] === 255 && tout[1] === 254 ? 'utf-16le'
        : tout[0] === 254 && tout[1] === 255 ? 'utf-16be'
        : tout[0] === 239 && tout[1] === 187 && tout[2] === 191 ? 'utf-8' : annonce
      try { return new TextDecoder(encodage).decode(tout) }
      catch { return new TextDecoder().decode(tout) }
    } catch (e) {
      if (e instanceof Error && ['lien', 'perime', 'refuse', 'trop-gros'].includes(e.message)) throw e
      console.error('sync-ical', new URL(ici).hostname, e instanceof Error ? e.name : 'réseau')
      throw new Error('injoignable')
    } finally {
      clearTimeout(minuterie)
    }
  }
  throw new Error('lien')
}

/** Où en est le lien (ou le fichier) de l'enfant ; un échec se voit dans les journaux de la fonction, sans le lien. */
async function noter(famille: string, membre: string, etat: Record<string, unknown>): Promise<void> {
  const { error } = await admin.from('cours_enfants').upsert({ member_id: membre, family_id: famille, ...etat }, { onConflict: 'member_id' })
  if (error) console.error('cours_enfants', error.message)
}

/** Les séances de l'enfant remplacées par celles lues ; une même séance (même uid, même heure) une seule fois. */
async function ranger(famille: string, membre: string, seances: SeanceLue[]): Promise<number> {
  await admin.from('cours_seances').delete().eq('member_id', membre)
  const vus = new Set<string>()
  const lignes = seances
    .filter((s) => (vus.has(s.uid + s.debut) ? false : (vus.add(s.uid + s.debut), true)))
    .map((s) => ({ ...s, family_id: famille, member_id: membre }))
  for (let i = 0; i < lignes.length; i += 500) {
    const { error } = await admin.from('cours_seances').insert(lignes.slice(i, i + 500))
    if (error) console.error('cours_seances', error.message)
  }
  return lignes.length
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { famille?: string; membre?: string; url?: string; ics?: unknown; nom?: string; fuseau?: string; oublier?: boolean }
  try {
    corps = await req.json()
  } catch {
    return rendre({ erreur: 'requete' }, 400)
  }
  const famille = String(corps.famille ?? '')
  // l'heure de la maison, pour un calendrier qui ne dit pas la sienne (vérifiée par lireCalendrier)
  const fuseau = typeof corps.fuseau === 'string' ? corps.fuseau : null
  const nomDonne = String(corps.nom ?? '').replace(/\s+/g, ' ').trim().slice(0, 40)
  const membre = String(corps.membre ?? '')
  // il faut être de la maison, et l'enfant aussi
  const [{ data: moi }, { data: enfant }, { data: partage }] = await Promise.all([
    admin.from('members').select('id').eq('family_id', famille).eq('user_id', qui.user.id).maybeSingle(),
    admin.from('members').select('id, user_id').eq('family_id', famille).eq('id', membre).maybeSingle(),
    admin.from('cours_partages').select('mode, avec').eq('family_id', famille).eq('member_id', membre).maybeSingle(),
  ])
  if (!moi || !enfant) return rendre({ erreur: 'maison' }, 403)
  // les mêmes règles que cours_visibles et cours_modifiables
  const modifie = enfant.user_id === null || enfant.user_id === qui.user.id
  const voit = modifie || partage?.mode === 'famille' || (partage?.mode === 'selection' && (partage.avec ?? []).includes(moi.id))
  if (!voit) return rendre({ erreur: 'maison' }, 403)
  if (!modifie && (corps.oublier || corps.ics !== undefined || corps.url)) return rendre({ erreur: 'proprietaire' }, 403)

  if (corps.oublier) {
    await admin.from('cours_liens').delete().eq('member_id', membre)
    await admin.from('cours_seances').delete().eq('member_id', membre)
    await noter(famille, membre, { ical_nom: null, ical_sync: null, ical_erreur: null, ical_fichier: false })
    return rendre({ ok: true })
  }

  // Un fichier .ics importé : il remplace le lien (s'il y en avait un) et ne se relit pas ; gardé jusqu'à la fin de
  // l'année scolaire, puisqu'il ne sera pas relu
  if (corps.ics !== undefined) {
    const ics = corps.ics
    if (typeof ics !== 'string') return rendre({ erreur: 'requete' }, 400)
    if (ics.length > 3_000_000) return rendre({ erreur: 'trop-gros' }, 422)
    if (!ics.includes('BEGIN:VCALENDAR')) return rendre({ erreur: 'pas-calendrier' }, 422)
    const seances = lireCalendrier(ics, new Date(Date.now() - 7 * 86400000), new Date(Date.now() + 320 * 86400000), { max: 5000, fuseau })
    // un vieux fichier (l'an dernier) : rien n'est remplacé
    if (!seances.some((x) => new Date(x.fin).getTime() > Date.now())) return rendre({ erreur: 'vide' }, 422)
    await admin.from('cours_liens').delete().eq('member_id', membre)
    const nb = await ranger(famille, membre, seances)
    await noter(famille, membre, { ical_nom: nomDonne || (sourceDuCalendrier(ics) ?? 'Fichier de l’école'), ical_sync: new Date().toISOString(), ical_erreur: null, ical_fichier: true })
    return rendre({ ok: true, nb })
  }

  let url: string | null
  if (corps.url) {
    url = lienValide(String(corps.url))
    if (!url) return rendre({ erreur: 'lien' }, 400)
    // Pronote (espace parents) donne un lien par enfant, choisi dans « Données à récupérer » : le même lien pour un
    // deuxième enfant, c'est que la liste est restée sur le premier
    const { data: autre } = await admin.from('cours_liens').select('member_id').eq('family_id', famille).eq('url', url).neq('member_id', membre).maybeSingle()
    if (autre) return rendre({ erreur: 'autre-enfant' }, 409)
  } else {
    const { data } = await admin.from('cours_liens').select('url').eq('member_id', membre).maybeSingle()
    url = data?.url ?? null
    if (!url) return rendre({ erreur: 'pas-de-lien' }, 404)
    // lu il y a moins d'une minute : on ne relit pas
    const { data: etat } = await admin.from('cours_enfants').select('ical_sync').eq('member_id', membre).maybeSingle()
    if (etat?.ical_sync && Date.now() - new Date(etat.ical_sync).getTime() < 60000) return rendre({ ok: true, deja: true })
  }

  const depuis = new Date(Date.now() - 7 * 86400000)
  const jusqua = new Date(Date.now() + 56 * 86400000)
  let seances, source: string | null = null
  try {
    const texte = await telecharger(url)
    if (!/^\s*BEGIN:VCALENDAR[ \t]*\r?\n/i.test(texte) || !/\nEND:VCALENDAR\s*$/i.test(texte)) throw new Error('pas-calendrier')
    seances = lireCalendrier(texte, depuis, jusqua, { fuseau })
    source = sourceDuCalendrier(texte, url)
  } catch (e) {
    const erreur = e instanceof Error ? e.message : 'injoignable'
    // un nouveau lien qui ne marche pas n'est pas gardé ; un lien gardé qui ne marche plus est signalé
    if (!corps.url) await noter(famille, membre, { ical_erreur: erreur })
    return rendre({ erreur }, 422)
  }

  if (corps.url) {
    if (!seances.some(x => new Date(x.fin).getTime() > Date.now())) return rendre({ erreur: 'vide' }, 422)
    const { error } = await admin.from('cours_liens').upsert({ member_id: membre, family_id: famille, url }, { onConflict: 'member_id' })
    if (error) return rendre({ erreur: 'reseau' }, 500)
  }
  const nb = await ranger(famille, membre, seances)
  const nom = corps.url ? nomDonne || (source ?? 'Calendrier de l’école') : undefined
  await noter(famille, membre, { ical_sync: new Date().toISOString(), ical_erreur: null, ...(nom ? { ical_nom: nom, ical_fichier: false } : {}) })
  return rendre({ ok: true, nb })
})
