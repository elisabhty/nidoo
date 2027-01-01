import { lireFlux, relire, telecharger } from './relire.ts'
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
// Les relectures automatiques et manuelles passent par le même bail par enfant.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { lienValide, lireCalendrier, sourceDuCalendrier, type SeanceLue } from './ical.ts'

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const rendre = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })

/** Le remplacement du lien, des séances et de l'état est une seule transaction.
 * Une écriture refusée ne peut ni effacer le planning précédent ni prétendre avoir réussi. */
async function remplacer(famille: string, membre: string, utilisateur: string, options: {
  url?: string | null; nom?: string | null; lignes?: SeanceLue[]; fichier?: boolean; oublier?: boolean
}) {
  const lignes = [...new Map((options.lignes ?? []).map(s => [s.uid + s.debut, s])).values()]
  const { data, error } = await admin.rpc('cours_remplacer', {
    p_famille: famille, p_membre: membre, p_user: utilisateur, p_url: options.url ?? null,
    p_nom: options.nom ?? null, p_lignes: lignes, p_fichier: options.fichier ?? false, p_oublier: options.oublier ?? false,
  })
  if (error || !data) return rendre({ erreur: 'reseau' }, 500)
  if (data.erreur) return rendre({ erreur: data.erreur }, data.erreur === 'autre-enfant' ? 409 : 403)
  return rendre(data)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return rendre({ erreur: 'methode' }, 405)
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: qui } = await admin.auth.getUser(jeton)
  if (!qui?.user) return rendre({ erreur: 'connexion' }, 401)

  let corps: { famille?: string; membre?: string; url?: string; ics?: unknown; nom?: string; fuseau?: string; oublier?: boolean; auto?: boolean }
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
    return remplacer(famille, membre, qui.user.id, { oublier: true })
  }

  // Un fichier .ics importé : il remplace le lien (s'il y en avait un) et ne se relit pas ; gardé jusqu'à la fin de
  // l'année scolaire, puisqu'il ne sera pas relu
  if (corps.ics !== undefined) {
    const ics = corps.ics
    if (typeof ics !== 'string') return rendre({ erreur: 'requete' }, 400)
    if (ics.length > 3_000_000) return rendre({ erreur: 'trop-gros' }, 422)
    if (!/^\s*BEGIN:VCALENDAR[ \t]*\r?\n/i.test(ics) || !/\nEND:VCALENDAR\s*$/i.test(ics)) return rendre({ erreur: 'pas-calendrier' }, 422)
    const seances = lireCalendrier(ics, new Date(Date.now() - 7 * 86400000), new Date(Date.now() + 320 * 86400000), { max: 5000, fuseau })
    // un vieux fichier (l'an dernier) : rien n'est remplacé
    if (!seances.some((x) => new Date(x.fin).getTime() > Date.now())) return rendre({ erreur: 'vide' }, 422)
    return remplacer(famille, membre, qui.user.id, { lignes: seances, fichier: true, nom: nomDonne || (sourceDuCalendrier(ics) ?? 'Fichier de l’école') })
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
    const resultat = await relire(admin, { p_famille: famille, p_membre: membre, p_auto: corps.auto === true })
    return rendre(resultat, resultat.erreur === 'pas-de-lien' ? 404 : resultat.erreur ? 422 : 200)
  }
  let seances, source: string | null = null
  try {
    const texte = await telecharger(url)
    seances = lireFlux(texte, fuseau)
    source = sourceDuCalendrier(texte, url)
  } catch (e) {
    const erreur = e instanceof Error ? e.message : 'injoignable'
    return rendre({ erreur }, 422)
  }

  if (!seances.some(x => new Date(x.fin).getTime() > Date.now())) return rendre({ erreur: 'vide' }, 422)
  return remplacer(famille, membre, qui.user.id, { url, lignes: seances, nom: nomDonne || (source ?? 'Calendrier de l’école') })
})

