import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'

// un localStorage de test (celui du téléphone)
const memoire = new Map()
globalThis.localStorage = {
  getItem: (k) => (memoire.has(k) ? memoire.get(k) : null),
  setItem: (k, v) => memoire.set(k, String(v)),
  removeItem: (k) => memoire.delete(k),
}
const { synchroniserNaissance, retenirNaissance, retenirProfil, naissanceProfil } = await loadTs('src/lib/naissance.ts')

/** Un compte de test : ce qu'il garde, et ce qu'on lui a envoyé. */
function compte(garde = null, { panne = false } = {}) {
  const envois = []
  return {
    envois,
    naissanceGardee: async () => {
      if (panne) throw new Error('hors ligne')
      return garde
    },
    garderNaissance: async (mmjj) => {
      envois.push(mmjj)
      garde = mmjj
    },
  }
}

test('l’anniversaire de l’accueil monte avec le compte', async () => {
  memoire.clear()
  retenirNaissance('12-25')
  retenirProfil('12-25')
  const c = compte(null)
  assert.equal(await synchroniserNaissance(c), false)
  assert.deepEqual(c.envois, ['12-25'])
})

test('un autre appareil le retrouve (Elisa, 3 déc. : « à récupérer de l’onboarding »)', async () => {
  memoire.clear()
  const c = compte('12-25')
  assert.equal(await synchroniserNaissance(c), true)
  assert.equal(naissanceProfil(), '12-25')
  assert.deepEqual(c.envois, [])
  // déjà là : rien ne change
  assert.equal(await synchroniserNaissance(c), false)
})

test('le compte fait foi ; une date d’avant, restée sur le téléphone, y monte', async () => {
  memoire.clear()
  retenirProfil('03-12')
  assert.equal(await synchroniserNaissance(compte('12-25')), true)
  assert.equal(naissanceProfil(), '12-25')
  memoire.clear()
  retenirProfil('03-12')
  const vide = compte(null)
  assert.equal(await synchroniserNaissance(vide), false)
  assert.deepEqual(vide.envois, ['03-12'])
})

test('hors ligne : rien ne bouge', async () => {
  memoire.clear()
  retenirProfil('03-12')
  assert.equal(await synchroniserNaissance(compte(null, { panne: true })), false)
  assert.equal(naissanceProfil(), '03-12')
})

test('un 29 février enregistré hors année bissextile garde sa date originale', async () => {
  const { dateAnniv, mmjjDe } = await loadTs('src/lib/naissance.ts')
  assert.equal(mmjjDe(dateAnniv('02-29', 2026)), '02-29')
  assert.equal(mmjjDe(dateAnniv('12-25', 2026)), '12-25')
})

test('une ancienne inscription en attente reste dans le profil et ne crée aucun événement', async () => {
  memoire.clear()
  retenirNaissance('02-29')
  const c = compte(null)
  const ajouts = []
  c.addEvent = (...args) => ajouts.push(args)
  assert.equal(await synchroniserNaissance(c), true)
  assert.equal(naissanceProfil(), '02-29')
  assert.equal(memoire.has('nidoo.naissance'), false)
  assert.equal(await synchroniserNaissance(compte('02-29')), false)
  assert.deepEqual(ajouts, [])
})

test('après un échec de sauvegarde, réessayer la date du profil sans perdre la saisie', async () => {
  memoire.clear()
  retenirNaissance('05-15')
  retenirProfil('05-15')
  const c = compte('12-25')
  await synchroniserNaissance({ ...c, garderNaissance: async () => { throw Error('hors ligne') } })
  assert.equal(memoire.get('nidoo.naissance'), '05-15')
  await synchroniserNaissance(c)
  assert.deepEqual(c.envois, ['05-15'])
  assert.equal(memoire.has('nidoo.naissance'), false)
})
