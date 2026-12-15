import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { prixCompagnon, activerCompagnon } = await loadTs('src/lib/collectionCompagnons.ts')
const date = '2026-12-08T00:00:00Z'
test('premier compagnon offert, suivants payants, collection réutilisable gratuitement', () => {
  assert.equal(prixCompagnon('chat', null, false), 0)
  assert.equal(prixCompagnon('chat', null, true), 30)
  const chat = activerCompagnon(null, 'chat', 'Moka', date)
  assert.equal(prixCompagnon('chat', chat, true), 0)
  assert.equal(prixCompagnon('chien', chat, true), 30)
  const chien = activerCompagnon(chat, 'chien', 'Biscuit', date)
  assert.equal(prixCompagnon('chat', chien, true), 0)
  assert.equal(prixCompagnon('hibou', chien, true), 30)
})
test('changer de compagnon préserve ses soins, son prénom et ses accessoires', () => {
  const chat = { ...activerCompagnon(null, 'chat', 'Moka', date), love: 23, outfit: 'habit:noeud', bed: 'lit:panier' }
  const chien = activerCompagnon(chat, 'chien', 'Biscuit', date)
  const retour = activerCompagnon(chien, 'chat', 'Autre nom', '2026-12-09')
  assert.equal(retour.name, 'Moka')
  assert.equal(retour.love, 23)
  assert.equal(retour.outfit, 'habit:noeud')
  assert.equal(retour.bed, 'lit:panier')
  assert.equal(retour.adopted_at, date)
  assert.equal(retour.collection.chien.name, 'Biscuit')
  assert.deepEqual(Object.keys(retour.collection), ['chien'])
  assert.equal(activerCompagnon(retour,'chat','Autre',date),retour)
})

// La boutique dans la page du compagnon (maquette d'Elisa, 15 déc.) : chaque article a son petit mot et son image
test('chaque article du compagnon a son texte et son image', async () => {
  const { existsSync } = await import('node:fs')
  const { SHOP, BROSSAGE_RECOMPENSE } = await loadTs('src/lib/data.ts')
  const articles = SHOP.filter((i) => i.shop === 'animalerie' || i.key === 'friandises')
  assert.equal(articles.length, 15)
  for (const i of articles) {
    assert.ok(i.text && i.text.length <= 32, i.key)
    assert.ok(existsSync(`public/art/${i.art}.webp`), i.art)
  }
  // l'écran ne promet pas d'étoile pour le brossage tant que la base n'en donne pas
  assert.equal(BROSSAGE_RECOMPENSE, !existsSync('supabase/a_valider/brossage.sql'))
})
