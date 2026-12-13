import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {loadTs} from './loadTs.mjs'
const {enviesVisibles,lienEnvie,prochainNoel,occasionPersonnalisee,labelOccasion}=await loadTs('src/lib/envies.ts')

test('le destinataire ne reçoit aucune information sur ses réservations',()=>{
  const data={wishes:[{id:'a',owner_id:'moi'},{id:'b',owner_id:'proche'}],reservations:[{wish_id:'a',member_id:'proche'},{wish_id:'b',member_id:'moi'}]}
  assert.deepEqual(enviesVisibles(data,'moi').reservations,[data.reservations[1]])
  assert.deepEqual(enviesVisibles(data,'proche').reservations,[data.reservations[0]])
})
test('les liens de cadeaux sont des URL web sans identifiants',()=>{
  assert.equal(lienEnvie('example.com/cadeau'),'https://example.com/cadeau')
  for(const invalid of ['javascript:alert(1)','data:text/html,hello','https://a:b@example.com','']) assert.equal(lienEnvie(invalid),'')
})
test('Noël est calculé en date civile, y compris le jour J et après',()=>{
  for(const [date,year] of [[new Date(2026,11,24),2026],[new Date(2026,11,25,23),2026],[new Date(2026,11,26),2027]]) {
    const d=prochainNoel(date);assert.equal(d.getFullYear(),year);assert.equal(d.getMonth(),11);assert.equal(d.getDate(),25)
  }
})
test('une occasion personnalisée conserve son nom',()=>assert.equal(labelOccasion(occasionPersonnalisee('  Fête des Mères  ')),'Fête des Mères'))

test('prix, URL et suggestions de cadeau', async () => {
  const { formaterPrixEnvie, cleLienEnvie,titreDepuisLienEnvie }=await loadTs('src/lib/envies.ts')
  assert.equal(formaterPrixEnvie('35,50').replace(/\s/g,''),'35,50€')
  assert.equal(formaterPrixEnvie('35.50').replace(/\s/g,''),'35,50€')
  assert.equal(formaterPrixEnvie(''), '')
  assert.equal(formaterPrixEnvie('-1'),null)
  assert.equal(cleLienEnvie('https://www.example.com/a?utm_source=x'),cleLienEnvie('https://example.com/a'))
  assert.equal(titreDepuisLienEnvie('https://www.newbalance.fr/fr/pd/530/MR530SG'),'New Balance 530')
})

test('le décompte des cadeaux complète le nom de fête, même la veille et le jour J', async () => {
  const { delaiEnvie } = await loadTs('src/lib/envies.ts')
  assert.equal(delaiEnvie(13), 'dans 13 jours')
  assert.equal(delaiEnvie(1), 'demain')
  assert.equal(delaiEnvie(0), 'aujourd’hui')
  for (const jours of [null, -1, NaN]) assert.equal(delaiEnvie(jours), '')
})
