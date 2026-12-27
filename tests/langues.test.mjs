// L'appli dans six langues (Elisa, 27 déc.) : les écrans restent écrits en français, src/langues/moteur.ts les dit autrement.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { parole } from './langueNode.mjs'
import { dictionnaire, lignes } from '../scripts/langues-dico.mjs'

const { traducteur, traduireEnfants } = await import('../src/langues/moteur.ts')
const { datesDites } = await import('../src/langues/dates.ts')
const { sansMajuscule } = await import('../src/langues/majuscules.ts')
const LOC = { en: 'en-GB', es: 'es-ES', pt: 'pt-BR', it: 'it-IT', de: 'de-DE' }
const CITE = { en: '“x”', es: '«x»', pt: '“x”', it: '“x”', de: '„x“' }
const noms = new Set(['Léa', 'Papa', 'Rose', 'Les Martin']), dits = new Set(['Take out the trash', 'Le gratin de Mamie Jo'])
const T = Object.fromEntries(Object.keys(LOC).map((l) => [l, traducteur(dictionnaire(l), () => noms, datesDites(LOC[l]), (t) => sansMajuscule(t, l), () => dits, (t) => CITE[l].replace('x', () => t))]))
const dit = (l, t) => T[l].phrase(t)

test('chaque ligne des dictionnaires est complète, et garde ses trous', () => {
  for (const { f, c } of lignes()) {
    assert.equal(c.length, 6, `${f} : ${c[0]}`)
    const trous = (t) => [...new Set(t.replaceAll('{@', '{').match(/\{\d+\}/g) ?? [])].sort().join()  // « {@1} » : la date avec son petit mot
    for (const t of c.slice(1)) {
      assert.ok(t.trim(), `${f} : ${c[0]}`)
      // (« {0} article{1} » : le « s » du pluriel n'existe pas partout, « Et {0} autre » dit « un altro »)
      for (const x of t.match(/\{\d+\}/g) ?? []) assert.ok(c[0].includes(x), `${f} : ${c[0]} → ${t}`)
      if (trous(t) !== trous(c[0])) assert.ok(/\{0\} autre/.test(c[0]), `${f} : ${c[0]} → ${t}`)
    }
  }
})

test('une phrase entière, un nom, une date, une heure', () => {
  assert.equal(dit('en', 'Ajouter un événement'), 'Add an event')
  assert.equal(dit('de', 'Léa pense à toi'), 'Léa denkt an dich')
  assert.equal(dit('es', 'lundi 3 mars'), 'lunes, 3 de marzo')
  assert.equal(dit('de', 'Demain, à 9 h'), 'Morgen, um 9:00')
  assert.equal(dit('en', 'Dans 25 min, à 18 h 30 · Parc'), 'In 25 min, at 18:30 · Parc')
  assert.equal(dit('en', 'Rose'), 'Rose') // quelqu'un, pas la couleur
  assert.equal(dit('de', 'Retirer « Rose » ?'), '„Rose“ entfernen?')
})

test('une date au milieu d’une phrase prend son petit mot', () => {
  assert.equal(dit('es', 'Léa revient chez toi vendredi 1er janvier à 18 h.'), 'Léa vuelve a tu casa el viernes, 1 de enero a las 18:00.')
  assert.equal(dit('de', 'Léa revient chez toi dimanche.'), 'Léa kommt am Sonntag zu dir zurück.')
  assert.equal(dit('es', 'Léa revient chez toi demain.'), 'Léa vuelve a tu casa mañana.')
})

test('zéro se dit au pluriel ailleurs, et la phrase garde sa majuscule', () => {
  assert.equal(dit('en', '0 vote'), '0 votes')
  assert.equal(dit('de', '1 vote'), '1 Stimme')
  assert.match(dit('de', 'Acheter le cadeau de Papa'), /^[A-ZÄÖÜ]/)
})

test('jamais une phrase à moitié traduite', () => {
  // un trou rempli par du français inconnu : la phrase reste en français, entière
  for (const t of ['Fermer la zorglubade', 'Qui s’occupe du zorglub ?', 'Le code doit zorgluber 6 caractères.']) assert.equal(dit('en', t), null, t)
  // plusieurs phrases : chacune se traduit, jusqu'aux deux-points
  assert.equal(dit('en', 'Choisis les personnes qui pourront voir cet album. Sans sélection, il reste privé.'), 'Choose the people who can see this album. With nobody selected, it stays private.')
})

test('ce que les gens ont écrit reste dans leurs mots', () => {
  assert.equal(dit('en', 'Take out the trash demain à 18 h'), 'Take out the trash tomorrow at 18:00')
  assert.equal(T.en.tr('Le gratin de Mamie Jo'), 'Le gratin de Mamie Jo')
})

