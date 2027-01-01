// sync-ical de bout en bout (Elisa, 11 déc. : « T'as pas testé un lien ») : la vraie fonction, avec une base en mémoire
// et un faux serveur d'école à la place du réseau. Le lien webcal://, les en-têtes, les redirections, les refus, la
// relecture du lien gardé, le fichier .ics qui remplace le lien.
import { after, test } from 'node:test'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { build } from 'esbuild'

// ───── une base en mémoire : juste ce que sync-ical utilise ─────
const db = { members: [], cours_liens: [], cours_seances: [], cours_enfants: [], cours_partages: [] }
function requete(table) {
  const q = { op: 'select', filtres: [], donnees: null }
  const garde = (r) => q.filtres.every(([k, v, pas]) => (pas ? r[k] !== v : r[k] === v))
  const executer = () => {
    if (q.op === 'select') return { data: db[table].filter(garde), error: null }
    if (q.op === 'delete') return ((db[table] = db[table].filter((r) => !garde(r))), { data: null, error: null })
    for (const l of [q.donnees].flat()) {
      const i = q.op === 'upsert' ? db[table].findIndex((r) => r.member_id === l.member_id) : -1
      if (i >= 0) db[table][i] = { ...db[table][i], ...l }
      else db[table].push({ ...l })
    }
    return { data: null, error: null }
  }
  const b = {
    select: () => b, eq: (k, v) => (q.filtres.push([k, v]), b), neq: (k, v) => (q.filtres.push([k, v, true]), b),
    delete: () => ((q.op = 'delete'), b), insert: (d) => ((q.op = 'insert'), (q.donnees = d), b), upsert: (d) => ((q.op = 'upsert'), (q.donnees = d), b),
    maybeSingle: async () => ({ data: executer().data?.[0] ?? null, error: null }),
    then: (ok, ko) => Promise.resolve(executer()).then(ok, ko),
  }
  return b
}
let bail = null
let panneRemplacement = false
const alertes = []
async function rpc(n, p) {
  if (n === 'cours_remplacer') {
    // Réponse d'une transaction SQL : si elle échoue, aucune de ses écritures n'est visible.
    if (panneRemplacement) return { error: { message: 'panne de la base' } }
    const {p_membre: member_id, p_famille: family_id} = p
    if (p.p_oublier || p.p_fichier) db.cours_liens = db.cours_liens.filter(x=>x.member_id!==member_id)
    else {
      db.cours_liens = db.cours_liens.filter(x=>x.member_id!==member_id)
      db.cours_liens.push({member_id,family_id,url:p.p_url})
    }
    db.cours_seances = db.cours_seances.filter(x=>x.member_id!==member_id)
    if (!p.p_oublier) db.cours_seances.push(...p.p_lignes.map(x=>({...x,member_id,family_id})))
    const e = db.cours_enfants.find(x=>x.member_id===member_id) ?? {member_id,family_id}
    if (!db.cours_enfants.includes(e)) db.cours_enfants.push(e)
    Object.assign(e,{ical_nom:p.p_oublier?null:p.p_nom,ical_sync:p.p_oublier?null:new Date().toISOString(),ical_erreur:null,ical_fichier:!p.p_oublier&&p.p_fichier})
    if (bail?.member_id===member_id) bail=null
    return { data: p.p_oublier ? {ok:true} : {ok:true,nb:p.p_lignes.length} }
  }
  if (n === 'cours_reserver') {
    const l = db.cours_liens.find(x => x.member_id === p.p_membre && x.family_id === p.p_famille)
    if (!l) return { data: { erreur: 'pas-de-lien' } }
    if (bail) return { data: { erreur: 'en-cours' } }
    const e = db.cours_enfants.find(x => x.member_id === l.member_id)
    if (Date.now() - Date.parse(e?.ical_sync) < (p.p_auto ? 900000 : 60000)) return { data: null }
    bail = l
    return { data: { bail: l.member_id, url: l.url, avant: db.cours_seances.filter(x => x.member_id === l.member_id), fuseau: 'Europe/Paris' } }
  }
  assert.equal(n, 'cours_terminer')
  assert.equal(p.p_bail, bail.member_id)
  const { member_id, family_id } = bail
  bail = null
  const e = db.cours_enfants.find(x => x.member_id === member_id)
  e.ical_erreur = p.p_erreur ?? null
  if (p.p_lignes) {
    e.ical_sync = new Date().toISOString()
    db.cours_seances = [...db.cours_seances.filter(x => x.member_id !== member_id), ...p.p_lignes.map(x => ({ ...x, member_id, family_id }))]
    alertes.push(...p.p_avis)
  }
  return { data: true }
}
globalThis.__fauxSupabase = () => ({ auth: { getUser: async (j) => ({ data: { user: j === 'jeton' ? { id: 'u1' } : j === 'eleve' ? { id: 'u2' } : null } }) }, from: requete, rpc })

