import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const lire = (f) => readFileSync(f, 'utf8')
const SQL = lire('supabase/migrations/20261227233000_widget_habitudes.sql'), VUES = lire('ios/App/NidooWidgets/VuesMois.swift'), DIRECT = lire('ios/App/Partage/MoisDirect.swift')
const PLUGIN = lire('ios/App/App/NidooPlugin.swift')
const KINDS = ['NidooBudgetMois', 'NidooBudgetMochi', 'NidooBudgetNoter']

test('les trois widgets du mois vivent à côté du widget « Budget », sans prendre son nom', () => {
  const page = lire('src/components/catalogueWidgets.tsx'), liste = lire('src/lib/catalogueWidgets.ts'), lot = lire('ios/App/NidooWidgets/NidooWidgetsBundle.swift')
  for (const k of KINDS) {
    assert.ok(VUES.includes(`kind: "${k}"`) && DIRECT.includes(`"${k}"`) && liste.includes(`kind: '${k}'`), k)
    // une coque d'avant connaît « Budget » mais pas ceux-là : elle ne les propose pas
    assert.ok(page.includes(`${k}: 'budgetMois'`), k)
  }
  assert.ok(liste.includes("kind: 'NidooBudget'") && page.includes("NidooBudget: 'budget'") && !VUES.includes('kind: "NidooBudget"'))
  for (const w of ['BudgetWidget()', 'BudgetMoisWidget()', 'BudgetMochiWidget()', 'BudgetNoterWidget()']) assert.ok(lot.includes(`        ${w}\n`), w)
  assert.ok(PLUGIN.includes('CAPPluginMethod(name: "budgetMois"') && PLUGIN.includes('@objc func budgetMois('))
  assert.ok(lire('src/lib/budgetDirect.ts').includes("pontSait('budgetMois')"))
})

test('les liens des widgets sont ceux que l’appli connaît', async () => {
  const { demandeDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })
  const l = [...VUES.matchAll(/(?:Vers\(|ouvre\(|lien: |raccourci\("[^"]+", )"([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual([...new Set(l)].sort(), ['budget/\\(b.b.id)', 'budget/\\(e.vu?.b.id ?? ', 'budget/maison', 'budget/maison/photo', 'budget/maison/saisir'])
  assert.deepEqual(demandeDuChemin('budget/maison'), { seg: 'budget', budget: null })
  assert.deepEqual(demandeDuChemin('budget/maison/photo'), { seg: 'budget', budget: null, noter: 'photo' })
  assert.deepEqual(demandeDuChemin('budget/maison/saisir'), { seg: 'budget', budget: null, noter: 'saisir' })
})

test('le téléphone et la base parlent de la même chose', () => {
  for (const [f, a] of [['widget_mois', 'p_key text'], ['widget_depense', 'p_key text, p_id uuid, p_ou text, p_total bigint, p_poste text'], ['widget_depense_retirer', 'p_key text, p_id uuid']]) {
    assert.ok(SQL.includes(`create function public.${f}(${a})`), f)
    assert.ok(DIRECT.includes(`"${f}"`), f)
  }
  assert.deepEqual([...new Set([...DIRECT.matchAll(/"(p_\w+)"/g)].map((m) => m[1]))].sort(), ['p_id', 'p_ou', 'p_poste', 'p_total'])
})

test('on ne note d’un toucher que ce qu’on a déjà noté soi-même, dans la maison, et le mois reste à ceux qui le voient', () => {
  const nu = SQL.replace(/--.*/g, '')
  assert.ok(/d\.created_by = p_me and d\.enveloppe is null and not d\.prive and d\.mensuelle is null/.test(nu))
  assert.ok(/private\.widget_habitudes\(k\.family_id, k\.member_id, auj\) h where h\.ou = p_ou and h\.total = p_total/.test(nu))
  assert.ok(/coalesce\(private\.voit_budget\(b, p_me\), false\) then/.test(nu))
  // les vacances et le « moi uniquement » ne comptent pas dans le mois de la maison
  assert.ok(/where d\.family_id = p_family and d\.enveloppe is null and not d\.prive and d\.jour between debut and fin/.test(nu))
  assert.ok(/d\.created_by = k\.member_id and d\.mensuelle is null and d\.created_at > now\(\) - interval '1 hour'/.test(nu))
  assert.ok(/revoke all on function private\.widget_habitudes/.test(nu))
  // changer de maison ou de compte efface ce que le téléphone gardait
  assert.equal(PLUGIN.split('MoisMemoire.oublier()').length - 1, PLUGIN.split(' BudgetMemoire.oublier()').length - 1)
})

test('chaque montant se cache avec l’iPhone verrouillé, Mochi n’en montre aucun, et rien n’est rouge ni alarmant', () => {
  const nu = VUES.replace(/^\s*\/\/.*$/gm, ''), l = VUES.split('\n')
  assert.ok(!/accessory|ActivityKit|Theme\.rouge/.test(nu))
  l.forEach((x, i) => { if (/Text\(verbatim: (?:e\.mots|montant|prix)/.test(x) && !x.includes('accessibilityLabel')) assert.ok(`${x}${l[i + 1]}`.includes('.privacySensitive('), x.trim()) })
  const mochi = VUES.slice(VUES.indexOf('struct VueBudgetMochi'), VUES.indexOf('// ───────── Noter une dépense'))
  assert.ok(mochi.length > 500 && !/mots\.|\.reste|\.montre|\.depense|\.t\b/.test(mochi))
  for (const [, t] of nu.matchAll(/"((?:[^"\\]|\\.)*)"/g)) assert.ok(!/attention|danger|dépassé|alerte|trop/i.test(t), t)
})

test('chaque phrase des widgets existe dans les cinq autres langues', () => {
  const connus = ['en', 'es', 'pt', 'it', 'de'].map((l) => JSON.parse(lire(`ios/App/Partage/langue-${l}.json`)))
  // (« Text(verbatim:) » ne traduit pas : la phrase passe d'abord par Langue.tr ou Sous.mois)
  assert.ok(!/Text\(verbatim: "[A-ZÀ-Ý][^"\\]*[a-zà-ÿ]{3}/.test(VUES))
  for (const [, t] of VUES.matchAll(/(?:Langue\.tr|Sous\.mois|\bText|raccourci)\("((?:[^"\\]|\\u\{\w+\})+)"/g)) {
    const n = t.replace(/\\u\{00A0\}/g, ' ').replace(/'/g, '’')
    for (const d of connus) assert.ok(d[n], n)
  }
  assert.ok(/let mot = !maison \? Langue\.tr\(e\.mots\.suite\(b, \.petit\)\) : b\.donne == nil \? Langue\.tr/.test(VUES))
})

test('leurs fichiers sont dans le projet', () => {
  const p = lire('ios/App/App.xcodeproj/project.pbxproj'), cibles = (f) => p.split('\n').filter((l) => l.includes(`/* ${f} in Sources */ = {`)).length
  assert.equal(cibles('MoisDirect.swift'), 2)
  assert.equal(cibles('VuesMois.swift'), 1)
})
