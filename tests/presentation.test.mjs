import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { figurinePour, figurinesPour, cheveuxPossibles, touches, decrire } = await loadTs('src/lib/presentation.ts')

// un petit échantillon des figurines (même forme que PERSOS) et de leurs autres peaux
const FIG = [
  { id: 'f01', g: 'femme', a: 0, t: 0, c: 'blond' },
  { id: 'f05', g: 'femme', a: 0, t: 3, c: 'noir' },
  { id: 'f04', g: 'femme', a: 0, t: 2, c: 'voile' },
  { id: 'gf1', g: 'femme', a: 0, t: 0, c: 'gris', l: true, s: true },
  { id: 'h02', g: 'homme', a: 0, t: 1, c: 'brun', b: true },
  { id: 'h05', g: 'homme', a: 0, t: 4, c: 'chauve', b: true },
  { id: 'gm1', g: 'homme', a: 0, t: 0, c: 'gris', l: true, s: true },
  { id: 'fa1', g: 'fille', a: 1, t: 1, c: 'brun', l: true },
  { id: 'fi1', g: 'fille', a: 2, t: 0, c: 'blond' },
  { id: 'gi1', g: 'garcon', a: 2, t: 0, c: 'blond' },
  { id: 'ga1', g: 'garcon', a: 1, t: 1, c: 'roux' },
  { id: 'b1', g: 'bebe', a: 3, t: 0, c: 'blond' },
]
const PEAUX = { f01: [{ t: 6, b: 4 }], gf1: [{ t: 5, b: 4 }] }
const id = (r) => FIG[r.k - 1].id
const sansHasard = () => 0

test('une femme de 60 ans et plus : une mamie', () => {
  assert.equal(id(figurinePour({ genre: 'femme', age: 'senior' }, FIG, PEAUX, sansHasard)), 'gf1')
})
test('un homme de 35 ans, chauve : la bonne figurine', () => {
  assert.equal(id(figurinePour({ genre: 'homme', age: 'adulte', cheveux: 'chauve' }, FIG, PEAUX, sansHasard)), 'h05')
})
test('un garçon de 9 ans : un enfant, pas un ado', () => {
  const r = figurinePour({ genre: 'homme', age: 'enfant' }, FIG, PEAUX, sansHasard)
  assert.equal(id(r), 'gi1')
  assert.equal(r.a, 2)
})
test('une ado aux cheveux bruns avec des lunettes', () => {
  assert.equal(id(figurinePour({ genre: 'femme', age: 'ado', cheveux: 'brun', lunettes: true }, FIG, PEAUX, sansHasard)), 'fa1')
})
test('la peau très foncée : la figurine blonde garde ses traits, avec son autre peau', () => {
  const r = figurinePour({ genre: 'femme', age: 'jeune', cheveux: 'blond', teint: 4 }, FIG, PEAUX, sansHasard)
  assert.equal(id(r), 'f01')
  assert.equal(r.q, 6)
})
test('pas de garçon roux de cet âge : on reteint les cheveux d’un autre', () => {
  const r = figurinePour({ genre: 'homme', age: 'enfant', cheveux: 'roux' }, FIG, PEAUX, sansHasard)
  assert.equal(id(r), 'gi1')
  assert.equal(r.x, 6)
})
test('les cheveux de la figurine quand ils vont déjà', () => {
  assert.equal(figurinePour({ genre: 'homme', age: 'ado', cheveux: 'roux' }, FIG, PEAUX, sansHasard).x, 0)
})
test('le voile', () => {
  assert.equal(id(figurinePour({ genre: 'femme', age: 'adulte', cheveux: 'voile' }, FIG, PEAUX, sansHasard)), 'f04')
})
test('jamais un bébé, et sans réponse on propose quand même quelqu’un', () => {
  assert.notEqual(id(figurinePour({}, FIG, PEAUX, sansHasard)), 'b1')
})
test('pas de cheveux gris à 10 ans, pas de voile pour un homme', () => {
  assert.ok(!cheveuxPossibles({ age: 'enfant' }).some((c) => c.key === 'gris'))
  assert.ok(!cheveuxPossibles({ genre: 'homme' }).some((c) => c.key === 'voile'))
})