// ───── un faux serveur d'école ─────
const p2 = (n) => String(n).padStart(2, '0')
const demain = new Date(Date.now() + 86400000)
const quand = (h) => `${demain.getFullYear()}${p2(demain.getMonth() + 1)}${p2(demain.getDate())}T${p2(h)}0000`
const ICS = ['BEGIN:VCALENDAR', 'PRODID:-//INDEX EDUCATION//PRONOTE//FR',
  'BEGIN:VEVENT', 'UID:maths@pronote', `DTSTART;TZID=Europe/Paris:${quand(8)}`, `DTEND;TZID=Europe/Paris:${quand(9)}`, 'SUMMARY:MATHEMATIQUES', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:anglais@pronote', `DTSTART;TZID=Europe/Paris:${quand(10)}`, `DTEND;TZID=Europe/Paris:${quand(11)}`, 'SUMMARY:Anglais', 'DESCRIPTION:Prof absent',
  'BEGIN:VALARM', 'UID:rappel', 'DESCRIPTION:Rappel', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
const pages = {
  '/calendar/export_execute.php': () => new Response(Buffer.from(ICS.replace('Anglais', 'Español').replaceAll('VEVENT', 'vevent'), 'latin1'), { headers: { 'content-type': 'text/calendar; charset="ISO-8859-1"' } }),
  '/vide.ics': () => new Response('BEGIN:VCALENDAR\nEND:VCALENDAR'),
  '/page.ics': () => new Response('<html>' + ICS + '</html>'),
  '/ical/eleve.ics': () => new Response(ICS, { headers: { 'content-type': 'text/calendar' } }),
  '/ical/demenage.ics': () => new Response(null, { status: 302, headers: { location: 'https://edt.lycee-exemple.fr/ical/eleve.ics' } }),
  '/ical/piege.ics': () => new Response(null, { status: 302, headers: { location: 'https://169.254.169.254/latest/meta-data' } }),
  '/ical/interdit.ics': () => new Response('Forbidden', { status: 403 }),
  '/ical/disparu.ics': () => new Response('Not found', { status: 404 }),
  '/ical/page.ics': () => new Response('<html>Connexion</html>', { headers: { 'content-type': 'text/html' } }),
}
const requetes = []
globalThis.fetch = async (url, init) => {
  const u = new URL(url)
  requetes.push({ url: u, init })
  if (!['0750001a.index-education.net', 'edt.lycee-exemple.fr', 'campus.example.jp'].includes(u.hostname)) throw new Error('pas de réseau dans les tests')
  return (pages[u.pathname] ?? (() => new Response('?', { status: 500 })))()
}

// ───── la vraie fonction ─────
let servir
globalThis.Deno = { env: { get: () => 'x' }, serve: (h) => { servir = h } }
// la fonction note le site et le code des refus : pas dans la sortie des tests
const console0 = console.error
console.error = () => undefined
after(() => { console.error = console0 })
const r = await build({
  entryPoints: [resolve(process.cwd(), 'supabase/functions/sync-ical/index.ts')], bundle: true, write: false, format: 'esm', target: 'es2022', platform: 'neutral', logLevel: 'silent',
  plugins: [{ name: 'jsr', setup(b) {
    b.onResolve({ filter: /^jsr:/ }, () => ({ path: 'supabase', namespace: 'faux' }))
    b.onLoad({ filter: /.*/, namespace: 'faux' }, () => ({ contents: 'export const createClient = (...a) => globalThis.__fauxSupabase(...a)', loader: 'js' }))
  } }],
})
await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))

