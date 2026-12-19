import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { PETITS_MOTS, repliques, tirer } = await loadTs('src/lib/petitsMots.ts')

const ESPECES = ['chat', 'chien', 'lapin', 'renard', 'panda', 'koala', 'pingouin', 'hibou']
const NOMS = { chat: 'Moka', chien: 'Biscuit', lapin: 'Flocon', renard: 'Paprika', panda: 'Domino', koala: 'Kiwi', pingouin: 'Glaçon', hibou: 'Plume' }
const COINS = [null, 'lit:coussin', 'lit:panier', 'lit:arbre', 'lit:niche']
const CATS = Object.keys(PETITS_MOTS)
const sacVide = () => {
  let s = {}
  return { lire: () => s, ecrire: (x) => (s = x) }
}
/** toutes les répliques, dans toutes les situations */
const toutes = (espece, x = {}) => {
  const out = []
  for (const cat of CATS)
    for (const coin of COINS)
      for (const quoi of [undefined, 'look', 'coin'])
        for (const heure of [8, 20])
          for (const r of repliques(cat, { espece, nom: NOMS[espece], coin, jouet: 'jeu:os', jouets: ['jeu:pelote'], heure, placardVide: true, quoi, ...x })) out.push([cat, r[1]])
  return out
}

test('les 16 thèmes du document, 12 répliques chacun : 192', () => {
  assert.equal(CATS.length, 16)
  for (const c of CATS) assert.equal(PETITS_MOTS[c].length, 12, c)
})

test('ce qui n’allait qu’au panda est adapté à chaque compagnon', () => {
  for (const e of ESPECES) {
    for (const [cat, t] of toutes(e)) {
      if (e !== 'panda') assert.doesNotMatch(t, /panda|bambou/i, `${e} / ${cat} : « ${t} »`)
      assert.doesNotMatch(t, /Mochi/, `${e} / ${cat} : son prénom est celui de la famille`)
      assert.doesNotMatch(t, /undefined|null|\{|\}/, `${e} / ${cat} : « ${t} »`)
    }
  }
  const mochi = toutes('panda').map((x) => x[1])
  assert.ok(mochi.includes('Chuuut… je compte les bambous.'))
  assert.ok(toutes('koala').some((x) => x[1] === 'Je suis déjà au pays des koalas.'))
  assert.ok(toutes('hibou').some((x) => x[1] === 'Je suis déjà au pays des hiboux.'))
  assert.ok(toutes('chien').some((x) => x[1] === 'J’ai rêvé d’une montagne d’os.'))
  assert.ok(toutes('chat').some((x) => x[1] === 'Une nouvelle étape pour Moka\u202F!'))
})

test('le hibou et le pingouin ont des plumes et un bec : ni fourrure, ni oreilles, ni moustaches, ni nez', () => {
  for (const e of ['hibou', 'pingouin'])
    for (const [cat, t] of toutes(e)) assert.doesNotMatch(t, /fourrure|oreilles|moustaches|mon nez/, `${e} / ${cat} : « ${t} »`)
  assert.ok(toutes('pingouin').some((x) => x[1] === 'Mes ailerons applaudissent\u202F!'))
})

test('son coin et ses jouets : ce qu’il a vraiment', () => {
  const ennui = (x) => repliques('ennui', { espece: 'chat', nom: 'Moka', heure: 10, ...x }).map((r) => r[1])
  assert.ok(ennui({}).includes('Hihi… je parle aux fleurs.'))
  assert.ok(ennui({ coin: 'lit:niche' }).includes('Hihi… je parle à ma niche.'))
  assert.ok(ennui({ jouets: ['jeu:os'] }).includes('Je crois que mon os s’ennuie aussi.'))
  assert.ok(ennui({}).includes('On regarde les nuages\u202F?'))
  const jeu = (j) => repliques('jeu', { espece: 'chien', nom: 'Biscuit', jouet: j }).map((r) => r[1])
  assert.ok(jeu('jeu:os').includes('Mon os est prêt\u202F!'))
  assert.ok(jeu('jeu:pelote').includes('Ma pelote est prête\u202F!'))
  assert.ok(!jeu(null).some((t) => /prête?\u202F!$/.test(t) && /^Ma |^Mon /.test(t)))
  const nid = (x) => repliques('nid', { espece: 'lapin', nom: 'Flocon', ...x }).map((r) => r[1])
  assert.ok(nid({ coin: 'lit:arbre', quoi: 'coin' }).includes('Je vais tester cet arbre très sérieusement.'))
  assert.ok(!nid({ coin: 'lit:arbre', quoi: 'coin' }).some((t) => t.includes('look')))
  assert.ok(nid({ quoi: 'look' }).every((t) => !t.includes('coin')))
  assert.ok(!repliques('faim', { espece: 'chat', nom: 'Moka', placardVide: false }).some((r) => r[1].includes('supérette')))
  assert.ok(!repliques('grandir', { espece: 'chat', nom: 'Moka', adulte: true }).some((r) => r[1].includes('bientôt')))
})

test('la typographie de l’appli : une espace fine insécable avant ! et ?', () => {
  for (const [cat, t] of toutes('renard')) assert.doesNotMatch(t, / [!?]/, `${cat} : « ${t} »`)
})

test('une phrase différente à chaque fois : tout le thème passe avant qu’une réplique ne revienne', () => {
  const sac = sacVide()
  const x = { espece: 'renard', nom: 'Paprika', heure: 20, jouet: 'jeu:balle' }
  const n = repliques('jeu', x).length
  const vus = new Set()
  let avant
  for (let i = 0; i < n; i++) {
    const m = tirer('jeu', x, { sac, sauf: avant })
    assert.ok(!vus.has(m.texte), `déjà dit : ${m.texte}`)
    vus.add(m.texte)
    avant = m.texte
  }
  assert.equal(vus.size, n)
  // le sac se remplit à nouveau, sans redire tout de suite la dernière
  assert.notEqual(tirer('jeu', x, { sac, sauf: avant }).texte, avant)
})
