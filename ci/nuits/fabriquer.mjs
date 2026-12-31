// Les cas de ci/nuits/cas.json : ce que répondent les règles de l'appli (src/lib/nuits.ts), pour vérifier que les widgets
// (ios/App/Partage/NuitsRegles.swift) répondent la même chose. À relancer quand nuits.ts change :
//   node ci/nuits/fabriquer.mjs
// tests/widgetNuits.test.mjs vérifie qu'il est à jour ; .github/workflows/ios.yml, que le Swift dit pareil.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadTs } from '../../tests/loadTs.mjs'

/** Un fuseau est donné à chaque cas : le résultat ne dépend pas de la machine. Les heures attendues sont celles du bébé. */
export async function fabriquer() {
  const N = await loadTs('src/lib/nuits.ts')
  const [p, m] = ['papa', 'maman']
  const ici = process.env.TZ
  const cas = []
  const ajouter = (nom, r, now, reveils = [], changements = [], fuseau = 'Europe/Paris') => {
    process.env.TZ = fuseau
    const quand = new Date(now)
    const base = { bebe_id: 'lou', family_id: 'f', parents: [p, m], debut: 1260, releve: 120, fin: 420, premier: p, ref: '2026-12-20', repas: 'sein', allaite: m, fuseau, ...r }
    const rv = reveils.map(([avant, kind, cote], i) => ({ id: `r${i}`, family_id: 'f', bebe_id: 'lou', member_id: m, kind, cote: cote ?? null, at: new Date(quand.getTime() - avant * 60000).toISOString() }))
    const ch = changements.map(([at, h], i) => ({ id: `c${i}`, bebe_id: 'lou', par: p, at: new Date(at).toISOString(), avant: { ...base, ...h }, apres: base }))
    const v = N.reglageDuMoment(base, ch, quand)
    const e = N.etatNuit(v, quand)
    const rel = N.pourLaReleve(rv, 'lou', quand)
    const depuis = (x) => (x ? Math.floor((quand.getTime() - Date.parse(x.at)) / 60000) : null)
    cas.push({
      nom,
      maintenant: quand.toISOString(),
      bebe: {
        id: 'lou', n: 'Bébé Lou', c: 'lavande', debut: base.debut, releve: base.releve, fin: base.fin, premier: base.premier, ref: base.ref, repas: base.repas, fuseau,
        // un parent seul : une place vide à côté de lui (supabase/migrations/20261226120000_nuits_seul.sql)
        parents: [...(N.enSolo(base) ? [] : [{ id: p, n: 'Papa', c: 'ciel', la: true }]), { id: m, n: 'Maman', c: 'rose', la: true }, ...(N.enSolo(base) ? [{ id: '', n: '', c: 'lavande', la: false }] : [])],
        ...(base.apart ? { apart: base.apart, autres: [{ id: 'nom:Mamie', n: 'Mamie', c: 'peche', la: true }] } : {}),
        changements: ch.map((c) => ({ at: c.at, debut: c.avant.debut, releve: c.avant.releve, fin: c.avant.fin })),
        reveils: rv.map((x) => ({ id: x.id, k: x.kind, c: x.cote, at: x.at, de: x.member_id })),
      },
      attendu: {
        ...(N.sansTour(base, e.cle) ? { seul: true } : {}), enCours: e.enCours, premier: e.premier, second: e.second, qui: e.garde, avantReleve: e.avantReleve,
        debut: e.debut.getTime() / 1000, releve: e.releve.getTime() / 1000, fin: e.fin.getTime() / 1000,
        repas: depuis(rel.repas), coteSuivant: rel.coteSuivant, couche: depuis(rel.couche),
        hier: N.compterReveils(N.journalDe(rv, v, N.nuitDerniere(v, quand), quand)),
        heureReleve: N.heureDe(e.releve), heureFin: N.heureDe(e.fin),
      },
    })
  }
  const J = (j, h) => `2026-12-${j}T${h}:00+01:00`
  // les moments d'une nuit, deux soirs de suite (on alterne), et avant la nuit de référence
  for (const j of ['19', '20', '21']) for (const h of ['00:00', '01:59', '02:00', '06:59', '07:00', '12:00', '20:59', '21:00', '23:59']) ajouter(`${j} à ${h}`, {}, J(j, h))
  // d'autres heures : une relève à minuit, une nuit qui commence tard, une fin à la demie
  for (const h of ['22:00', '23:59', '00:00', '05:30', '06:29', '06:30']) ajouter(`minuit, ${h}`, { debut: 1140, releve: 0, fin: 390 }, J('24', h))
  for (const h of ['23:29', '23:30', '02:59', '03:00', '08:59', '09:00']) ajouter(`tard, ${h}`, { debut: 1410, releve: 180, fin: 540, premier: m }, J('26', h))
  // les réveils
  ajouter('rien de noté', {}, J('25', '03:10'))
  ajouter('une tétée', {}, J('25', '03:10'), [[170, 'tetee', 'g'], [168, 'couche']])
  ajouter('les deux côtés', {}, J('25', '03:10'), [[20, 'tetee', 'd'], [35, 'tetee', 'g'], [200, 'couche'], [210, 'calin']])
  ajouter('un biberon après une tétée', { repas: 'mixte' }, J('25', '03:10'), [[40, 'biberon'], [230, 'tetee', 'd']])
  ajouter('trop vieux', {}, J('25', '03:10'), [[721, 'tetee', 'g'], [719, 'couche']])
  ajouter('le matin, on compte', {}, J('25', '09:00'), [[90, 'tetee', 'g'], [110, 'couche'], [300, 'tetee', 'd'], [320, 'calin'], [345, 'couche'], [600, 'tetee', 'g'], [900, 'tetee', 'd']])
  // les heures changées pendant la nuit : elle garde les siennes, le soir suivant prend les nouvelles
  for (const h of ['02:30', '03:30', '20:30', '21:30']) ajouter(`changées à 1 h, ${h}`, { releve: 180, debut: 1200 }, J('25', h), [], [[J('25', '01:00'), { debut: 1260, releve: 120 }]])
  ajouter('changées deux fois', { releve: 240 }, J('25', '02:30'), [], [[J('24', '22:00'), { releve: 120 }], [J('25', '01:00'), { releve: 180 }]])
  ajouter('changées avant la nuit', { releve: 240 }, J('25', '02:30'), [], [[J('24', '15:00'), { releve: 120 }]])
  // le passage à l'heure d'été et à l'heure d'hiver
  for (const h of ['2026-03-29T00:30:00Z', '2026-03-29T01:30:00Z', '2026-03-29T04:59:00Z', '2026-03-29T05:00:00Z']) ajouter(`été ${h}`, { ref: '2026-03-20', releve: 90 }, h)
  for (const h of ['2026-10-24T23:30:00Z', '2026-10-25T02:30:00Z', '2026-10-25T05:59:00Z', '2026-10-25T06:00:00Z']) ajouter(`hiver ${h}`, { ref: '2026-10-20', releve: 240 }, h)
  // un parent seul : ni tour, ni relais
  for (const h of ['03:10', '14:30', '20:59', '21:00']) ajouter(`seule, ${h}`, { parents: [m], premier: m }, J('25', h), [[95, 'tetee', 'g'], [90, 'couche'], [300, 'tetee', 'd']])
  // « Qui veille cette nuit ? » : une nuit à part, et elle seule ; toute la nuit, ou deux tours ; chez un parent seul aussi
  for (const h of ['20:00', '23:00']) for (const [n, t] of [['mamie toute la nuit', ['nom:Mamie', 'nom:Mamie']], ['mamie puis maman', ['nom:Mamie', m]], ['maman toute la nuit', [m, m]]]) ajouter(`${n}, ${h}`, { apart: { '2026-12-25': t } }, J('25', h))
  for (const j of ['25', '26', '27']) ajouter(`mamie le 25, vu le ${j} à 3 h`, { apart: { '2026-12-25': ['nom:Mamie', 'nom:Mamie'] } }, J(j, '03:00'))
  for (const h of ['01:00', '03:00', '12:00']) ajouter(`seule, avec mamie, ${h}`, { parents: [m], premier: m, apart: { '2026-12-25': ['nom:Mamie', m] } }, J('26', h))
  // un bébé ailleurs
  for (const h of ['2026-12-25T02:00:00Z', '2026-12-25T07:30:00Z', '2026-12-25T12:00:00Z', '2026-12-25T18:00:00Z']) ajouter(`Montréal ${h}`, {}, h, [[25, 'biberon']], [], 'America/Toronto')
  if (ici === undefined) delete process.env.TZ
  else process.env.TZ = ici
  return JSON.stringify(cas, null, 1) + '\n'
}

export const FICHIER = fileURLToPath(new URL('./cas.json', import.meta.url))
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const texte = await fabriquer()
  if (process.argv.includes('--verifier')) process.exit(readFileSync(FICHIER, 'utf8') === texte ? 0 : 1)
  writeFileSync(FICHIER, texte)
  console.log(`${JSON.parse(texte).length} cas`)
}
