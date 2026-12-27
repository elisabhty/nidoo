// Les notifications de Supabase dans la langue de chaque iPhone (src/langues/notifications.tsv → supabase/functions/notifier/langues.js).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { notifier } from '../scripts/langues-notifier.mjs'
import { dire } from '../supabase/functions/notifier/langues.js'

const LANGUES = ['en-US', 'es-ES', 'pt-BR', 'it-IT', 'de-DE']
test('langues.js est à jour (node scripts/langues-notifier.mjs)', async () => assert.equal(readFileSync('supabase/functions/notifier/langues.js', 'utf8'), await notifier()))

test('chaque texte composé par la base se dit dans les cinq langues, en entier', () => {
  const textes = [
    'maman te confie une tâche', 'Rose t’a laissé un mot', 'Papa a répondu à ton commentaire', 'Un câlin en retour\u00a0?', 'Tu vas y arriver, Elisa.', 'Viens voir ce que Léa a dessiné pour vous.',
    'Une partie de «\u00a0Qui de nous… ?\u00a0» en direct, ça te dit\u00a0?', 'Mot mystère · encore 4 essais', 'Papa vient de jouer. Quel mot proposes-tu\u00a0?', 'Cousin Hugo souhaite rejoindre ta maison', 'Ta demande est acceptée\u00a0!',
    'Mamie Jo a ouvert la fiche d’Olivia', 'Sur la fiche de Noé. Rien ne change sans ta réponse.', 'Karim te propose un nouveau planning de garde', 'Rappel\u00a0: proposition de Karim',
    'Noé dormirait le 6 février chez toi et le 13 chez Karim. Es-tu d’accord\u00a0?', 'Noé dormira le 28 février chez Karim et le 1er mars chez toi. Karim t’a laissé un mot.', 'Est-ce bien Karim\u00a0? Demande-lui son code, puis écris-le ici pour valider son accès.',
    'Vous veillez à tour de rôle. Cette nuit, Papa veille sur Lou en premier.', 'Dès la prochaine nuit, vous veillez de 21\u00a0h à 7\u00a0h\u00a030, avec un relais à 2\u00a0h.', 'Papa veillait jusqu’ici. À toi jusqu’à minuit.', 'Papa veille sur Lou. Tu prends le relais à 2\u00a0h\u00a030.',
  ]
  for (const l of LANGUES) for (const t of textes) {
    const y = dire(t, l)
    assert.notEqual(y, t, `${l} : ${t}`)
    assert.ok(!/\b(?:chez|jusqu|dormirait|veille[sz]?|propose un|le [0-9]|ton|relais)\b|«\u00a0/.test(y), `${l} : ${y}`)
  }
  assert.equal(dire('Papa veillait jusqu’ici. À toi jusqu’à 7\u00a0h.', 'en-US').replace(/[\u00a0\u202f]/g, ' '), 'Papa was watching over until now. Over to you until 7:00 AM.')
  assert.equal(dire('Une partie de «\u00a0La tour\u00a0» en direct, ça te dit\u00a0?', 'de-DE'), 'Lust auf eine Live-Runde „Der Turm“?')
})

test('ce que quelqu’un a écrit reste dans ses mots, et le français ne bouge pas', () => {
  for (const t of ['Dentiste demain à 14 h', 'Acheter du pain, du lait et des œufs', 'Coucou, à ce soir\u00a0! Bisous']) for (const l of LANGUES) assert.equal(dire(t, l), t)
  for (const l of [null, undefined, 'fr-FR', 'ja-JP', 'zz']) assert.equal(dire('Ta demande est acceptée\u00a0!', l), 'Ta demande est acceptée\u00a0!')
})
