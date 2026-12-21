// NIDOO — « lire-lien » : ce qui touche aux accès, à part du reste (21 déc.). Le client Supabase de la fonction (clé de
// service : compter les lectures, garder les résultats), la clé Gemini (le secret d'Edge Function GEMINI_CLE s'il
// existe, sinon le coffre de Supabase, « gemini_cle », lu par public.cle_gemini()), l'appel à Gemini, et les seuls liens
// qu'on accepte d'ouvrir, et qui appelle (il faut être connecté). La lecture des pages (index.ts) n'y touche que par
// ces portes.
import { createClient } from 'jsr:@supabase/supabase-js@2'

export const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
}

/** Qui appelle : la personne connectée dans l'appli, d'après son jeton ; sinon personne. */
export async function quiAppelle(req: Request) {
  const jeton = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data } = await admin.auth.getUser(jeton)
  return data
}

// ───── Un lien sûr : http(s), une adresse publique ─────
export function lienSur(brut: string): URL | null {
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

let cle: string | null | undefined
async function cleGemini(): Promise<string | null> {
  if (cle) return cle
  const env = Deno.env.get('GEMINI_CLE')
  if (env) return (cle = env)
  const { data } = await admin.rpc('cle_gemini')
  cle = typeof data === 'string' && data.trim() ? data.trim() : null
  return cle
}

/** Une clé Gemini est-elle là ? Sans elle, la fonction rend ce que la page dit d'elle-même. */
export const aGemini = async (): Promise<boolean> => !!(await cleGemini())

/** Une demande à Gemini (generateContent) ; null sans clé. */
export async function appelGemini(modele: string, corps: string, signal: AbortSignal): Promise<Response | null> {
  const k = await cleGemini()
  if (!k) return null
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': k },
    body: corps,
  })
}
