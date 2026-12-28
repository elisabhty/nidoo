import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { loadTs } from './loadTs.mjs'
const { semaineDe, inverserSemaines, lundi, isoJour, creneauxDuJour, resume, prochainJourDecole, apparence, preparatifsSuggeres, journeeType, heureDite, chevauche, depuisLecture, lienDuQr, dureeDite, enCeMoment, semaineDite } = await loadTs('src/lib/cours.ts')

const jeu10 = new Date(2026, 11, 10, 7, 30)

test('les semaines A et B : depuis la rentrée, et inversées d’un toucher', () => {
  // rentrée le mardi 1er septembre 2026 : la semaine du 31 août est une semaine A
  assert.equal(semaineDe(new Date(2026, 8, 2)), 'A')
  assert.equal(semaineDe(new Date(2026, 8, 9)), 'B')
  // du 31 août au 7 décembre : 14 semaines
  assert.equal(semaineDe(jeu10), 'A')
  const a = inverserSemaines(jeu10, null)
  assert.equal(a, '2026-12-14')
  assert.equal(semaineDe(jeu10, a), 'B')
  assert.equal(semaineDe(jeu10, inverserSemaines(jeu10, a)), 'A')
  assert.equal(isoJour(lundi(jeu10)), '2026-12-07')
  // janvier : toujours l'année scolaire commencée en septembre
  assert.equal(semaineDe(new Date(2027, 0, 4)), 'A')
  assert.equal(semaineDe(new Date(2027, 0, 11)), 'B')
})

const cours = (o) => ({ id: o.titre, family_id: 'f', member_id: 'lea', salle: null, semaine: 'toutes', preparatifs: [], ...o })
const donnees = {
  cours: [
    cours({ jour: 4, debut: '08:00:00', fin: '09:00:00', titre: 'Technologie' }),
    cours({ jour: 4, debut: '13:30:00', fin: '15:30:00', titre: 'Arts plastiques', semaine: 'A', preparatifs: ['Pochette à dessin'] }),
    cours({ jour: 4, debut: '13:30:00', fin: '14:30:00', titre: 'Éducation musicale', semaine: 'B' }),
    cours({ jour: 4, debut: '11:30:00', fin: '12:30:00', titre: 'Cantine' }),
    cours({ jour: 5, debut: '09:00:00', fin: '11:00:00', titre: 'EPS', preparatifs: ['Baskets', 'Gourde'] }),
  ],
  seances: [],
  enfants: [],
  prets: [],
  zone: null,
}

test('la journée d’un enfant : la bonne semaine, dans l’ordre', () => {
  const c = creneauxDuJour(donnees, 'lea', jeu10)
  assert.deepEqual(c.map((x) => x.titre), ['Technologie', 'Cantine', 'Arts plastiques'])
  const r = resume(c)
  assert.equal(r.debut, '08:00')
  assert.equal(r.fin, '15:30')
  assert.equal(r.cantine, true)
  assert.deepEqual(r.preparatifs, ['Pochette à dessin'])
  assert.equal(heureDite('08:00'), '8h')
  assert.equal(heureDite('16:30:00'), '16h30')
})

test('Pronote : les séances datées d’abord, les cours annulés, sans doublon', () => {
  const d = {
    ...donnees,
    enfants: [{ member_id: 'lea', semaine_a: null, ical_nom: 'Pronote', ical_sync: '2026-12-10T06:00:00Z', ical_erreur: null }],
    seances: [
      { id: '1', member_id: 'lea', uid: 'a', debut: new Date(2026, 11, 10, 8, 0).toISOString(), fin: new Date(2026, 11, 10, 9, 0).toISOString(), titre: 'Technologie', salle: 'T1', annule: true, motif: 'Prof absent' },
      { id: '2', member_id: 'lea', uid: 'b', debut: new Date(2026, 11, 10, 13, 30).toISOString(), fin: new Date(2026, 11, 10, 15, 30).toISOString(), titre: 'Arts plastiques', salle: null, annule: false, motif: null },
    ],
  }
  const c = creneauxDuJour(d, 'lea', jeu10)
  assert.deepEqual(c.map((x) => [x.titre, x.annule]), [['Technologie', true], ['Cantine', false], ['Arts plastiques', false]])
  // le cours fait à la main au même créneau donne ses préparatifs à la séance
  assert.deepEqual(c[2].preparatifs, ['Pochette à dessin'])
  const r = resume(c)
  assert.equal(r.debut, '11:30')
  assert.equal(r.annules.length, 1)
})