test('une phrase coupée par du gras garde son gras, à la place que veut la langue', () => {
  const gras = { type: 'b' }, r = traduireEnfants(['Aujourd’hui, Papa se sent ', gras], T.de)
  assert.equal(r.filter((x) => typeof x === 'string').join('').trim(), 'Heute fühlt sich Papa')
  assert.ok(r.includes(gras))
})

test('au premier lancement, la langue du téléphone ; l’anglais si on ne la parle pas', () => {
  assert.equal(parole.langueDuTelephone(['de-AT', 'en']), 'de')
  assert.equal(parole.langueDuTelephone(['pt-PT']), 'pt')
  assert.equal(parole.langueDuTelephone(['nl-NL', 'es-ES']), 'es')
  assert.equal(parole.langueDuTelephone(['ja-JP'], 'Asia/Tokyo'), 'en')
  assert.equal(parole.langueDuTelephone(['fr-CA']), 'fr')
})

test('l’iPhone a les mêmes langues que la page', () => {
  const swift = readFileSync('ios/App/Partage/Langue.swift', 'utf8')
  assert.match(swift, /parlees = \["fr", "en", "es", "pt", "it", "de"\]/)
  for (const l of Object.keys(LOC)) for (const f of [`ios/App/Partage/langue-${l}.json`, `ios/App/App/${l}.lproj/AppShortcuts.strings`]) assert.ok(readFileSync(f, 'utf8').length > 500, f)
})

