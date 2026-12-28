// NIDOO — « agenda-enfant » : l'agenda auquel un parent s'abonne (iPhone, Google, Outlook) pour voir les passages de son
// enfant entre ses deux maisons (Elisa, 24 déc.). L'adresse contient un secret de 64 caractères, un par parent ; la base
// (agenda_enfant) ne rend que de quoi calculer les passages. Le calcul est celui de l'appli : garde.ts est la copie exacte de
// src/lib/garde.ts (tests/garde.test.mjs vérifie qu'elles sont identiques).
// À déployer sans jeton (verify_jwt = false) : un agenda ne sait pas s'identifier, son secret est dans l'adresse.
import { aLHeureDe } from './fuseau.ts'
import { agendaIcs, gardesPassees, rythmeValable, type Cote, type Echange, type Passe, type Rythme, type Vacance } from './garde.ts'

const PAGE = 'https://elisabhty.github.io/nidoo/enfant.html'
type Lu = { id: string; cote: Cote; prenom: string; rythme: Rythme | null; vacances: Vacance[]; jeton: string | null; echanges: Echange[]; /** celui du planning, ou de la maison où il a été fait */ fuseau?: string | null; /** les plannings remplacés : les passages déjà passés ne bougent pas dans l'agenda */ passes?: Passe[] }
// un lien coupé, ou pas encore de rythme : un agenda vide, pour que les anciens passages s'effacent du téléphone
const VIDE = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nidoo//Deux maisons//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'END:VCALENDAR', ''].join('\r\n')
const entetes = { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'private, max-age=600', 'content-disposition': 'inline; filename="nidoo.ics"', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' }

Deno.serve(async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405, headers: { allow: 'GET, HEAD' } })
  const a = new URL(req.url).searchParams.get('a') ?? ''
  if (!/^[0-9a-f]{64}$/.test(a)) return new Response('', { status: 404 })
  const cle = Deno.env.get('SUPABASE_ANON_KEY')!
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/agenda_enfant`, {
    method: 'POST', headers: { apikey: cle, authorization: `Bearer ${cle}`, 'content-type': 'application/json' }, body: JSON.stringify({ p_agenda: a }),
  }).catch(() => null)
  // la base ne répond pas : surtout pas un agenda vide (les passages disparaîtraient) ; le téléphone réessaiera
  if (!r?.ok) return new Response('', { status: 503, headers: { 'retry-after': '600' } })
  const x = (await r.json().catch(() => null)) as Lu | null
  const texte = x && rythmeValable(x.rythme)
    ? aLHeureDe(agendaIcs({ rythme: x.rythme, vacances: x.vacances ?? [], echanges: x.echanges ?? [], passes: gardesPassees(x.passes, x.echanges ?? []) }, { prenom: x.prenom, cote: x.cote, id: x.id, maintenant: new Date(), lien: x.jeton ? `${PAGE}#${x.jeton}` : undefined }), x.fuseau)
    : VIDE
  return new Response(req.method === 'HEAD' ? null : texte, { headers: entetes })
})
