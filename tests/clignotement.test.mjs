import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Elisa, 27 déc. : « Quand on revient sur l'application ça clignote »
test('la mise à jour web ne recharge qu’au lancement, jamais au retour', () => {
  const s = lire('src/lib/miseAJour.ts')
  assert.ok(!s.includes("addEventListener('visibilitychange'"), 'pas de vérification au retour')
  assert.ok(!s.includes("addEventListener('pageshow'"), 'pas de vérification au pageshow')
  assert.ok(!s.includes('setInterval'), 'pas de vérification en cours d’utilisation')
  assert.ok(s.includes('window.setTimeout(verifier, 1200)'), 'vérification au lancement gardée')
  assert.ok(s.includes("'nuit' in document.documentElement.dataset"), 'voile de nuit le soir, pas de flash clair')
})

test('la mise à jour à distance s’installe au lancement, pas au retour', () => {
  const s = lire('src/lib/majDistance.ts')
  assert.ok(!s.includes('RETOUR_MS'), 'plus d’installation après 10 minutes ailleurs')
  assert.ok(!s.includes('installation au retour'))
  assert.ok(s.includes('installerAuLancement'), 'installation au lancement gardée')
  assert.ok(s.includes("document.visibilityState === 'visible') void verifier()"), 'au retour, on télécharge seulement')
})

test('la maison est relue même après un bref aller-retour widget, sans rafale de lectures', () => {
  const s = lire('src/lib/store.tsx')
  assert.ok(s.includes("if (document.visibilityState === 'visible') demander()"))
  assert.ok(s.includes('window.clearTimeout(signal.current)'))
  assert.ok(s.includes('if (enLecture) { encore = true; return }'))
  assert.ok(s.includes('if (encore) { encore = false; demander() }'))
  assert.ok(s.includes('}, 250)'))
})

test('le soir, le fond est nuit dès la première image et le rechargement ne refait pas le fondu', () => {
  const s = lire('index.html')
  assert.ok(s.includes('html[data-nuit] .demarrage { background: #2c1b70; }'))
  assert.ok(s.includes("r.dataset.recharge = ''"))
  assert.ok(s.includes('html[data-recharge] .demarrage::before { animation: none; }'))
})