test('« Dessine et devine » : chacun dans sa langue, la base en français', async () => {
  const { enMotFrancais, motDessine, MOTS_DESSIN } = await import('../src/langues/dessin.ts')
  const base = readFileSync('supabase/migrations/0019_jeux_famille.sql', 'utf8').split('private.mots_dessin (mot) values')[1].split(';')[0]
  assert.deepEqual(MOTS_DESSIN, [...base.matchAll(/\('([^']+)'\)/g)].map((m) => m[1]))
  for (const [l, mot, tape] of [['en', 'chat', 'Cats'], ['de', 'lit', 'bett'], ['es', 'pluie', 'Lluvia'], ['it', 'œuf', 'uovo'], ['pt', 'château', 'castelo']]) {
    await parole.changerLangue(l)
    assert.notEqual(motDessine(mot), mot, l)
    assert.equal(enMotFrancais(tape), mot, l)
    assert.equal(enMotFrancais('zorglub'), 'zorglub')
    // deux mots qui se diraient pareil : on ne saurait plus lequel deviner
    const dits = MOTS_DESSIN.map(motDessine)
    assert.equal(new Set(dits).size, dits.length, `${l} : ${dits.filter((x, i) => dits.indexOf(x) !== i)}`)
  }
  await parole.changerLangue('fr')
  assert.equal(enMotFrancais('chat'), 'chat')
})

test('les widgets : les cas donnés au Swift sont ceux de l’appli (sinon : node ci/langues/fabriquer.mjs), et rien n’est traduit à moitié', async () => {
  const { FICHIER, fabriquer } = await import('../ci/langues/fabriquer.mjs')
  const t = await fabriquer()
  assert.ok(t === readFileSync(FICHIER, 'utf8'), 'node ci/langues/fabriquer.mjs')
  const { textes, attendu } = JSON.parse(t), i = (x) => textes.indexOf(x)
  // un message, une tâche écrits par quelqu'un restent les siens
  for (const l of Object.keys(LOC)) for (const x of ['Je pense à toi pour ton examen, ça va aller !', 'On mange à 19 h 30 : MAMAN a fait un GRAND gâteau MAGNIFIQUE', 'Appeler le plombier', 'Rôti de bœuf et pommes grenailles']) assert.equal(attendu[l][i(x)], x, l)
  assert.equal(attendu.de[i('Papa · pour toi · il y a 3 h')], 'Papa · für dich · vor 3 Std.')
  assert.equal(attendu.en[i('Pour partager le planning de Léa et Tom')], 'To share Léa and Tom’s schedule')
  assert.equal(attendu.es[i('De retour vendredi à 18 h, chez Papa')], 'De vuelta el viernes a las 18:00, en casa de Papa')
})

test('« J’ai reconnu tes belles boucles brunes » : le compliment se dit dans les six langues', async () => {
  const { loadTs } = await import('./loadTs.mjs')
  const { decrire } = await loadTs('src/lib/presentation.ts')
  assert.equal(dit('en', decrire({ cheveux: 'brun', texture: 'boucle', longueur: 'court', lunettes: true })), 'I recognized your beautiful brown curls and your lovely glasses!')
  assert.equal(dit('de', decrire({ cheveux: 'gris', texture: 'raide', longueur: 'court', barbe: 'courte' }, true)), 'Ich habe die schönen silbernen Haare und den prächtigen Bart erkannt!')
  for (const l of Object.keys(LOC)) for (const autre of [false, true]) for (const cheveux of ['blond', 'roux', 'brun', 'noir', 'gris', 'voile', 'chauve']) for (const texture of ['raide', 'boucle']) for (const longueur of ['court', 'long'])
    for (const coiffure of ['libre', 'tresses', 'locks', 'queue']) for (const extra of [{}, { lunettes: true }, { barbe: 'moustache' }, { barbe: 'longue', lunettes: true }, { rousseur: true, grain: { u: 0.5, w: 0.7 } }]) {
      const fr = decrire({ cheveux, texture, longueur, coiffure, ...extra }, autre), x = dit(l, fr)
      assert.ok(x && !/reconnu|boucles|cheveux|lunettes|moustache et|regard|\b(?:tes|ses|ton|son)\b(?! )/i.test(x), `${l} : ${fr} → ${x}`)
    }
})

test('en espagnol, une phrase qui finit par « ! » ou « ? » s’ouvre aussi (« ¡Vamos! »), même quand un prénom la termine', () => {
  const es = (t) => T.es.phrase(t)
  assert.equal(es('C’est parti !'), '¡Vamos!')
  assert.equal(es('Avec qui ?'), '¿Con quién?')
  assert.equal(es('Coucou Léa !'), '¡Hola, Léa!')
  assert.equal(es('Joyeux anniversaire !'), '¡Feliz cumpleaños!')
  assert.equal(es('Touché !'), '¡Tocado!')
  assert.match(es('Coucou ! C’est comme ça que je te dirai quand un proche pense à toi.'), /^¡Hola! /)
  assert.equal(T.pt.phrase('C’est parti !').includes('¡'), false)
  assert.equal(T.de.phrase('Retirer Léa ?'), 'Léa entfernen?')
})

test('les marques, dans chaque langue (Elisa, 27 déc.)', async () => {
  const { comprendre, iconeDe, rayonDe } = await import('../src/lib/courses.ts')
  await import('../src/langues/comprendre.ts')
  const attendus = {
    en: { 'Fanta lemon': 'soda-citron', 'Diet Coke': 'soda-zero', 'Barilla tomato sauce': 'sauce-tomate', 'Ben and Jerry’s': 'glace', 'Persil': 'lessive', 'Granola': 'muesli', '2 bottles of coke': 'soda' },
    // un mot du pays l'emporte sur la marque : « manzana » est une pomme, « cornetto » un croissant
    es: { 'Manzana': 'pomme', 'Fanta limón': 'soda-citron', 'Coca-Cola Zero': 'soda-zero' }, pt: { 'Amora': 'mure', 'Fanta laranja': 'soda-orange' }, it: { 'Cornetto': 'croissant', 'Aranciata': 'soda-orange' }, de: { 'Persil': 'lessive', 'Fanta Zitrone': 'soda-citron', 'Haribo': 'bonbons' },
  }
  try {
    for (const [l, mots] of Object.entries(attendus)) { await parole.changerLangue(l); for (const [nom, icone] of Object.entries(mots)) { const n = comprendre(nom).nom; assert.equal(iconeDe(n), icone, `${l} ${nom}`); assert.notEqual(rayonDe(n).key, 'autres', nom) } }
  } finally { await parole.changerLangue('fr') }
})

test('une phrase dite au micro du clavier : il ne reste que le produit, dans chaque langue (Elisa, 27 déc.)', async () => {
  const { articlesEcrits, comprendre } = await import('../src/lib/courses.ts')
  const attendus = {
    en: { 'I need a razor': ['Rasoirs'], 'We need milk and eggs': ['Lait', 'Œufs'], 'We’re out of coffee': ['Café'], 'Can you add butter to the shopping list': ['Beurre'], 'I need Coke Zero': ['Coke Zero'], 'Half and half': ['Crème liquide'] },
    es: { 'Necesito leche y huevos': ['Lait', 'Œufs'], 'No queda café': ['Café'] }, pt: { 'Preciso de leite': ['Lait'], 'Acabou o café': ['Café'] },
    it: { 'Ho bisogno di latte': ['Lait'], 'Mi serve un rasoio': ['Rasoirs'], 'lampone fresco': ['Lampone fresco'] }, de: { 'Ich brauche einen Rasierer': ['Rasoirs'], 'Wir haben keine Milch mehr': ['Lait'], 'Wir müssen Brot kaufen': ['Pain'] },
  }
  try {
    for (const [l, mots] of Object.entries(attendus)) { await parole.changerLangue(l); for (const [dit, noms] of Object.entries(mots)) assert.deepEqual(articlesEcrits(dit).map((x) => comprendre(x).nom), noms, `${l} ${dit}`) }
  } finally { await parole.changerLangue('fr') }
})
