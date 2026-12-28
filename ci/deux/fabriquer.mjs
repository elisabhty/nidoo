// Les cas de ci/deux/cas.json : ce que répondent les règles de l'appli (src/lib/garde.ts, src/lib/deuxMots.ts), pour vérifier
// que le widget « Ses deux maisons » (ios/App/Partage/DeuxRegles.swift) répond la même chose. À relancer quand elles changent :
//   node ci/deux/fabriquer.mjs
// tests/widgetDeux.test.mjs vérifie qu'il est à jour ; .github/workflows/ios.yml, que le Swift dit pareil.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadTs } from '../../tests/loadTs.mjs'

/** Tout est à l'heure de Paris : le résultat ne dépend pas de la machine. */
export async function fabriquer() {
  const ici = process.env.TZ
  process.env.TZ = 'Europe/Paris'
  const G = await loadTs('src/lib/garde.ts'), M = await loadTs('src/lib/deuxMots.ts'), D = await loadTs('src/lib/deuxMaisons.ts')
  const VAC = [
    { nom: 'Noël', debut: '2026-12-19', fin: '2027-01-04' }, { nom: 'Hiver', debut: '2027-02-06', fin: '2027-02-22' }, { nom: 'Printemps', debut: '2027-04-03', fin: '2027-04-19' },
    { nom: 'Ascension', debut: '2027-05-05', fin: '2027-05-10' }, { nom: 'Été', debut: '2027-07-03', fin: '2027-09-01' }, { nom: 'Toussaint', debut: '2027-10-16', fin: '2027-11-02' },
  ]
  const RY = (x = {}) => ({ modele: 'semaine', cycle: G.cycleDe('semaine'), ref: '2027-01-04', heure: '16:30', lieu: 'ecole', ou: 'a', vacances: 'moitie', premiere: 'b', annee: 2026, ...x })
  const cas = []
  const ajouter = (nom, rythme, quand, { vacances = VAC, echanges = [], cote = 'a' } = {}) => {
    const now = new Date(quand), g = { rythme, vacances, echanges }, o = G.ouEnEst(g, now), auj = G.jourDe(now)
    const passage = o.prochain && { jour: o.prochain.jour, de: o.prochain.de, vers: o.prochain.vers, heure: o.prochain.heure, ecole: o.prochain.lieu === 'ecole' }
    cas.push({
      nom, maintenant: now.toISOString(),
      enfant: { id: 'noe', n: 'Noé', c: 'soleil', lien: 'l', cote, decide: true, prive: true, autre: 'Papa', rythme, vacances, echanges, relie: true, expire: false, ouvert: false, demandes: [] },
      attendu: {
        ici: o.ici, ceSoir: o.ceSoir, passage,
        nuits: Array.from({ length: 21 }, (_, i) => G.nuit(g, G.plus(auj, i - 1))).join(''),
        quand: o.prochain && G.quand(o.prochain.jour, auj),
        ou: o.prochain && M.ouQuand(o.prochain, rythme, { moi: cote, autre: 'Papa' }).replace(/\u00a0/g, ' '),
      },
    })
  }
  const H = (j, h = '18:00') => `${j}T${h}:00${j > '2027-03-28' && j < '2027-10-31' ? '+02:00' : '+01:00'}`
  // une semaine sur deux, du vendredi au vendredi, tout au long d'une semaine et autour de l'heure du relais
  for (const j of ['2027-01-11', '2027-01-12', '2027-01-14', '2027-01-16', '2027-01-17', '2027-01-21']) ajouter(`semaine, ${j}`, RY(), H(j))
  for (const h of ['00:10', '04:59', '05:00', '07:30', '16:29', '16:30', '23:59']) ajouter(`le jour du relais, ${h}`, RY(), H('2027-01-15', h))
  for (const h of ['00:10', '04:59', '05:00']) ajouter(`le lendemain du relais, ${h}`, RY(), H('2027-01-16', h))
  // les autres rythmes, vus des deux côtés, sans l'école, ailleurs
  for (const [nom, r] of [
    ['2-2-3', RY({ modele: '223', cycle: G.cycleDe('223') })], ['2-2-5-5', RY({ modele: '2255', cycle: G.cycleDe('2255') })],
    ['un week-end sur deux', RY({ modele: 'weekend', cycle: G.cycleDe('weekend'), heure: '18:00', lieu: 'maison', ou: 'b' })],
    ['et le mercredi', RY({ modele: 'weekend', cycle: G.cycleDe('weekend', { mardi: true }), heure: '18:00' })],
    ['le dimanche, devant la gare', RY({ cycle: G.cycleDe('semaine', { jour: 6 }), lieu: 'maison', ou: 'autre', adresse: '  devant la gare ', heure: '18:00' })],
    ['le lieu n’est pas dit', RY({ lieu: 'maison', ou: undefined, vacances: 'rythme', heure: '09:05' })],
  ]) for (const j of ['2027-01-13', '2027-01-16', '2027-01-24', '2027-02-03']) for (const cote of ['a', 'b']) ajouter(`${nom}, ${j}, ${cote}`, r, H(j), { cote })
  // les vacances : la moitié chacun, qui inverse d'une année à l'autre, un pont où rien ne change, l'été
  for (const j of ['2026-12-18', '2026-12-26', '2027-01-03', '2027-02-05', '2027-02-09', '2027-02-13', '2027-02-20', '2027-02-21', '2027-04-02', '2027-05-07', '2027-07-02', '2027-08-01', '2027-08-31', '2027-10-16', '2027-10-25']) {
    ajouter(`vacances, ${j}`, RY(), H(j, '09:00'))
    ajouter(`vacances, comme d’habitude, ${j}`, RY({ vacances: 'rythme' }), H(j, '09:00'), { cote: 'b' })
  }
  // des changements acceptés : une nuit, deux nuits, et le dernier qui l'emporte
  for (const j of ['2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-26', '2027-01-28']) {
    ajouter(`une nuit, ${j}`, RY(), H(j), { echanges: [{ pour: 'a', prend: '2027-01-20', rend: null }] })
    ajouter(`deux nuits, ${j}`, RY(), H(j), { echanges: [{ pour: 'a', prend: '2027-01-20', rend: '2027-01-27' }, { pour: 'b', prend: '2027-01-27', rend: null }] })
  }
  // les jours fériés : pas d'école, même sans connaître les vacances
  for (const j of ['2026-11-11', '2027-01-01', '2027-03-29', '2027-05-06', '2027-05-17']) {
    const jour = G.jourSemaine(j), r = RY({ cycle: G.cycleDe('semaine', { jour }), ou: undefined, vacances: 'rythme' })
    for (const n of [-1, -8]) ajouter(`férié, ${j}, ${n}`, r, H(G.plus(j, n), '09:00'), { vacances: [] })
  }
  // l'école d'un autre pays : ses congés à elle (pas les jours fériés de la France), son année, sa semaine
  const DEHORS = [{ nom: 'Winter break', debut: '2026-12-19', fin: '2027-01-04' }, { nom: 'Presidents’ Day', debut: '2027-02-15', fin: '2027-02-16' }, { nom: 'Spring', debut: '2027-03-20', fin: '2027-04-06' }, { nom: 'Summer', debut: '2027-07-21', fin: '2027-09-01' }]
  for (const [nom, ecole] of [['États-Unis', { pays: 'US', debut: '08-15' }], ['Japon', { pays: 'JP', debut: '04-01' }], ['Australie', { pays: 'AU', debut: '01-28' }], ['Égypte', { pays: 'EG', debut: '09-15', jours: '71234' }], ['France', { pays: 'FR', debut: '09-01' }]])
    for (const j of ['2026-11-10', '2026-12-26', '2027-02-14', '2027-03-26', '2027-04-02', '2027-05-06', '2027-07-30', '2027-08-20'])
      for (const jour of [0, 5]) ajouter(`école ailleurs, ${nom}, ${j}, ${jour}`, RY({ cycle: G.cycleDe('semaine', { jour }), ecole }), H(j, '09:00'), { vacances: DEHORS })
  ajouter('jamais avant longtemps', RY({ modele: 'perso', cycle: 'aaaaaaaaaaaaab', vacances: 'rythme' }), H('2027-01-18'))
  if (ici === undefined) delete process.env.TZ; else process.env.TZ = ici
  const noms = [['Noé'], ['Noé', 'Lou'], ['Noé', 'Lou', 'Léa']].map((l) => ({ l, dit: D.nomsDe(l.map((prenom) => ({ prenom }))) }))
  return JSON.stringify({ cas, noms }, null, 1) + '\n'
}
export const FICHIER = fileURLToPath(new URL('./cas.json', import.meta.url))
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(FICHIER, await fabriquer()); console.log(FICHIER) }