async function appeler(corps, jeton = 'jeton') {
  requetes.length = 0
  const rep = await servir(new Request('http://local/sync-ical', { method: 'POST', headers: { authorization: `Bearer ${jeton}` }, body: JSON.stringify({ famille: 'fam', membre: 'enfant', ...corps }) }))
  return { statut: rep.status, ...(await rep.json()) }
}
const etat = () => db.cours_enfants.find((e) => e.member_id === 'enfant') ?? {}
const lien = () => db.cours_liens[0]?.url ?? null
const EDT = 'webcal://0750001a.index-education.net/ical/'

test('sync-ical : un lien webcal:// de Pronote, lu, gardé, relu', async () => {
  db.members = [{ id: 'moi', family_id: 'fam', user_id: 'u1' }, { id: 'enfant', family_id: 'fam', user_id: null }, { id: 'cadet', family_id: 'fam', user_id: null }]
  assert.equal((await appeler({ url: EDT + 'eleve.ics' }, 'inconnu')).erreur, 'connexion')
  assert.equal((await appeler({ membre: 'ailleurs', url: EDT + 'eleve.ics' })).erreur, 'maison')

  const r1 = await appeler({ url: EDT + 'eleve.ics?icalsecurise=JETON' })
  assert.deepEqual(r1, { statut: 200, ok: true, nb: 2 })
  // webcal:// lu en https://, text/calendar et le français annoncés, les redirections suivies à la main
  const { url, init } = requetes[0]
  assert.equal(url.protocol, 'https:')
  assert.equal(init.redirect, 'manual')
  assert.equal(init.headers.accept, 'text/calendar, text/plain;q=0.9, */*;q=0.5')
  assert.equal(init.headers['accept-language'], 'fr-FR, fr;q=0.9')
  assert.equal(lien(), 'https://0750001a.index-education.net/ical/eleve.ics?icalsecurise=JETON')
  assert.equal(etat().ical_nom, 'Pronote')
  assert.equal(etat().ical_fichier, false)
  const anglais = db.cours_seances.find((s) => s.uid === 'anglais@pronote')
  assert.equal(anglais.motif, 'Prof absent')
  assert.equal(new Date(db.cours_seances.find((s) => s.uid === 'maths@pronote').debut).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris' }), '08:00:00')

  // relu il y a moins d'une minute : le serveur de l'école n'est pas rappelé
  assert.equal((await appeler({})).deja, true)
  assert.equal(requetes.length, 0)
  // plus tard : relu depuis le lien gardé sur le serveur
  etat().ical_sync = new Date(Date.now() - 3 * 3600000).toISOString()
  assert.equal((await appeler({})).nb, 2)
  assert.equal(requetes[0].url.search, '?icalsecurise=JETON')

  // le même lien pour le deuxième enfant (la liste « Données à récupérer » de Pronote restée sur le premier) : refusé,
  // sans appeler l'école ; le lien du premier ne bouge pas
  const r2 = await appeler({ membre: 'cadet', url: EDT + 'eleve.ics?icalsecurise=JETON' })
  assert.deepEqual(r2, { statut: 409, erreur: 'autre-enfant' })
  assert.equal(requetes.length, 0)
  assert.deepEqual(db.cours_liens.map((l) => l.member_id), ['enfant'])
  // le premier enfant peut relier à nouveau son propre lien
  etat().ical_sync = null
  assert.equal((await appeler({ url: EDT + 'eleve.ics?icalsecurise=JETON' })).nb, 2)
})

test('sync-ical : redirections, refus, lien périmé', async () => {
  assert.equal((await appeler({ url: EDT + 'demenage.ics' })).nb, 2)
  assert.deepEqual(requetes.map((x) => x.url.hostname), ['0750001a.index-education.net', 'edt.lycee-exemple.fr'])
  // une redirection vers une adresse interne n'est pas suivie
  assert.equal((await appeler({ url: EDT + 'piege.ics' })).erreur, 'lien')
  assert.equal(requetes.length, 1)
  // un nouveau lien qui ne marche pas n'est pas gardé : l'ancien reste
  assert.equal((await appeler({ url: EDT + 'interdit.ics' })).erreur, 'refuse')
  assert.equal((await appeler({ url: EDT + 'page.ics' })).erreur, 'pas-calendrier')
  assert.equal(lien(), 'https://0750001a.index-education.net/ical/demenage.ics')
  // le lien gardé n'existe plus : c'est noté, les séances restent
  db.cours_liens[0].url = 'https://0750001a.index-education.net/ical/disparu.ics'
  etat().ical_sync = new Date(Date.now() - 3 * 3600000).toISOString()
  assert.equal((await appeler({})).erreur, 'perime')
  assert.equal(etat().ical_erreur, 'perime')
  assert.equal(db.cours_seances.length, 2)
})

test('sync-ical : le fichier .ics remplace le lien, puis on délie', async () => {
  assert.equal((await appeler({ ics: 'pas un calendrier' })).erreur, 'pas-calendrier')
  assert.equal((await appeler({ ics: ICS.replace(/\d{8}T/g, '20200101T') })).erreur, 'vide')
  assert.ok(lien(), 'un fichier refusé ne touche pas au lien')
  assert.deepEqual(await appeler({ ics: ICS }), { statut: 200, ok: true, nb: 2 })
  assert.equal(requetes.length, 0)
  assert.equal(lien(), null)
  assert.equal(etat().ical_fichier, true)
  assert.equal(etat().ical_erreur, null)
  // relier un lien ensuite : ce n'est plus un fichier
  await appeler({ url: EDT + 'eleve.ics' })
  assert.equal(etat().ical_fichier, false)
  assert.deepEqual(await appeler({ oublier: true }), { statut: 200, ok: true })
  assert.equal(lien(), null)
  assert.equal(db.cours_seances.length, 0)
  assert.equal(etat().ical_nom, null)
})

test('sync-ical : abonnement international signé, puis remplacement impossible', async () => {
  const url = 'https://campus.example.jp/calendar/export_execute.php?authtoken=' + 'a'.repeat(1500)
  assert.equal((await appeler({ url })).nb, 2)
  assert.equal(etat().ical_nom, 'Moodle')
  assert.ok(db.cours_seances.some(s => s.titre === 'Español'))
  for (const [fichier, erreur] of [['vide.ics', 'vide'], ['page.ics', 'pas-calendrier']]) {
    assert.equal((await appeler({ url: 'https://campus.example.jp/' + fichier })).erreur, erreur)
    assert.equal(lien(), url)
    assert.equal(db.cours_seances.length, 2)
  }
  await appeler({ oublier: true })
})

test('sync-ical : l’emploi du temps d’une lycéenne qui a son compte est à elle', async () => {
  db.members = [{ id: 'moi', family_id: 'fam', user_id: 'u1' }, { id: 'enfant', family_id: 'fam', user_id: 'u2' }]
  db.cours_liens = [{ member_id: 'enfant', family_id: 'fam', url: 'https://0750001a.index-education.net/ical/eleve.ics' }]
  db.cours_enfants = [{ member_id: 'enfant', family_id: 'fam', ical_nom: 'Pronote', ical_sync: new Date(Date.now() - 3 * 3600000).toISOString() }]
  db.cours_seances = []
  db.cours_partages = []
  // privé : le parent ne relit pas, ne relie pas, ne délie pas
  assert.equal((await appeler({})).erreur, 'maison')
  assert.equal((await appeler({ url: EDT + 'eleve.ics' })).erreur, 'maison')
  assert.equal(requetes.length, 0)
  // montré au parent : il peut faire relire, rien de plus
  db.cours_partages = [{ member_id: 'enfant', family_id: 'fam', mode: 'selection', avec: ['moi'] }]
  assert.deepEqual(await appeler({}), { statut: 200, ok: true, nb: 2 })
  for (const corps of [{ url: EDT + 'eleve.ics' }, { ics: ICS }, { oublier: true }]) {
    const r = await appeler(corps)
    assert.deepEqual([r.statut, r.erreur], [403, 'proprietaire'])
  }
  assert.equal(lien(), 'https://0750001a.index-education.net/ical/eleve.ics')
  assert.equal(db.cours_seances.length, 2)
  // montré à quelqu'un d'autre : plus rien ; à toute la maison : de nouveau
  db.cours_partages = [{ member_id: 'enfant', family_id: 'fam', mode: 'selection', avec: ['mamie'] }]
  assert.equal((await appeler({})).erreur, 'maison')
  db.cours_partages = [{ member_id: 'enfant', family_id: 'fam', mode: 'famille', avec: [] }]
  assert.equal((await appeler({})).statut, 200)
  // elle, depuis son compte : elle délie
  assert.deepEqual(await appeler({ oublier: true }, 'eleve'), { statut: 200, ok: true })
  assert.equal(lien(), null)
})

test('un parent et une élève relisent ensemble, une seule requête et une seule alerte de salle', async () => {
  db.members = [{ id:'parent',family_id:'fam',user_id:'u1' },{ id:'enfant',family_id:'fam',user_id:'u2' }]
  db.cours_partages = [{ member_id:'enfant',family_id:'fam',mode:'famille',avec:[] }]
  db.cours_liens = []
  db.cours_seances = []
  db.cours_enfants = []
  alertes.length = 0
  pages['/commun.ics'] = () => new Response(ICS)
  assert.equal((await appeler({url:'https://edt.lycee-exemple.fr/commun.ics'},'eleve')).nb,2)
  etat().ical_sync = new Date(Date.now()-3600000).toISOString()
  let lectures = 0
  pages['/commun.ics'] = async () => {
    lectures++
    await new Promise(resolve => setImmediate(resolve))
    return new Response(ICS.replace('SUMMARY:MATHEMATIQUES','SUMMARY:MATHEMATIQUES\nLOCATION:B12'))
  }
  const reponses = await Promise.all([appeler({auto:true}),appeler({},'eleve')])
  assert.equal(lectures,1)
  assert.equal(reponses.filter(x=>x.ok).length,1)
  assert.equal(reponses.filter(x=>x.erreur==='en-cours').length,1)
  assert.deepEqual(alertes.map(x=>x.type),['salle'])
})


test('un remplacement échoué ou un fichier tronqué ne se dit pas réussi et ne touche pas à l’ancien planning', async () => {
  db.members = [{ id:'parent',family_id:'fam',user_id:'u1' },{ id:'enfant',family_id:'fam',user_id:'u2' }]
  db.cours_liens = []; db.cours_seances = []; db.cours_enfants = []; bail=null
  assert.equal((await appeler({url:EDT+'eleve.ics'},'eleve')).nb,2)
  const avant = structuredClone({lien:db.cours_liens,seances:db.cours_seances,enfant:db.cours_enfants})
  const intact = () => assert.deepEqual({lien:db.cours_liens,seances:db.cours_seances,enfant:db.cours_enfants},avant)
  assert.deepEqual(await appeler({ics:ICS.replace(/END:VCALENDAR\s*$/,'')},'eleve'),{statut:422,erreur:'pas-calendrier'})
  intact()
  panneRemplacement=true
  try {
    for (const corps of [{ics:ICS},{url:EDT+'demenage.ics'},{oublier:true}]) {
      assert.deepEqual(await appeler(corps,'eleve'),{statut:500,erreur:'reseau'})
      intact()
    }
  } finally { panneRemplacement=false }
  assert.equal((await appeler({ics:ICS},'eleve')).nb,2)
  assert.equal(lien(),null)
  assert.equal(etat().ical_fichier,true)
})