test('le prochain jour de classe : aujourd’hui avant la fin, sinon le suivant ; pas pendant les vacances', () => {
  assert.equal(isoJour(prochainJourDecole(donnees, 'lea', jeu10).jour), '2026-12-10')
  assert.equal(isoJour(prochainJourDecole(donnees, 'lea', new Date(2026, 11, 10, 17, 0)).jour), '2026-12-11')
  const vac = [{ nom: 'Vacances de Noël', debut: '2026-12-19', fin: '2027-01-04' }]
  assert.equal(isoJour(prochainJourDecole(donnees, 'lea', new Date(2026, 11, 18, 18, 0), vac).jour), '2027-01-07')
  assert.equal(prochainJourDecole(donnees, 'noe', jeu10), null)
})

test('l’emoji, la couleur et les préparatifs d’une matière', () => {
  assert.deepEqual(apparence('Mathématiques'), { emoji: '📐', couleur: 'violet' })
  assert.equal(apparence('EPS · Badminton').emoji, '🏸')
  assert.equal(apparence('Piscine').emoji, '🏊')
  assert.equal(apparence('Classe du matin').emoji, '📖')
  assert.equal(apparence('Départ en sortie').emoji, '📘')
  assert.deepEqual(preparatifsSuggeres('Piscine'), ['Maillot de bain', 'Bonnet', 'Serviette'])
  assert.deepEqual(preparatifsSuggeres('SVT (TP Labo)'), ['Blouse'])
  assert.deepEqual(preparatifsSuggeres('Français'), [])
})

test('une journée type de primaire : le mercredi matin seulement', () => {
  const j = journeeType({ jours: [1, 3], matin: true, cantine: true, apresMidi: true, garderie: false, sportJour: 1, entree: '8:30', sortie: '16:30' }, 'noe')
  assert.deepEqual(j.map((c) => `${c.jour} ${c.debut} ${c.titre}`), ['1 08:30 Classe du matin', '1 11:30 Cantine', '1 13:30 Classe et sport', '3 08:30 Classe du matin'])
  assert.deepEqual(j[2].preparatifs, ['Baskets', 'Gourde'])
})

test('une lecture de photo rangée ; les chevauchements', () => {
  const l = depuisLecture([{ jour: 2, debut: '9:00', fin: '10:00', titre: 'Natation', salle: '', semaine: 'A' }], 'lea')
  assert.deepEqual(l[0], { member_id: 'lea', jour: 2, debut: '09:00', fin: '10:00', titre: 'Natation', salle: null, semaine: 'A', preparatifs: ['Maillot de bain', 'Bonnet', 'Serviette'] })
  assert.ok(chevauche({ jour: 1, debut: '08:00', fin: '10:00', semaine: 'toutes' }, { jour: 1, debut: '09:00', fin: '11:00', semaine: 'A' }))
  assert.ok(!chevauche({ jour: 1, debut: '08:00', fin: '10:00', semaine: 'A' }, { jour: 1, debut: '09:00', fin: '11:00', semaine: 'B' }))
  assert.ok(!chevauche({ jour: 1, debut: '08:00', fin: '09:00', semaine: 'toutes' }, { jour: 1, debut: '09:00', fin: '11:00', semaine: 'toutes' }))
})

