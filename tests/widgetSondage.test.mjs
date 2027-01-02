import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
const lire = f => readFileSync(f, 'utf8')
test('le widget Sondage montre les votants par réponse sans casser les anciens états', () => {
  const modeles = lire('ios/App/NidooWidgets/Modeles.swift')
  const orga = lire('ios/App/NidooWidgets/VuesOrganisation.swift')
  assert.match(modeles, /var votants: \[\[String\]\]\? = nil/)
  assert.match(orga, /s.votants\?\[sur: i\]/)
  assert.match(orga, /portraitsVotants\(personnes, taille:/)
  assert.match(orga, /Text\(verbatim: "\+\\\(reste\)"\)/)
  assert.match(orga, /BoutonChez\(intent: Voter\(id: s.id, c: i, v: !mienne \|\| s.plusieurs != true\)\)/)
  // « Qui veut quoi ? » : toutes mes réponses cochées, et des personnes comptées, pas des coches
  for (const x of ['plusieurs: Bool?', 'mes: [Int]?', 'gens: Int?']) assert.ok(modeles.includes(`var ${x} = nil`), x)
  assert.match(orga, /s\.miennes\.contains\(i\)/)
  assert.doesNotMatch(orga, /s\.moi == i/)
  assert.match(orga, /max: s\.plusieurs == true \? 6 : 3\)/)
})
test('le gyrophare revient uniquement sur l’écran verrouillé sans changer le lien urgences', () => {
  const code = lire('ios/App/NidooWidgets/VuesUrgences.swift')
  const verrou = code.slice(code.indexOf('private var verrouille:'), code.indexOf('private var petit:'))
  assert.match(verrou, /Image\(systemName: Urgence.gyrophare\)/)
  assert.match(verrou, /Partage.lien\("urgences\/appeler"\)/)
  assert.doesNotMatch(verrou, /phone.fill/)
})
