import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Elisa, 27 déc. : « Enlève le bouton personnaliser ma maison » (Compte › Aide et informations)
test('la ligne Personnaliser ma maison a disparu de Aide et informations', () => {
  const s = lire('src/screens/Family.tsx')
  assert.ok(!s.includes('Personnaliser ma maison'), 'plus de ligne Personnaliser ma maison')
  assert.ok(!s.includes('Compléter mon profil'), 'plus de variante Compléter mon profil')
  const aide = s.slice(s.indexOf('titre="Aide et informations"'))
  for (const label of ['Comment ça marche', 'Partager un lien vers Nidoo', 'À propos de Nidoo'])
    assert.ok(aide.includes(label), `${label} gardée`)
  assert.ok(aide.includes('<MiseAJourRow />'), 'Mettre Nidoo à jour gardée')
  assert.ok(aide.includes('label="À propos de Nidoo" onClick={() => setSheet(\'apropos\')} last'), 'dernière ligne sans séparateur')
})

test('les questions de départ restent accessibles depuis la carte de l’accueil', () => {
  const carte = lire('src/components/carteDuMoment.tsx')
  assert.ok(carte.includes("titre: aRegler.role === 'cree' ? 'Personnaliser ma maison' : 'Compléter mon profil'"), 'carte accueil gardée')
  assert.ok(carte.includes("onAction({ k: 'installer' })"), 'carte accueil ouvre toujours les questions')
  const app = lire('src/App.tsx')
  assert.ok(app.includes('onInstaller={installerFixe}'), 'accueil relié aux questions de départ')
  assert.ok(app.includes('<Installation'), 'écran des questions toujours là')
})