const { lireFrance } = await loadTs('src/lib/calendrierScolaire.ts')
const lireVacances = (l) => lireFrance(l, 'C')
test('le calendrier officiel : les dates de Paris, sans les lignes des enseignants', () => {
  const v = lireVacances([
    { description: 'Vacances de Noël', start_date: '2026-12-18T23:00:00+00:00', end_date: '2027-01-03T23:00:00+00:00', population: '-' },
    { description: 'Vacances de Noël', start_date: '2026-12-18T23:00:00+00:00', end_date: '2027-01-03T23:00:00+00:00', population: 'Élèves' },
    { description: 'Pont', start_date: '2027-05-05T22:00:00+00:00', end_date: '2027-05-09T22:00:00+00:00', population: 'Enseignants' },
  ])
  assert.equal(v.length, 1)
  assert.equal(v[0].nom, 'Vacances de Noël')
})
test('vacances : les saisons sans majuscule, les fêtes avec', () => {
  const nom = (description) => lireVacances([{ description, start_date: '2027-02-05T23:00:00+00:00', end_date: '2027-02-21T23:00:00+00:00', population: '-' }])[0].nom
  assert.equal(nom("Vacances d'Hiver"), "Vacances d’hiver")
  assert.equal(nom("Vacances d'Été"), "Vacances d’été")
  assert.equal(nom('Vacances de Printemps'), 'Vacances de printemps')
  assert.equal(nom('Vacances de Noël'), 'Vacances de Noël')
  assert.equal(nom('Vacances de la Toussaint'), 'Vacances de la Toussaint')
})
test('les vacances commencent le samedi et finissent à la reprise (heure de Paris)', () => {
  const [v] = lireVacances([{ description: 'Vacances de Noël', start_date: '2026-12-18T23:00:00+00:00', end_date: '2027-01-03T23:00:00+00:00', population: '-' }])
  assert.deepEqual(v, { nom: 'Vacances de Noël', debut: '2026-12-19', fin: '2027-01-04', genre: 'vacances', de: 'officiel' })
})

test('le QR code scanné dans « Relier Pronote » : le lien du calendrier, jamais le jeton de l’appli', () => {
  // ce que montre Pronote sous « Copier l’adresse » (démo d'Index Éducation, PRONOTE 2026.2.9)
  const ical = 'https://demo.index-education.net/pronote/ical/mesinformations.ics?icalsecurise=ABC&version=2026.2.9&param=66'
  assert.deepEqual(lienDuQr(`  ${ical}\n`), { lien: ical })
  assert.deepEqual(lienDuQr('webcal://api.ecoledirecte.com/v3/ical/E/123/abc.ics'), { lien: 'webcal://api.ecoledirecte.com/v3/ical/E/123/abc.ics' })
  // « QR code de l’application » : un jeton de connexion à l’appli Pronote, en JSON
  assert.deepEqual(lienDuQr('{"jeton":"ABCDEF","login":"XYZ","url":"https://0750001a.index-education.net/pronote/mobile.eleve.html"}'), { erreur: 'appli' })
  // l’adresse du site lui-même
  assert.deepEqual(lienDuQr('https://0750001a.index-education.net/pronote/mobile.parent.html?login=true'), { erreur: 'appli' })
  assert.deepEqual(lienDuQr('https://0750001a.index-education.net/pronote/eleve.html'), { erreur: 'appli' })
  assert.deepEqual(lienDuQr('WIFI:S:maison;T:WPA;P:secret;;'), { erreur: 'pas-lien' })
  assert.deepEqual(lienDuQr('{"autre":1}'), { erreur: 'pas-lien' })
})

