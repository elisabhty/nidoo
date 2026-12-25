import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const T = await loadTs('src/lib/tourDeJeu.ts')
const P = await loadTs('src/lib/porte.ts')
const { PANDA } = await loadTs('src/lib/parties.ts')
const nom = (id) => ({ [PANDA]: 'Moka', p: 'Papa', l: 'Léa', m: 'Mamie' })[id]

test('le bouton du bas dit toujours une action', () => {
  assert.equal(T.boutonJeu([PANDA], nom), 'Jouer avec Moka'); assert.equal(T.boutonJeu(['p'], nom), 'Inviter Papa')
  assert.equal(T.boutonJeu([PANDA, 'p', 'l'], nom), 'Inviter Papa et Léa'); assert.equal(T.boutonJeu(['p', 'l', 'm'], nom), 'Inviter 3 proches')
  // toujours quelqu'un de choisi, et plus de « Choisis… » dans le bouton des jeux à deux
  for (const f of ['jeux', 'parties']) assert.doesNotMatch(readFileSync(new URL(`../src/components/${f}.tsx`, import.meta.url), 'utf8'), /Choisis \$\{nomCompagnon\}/)
})
test('« Tu commences » seulement avant le premier coup, puis le dernier coup', () => {
  const x = { aMoi: true, joue: true, nomTour: 'Toi', nomAvant: 'Moka' }
  assert.match(T.ligneDuPlateau('puissance4', { ...x, dernier: null }), /^Tu commences\. Glisse/)
  assert.equal(T.ligneDuPlateau('puissance4', { ...x, dernier: 38 }), 'Moka a joué colonne 4.')
  assert.equal(T.ligneDuPlateau('morpion', { ...x, aMoi: false, nomTour: 'Moka', nomAvant: 'Toi', dernier: 4 }), 'Tu as joué au centre.')
  assert.equal(T.ligneDuPlateau('morpion', { aMoi: false, joue: false, nomTour: 'Léa', nomAvant: 'Papa', dernier: 0 }), 'Papa a joué en haut à gauche.')
  // les 42 cases ont leur colonne, les 9 cases leur nom
  for (let i = 0; i < 42; i++) assert.match(T.lieuDuCoup('puissance4', i), /^colonne [1-7]$/); for (let i = 0; i < 9; i++) assert.ok(T.lieuDuCoup('morpion', i))
})
test('Dessine et devine : le bandeau dit ce que je peux faire', () => {
  const x = { phase: 'dessin', moiDessine: false, ouvert: true, joue: true, dessinateur: 'Papa', devineur: 'Toi' }
  assert.equal(T.bandeauDessin(x), 'Papa dessine · Devine maintenant'); assert.equal(T.bandeauDessin({ ...x, ouvert: false }), 'Regarde Papa dessiner')
  assert.equal(T.bandeauDessin({ ...x, phase: 'devine' }), 'Devine le dessin de Papa'); assert.equal(T.bandeauDessin({ ...x, phase: 'devine', moiDessine: true, devineur: 'Léa' }), 'Léa cherche ton mot')
  assert.equal(T.bandeauMoitie({ reunies: true, aDessiner: true, joue: true, autre: 'Papa' }), 'Vos deux moitiés sont réunies')
  assert.equal(T.bandeauBataille(true, 'Olivier'), 'Tire sur la flotte d’Olivier')
})
test('On porte ! : la consigne suit la marche, avec les deux façons d’avancer', () => {
  const g = (a, b, bloque = false) => ({ ...P.nouvellePartie(), a: { x: a, v: 0, bloque }, b: { x: b + P.LONG, v: 0, bloque: false } })
  assert.equal(P.allureDe(g(0, 0), 'a', 'va'), 'va'); assert.equal(P.allureDe(g(20, 0), 'a', 'va'), 'vite'); assert.equal(P.allureDe(g(20, 0), 'b', 'va'), 'retard'); assert.equal(P.allureDe(g(0, 0, true), 'a', 'va'), 'bloque')
  // elle ne clignote pas à la limite : sortie à 14, retour à 7
  assert.equal(P.allureDe(g(10, 0), 'a', 'vite'), 'vite'); assert.equal(P.allureDe(g(10, 0), 'a', 'va'), 'va'); assert.equal(P.allureDe(g(6, 0), 'a', 'vite'), 'va')
  assert.equal(P.consigneMarche('vite', true, 'maintenir', 'Mochi'), 'Relâche pour attendre Mochi'); assert.equal(P.consigneMarche('va', false, 'maintenir', 'Mochi'), 'Maintiens pour avancer')
  assert.equal(P.consigneMarche('vite', true, 'toucher', 'Mochi'), 'Touche pour attendre Mochi'); assert.equal(P.consigneMarche('retard', false, 'maintenir', ''), 'Rattrape')
})
test('en solo, un résultat n’est jamais celui de « la famille » ; les votes disent ce qui se dévoile', () => {
  const s = readFileSync(new URL('../src/components/jeuxDirect.tsx', import.meta.url), 'utf8')
  assert.match(s, /RUBAN_SEUL[^\n]*dilemme: '🤔 Ton choix'/); assert.match(s, /uneReponse === moi\.id \? RUBAN_SEUL/)
  assert.doesNotMatch(s, /en secret'/); assert.match(s, /on découvre qui a voté pour qui/)
  assert.doesNotMatch(readFileSync(new URL('../src/components/jeuxDirectFamille.tsx', import.meta.url), 'utf8'), /leading-none[^>]*>\{pct\}%/)
})