test('une figurine avec du vitiligo n’est jamais proposée d’office : on la choisit soi-même', () => {
  const avec = [...FIG, { id: 'f19', g: 'femme', a: 0, t: 3, c: 'noir', v: true }]
  // la même figurine sans vitiligo (f05) gagne, même placée après elle
  const avant = [{ id: 'f19', g: 'femme', a: 0, t: 3, c: 'noir', v: true }, ...FIG]
  const pr = { genre: 'femme', age: 'adulte', cheveux: 'noir', teint: 3 }
  assert.equal(avec[figurinePour(pr, avec, PEAUX, sansHasard).k - 1].id, 'f05')
  assert.equal(avant[figurinePour(pr, avant, PEAUX, sansHasard).k - 1].id, 'f05')
})

// ───────── après une photo ─────────
const { PERSOS } = await loadTs('src/lib/persos.ts')
const { PEAUX: TOUTES } = await loadTs('src/lib/peaux.ts')
const { presentationDePhoto } = await loadTs('src/lib/photoPersonnage.ts')
const LU = { style: 'femme', age: 'jeune', cheveux: 'brun', nuance: 'moyen', teint: 1, lunettes: false, longueur: 'long', texture: 'raide', coiffure: 'libre', barbe: 'non', yeux: 'marron', rousseur: false, forme: 'rondes', monture: 'noire', voile: 'beige' }
const trois = (l) => {
  const pr = presentationDePhoto({ ...LU, ...l }, {})
  return figurinesPour(pr, PERSOS, TOUTES, 3, sansHasard).map((f) => ({ ...f, p: PERSOS[f.k - 1], pr }))
}

test('une photo : trois propositions différentes, du bon genre et du bon âge', () => {
  const r = trois({})
  assert.equal(new Set(r.map((f) => f.k)).size, 3)
  for (const f of r) assert.equal(f.p.g, 'femme')
  for (const f of trois({ style: 'homme', age: 'enfant', longueur: 'court' })) assert.equal(f.p.g, 'garcon')
  for (const f of trois({ age: 'senior', cheveux: 'gris', longueur: 'milong' })) assert.ok(f.p.s, f.p.id)
})
test('une barbe : que des barbus ; pas de barbe : le premier n’en a pas', () => {
  for (const f of trois({ style: 'homme', cheveux: 'noir', longueur: 'court', barbe: 'courte', teint: 2 })) assert.ok(f.p.b, f.p.id)
  assert.ok(!trois({ style: 'homme', cheveux: 'brun', longueur: 'court' })[0].p.b)
  assert.equal(presentationDePhoto({ ...LU, barbe: 'courte' }, {}).barbe, undefined)
})
test('des tresses, des locks, un afro : la bonne coupe d’abord', () => {
  assert.equal(trois({ cheveux: 'noir', texture: 'crepu', coiffure: 'tresses', teint: 3 })[0].p.id, 'f06')
  assert.equal(trois({ cheveux: 'noir', texture: 'crepu', coiffure: 'libre', longueur: 'milong', teint: 3 })[0].p.id, 'f05')
  assert.equal(trois({ style: 'homme', cheveux: 'noir', texture: 'crepu', coiffure: 'locks', barbe: 'courte', teint: 3 })[0].p.id, 'h12')
})
test('elle n’a pas de lunettes : jamais une figurine qui en porte', () => {
  for (const f of trois({ nuance: 'fonce' })) assert.ok(!f.p.l, f.p.id)
})
test('elle a des lunettes : la figurine en porte, ou on lui en met de la bonne monture', () => {
  for (const f of trois({ cheveux: 'blond', longueur: 'court', lunettes: true, monture: 'doree' })) {
    const t = touches(f.pr, !!f.p.l)
    assert.deepEqual([t.j, t.w], f.p.l ? [0, 0] : [1, 2], f.p.id)
  }
})
test('le voile garde sa couleur, les yeux et les taches de rousseur suivent', () => {
  const [v] = trois({ cheveux: 'voile', voile: 'sauge', teint: 2 })
  assert.equal(v.p.c, 'voile')
  assert.equal(v.x, 5)
  const t = touches(presentationDePhoto({ ...LU, yeux: 'bleu', rousseur: true }, {}), false)
  assert.deepEqual([t.y, t.f], [4, 1])
})
test('un serveur plus ancien (sans la coupe) : on propose quand même', () => {
  const pr = presentationDePhoto({ style: 'homme', age: 'adulte', cheveux: 'brun', teint: 1, lunettes: true }, {})
  assert.equal(figurinesPour(pr, PERSOS, TOUTES, 3, sansHasard).length, 3)
})
test('une brune reste brune : pas de reflets dorés, sauf si ses cheveux sont clairs (Elisa, 27 déc. : « c’est pas brune »)', () => {
  const TEINTES = { 0: 'la sienne', 2: 'Brun foncé', 3: 'Châtain' }
  for (const nuance of ['moyen', 'fonce', 'clair']) for (const texture of ['boucle', 'raide', 'crepu']) for (const teint of [1, 2, 3])
    for (const f of trois({ nuance, texture, teint, longueur: 'long' })) {
      const chatain = ['f08', 'f10', 'h02', 'h15', 'fa1', 'ga5'].includes(f.p.id)
      if (f.p.c === 'brun') assert.equal(TEINTES[f.x], nuance === 'clair' ? (chatain ? 'la sienne' : 'Châtain') : chatain ? 'Brun foncé' : 'la sienne', `${nuance} ${f.p.id}`)
      else if (f.x) assert.equal(TEINTES[f.x], nuance === 'clair' ? 'Châtain' : 'Brun foncé', `${nuance} ${f.p.id}`)
    }
})
test('ce qu’on dit de la photo : gentil, jamais l’âge, la peau ni la calvitie', () => {
  const dit = (l) => decrire(presentationDePhoto({ ...LU, ...l }, {}))
  assert.match(dit({}), /^J’ai reconnu tes magnifiques longs cheveux bruns et (tes beaux yeux|ton regard pétillant|ton air chaleureux|ta belle allure)\u00a0!$/)
  assert.equal(dit({ texture: 'boucle', lunettes: true }), 'J’ai reconnu tes magnifiques longues boucles brunes et tes jolies lunettes\u00a0!')
  // le mot va avec les cheveux qu'on lui met : châtain seulement quand ils sont clairs
  assert.match(dit({ nuance: 'clair', texture: 'boucle' }), /^J’ai reconnu tes magnifiques longues boucles châtain et /)
  assert.match(dit({ nuance: 'moyen', texture: 'boucle' }), /longues boucles brunes et /)
  assert.equal(dit({ style: 'homme', cheveux: 'chauve', longueur: 'ras' }), 'J’ai reconnu ton beau regard et ton air chaleureux\u00a0!')
  for (const cheveux of ['blond', 'roux', 'brun', 'noir', 'gris', 'voile', 'chauve'])
    for (const age of ['enfant', 'ado', 'jeune', 'adulte', 'senior'])
      assert.doesNotMatch(dit({ cheveux, age, teint: 4 }), /peau|âge|ans|vieux|vieille|chauve|crâne|undefined/i)
})