test('la vue Cours : la durée, « en ce moment », le nom court de la semaine', () => {
  assert.equal(dureeDite('08:30', '11:30'), '3h')
  assert.equal(dureeDite('16:30', '18:00'), '1h30')
  assert.equal(dureeDite('11:30', '12:15'), '45 min')
  assert.equal(dureeDite('08:00', '09:05'), '1h05')

  const classe = { debut: '08:30', fin: '11:30', annule: false }
  const ven11 = new Date(2026, 11, 11)
  assert.equal(enCeMoment(classe, ven11, new Date(2026, 11, 11, 8, 30)), true)
  assert.equal(enCeMoment(classe, ven11, new Date(2026, 11, 11, 11, 29)), true)
  // la fin est exclue : à 11 h 30, c'est la cantine
  assert.equal(enCeMoment(classe, ven11, new Date(2026, 11, 11, 11, 30)), false)
  assert.equal(enCeMoment(classe, ven11, new Date(2026, 11, 11, 8, 29)), false)
  // un autre jour, ou un cours annulé : jamais
  assert.equal(enCeMoment(classe, new Date(2026, 11, 10), new Date(2026, 11, 11, 9, 0)), false)
  assert.equal(enCeMoment({ ...classe, annule: true }, ven11, new Date(2026, 11, 11, 9, 0)), false)

  const auj = new Date(2026, 11, 11, 10, 0)
  assert.equal(semaineDite(new Date(2026, 11, 7), 5, auj), 'Cette semaine')
  assert.equal(semaineDite(new Date(2026, 11, 14), 5, auj), '14–18 déc.')
  assert.equal(semaineDite(new Date(2026, 11, 14), 6, auj), '14–19 déc.')
  // à cheval sur deux mois : les deux mois
  assert.equal(semaineDite(new Date(2026, 11, 28), 5, auj), '28 déc.–1 janv.')
  assert.equal(semaineDite(new Date(2026, 10, 30), 5, auj), '30 nov.–4 déc.')
})

test('l’emploi du temps d’un élève qui a son compte : à lui, montré à qui il choisit', async () => {
  const { peutModifierCours, peutVoirCours, partageDit, listeDeNoms } = await loadTs('src/lib/cours.ts')
  const lea = { id: 'lea', user_id: 'u-lea' }
  const noe = { id: 'noe', user_id: null }
  const maman = { id: 'maman' }, papa = { id: 'papa' }
  // à elle seule ; un enfant sans téléphone, à toute la maison
  assert.equal(peutModifierCours(lea, lea), true)
  assert.equal(peutModifierCours(lea, maman), false)
  assert.equal(peutModifierCours(noe, maman), true)
  // privé au départ (pas de réglage), puis montré
  assert.equal(peutVoirCours(lea, maman, null), false)
  assert.equal(peutVoirCours(lea, maman, { mode: 'prive', avec: ['maman'] }), false)
  assert.equal(peutVoirCours(lea, maman, { mode: 'selection', avec: ['maman'] }), true)
  assert.equal(peutVoirCours(lea, papa, { mode: 'selection', avec: ['maman'] }), false)
  assert.equal(peutVoirCours(lea, papa, { mode: 'famille', avec: [] }), true)
  assert.equal(peutVoirCours(noe, papa, null), true)
  assert.equal(peutVoirCours(lea, lea, null), true)
  // la pastille
  const noms = { maman: 'Maman', papa: 'Papa', jo: 'Mamie Jo' }
  const nom = (id) => noms[id]
  assert.equal(partageDit(null, nom), 'Privé')
  assert.equal(partageDit({ mode: 'prive', avec: [] }, nom), 'Privé')
  assert.equal(partageDit({ mode: 'selection', avec: ['papa'] }, nom), 'Avec Papa')
  assert.equal(partageDit({ mode: 'selection', avec: ['maman', 'papa'] }, nom), 'Avec Maman et Papa')
  assert.equal(partageDit({ mode: 'selection', avec: ['maman', 'papa', 'jo'] }, nom), 'Avec 3 personnes')
  // quelqu'un qui a quitté la maison ne compte plus ; personne : c'est privé
  assert.equal(partageDit({ mode: 'selection', avec: ['parti', 'papa'] }, nom), 'Avec Papa')
  assert.equal(partageDit({ mode: 'selection', avec: ['parti'] }, nom), 'Privé')
  assert.equal(partageDit({ mode: 'famille', avec: [] }, nom), 'Toute la maison')
  assert.equal(listeDeNoms(['Léa']), 'Léa')
  assert.equal(listeDeNoms(['Léa', 'Tom', 'Mamie Jo']), 'Léa, Tom et Mamie Jo')
})

