import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './loadTs.mjs'
const { serviceVisio, nomVisio, lireVisio, visioDe, visioDuLieu } = await loadTs('src/lib/visio.ts')
const { demandeDuChemin } = await loadTs('src/lib/demandes.ts', { sansReact: true })

// Le lien d'une réunion dans l'agenda (Elisa, 18 déc. : « pouvoir la rejoindre via le widget quand c'est renseigné »)

test('les services de visio, par leur nom', () => {
  assert.equal(serviceVisio('https://us02web.zoom.us/j/81234567890?pwd=abc'), 'Zoom')
  assert.equal(serviceVisio('https://meet.google.com/nid-dooa-gen'), 'Google Meet')
  assert.equal(serviceVisio('https://teams.microsoft.com/l/meetup-join/19%3ameeting'), 'Teams')
  assert.equal(serviceVisio('https://facetime.apple.com/join#v=1&p=abc'), 'FaceTime')
  assert.equal(serviceVisio('https://maps.app.goo.gl/xyz'), null)
  assert.equal(serviceVisio('pas un lien'), null)
  // un service qu'on ne connaît pas : son site
  assert.equal(nomVisio('https://www.visio.mairie-annecy.fr/salle/3'), 'visio.mairie-annecy.fr')
})

test('on colle le lien seul, ou toute l’invitation : on garde le lien de la visio', () => {
  assert.equal(lireVisio('  https://meet.google.com/abc-defg-hij  '), 'https://meet.google.com/abc-defg-hij')
  const invitation = `Rejoindre la réunion Microsoft Teams
Pour en savoir plus : https://aka.ms/JoinTeamsMeeting
https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0?context=x
ID de réunion : 123 456`
  assert.equal(lireVisio(invitation), 'https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc%40thread.v2/0?context=x')
  assert.equal(lireVisio('(https://zoom.us/j/123).'), 'https://zoom.us/j/123')
  // un lien d'ailleurs reste un lien (une visio maison) ; un texte sans lien, rien
  assert.equal(lireVisio('https://visio.ecole.fr/salle'), 'https://visio.ecole.fr/salle')
  assert.equal(lireVisio('demain 18h'), null)
})

test('la visio d’un événement : son champ, ou un lien de visio collé dans le lieu (les anciens)', () => {
  assert.equal(visioDe({ visio: 'https://zoom.us/j/1', lieu: 'Bureau' }), 'https://zoom.us/j/1')
  assert.equal(visioDe({ visio: null, lieu: 'https://meet.google.com/abc-defg-hij' }), 'https://meet.google.com/abc-defg-hij')
  // une fiche Maps dans le lieu n'est pas une visio
  assert.equal(visioDe({ visio: null, lieu: 'https://maps.app.goo.gl/xyz' }), null)
  assert.equal(visioDe({ lieu: 'Chez Mamie' }), null)
  assert.deepEqual(visioDuLieu('Salle B https://zoom.us/j/9'), { visio: 'https://zoom.us/j/9', reste: 'Salle B' })
  assert.equal(visioDuLieu('3 rue des Lilas, Annecy'), null)
})

test('les boutons du widget « Prochaines dates » : rejoindre, y aller', () => {
  assert.deepEqual(demandeDuChemin('agenda/e1/rejoindre'), { seg: 'agenda', evt: 'e1', faire: 'rejoindre' })
  assert.deepEqual(demandeDuChemin('agenda/e1/y-aller'), { seg: 'agenda', evt: 'e1', faire: 'aller' })
  // comme avant : la fiche, ou l'agenda
  assert.deepEqual(demandeDuChemin('agenda/e1'), { seg: 'agenda', evt: 'e1' })
  assert.deepEqual(demandeDuChemin('agenda'), { seg: 'agenda', evt: undefined })
})
