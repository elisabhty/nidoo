import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
// La fiche confiée à quelqu'un qui n'est pas sur Nidoo (Elisa, 25 déc.)
const { finDe, heureProposee, jusqua, resteDit, lectureDe, jetonPartage, direMaj, prendFin, jourDit, dureesPossibles } = await loadTs('src/lib/partages.ts', { sansReact: true })
const d = (a, m, j, h = 0, mn = 0) => new Date(a, m - 1, j, h, mn)
const noel = d(2026, 12, 25, 18, 42)
const x = { heure: '22:00', date: '2027-01-31' }

test('la fin de l’accès', () => {
  assert.deepEqual(finDe('heures', x, noel), d(2026, 12, 25, 22))
  assert.deepEqual(finDe('heures', { ...x, heure: '02:00' }, noel), d(2026, 12, 26, 2), 'une heure déjà passée : demain')
  assert.deepEqual(finDe('jour', x, noel), d(2026, 12, 26, 18, 42))
  assert.deepEqual(finDe('semaine', x, noel), d(2027, 1, 1, 18, 42))
  assert.deepEqual(finDe('mois', x, noel), d(2027, 1, 25, 18, 42))
  assert.deepEqual(finDe('mois', x, d(2027, 1, 31, 9)), d(2027, 2, 28, 9), 'le 31 janvier plus un mois')
  assert.deepEqual(finDe('date', x, noel), d(2027, 1, 31, 23, 59))
  assert.equal(finDe('date', { ...x, date: '' }, noel), null)
  assert.equal(finDe('date', { ...x, date: '2026-12-24' }, noel), null)
  assert.equal(heureProposee(noel), '22:30')
})
test('jusqu’à ce soir, ce week-end', () => {
  // Noël 2026 est un vendredi
  assert.deepEqual(finDe('soir', x, noel), d(2026, 12, 25, 23, 59))
  assert.deepEqual(finDe('weekend', x, noel), d(2026, 12, 27, 23, 59))
  assert.deepEqual(finDe('weekend', x, d(2026, 12, 28, 9)), d(2027, 1, 3, 23, 59), 'le lundi : le week-end qui vient')
  const cles = (j) => dureesPossibles(j).map((y) => y.k).join()
  assert.equal(cles(noel), 'heures,soir,jour,weekend,semaine,mois,date')
  assert.ok(!cles(d(2026, 12, 25, 22, 30)).includes('soir'), 'à 22 h 30, « ce soir » est presque fini')
  assert.ok(!cles(d(2026, 12, 27, 10)).includes('weekend'), 'le dimanche, c’est ce soir')
  assert.equal(jusqua(d(2026, 12, 25, 23, 59), noel), 'jusqu’à ce soir')
  assert.equal(jusqua(d(2026, 12, 27, 23, 59), noel), 'jusqu’à dimanche soir')
  assert.equal(resteDit(d(2026, 12, 27, 23, 59).toISOString(), noel), 'Jusqu’à dimanche soir')
  assert.equal(prendFin(d(2026, 12, 26, 23, 59), noel), 'demain soir')
})
test('elle se dit simplement', () => {
  assert.equal(jusqua(d(2026, 12, 25, 22), noel), 'jusqu’à 22 h')
  assert.equal(jusqua(d(2026, 12, 26, 18, 42), noel), 'jusqu’à demain, 18 h 42')
  assert.equal(jusqua(d(2027, 1, 31, 23, 59), noel), 'jusqu’au 31 janvier')
  assert.equal(jusqua(d(2027, 1, 1, 12), noel), 'jusqu’au 1er janvier')
  assert.equal(jusqua(d(2027, 12, 1, 12), noel), 'jusqu’au 1er décembre 2027')
  assert.equal(resteDit(d(2026, 12, 28, 12).toISOString(), noel), 'Encore 3 jours')
  assert.equal(resteDit(d(2026, 12, 25, 22).toISOString(), noel), 'Jusqu’à 22 h')
  assert.equal(resteDit(d(2027, 1, 31, 23, 59).toISOString(), noel), 'Jusqu’au 31 janvier')
  assert.equal(direMaj(noel.toISOString()), 'le 25 décembre à 18 h 42')
  assert.equal(prendFin(d(2027, 1, 31, 23, 59), noel), 'le 31 janvier')
  assert.equal(prendFin(d(2026, 12, 25, 22), noel), 'à 22 h')
  assert.equal(prendFin(d(2026, 12, 26, 18, 42), noel), 'demain à 18 h 42')
})
const membres = [{ id: 'noe', display_name: 'Noé', avatar: 'a', color: 'rose' }, { id: 'maman', display_name: 'Maman', avatar: 'b', color: 'ciel', telephone: '0639983512' }, { id: 'papa', display_name: 'Papa', avatar: 'c', color: 'ciel', telephone: '0639981204' }]
const fiche = { membre: 'noe', nom: 'Noé', statut: 'liste', liste: [{ k: 'arachides', gravite: 'severe' }], consigne: 'Son stylo est dans le cartable', prevenir: [{ m: 'maman' }, { m: 'papa' }, { nom: 'Nounou', numero: '+33639981111' }], acces: { visibilite: 'famille', visible_par: [] }, par: 'maman', maj_le: noel.toISOString() }
const habitudes = { membre: 'noe', par: 'maman', acces: { visibilite: 'prive', visible_par: [] }, liste: [{ k: 'doudou', t: 'Doudou lapin' }], maj_le: d(2026, 12, 26).toISOString() }
test('la personne ne reçoit que ce qui est coché, les contacts un par un', () => {
  const l = lectureDe('noe', fiche, habitudes, { quoi: ['allergies'], contacts: ['maman'], fin: noel.toISOString() }, membres, 'maman')
  assert.deepEqual(l.contacts, [{ nom: 'Maman', numero: '0639983512' }])
  assert.equal(l.de, 'Maman')
  const t = JSON.stringify(l)
  for (const secret of ['Papa', '0639981204', 'Nounou', '39981111', 'stylo', 'Doudou']) assert.ok(!t.includes(secret), secret)
  assert.equal(lectureDe('noe', fiche, habitudes, { quoi: ['savoir'], contacts: [], fin: '' }, membres, 'maman').allergies, null)
  assert.equal(lectureDe('noe', fiche, habitudes, { quoi: ['habitudes'], contacts: ['+33639981111'], fin: '' }, membres, 'maman').contacts[0].nom, 'Nounou')
})
test('seulement ses petites habitudes, sans fiche d’urgence', () => {
  const l = lectureDe('noe', undefined, habitudes, { quoi: ['habitudes'], contacts: [], fin: '' }, membres, 'maman')
  assert.equal(l.allergies, null)
  assert.deepEqual(l.habitudes, habitudes.liste)
  assert.equal(l.maj_le, habitudes.maj_le)
  // les habitudes changent, mais ne sont pas partagées : la date de la fiche ne bouge pas
  assert.equal(lectureDe('noe', fiche, habitudes, { quoi: ['allergies'], contacts: [], fin: '' }, membres, 'maman').maj_le, fiche.maj_le)
})
test('des jours, jamais des heures', () => {
  assert.equal(jourDit(d(2026, 12, 25, 8).toISOString(), noel), 'aujourd’hui')
  assert.equal(jourDit(d(2026, 12, 24, 23, 50).toISOString(), noel), 'hier')
  assert.equal(jourDit(d(2026, 12, 22, 23).toISOString(), noel), 'il y a 3 jours')
  assert.equal(jourDit(d(2026, 12, 1, 9).toISOString(), noel), 'le 1er décembre')
})
test('un lien, et rien d’autre', () => {
  const j = 'a1'.repeat(32)
  assert.equal(jetonPartage(`#${j}`), j)
  for (const faux of ['', '#', '#abc', `#${j}0`, `#${j.toUpperCase()}`]) assert.equal(jetonPartage(faux), null)
})
test('la page ne se référence pas, ne dit rien de l’enfant, et n’envoie pas son adresse', () => {
  const h = readFileSync(new URL('../partage.html', import.meta.url), 'utf8')
  assert.match(h, /noindex, nofollow, noarchive/)
  assert.match(h, /name="referrer" content="no-referrer"/)
  assert.ok(!/allerg|santé|enfant/i.test(h.replace(/<!--[\s\S]*?-->/g, '').replace(/src\/enfant|enfant-logo\.svg/g, '')))
})
