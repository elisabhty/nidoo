// Les textes des notifications que l'iPhone pose lui-même (Elisa, 26 déc. : ses textes définitifs, sans emoji dans les titres).
// Ceux du serveur : supabase/migrations/20261226150000_notifications_textes.sql.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'

const net = (t) => t.replace(/\u00a0/g, ' ')
const lire = (f) => readFileSync(f, 'utf8')

test('un minuteur de recette ne prend jamais le numéro d’un autre rappel', () => {
  // 6000 à 6899 ; la question du jour (7100 à 7106) et la semaine en famille (7200) sont à côté
  assert.match(lire('src/lib/minuteurs.ts'), /idDe = [^\n]*6000 \+ \([^\n]*% 900\)/)
  assert.match(lire('src/lib/rituels.ts'), /7100 \+ i/)
  assert.match(lire('src/lib/rituels.ts'), /ID_SEMAINE = 7200/)
})

test('le minuteur fini : la durée, ou la borne basse et ce qu’il reste à regarder', async () => {
  const { annonceDe, attenteDe } = await loadTs('src/lib/etapes/index.ts')
  const dit = (t) => net(annonceDe(attenteDe(t)))
  assert.equal(dit('Fais cuire 45 min.'), 'Ton minuteur de 45 min est terminé.')
  assert.equal(dit('Laisse mijoter 1h30 à 2h.'), 'Ça fait 1h30. Vérifie la cuisson (durée prévue de 1h30 à 2h).')
  assert.equal(dit('Fais cuire 30 à 40 min.'), 'Ça fait 30 min. Vérifie la cuisson (durée prévue de 30 min à 40 min).')
  assert.equal(dit('Laisse lever 1h à 2h.'), 'Ça fait 1h. Regarde où ça en est (durée prévue de 1h à 2h).')
})

test('les titres n’ont pas d’emoji, et Mochi ne dit que le prénom', () => {
  for (const f of ['src/lib/notifications.ts', 'src/lib/rituels.ts', 'src/lib/rappelsRegles.ts', 'src/lib/rappelsMaisonsRegles.ts', 'supabase/migrations/20261226150000_notifications_textes.sql'])
    assert.doesNotMatch(lire(f).replace(/^\s*(\/\/|--).*$/gm, ''), /\p{Extended_Pictographic}/u, f)
  assert.match(lire('src/lib/notifications.ts'), /nom\.trim\(\)\.split\(\/\\s\+\/\)\[0\]/)
})

test('un événement ne pose plus aucune notification', () => {
  const s = lire('src/lib/rappelsEvenements.ts')
  assert.doesNotMatch(s, /schedule/)
  assert.match(s, /cancel/)
})

test('la toute première : « Je te rappellerai d’appeler le dentiste demain. »', async () => {
  const { premierMot } = await loadTs('src/lib/premierMot.ts')
  const now = new Date(2026, 11, 26, 17, 20), DEMAIN = '2026-12-27'
  const dit = (titre, jour = DEMAIN, autre) => net(premierMot({ titre, jour, autre }, now).texte)
  assert.equal(net(premierMot({ titre: 'Pain', jour: null }, now).titre), 'C’est noté !')
  assert.equal(dit('Appeler le dentiste'), 'Je te rappellerai d’appeler le dentiste demain.')
  assert.equal(dit('Racheter du lait', '2026-12-29'), 'Je te rappellerai de racheter du lait mardi 29 décembre.')
  assert.equal(dit('Sortir les poubelles.', '2027-01-01'), 'Je te rappellerai de sortir les poubelles vendredi 1er janvier.')
  assert.equal(dit('Appeler ma mère'), 'Je te rappellerai d’appeler ta mère demain.')
  assert.equal(dit('Habiller Léa'), 'Je te rappellerai d’habiller Léa demain.')
  assert.equal(dit('Écrire à mamie'), 'Je te rappellerai d’écrire à mamie demain.')
  assert.equal(dit('S’occuper du jardin'), 'Je te rappellerai de t’occuper du jardin demain.')
  assert.equal(dit('Laver notre voiture'), 'Je te rappellerai de laver votre voiture demain.')
  assert.equal(dit('Me couper les cheveux'), 'Je te rappellerai de te couper les cheveux demain.')
  assert.equal(dit('M’inscrire au judo'), 'Je te rappellerai de t’inscrire au judo demain.')
  assert.equal(dit('Ne pas oublier mon badge'), 'Je te rappellerai de ne pas oublier ton badge demain.')
  assert.equal(dit('Appelle le dentiste'), 'Je te rappellerai d’appeler le dentiste demain.')
  assert.equal(dit('Fais les courses'), 'Je te rappellerai de faire les courses demain.')
  // pas un verbe : ses mots, tels quels
  assert.equal(dit('Commande Drive'), 'Je te rappellerai « Commande Drive » demain.')
  assert.equal(dit('Sortir les poubelles chaque mardi', '2026-12-29'), 'Je te rappellerai « Sortir les poubelles chaque mardi » mardi 29 décembre.')
  assert.equal(dit('Dentiste'), 'Je te rappellerai « Dentiste » demain.')
  assert.equal(dit('Goûter de Léa'), 'Je te rappellerai « Goûter de Léa » demain.')
  // rien à promettre : pas de jour, 9 h déjà passé, ou confiée à un proche
  assert.equal(dit('Appeler le dentiste', null), 'Tu retrouveras « Appeler le dentiste » dans tes tâches.')
  assert.equal(dit('Appeler le dentiste', '2026-12-26'), 'Tu retrouveras « Appeler le dentiste » dans tes tâches.')
  assert.equal(dit('Sortir les poubelles', DEMAIN, true), 'Tu retrouveras « Sortir les poubelles » dans les tâches de la maison.')
})

test('coupées puis rallumées : l’iPhone a raison, et le petit mot de Mochi ne revient pas', async () => {
  const { aRetenir } = await loadTs('src/lib/autorisation.ts')
  assert.equal(aRetenir('oui', 'denied'), 'non')
  assert.equal(aRetenir('non', 'granted'), 'oui')
  assert.equal(aRetenir('plus-tard', 'granted'), 'oui')
  // Nidoo recopié sur un nouvel iPhone, qui n'a encore rien demandé
  assert.equal(aRetenir('oui', 'prompt'), null)
  assert.equal(aRetenir('plus-tard', 'prompt'), 'plus-tard')
  assert.equal(aRetenir(null, 'prompt'), null)
  // une seule fois, et relire l'autorisation n'envoie jamais rien
  const src = lire('src/lib/notifications.ts')
  assert.match(src, /motDejaDit\(\)\) return\n  noterMot\(\)/)
  assert.ok(!/schedule|premiereNotification/.test(src.slice(src.indexOf('function relireNotifications'), src.indexOf('function motDejaDit'))))
})