test('une peau à deux teintes ou plus de la photo ne se propose pas, même avec la bonne barbe', () => {
  // un papi à la peau claire, cheveux argentés, barbe courte (essayé le 27 déc. sur une vraie photo)
  const papi = { genre: 'homme', age: 'senior', cheveux: 'gris', teint: 1, lunettes: false, longueur: 'ras', texture: 'raide', coiffure: 'libre', barbe: 'courte', vue: true }
  for (const teint of [0, 1, 2, 3, 4]) for (const f of figurinesPour({ ...papi, teint }, PERSOS, TOUTES, 3, sansHasard)) {
    const p = PERSOS[f.k - 1], peau = f.q ? TOUTES[p.id].find((x) => x.t === f.q).b : p.t
    assert.ok(Math.abs(peau - teint) < 2, `${p.id} : peau ${peau} pour ${teint}`)
  }
})
test('la photo d’un proche : ses lunettes, pas tes lunettes', () => {
  const p = { cheveux: 'gris', texture: 'boucle', longueur: 'long', lunettes: true, barbe: 'moustache' }
  assert.equal(decrire(p), 'J’ai reconnu tes magnifiques longues boucles argentées, ta superbe moustache et tes jolies lunettes\u00a0!')
  assert.equal(decrire(p, true), 'J’ai reconnu ses magnifiques longues boucles argentées, sa superbe moustache et ses jolies lunettes\u00a0!')
})

