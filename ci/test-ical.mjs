// Essai réel de sync-ical (Elisa, 10 déc. : « teste un vrai lien ») : un compte invisible, une maison d'essai, un enfant,
// puis de vrais calendriers en ligne. On n'affiche que des comptes et quelques matières.
import { readFileSync } from 'node:fs'
const env = Object.fromEntries(readFileSync('.env.production', 'utf8').split('\n').filter((l) => /^VITE_/.test(l)).map((l) => l.split('=')))
const URL_ = env.VITE_SUPABASE_URL, KEY = env.VITE_SUPABASE_KEY
const h = (jeton) => ({ apikey: KEY, authorization: `Bearer ${jeton ?? KEY}`, 'content-type': 'application/json' })
const j = async (r) => { const t = await r.text(); try { return JSON.parse(t) } catch { return t } }

const s = await j(await fetch(`${URL_}/auth/v1/signup`, { method: 'POST', headers: h(), body: JSON.stringify({ data: {} }) }))
const jeton = s.access_token
console.log('compte invisible :', jeton ? 'ok' : JSON.stringify(s).slice(0, 200), s.user?.id)
const rpc = async (nom, corps) => j(await fetch(`${URL_}/rest/v1/rpc/${nom}`, { method: 'POST', headers: h(jeton), body: JSON.stringify(corps) }))
const fid = await rpc('create_family', { p_name: 'Essai iCal NIDOO', p_house_type: 'maison', p_display_name: 'Essai', p_avatar: 'perso:s0.h4.c5.e2.g0.b0.m0.f1.o1.l0.t2.a1.p0.v0.k50', p_color: 'ciel' })
console.log('FAMILLE_ESSAI', JSON.stringify(fid))
await rpc('add_child', { p_family: fid, p_name: 'Lou', p_avatar: 'perso:s2.h2.c2.e1.g0.b0.m0.f1.o0.l0.t5.a2.p0.v0.k62', p_color: 'soleil' })
const membres = await j(await fetch(`${URL_}/rest/v1/members?family_id=eq.${fid}&select=id,display_name,user_id`, { headers: h(jeton) }))
const enfant = membres.find((m) => !m.user_id)?.id
console.log('enfant :', enfant)

const sync = async (url) => {
  const t0 = Date.now()
  const r = await fetch(`${URL_}/functions/v1/sync-ical`, { method: 'POST', headers: h(jeton), body: JSON.stringify({ famille: fid, membre: enfant, url }) })
  return { statut: r.status, corps: await j(r), ms: Date.now() - t0 }
}
const LIENS = [
  ['Celcat (Nantes Université, emploi du temps d’un groupe)', 'https://edt.univ-nantes.fr/sciences/g102206.ics'],
  ['FlOpEDT (IUT de Nantes, heures « flottantes », lignes repliées)', 'https://flopedt.iut-nantes.univ-nantes.fr/fr/ics/info/tutor/304.ics'],
  ['webcal:// (calendrier sportif)', 'webcal://ics.fixtur.es/v2/paris-saint-germain.ics'],
  ['Pronote, serveur de démonstration, jeton faux', 'https://demo.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=FAUX&version=2025.1.1&param=66'],
  ['Une page qui n’est pas un calendrier', 'https://www.education.gouv.fr/'],
  ['Un calendrier qui n’existe plus', 'https://edt.univ-nantes.fr/sciences/g999999999.ics'],
  ['Une adresse locale', 'https://127.0.0.1/a.ics'],
]
for (const [nom, url] of LIENS) {
  const r = await sync(url)
  console.log(`\n▶ ${nom}\n  ${r.statut} ${JSON.stringify(r.corps)} (${r.ms} ms)`)
  if (r.statut === 200) {
    const seances = await j(await fetch(`${URL_}/rest/v1/cours_seances?member_id=eq.${enfant}&select=debut,fin,titre,salle,annule,motif&order=debut&limit=2000`, { headers: h(jeton) }))
    const e = await j(await fetch(`${URL_}/rest/v1/cours_enfants?member_id=eq.${enfant}&select=ical_nom,ical_sync,ical_erreur`, { headers: h(jeton) }))
    const paris = (iso) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    console.log(`  séances rangées : ${seances.length} · annulées : ${seances.filter((x) => x.annule).length} · état : ${JSON.stringify(e[0])}`)
    for (const x of seances.slice(0, 4)) console.log(`   - ${paris(x.debut)} → ${paris(x.fin).slice(-5)} · ${x.titre}${x.salle ? ' · ' + x.salle : ''}${x.annule ? ' · ANNULÉ (' + x.motif + ')' : ''}`)
    const titres = [...new Set(seances.map((x) => x.titre))]
    console.log(`  matières (${titres.length}) : ${titres.slice(0, 8).join(' | ')}`)
  }
}
// relire sans lien : moins d'une minute après → la lecture d'avant
const relire = await fetch(`${URL_}/functions/v1/sync-ical`, { method: 'POST', headers: h(jeton), body: JSON.stringify({ famille: fid, membre: enfant }) })
console.log('\nrelire tout de suite :', relire.status, JSON.stringify(await j(relire)))
// le lien ne se relit pas depuis l'appli
const lien = await fetch(`${URL_}/rest/v1/cours_liens?select=url`, { headers: h(jeton) })
console.log('lire cours_liens depuis l’appli :', lien.status, JSON.stringify(await j(lien)).slice(0, 120))
// un étranger (autre compte invisible) ne peut pas relire l'enfant
const s2 = await j(await fetch(`${URL_}/auth/v1/signup`, { method: 'POST', headers: h(), body: JSON.stringify({ data: {} }) }))
const etr = await fetch(`${URL_}/functions/v1/sync-ical`, { method: 'POST', headers: h(s2.access_token), body: JSON.stringify({ famille: fid, membre: enfant, url: LIENS[0][1] }) })
console.log('un étranger :', etr.status, JSON.stringify(await j(etr)))
console.log('COMPTES_ESSAI', s.user?.id, s2.user?.id)
