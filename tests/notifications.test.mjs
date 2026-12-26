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