test('toujours un compliment, pour chaque chose reconnue, et jamais deux fois le même (Elisa, 27 déc.)', () => {
  const GENTIL = /joli|beau|belle|superbe|super|magnifique|adorable|charmant|pétillant|chaleureux/
  for (const cheveux of ['blond', 'roux', 'brun', 'noir', 'gris', 'voile', 'chauve']) for (const texture of ['raide', 'boucle', 'crepu']) for (const longueur of ['ras', 'court', 'long'])
    for (const coiffure of ['libre', 'attache', 'tresses', 'locks', 'queue']) for (const barbe of ['non', 'courte', 'longue', 'moustache']) for (const lunettes of [true, false]) for (const rousseur of [true, false]) {
      const dit = decrire({ cheveux, texture, longueur, coiffure, barbe, lunettes, rousseur }).replace('grain de beauté', '')
      const bouts = dit.replace('J’ai reconnu ', '').split(/, | et /)
      for (const b of bouts) assert.match(b, GENTIL, dit)
      const mots = bouts.map((b) => b.match(GENTIL)[0].replace('belle', 'beau'))
      // le voile, les cheveux : jamais seuls
      assert.ok(bouts.length >= 2, dit)
      assert.equal(new Set(mots).size, mots.length, dit)
    }
  assert.equal(decrire({}), '')
})

test('un voile ne se dit jamais seul : un compliment qui va à tout le monde le suit, et il varie (Elisa, 27 déc.)', () => {
  const dits = new Set()
  for (let teint = 0; teint < 5; teint++) for (let yeux = 1; yeux < 6; yeux++) for (const voile of [undefined, 1, 2, 5]) {
    const pr = { genre: 'femme', cheveux: 'voile', teint, yeux, voile, vue: true }, d = decrire(pr)
    assert.match(d, /^J’ai reconnu ton joli voile et (tes beaux yeux|ton regard pétillant|ton air chaleureux|ta belle allure)\u00a0!$/)
    assert.equal(decrire(pr), d, 'la même photo, la même phrase')
    dits.add(d)
  }
  assert.equal(dits.size, 4)
  assert.match(decrire({ cheveux: 'voile' }, true), /^J’ai reconnu son joli voile et s(es|on|a) /)
  // un homme aussi
  assert.match(decrire({ genre: 'homme', cheveux: 'brun', longueur: 'court' }), /^J’ai reconnu tes beaux cheveux bruns et (ton regard pétillant|ton air chaleureux)\u00a0!$/)
})

test('la photo et ce qu’on y a lu ne se gardent pas : la figurine choisie, et rien d’autre (Elisa, 27 déc.)', async () => {
  const { readFileSync } = await import('node:fs'), lis = (f) => readFileSync(f, 'utf8')
  const o = lis('src/screens/Onboarding.tsx')
  // l'âge ne servait qu'à proposer le mode simplifié : parti avec lui, et ce qu'un téléphone en gardait s'efface
  assert.doesNotMatch(o, /nidoo\.bienvenue/)
  assert.match(lis('src/lib/confort.ts'), /removeItem\('nidoo\.bienvenue'\)/)
  // le brouillon de l'arrivée n'a jamais la photo
  assert.doesNotMatch(o.match(/garderBrouillon<Brouillon>\(\{[^}]*\}/)[0], /photo|lecture/)
  // et rien ne l'envoie : elle est lue par le téléphone
  assert.match(lis('src/lib/supabaseBackend.ts'), /async lirePhoto\(image\) \{\s*return \(await lecteur\(\)\)\.lirePhotoIci\(image\)\s*\}/)
  for (const f of ['src/lib/photoPersonnage.ts', 'src/lib/lecture/visage.ts', 'src/components/ressemblance.tsx']) assert.doesNotMatch(lis(f), /localStorage|\.upload\(|functions\.invoke|sendBeacon/)
})

test('le mode simplifié est parti : ceux qui l’avaient gardent un texte agrandi (Elisa, 27 déc.)', async () => {
  const garde = new Map([['nidoo.mode-simple', '1'], ['nidoo.grand-texte', '0'], ['nidoo.bienvenue', '{"age":"senior"}']])
  const avant = globalThis.localStorage
  globalThis.localStorage = { getItem: (k) => garde.get(k) ?? null, setItem: (k, v) => void garde.set(k, String(v)), removeItem: (k) => void garde.delete(k) }
  try {
    const { oublierModeSimple } = await loadTs('src/lib/confort.ts', { sansReact: true })
    oublierModeSimple()
    assert.deepEqual([...garde], [['nidoo.grand-texte', '1']])
    oublierModeSimple()
    assert.deepEqual([...garde], [['nidoo.grand-texte', '1']])
  } finally {
    globalThis.localStorage = avant
  }
})
