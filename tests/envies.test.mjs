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
  // un lien d'une boutique anglaise, américaine
  assert.equal(formaterPrixEnvie('34,90 £GB').replace(/\s/g,''),'34,90£')
  assert.equal(formaterPrixEnvie('34,90 $US').replace(/\s/g,''),'34,90$')
  assert.equal(formaterPrixEnvie('20-30 €'),null)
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

test('offrir un cadeau à plusieurs : la même règle que la base (Elisa, 15 déc.)', async () => {
  const { apresGeste, nomsEnsemble, partDeChacun } = await loadTs('src/lib/envies.ts')
  const w = { id: 'w', family_id: 'f' }
  const r = (m, a_plusieurs) => ({ wish_id: 'w', family_id: 'f', member_id: m, a_plusieurs })
  const autre = { ...r('papa', false), wish_id: 'z' }
  // seul : personne d'autre, ni seul ni à plusieurs
  assert.deepEqual(apresGeste([autre], w, 'moi', 'seul'), [autre, r('moi', false)])
  assert.equal(apresGeste([r('papa', false)], w, 'moi', 'seul'), null)
  assert.equal(apresGeste([r('papa', false)], w, 'moi', 'plusieurs'), null)
  // une réservation d'avant la mise à jour (sans le champ) : seul
  assert.equal(apresGeste([{ wish_id: 'w', family_id: 'f', member_id: 'papa' }], w, 'moi', 'plusieurs'), null)
  // ouvert aux autres : on s'y joint, mais on ne le prend pas pour soi
  assert.deepEqual(apresGeste([r('papa', true)], w, 'moi', 'plusieurs'), [r('papa', true), r('moi', true)])
  assert.equal(apresGeste([r('papa', true)], w, 'moi', 'seul'), null)
  assert.deepEqual(apresGeste([r('moi', false)], w, 'moi', 'plusieurs'), [r('moi', true)])
  // se retirer ne retire que soi
  assert.deepEqual(apresGeste([r('papa', true), r('moi', true), autre], w, 'moi', 'retirer'), [r('papa', true), autre])
  assert.equal(nomsEnsemble(['Toi']), 'Toi')
  assert.equal(nomsEnsemble(['Toi', 'Papa', 'Léa']), 'Toi, Papa et Léa')
  assert.equal(nomsEnsemble(['Toi', 'Papa', 'Léa', 'Jo']), 'Toi, Papa et 2 autres')
  assert.equal(partDeChacun('120 €', 3), '40\u00a0€')
  assert.equal(partDeChacun('1 299,90\u00A0€', 4), '325\u00a0€')
  assert.equal(partDeChacun('100', 3), '34\u00a0€')
  for (const [prix, n] of [['120 €', 1], ['', 3], ['20-30 €', 2], ['cher', 2]]) assert.equal(partDeChacun(prix, n), null, prix)
})

test('un cadeau modifié change de liste, ou de personne, sans jamais se perdre ni se doubler (Elisa, 16 déc.)', async () => {
  const { enregistrerEnvie } = await loadTs('src/lib/envies.ts')
  const avant = { id: 'a', family_id: 'f', owner_id: 'moi', occasion: 'noel', title: 'Baskets', price: '120 €', link: '', photo: null, favorite: false, received: false, created_at: '2026-12-01' }
  const fiche = { owner_id: 'moi', occasion: 'noel', title: 'Baskets', price: '120 €', link: '', photo: null, favorite: true }
  const base = (pannes = {}) => {
    const b = { wishes: [{ ...avant, ...pannes.avant }], patchs: [] }
    return Object.assign(b, {
      async envies() { if (pannes.lecture) throw new Error('réseau'); return { wishes: b.wishes } },
      async ajouterEnvie(fid, w) { b.wishes.push({ ...w, id: 'n', family_id: fid, received: false }); return 'n' },
      async modifierEnvie(_, id, patch) { b.patchs.push(patch); Object.assign(b.wishes.find((w) => w.id === id), patch) },
      async retirerEnvie(_, id) {
        if (id === 'a' && pannes.retrait === 'refus') throw new Error('refus')
        b.wishes = b.wishes.filter((w) => w.id !== id)
        // la réponse s'est perdue, mais c'était fait
        if (id === 'a' && pannes.retrait === 'perdue') throw new Error('réseau')
      },
    })
  }
  const ou = (b) => b.wishes.map((w) => `${w.id}:${w.owner_id}:${w.occasion}`)
  // une autre liste, la même personne : le même cadeau (ses réservations restent), et jamais sa personne dans la demande
  let b = base()
  assert.equal(await enregistrerEnvie(b, 'f', avant, { ...fiche, occasion: 'anniversaire' }), 'a')
  assert.deepEqual(ou(b), ['a:moi:anniversaire'])
  assert.ok(!('owner_id' in b.patchs[0]))
  // quelqu'un d'autre : chez lui, plus ici ; déjà reçu, il le reste
  b = base()
  assert.equal(await enregistrerEnvie(b, 'f', { ...avant, received: true }, { ...fiche, owner_id: 'lou' }), 'n')
  assert.deepEqual(ou(b), ['n:lou:noel'])
  assert.equal(b.wishes[0].received, true)
  // le retrait est refusé : tout redevient comme avant
  b = base({ retrait: 'refus' })
  await assert.rejects(enregistrerEnvie(b, 'f', avant, { ...fiche, owner_id: 'lou' }))
  assert.deepEqual(ou(b), ['a:moi:noel'])
  // le retrait est passé mais sa réponse s'est perdue : surtout ne pas effacer le nouveau
  b = base({ retrait: 'perdue' })
  assert.equal(await enregistrerEnvie(b, 'f', avant, { ...fiche, owner_id: 'lou' }), 'n')
  assert.deepEqual(ou(b), ['n:lou:noel'])
  // on ne peut pas savoir : on n'efface rien
  b = base({ retrait: 'perdue', lecture: true })
  await assert.rejects(enregistrerEnvie(b, 'f', avant, { ...fiche, owner_id: 'lou' }))
  assert.deepEqual(ou(b), ['n:lou:noel'])
})
