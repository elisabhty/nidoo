// NIDOO — les fonctions qui demandaient à Gemini, fermées le 27 déc. (Elisa : « on enlève Gemini de l'appli complète ») : lire-evenement,
// lire-photo, lire-document et lire-emploi-du-temps portent toutes ce code. Le téléphone lit lui-même (src/lib/lecture) ; une appli pas
// encore à jour s'entend répondre « indisponible », et dit de réessayer plus tard.
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}
Deno.serve((req) => (req.method === 'OPTIONS' ? new Response('ok', { headers: CORS }) : new Response(JSON.stringify({ erreur: 'indisponible' }), { status: 410, headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' } })))