test('un cours changé ou retiré rien que pour un jour (les autres semaines ne bougent pas)', () => {
  const ex = (o) => ({ cours_id: 'Technologie', member_id: 'lea', jour: '2026-12-10', annule: false, debut: null, fin: null, titre: null, salle: null, preparatifs: null, ...o })
  // changé ce jeudi-là : l'heure, la salle (vide : aucune) et le sac
  const d = { ...donnees, exceptions: [ex({ debut: '09:00', fin: '10:00', salle: '', preparatifs: ['Clé USB'] })] }
  const c = creneauxDuJour(d, 'lea', jeu10)
  const t = c.find((x) => x.titre === 'Technologie')
  assert.equal(t.debut, '09:00')
  assert.equal(t.fin, '10:00')
  assert.equal(t.salle, null)
  assert.deepEqual(t.preparatifs, ['Clé USB'])
  assert.equal(t.exception.jour, '2026-12-10')
  assert.equal(t.cours.debut, '08:00:00')
  // la semaine suivante : comme d'habitude
  const apres = creneauxDuJour(d, 'lea', new Date(2026, 11, 17, 7, 30)).find((x) => x.titre === 'Technologie')
  assert.equal(apres.debut, '08:00')
  assert.equal(apres.exception, undefined)
  // retiré ce jour-là : il reste, barré, sans rien dans le sac
  const r = creneauxDuJour({ ...donnees, exceptions: [ex({ annule: true })] }, 'lea', jeu10).find((x) => x.titre === 'Technologie')
  assert.equal(r.annule, true)
  assert.equal(r.motif, 'Pas ce jour-là')
  assert.deepEqual(r.preparatifs, [])
  // un nouveau nom ce jour-là
  assert.ok(creneauxDuJour({ ...donnees, exceptions: [ex({ titre: 'Sortie au musée' })] }, 'lea', jeu10).some((x) => x.titre === 'Sortie au musée'))
})

// L'aperçu de la journée (Elisa, 28 déc. : « travaille avec un UI/UX expert designer pour améliorer l'aperçu »)
const { bornes, signeDuJour, ailleursCeJour } = await loadTs('src/lib/cours.ts')
const creneau = (debut, fin, o = {}) => ({ cle: debut, member_id: 'lea', debut, fin, titre: 'Maths', salle: null, annule: false, motif: null, preparatifs: [], pronote: true, ...o })
test('de quand à quand, et l’heure d’avant quand un cours annulé la change', () => {
  const j = [creneau('08:00', '09:00'), creneau('10:00', '12:00'), creneau('14:00', '14:45')]
  assert.deepEqual(bornes(j), { heures: '8h – 14h45', avant: null })
  assert.deepEqual(bornes([...j.slice(0, 2), { ...j[2], annule: true }]), { heures: '8h – 12h', avant: '14h45' })
  assert.deepEqual(bornes([{ ...j[0], annule: true }, ...j.slice(1)]), { heures: '10h – 14h45', avant: '8h' })
  assert.deepEqual(bornes([{ ...j[0], annule: true }, j[1], { ...j[2], annule: true }]), { heures: '10h – 12h', avant: '8h – 14h45' })
  assert.deepEqual(bornes([j[0], { ...j[1], annule: true }, j[2]]), { heures: '8h – 14h45', avant: null }) // au milieu : rien ne change
  assert.equal(bornes(j.map((c) => ({ ...c, annule: true }))), null)
  assert.equal(bornes([]), null)
})
test('un seul signe par jour, le plus important ; un jour de sortie ou d’école fermée n’a pas d’heures', () => {
  const jour = (genre, annule = false) => ({ id: genre, genre, annule, journee: true, titre: 'x' }), examen = creneau('10:00', '11:00', { genre: 'examen' }), sans = creneau('14:00', '15:00', { annule: true })
  assert.equal(signeDuJour([creneau('08:00', '09:00')], []), null)
  assert.deepEqual(signeDuJour([sans], []), { dit: 'un cours annulé' })
  assert.equal(signeDuJour([examen, sans], []).dit, 'Examen')
  assert.equal(signeDuJour([examen], [jour('sortie')]).dit, 'Examen')
  assert.equal(signeDuJour([examen], [jour('ferme')]).dit, 'École fermée')
  assert.equal(signeDuJour([], [jour('sortie', true)]), null)
  assert.deepEqual(['ferme', 'sortie', 'sport', 'examen'].map((g) => ailleursCeJour([jour(g)])), [true, true, true, false])
})
