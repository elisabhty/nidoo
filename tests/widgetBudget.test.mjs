import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { FICHIER, fabriquer } from '../ci/budget/fabriquer.mjs'

const lire = (f) => readFileSync(f, 'utf8')
const SQL = 'supabase/migrations/20261227200000_widget_budgets.sql'
const VUES = 'ios/App/NidooWidgets/VuesBudget.swift'
const REGLES = 'ios/App/Partage/BudgetRegles.swift'

test('les cas donnés au widget sont ceux de la page Budget (sinon : node ci/budget/fabriquer.mjs)', async () => {
  assert.equal(lire(FICHIER), await fabriquer())
})

test('la même monnaie dans le widget et dans l’appli', async () => {
  const { DEVISES } = await loadTs('src/lib/devises.ts'), s = lire(REGLES)
  for (const [d, f] of Object.entries(DEVISES)) assert.ok(s.includes(`"${d}": "${f.s}"`), d)
  const sans = /sansCentimes: Set<String> = \[([^\]]*)\]/.exec(s)[1]
  assert.deepEqual([...sans.matchAll(/"(\w+)"/g)].map((m) => m[1]).sort(), Object.entries(DEVISES).filter(([, f]) => f.d === 0).map(([d]) => d).sort())
})

test('chaque image de budget, et chaque catégorie, est dans le widget', async () => {
  const { imagesDeBudget, artDuBudget } = await loadTs('src/lib/enveloppes.ts'), { POSTES } = await loadTs('src/lib/budget.ts'), s = lire(REGLES)
  const la = (n) => assert.ok(existsSync(`ios/App/NidooWidgets/Assets.xcassets/${n}.imageset/${n}.png`), n)
  for (const { k } of imagesDeBudget) {
    const nom = new RegExp(`"${k}": "([\\w-]+)"`).exec(/ailleurs = \[([^\]]*)\]/.exec(s)[1])?.[1] ?? `budget-${k}`
    la(nom)
    assert.equal(nom.startsWith('picto-') ? nom : nom.replace('budget-sante', 'courses/pansements').replace('budget-', 'budget/'), artDuBudget(k), k)
  }
  for (const p of POSTES) { const m = new RegExp(`(?:case "${p.k}"|default): return \\("${p.nom}", "([\\w-]+)"\\)`).exec(s); assert.ok(m, p.k); la(m[1]); assert.equal(m[1].replace('budget-sante', 'courses/pansements'), p.art) }
})

test('le lien du widget ouvre ce budget, et de quoi noter une dépense', async () => {
  const { demandeDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })
  assert.deepEqual(demandeDuChemin('budget'), { seg: 'budget' })
  assert.deepEqual(demandeDuChemin('budget/maison'), { seg: 'budget', budget: null })
  assert.deepEqual(demandeDuChemin('budget/e1'), { seg: 'budget', budget: 'e1' })
  assert.deepEqual(demandeDuChemin('budget/e1/photo'), { seg: 'budget', budget: 'e1', noter: 'photo' })
  assert.deepEqual(demandeDuChemin('budget/maison/saisir'), { seg: 'budget', budget: null, noter: 'saisir' })
  assert.deepEqual(demandeDuChemin('budget/maison/effacer'), { seg: 'budget', budget: null })
})

test('le widget, la page et le serveur parlent de la même chose', () => {
  assert.ok(lire('ios/App/Partage/BudgetDirect.swift').includes('"widget_budgets"'))
  assert.ok(/grant execute on function public\.widget_budgets\(text\)/.test(lire(SQL)))
  assert.ok(lire('ios/App/App/NidooPlugin.swift').includes('CAPPluginMethod(name: "budget"'))
  assert.ok(lire('src/lib/budgetDirect.ts').includes("pontSait('budget')"))
  assert.ok(lire('src/components/catalogueWidgets.tsx').includes("NidooBudget: 'budget'"))
  // changer de compte, quitter la maison ou se déconnecter efface ce que le téléphone gardait (tests/widgetMaisons.test.mjs)
  assert.equal(lire('ios/App/App/NidooPlugin.swift').split('BudgetMemoire.oublier()').length - 1, 1)
  const p = lire('ios/App/App.xcodeproj/project.pbxproj'), cibles = (f) => p.split('\n').filter((l) => l.includes(`/* ${f} in Sources */ = {`)).length
  assert.deepEqual(['BudgetRegles.swift', 'BudgetDirect.swift', 'VuesBudget.swift'].map(cibles), [2, 2, 1])
})

test('rien de privé, et les mêmes droits que la page', () => {
  const sql = lire(SQL).replace(/--.*/g, '')
  assert.ok(/from public\.depenses d where [^;]*and not d\.prive/.test(sql) && /not m\.prive/.test(sql))
  assert.ok(sql.includes('private.voit_budget(b, p_me)') && sql.includes('private.voit_enveloppe(e, p_me)') && sql.includes('e.range_le is null'))
  assert.ok(!/\b(insert into|update|delete from)\b/i.test(sql), 'le widget ne change rien')
  // l'iPhone réglé pour cacher ses widgets une fois verrouillé : aucun montant ne s'y lit
  assert.ok(lire(VUES).includes('.privacySensitive()'))
})

test('dépassé : dit tel quel, sans rouge ni alerte (comme sur la page)', () => {
  const v = lire(VUES).replace(/^\s*\/\/.*$/gm, '')
  assert.ok(!/Theme\.rouge|Color\.red|exclamationmark|attention/i.test(v))
  assert.ok(v.includes('"de plus que prévu"'))
})
