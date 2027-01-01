import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Elisa, 27 déc. : « C'est très brouillon on dirait que c'est le même événement pour les 3 », puis « l'agenda synchronisé fait des
// dégâts, j'ai essayé d'améliorer mais pas top »
test('chaque ligne a son jour, à découvert, et son image au bout', () => {
  const s = lire('src/components/agendaAccueil.tsx'), css = lire('src/index.css')
  assert.ok(s.includes('function PastilleDate'), 'pastille date')
  assert.equal((s.match(/<ImageSignee /g) ?? []).length, 2, 'journée ouverte et jours suivants : la même image au bout')
  assert.ok(!/PastilleDate[^>]*signe/.test(s), 'la maison ou le cadenas ne cachent plus le jour')
  assert.ok(!/\.rdv-date \.rdv-coin/.test(css))
  assert.ok(s.includes("dit === 'Toute la journée' ? ''") && s.includes("heure === 'Toute la journée' ? ''"), '« Toute la journée » n’apprend rien')
})

test('les fêtes du calendrier ne prennent la place d’aucun rendez-vous', () => {
  assert.ok(lire('src/screens/Home.tsx').includes("upcoming(state.events.filter((e) => e.kind !== 'anniversaire' && !fetesSeules.has(e.id)), 12)"))
  assert.ok(lire('src/components/pileMaison.tsx').includes('fetes={fetes}'))
  const o = lire('src/screens/Organize.tsx')
  assert.ok(o.includes('function LigneFete'), 'une ligne fine dans Organiser')
  assert.ok(o.includes('!fetes.has(x.e.id)).length'), 'elles ne comptent pas dans « 4 événements à venir »')
})

test('l’en-tête ne répète plus la date du premier événement', () => {
  const s = lire('src/components/agendaAccueil.tsx')
  // un seul titre, sans date, au-dessus des journées : il ne descend pas quand on en déplie une autre (Elisa, 28 déc.)
  assert.equal(s.split('className="rdv-jour"').length - 1, 1, 'un seul titre')
  assert.ok(s.includes('<h3 className="rdv-jour"><b>{toutPasse ? \'Aujourd’hui\' : \'À venir\'}</b></h3>'), 'en-tête simplifié selon les rendez-vous encore à venir')
  assert.ok(s.indexOf('className="rdv-jour"') < s.indexOf('className="rdv-jours"'), 'au-dessus des journées')
  assert.ok(s.includes('Voir tout'), 'voir tout gardé')
})

test('la pastille date est dans la DA et les lignes ont la même hauteur', () => {
  const s = lire('src/index.css')
  assert.ok(s.includes('.rdv-date {'), 'style pastille')
  assert.ok(s.includes('background: var(--color-teinte-doux)'), 'lavande DA')
  assert.ok(/\.rdv-replie \{[^}]*min-height: 66px/.test(s), 'repliée même hauteur que ouverte')
})
