import { lienValide, lireCalendrier, type SeanceLue } from './ical.ts'
import { changements } from './changements.ts'
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2'

/** Le calendrier, en suivant au plus 3 redirections, chacune vers un vrai nom de site ; 3 Mo au plus, 12 s au plus. */
export async function telecharger(url: string): Promise<string> {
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

export function lireFlux(texte: string, fuseau: string | null, avant: SeanceLue[] = []) {
  if (!/^\s*BEGIN:VCALENDAR[ \t]*\r?\n/i.test(texte) || !/\nEND:VCALENDAR\s*$/i.test(texte)) throw new Error('pas-calendrier')
  const maintenant = Date.now()
  const debut = maintenant - 7 * 86400000, fin = maintenant + 56 * 86400000
  const lignes = lireCalendrier(texte, new Date(debut), new Date(fin), { fuseau, precedentes: avant })
  // Un fichier de seuls avis d'annulation n'est pas nécessairement un export complet : ne pas effacer les autres cours.
  // Une séance annulée porte son origine, même si sa dernière heure effective avait changé.
  if (avant.length && lignes.length && lignes.every(s => s.annule)) {
    const cle = (s: SeanceLue) => JSON.stringify([s.uid, Date.parse(s.origine ?? s.debut)])
    const touches = new Set(lignes.map(cle))
    const auxHeures = new Set(lignes.map(s => JSON.stringify([s.uid, Date.parse(s.debut)])))
    lignes.push(...avant.filter(s => !touches.has(cle(s)) &&
      !auxHeures.has(JSON.stringify([s.uid, Date.parse(s.debut)])) &&
      Date.parse(s.fin) > debut && Date.parse(s.debut) < fin))
  }
  return [...new Map(lignes.map(s => [s.uid + s.debut, s])).values()].sort((a,b) => Date.parse(a.debut) - Date.parse(b.debut))
}

type Lecture = { bail: string; url: string; fuseau: string; avant: SeanceLue[] }
export async function relire(admin: SupabaseClient, demande: { p_ticket: string } | { p_famille: string; p_membre: string; p_auto: boolean }) {
  const { data, error } = await admin.rpc('cours_reserver', demande)
  if (error) return { erreur: 'reseau' }
  if (!data) return { ok: true, deja: true }
  if (data.erreur) return { erreur: data.erreur as string }
  const { bail, url, fuseau, avant } = data as Lecture
  let lignes: SeanceLue[]
  try {
    lignes = lireFlux(await telecharger(url), fuseau, avant)
    if (!lignes.length && avant.some(s => Date.parse(s.fin) > Date.now())) throw new Error('vide')
  } catch (e) {
    const erreur = e instanceof Error && ['vide','pas-calendrier','perime','refuse','lien','trop-gros'].includes(e.message) ? e.message : 'injoignable'
    await admin.rpc('cours_terminer', { p_bail: bail, p_erreur: erreur })
    return { erreur }
  }
  const fin = await admin.rpc('cours_terminer', { p_bail: bail, p_lignes: lignes, p_avis: changements(avant, lignes) })
  if (fin.error || !fin.data) return { erreur: 'reseau' }
  return { ok: true, nb: lignes.length }
}

