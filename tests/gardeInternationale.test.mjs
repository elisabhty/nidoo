// La garde alternée des familles d'ici et d'ailleurs (Elisa, 28 déc., lot C) : deux pays, deux fuseaux, des frères et sœurs dans des écoles
// différentes, une famille recomposée ; un planning remplacé qui garde son passé ; un document à l'heure du pays, et l'instant exact en UTC.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { loadTs } from './loadTs.mjs'
const C = await loadTs('src/lib/calendrierScolaire.ts'), G = await loadTs('src/lib/garde.ts'), D = await loadTs('src/lib/gardeDates.ts'), T = await loadTs('src/lib/deuxTrace.ts'), H = await loadTs('src/lib/heureLa.ts'), M = await loadTs('src/lib/deuxMots.ts'), X = await loadTs('src/lib/deuxMaisons.ts')
const AUJ = '2026-12-28', net = (s) => s.replace(/[\u00a0\u202f\u2060]/g, (c) => (c === '\u2060' ? '' : ' '))
const P = (nom, debut, fin, genre = 'vacances') => ({ nom, debut, fin, genre, de: 'moi' })
const fiche = (pays, region, periodes, x = {}) => ({ ...C.ficheVide(pays, region), periodes, ...x })
const RY = (x = {}) => ({ modele: 'semaine', cycle: G.cycleDe('semaine'), ref: '2026-12-07', heure: '16:30', lieu: 'ecole', ou: 'a', vacances: 'moitie', premiere: 'a', annee: 2026, ...x })
const FRANCE = fiche('FR', 'C', [P('Vacances d’hiver', '2027-02-06', '2027-02-22'), P('Vacances de printemps', '2027-04-03', '2027-04-19'), P('Vacances d’été', '2027-07-03', '2027-09-02')])
const WALLONIE = fiche('BE', 'g:BE-FR', [P('Congé de détente', '2027-02-22', '2027-03-06'), P('Vacances de printemps', '2027-04-26', '2027-05-08'), P('Vacances d’été', '2027-07-03', '2027-08-30')])
const QUEBEC = fiche('CA', 'CA-QC', [P('Relâche', '2027-03-01', '2027-03-06'), P('Vacances d’été', '2027-06-24', '2027-08-30')])
const de = (f, x) => D.gardeAvec(C.avecEcole(RY(x), f, AUJ), [])

test('chaque enfant suit son école : la fête nationale française ne ferme pas une école de Montréal', () => {
  const paris = de(fiche('FR', 'C', [P('Hiver', '2027-02-06', '2027-02-22')])), mtl = de(QUEBEC), jours = ['2027-05-06', '2027-05-17']  // l'Ascension, le lundi de Pentecôte
  assert.deepEqual(jours.map((j) => G.classe(paris, j)), [false, false])
  assert.deepEqual(jours.map((j) => G.classe(mtl, j)), [true, true])
  assert.equal(G.classe(mtl, '2027-03-02'), false, 'mais la relâche, oui')
  // le relais « à l'école » d'un vendredi : à l'école ce jour-là si elle est ouverte, à la maison sinon
  assert.equal(G.passages(de(QUEBEC, { vacances: 'rythme' }), '2027-03-05', '2027-03-05').every((p) => p.lieu === 'maison'), true)
  // une école du dimanche au jeudi : pas de classe le vendredi, et la veille de la reprise est un samedi
  const caire = de(fiche('EG', null, [P('Mid-year', '2027-01-24', '2027-02-05')]))
  assert.deepEqual(['2027-03-05', '2027-03-06', '2027-03-07'].map((j) => G.classe(caire, j)), [false, false, true])
})

test('l’année scolaire du Japon change de moitié en avril, celle d’Australie en janvier, celle de la France en septembre', () => {
  const moitie = (f, an) => { const g = de(f), v = g.vacances.find((x) => x.debut.startsWith(an)); return G.moities(g, v).qui ?? G.nuit(g, G.moities(g, v).du) }
  const JP = fiche('JP', null, [P('冬休み', '2026-12-25', '2027-01-08'), P('春休み', '2027-03-26', '2027-04-07'), P('夏休み', '2027-07-21', '2027-09-01')])
  assert.equal(G.anneeScolaire('2027-03-26', '04-01'), 2026); assert.equal(G.anneeScolaire('2027-04-01', '04-01'), 2027); assert.equal(G.anneeScolaire('2027-01-15', '01-01'), 2027); assert.equal(G.anneeScolaire('2027-08-31', '09-01'), 2026)
  const g = de(JP); assert.equal(g.rythme.ecole.debut, '04-01')
  const qui = (j) => G.vacancesDuJour(g, j).moitie
  assert.notEqual(qui('2027-03-28'), qui('2027-07-25'), 'le printemps est dans l’année d’avant, l’été dans la suivante : l’autre commence')
  const fr = de(FRANCE); assert.equal(G.vacancesDuJour(fr, '2027-04-05').moitie, G.vacancesDuJour(fr, '2027-07-05').moitie, 'en France, la même année')
  assert.ok(moitie)
})

test('un frère en France, une sœur en Belgique : on voit quand ils ne sont pas ensemble, et rien quand leurs vacances sont les mêmes', () => {
  const un = (id, nom, g) => ({ id, nom, lien: 'l1', cote: 'a', g })
  const s = C.separations([un('1', 'Noé', de(FRANCE)), un('2', 'Léa', de(WALLONIE))], AUJ)
  assert.ok(s.length > 0 && s.every((x) => x.ici.length === 1 && x.la.length === 1 && x.du < x.au && x.du >= AUJ))
  for (const x of s.slice(0, 5)) assert.notEqual(G.nuit(de(FRANCE), x.du), G.nuit(de(WALLONIE), x.du))
  assert.deepEqual(C.separations([un('1', 'Noé', de(FRANCE)), un('2', 'Léa', de(FRANCE))], AUJ), [])
  // une famille recomposée : l'enfant d'une autre histoire a son propre planning, ce n'est pas une fratrie séparée…
  const recompose = [un('1', 'Noé', de(FRANCE)), { id: '3', nom: 'Zoé', lien: 'l2', cote: 'b', g: de(WALLONIE, { cycle: G.cycleDe('semaine', { principal: 'b' }), lieu: 'maison', ou: 'b', heure: '17:00' }) }]
  assert.deepEqual(C.separations(recompose, AUJ), [])
  // …mais deux relais à la même heure, à deux endroits, se disent
  const c = C.croisements([un('1', 'Noé', de(FRANCE)), { id: '3', nom: 'Zoé', lien: 'l2', cote: 'a', g: de(FRANCE, { lieu: 'maison', ou: 'b', heure: '17:00' }) }], AUJ)
  assert.ok(c.length > 0 && c.every((x) => Math.abs(+x.un.heure.slice(0, 2) * 60 + +x.un.heure.slice(3) - (+x.deux.heure.slice(0, 2) * 60 + +x.deux.heure.slice(3))) < 60))
  assert.deepEqual(C.croisements([un('1', 'Noé', de(FRANCE)), un('2', 'Léa', de(FRANCE))], AUJ), [], 'deux enfants au même relais, ce n’est pas un conflit')
})

test('un planning remplacé garde ses nuits passées : rien n’est réécrit', () => {
  const vieux = RY({ ref: '2026-08-31', ecole: C.ecolePour(FRANCE, AUJ) }), neuf = C.avecEcole(RY({ cycle: G.cycleDe('223'), modele: '223' }), WALLONIE, AUJ)
  const avant = D.gardeAvec(vieux, []), apres = D.gardeAvec(neuf, [], [], [{ au: '2027-02-10', rythme: vieux, vacances: [] }])
  for (let j = '2026-10-01'; j < '2027-02-10'; j = G.plus(j, 1)) assert.equal(G.nuit(apres, j), G.nuit(avant, j), j)
  const seul = D.gardeAvec(neuf, [])
  for (let j = '2027-02-10'; j < '2027-09-01'; j = G.plus(j, 1)) assert.equal(G.nuit(apres, j), G.nuit(seul, j), j)
  assert.ok(Array.from({ length: 100 }, (_, i) => G.plus('2026-10-20', i)).some((j) => G.nuit(seul, j) !== G.nuit(avant, j)), 'sans son passé, il aurait changé')
  // les relais d'avant gardent leur heure et leur lieu
  assert.deepEqual(G.passages(apres, '2026-11-01', '2027-02-08'), G.passages(avant, '2026-11-01', '2027-02-08'))
  // trois plannings à la suite
  const trois = D.gardeAvec(neuf, [], [], [{ au: '2027-02-10', rythme: neuf, vacances: [] }, { au: '2026-12-01', rythme: vieux, vacances: [] }])
  assert.equal(G.nuit(trois, '2026-11-15'), G.nuit(avant, '2026-11-15')); assert.equal(G.nuit(trois, '2027-01-15'), G.nuit(seul, '2027-01-15'))
})

test('une école dont l’année d’après paraît : les nuits déjà validées restent, seules les nouvelles se proposent', () => {
  const r = C.avecEcole(RY(), FRANCE, AUJ), x = { rythme: r, vacances: r.ecole.periodes, echanges: [] }
  const suite = { ...FRANCE, periodes: [...FRANCE.periodes, P('Vacances de la Toussaint', '2027-10-23', '2027-11-08')] }
  const e = C.changeLaGarde(x, suite, AUJ)
  assert.deepEqual(e.noms, ['Vacances de la Toussaint']); assert.ok(e.nuits.every((j) => j >= '2027-10-20'))
  // un enfant qui part à l'école en Belgique : tout ce qui changerait est dit, rien n'est fait
  const b = C.changeLaGarde(x, WALLONIE, AUJ); assert.ok(b.nuits.length > 5); assert.equal(b.contenu.ecole.pays, 'BE'); assert.equal(x.rythme.ecole.pays, 'FR')
  const l = M.differences(r, b.contenu, { moi: 'a', autre: 'Papa' }, AUJ).map((y) => `${y.quoi} ${net(y.t)} : ${net(y.avant)} → ${net(y.apres)}`)
  assert.equal(l[0], 'zone Le calendrier scolaire : France, zone C → Belgique, Fédération Wallonie-Bruxelles')
  assert.ok(l.includes('conges Vacances d’hiver : Du 6 février au 21 février → Aucune') || l.some((y) => y.startsWith('conges ')), l.join('\n'))
})

// ───── Deux fuseaux ─────
test('l’heure du relais est celle du pays du planning ; l’autre parent lit aussi la sienne', () => {
  assert.deepEqual(H.iciPour('2027-02-05', '18:00', 'America/Toronto', 'Europe/Paris'), { jour: '2027-02-06', heure: '00:00' })
  assert.deepEqual(H.iciPour('2027-03-19', '18:00', 'America/Toronto', 'Europe/Paris'), { jour: '2027-03-19', heure: '23:00' }, 'l’Amérique passe à l’heure d’été deux semaines avant')
  assert.deepEqual(H.iciPour('2027-02-05', '08:20', 'Asia/Tokyo', 'America/Los_Angeles'), { jour: '2027-02-04', heure: '15:20' })
  const soit = (h, la, ici) => { const x = M.soitIci({ jour: '2027-02-05', heure: h }, la, ici); return x && net(x) }
  assert.equal(soit('18:00', 'America/Toronto', 'Europe/Paris'), 'heure d’ici : 0 h le lendemain')
  assert.equal(soit('08:20', 'Asia/Tokyo', 'America/Los_Angeles'), 'heure d’ici : 15 h 20 la veille')
  assert.equal(soit('18:00', 'Europe/Brussels', 'Europe/Paris'), null, 'la même heure : rien à dire'); assert.equal(soit('18:00', null, 'Europe/Paris'), null)
  assert.equal(H.heuresDifferentes('Europe/Paris', 'Europe/Brussels'), false); assert.equal(H.heuresDifferentes('Europe/Paris', 'Africa/Lagos'), true, 'l’été seulement, mais oui'); assert.equal(H.heuresDifferentes('Europe/Paris', null), false)
  assert.equal(H.utcDe('Asia/Kolkata', new Date('2027-02-05T12:00Z')), 'UTC+5:30'); assert.equal(H.utcDe('America/Toronto', new Date('2027-07-05T12:00Z')), 'UTC−4'); assert.equal(H.utcDe('UTC', new Date()), 'UTC')
  // « ce soir » est celui de l'enfant : à Montréal, il est encore hier
  const x = { rythme: { fuseau: 'America/Toronto' }, fuseau: null }
  assert.equal(G.jourDe(X.heureDeux(x, new Date('2027-02-06T02:00:00Z'))), '2027-02-05'); assert.equal(X.fuseauDeux({ rythme: {}, fuseau: 'Asia/Tokyo' }), 'Asia/Tokyo'); assert.equal(X.fuseauDeux({ rythme: { fuseau: 'Asia/Tokyo' }, fuseau: 'Europe/Paris' }), 'Asia/Tokyo', 'celui du planning validé d’abord')
})
test('la veille d’un relais fait à Tokyo : le rappel sonne le bon soir, ici', () => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import { loadTs } from './tests/loadTs.mjs'
const R = await loadTs('src/lib/rappelsMaisonsRegles.ts'), G = await loadTs('src/lib/garde.ts')
const x = (fuseau) => ({ id: '1', enfant: 'e', decide: true, cote: 'a', autre: 'Papa', fiche: { prenom: 'Noé' }, echanges: [], vacances: [], rythme: { modele: 'semaine', cycle: G.cycleDe('semaine'), ref: '2027-01-11', heure: '08:20', lieu: 'maison', ou: 'b', vacances: 'rythme', premiere: 'a', annee: 2026, ...(fuseau ? { fuseau } : {}) } })
const l = (z) => { const p = R.rappelsDesMaisons([x(z)], new Date('2027-01-20T12:00:00Z'))[0]; return [p.at.toISOString(), p.texte.replace(/[\\u00a0\\u202f]/g, ' ')] }
console.log(JSON.stringify([l('Asia/Tokyo'), l('America/Los_Angeles'), l(null)]))`], { env: { ...process.env, TZ: 'America/Los_Angeles' }, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  const [tokyo, la, sans] = JSON.parse(r.stdout.trim().split('\n').pop())
  assert.equal(la[0], sans[0]); assert.equal(la[1], sans[1]); assert.ok(!/heure d’ici/.test(la[1]))
  assert.equal(Date.parse(la[0]) - Date.parse(tokyo[0]), 86400000, 'à Los Angeles, le vendredi matin de Tokyo est un jeudi après-midi : on prévient le mercredi soir')
  assert.match(tokyo[1], /^Rendez-vous à 8 h 20\. Heure d’ici : 15 h 20 la veille\./)
})

// ───── Le document ─────
const demande = (n, x) => ({ id: `d${n}`, par: 'a', genre: 'rythme', etat: 'oui', created_at: '2027-02-05T23:04:09.123Z', vu_at: '2027-02-05T23:30:00Z', repondu_at: '2027-02-06T01:10:30Z', motif: null, motif_reponse: null, ...x })
test('le document : l’heure du pays du planning, son fuseau, et l’instant exact en UTC à part', () => {
  const r = C.avecEcole(RY({ heure: '18:00', fuseau: 'America/Toronto' }), QUEBEC, AUJ), x = { cote: 'a', moi: 'Julie', autre: 'Karim', cree: '2027-02-05T22:00:00Z', rythme: r, fiche: { prenom: 'Noé' }, fuseau: null }
  const p = T.pieceDe(x, { demandes: [demande(1, { contenu: r })], acces: [] })
  assert.equal(p.fuseau, 'America/Toronto'); assert.equal(T.fuseauDuDocument(p), 'America/Toronto')
  const noms = { a: 'Julie Martin', b: 'Karim Benali' }, d = T.detailPlanning(r, noms, 'Noé').map((y) => `${y.t} : ${net(y.v)}`)
  assert.match(d.find((y) => y.startsWith('Passage')), /^Passage de relais : Le vendredi à 18 h, à l’école\. Heure de Toronto \(UTC−5 ou UTC−4 selon la saison\)\.$/)
  assert.match(d.find((y) => y.startsWith('Vacances')), /La moitié chacun \(Canada, Québec\), en commençant chez Julie Martin pour l’année 2026-2027/)
  assert.equal(net(T.dateEntiere('2027-02-06T01:10:30Z', 'America/Toronto')), '5 février 2027 à 20 h 10'); assert.equal(net(T.dateEntiere('2027-02-06T01:10:30Z', 'Asia/Tokyo')), '6 février 2027 à 10 h 10')
  assert.match(net(T.lignesHistorique(p, noms, 'Noé')[0].vue), /le 5 février 2027 à 18 h 30\.$/)
  assert.equal(T.horodatage('2027-02-05T23:04:09.123Z'), '2027-02-05 23:04:09 UTC'); assert.equal(T.jourDu('2027-02-06T01:10:30Z', 'America/Toronto'), '2027-02-05')
  assert.equal(net(T.direFuseau('America/Toronto', '2027-07-06T01:00Z')), 'Toronto (UTC−4)'); assert.equal(net(T.direFuseauEntier('Asia/Tokyo', 2027)), 'Tokyo (UTC+9)')
})
test('un document d’avant, sans fuseau, se relit à l’heure de Paris, comme il a été écrit', () => {
  const x = { cote: 'a', moi: 'Julie', autre: 'Karim', cree: '2027-02-05T22:00:00Z', rythme: RY({ zone: 'C' }), fiche: { prenom: 'Noé' } }
  const p = T.pieceDe(x, { demandes: [demande(1, { contenu: RY({ zone: 'C' }) })], acces: [] })
  assert.ok(!('fuseau' in p)); assert.equal(T.fuseauDuDocument(p), 'Europe/Paris'); assert.equal(T.fuseauDuDocument({ fuseau: 'Mars/Base' }), 'Europe/Paris')
  assert.match(net(T.lignesHistorique(p, { a: 'Julie', b: 'Karim' }, 'Noé')[0].vue), /le 6 février 2027 à 0 h 30\.$/)
  assert.ok(!T.detailPlanning(RY({ zone: 'C' }), { a: 'J', b: 'K' }, 'Noé').some((y) => /Heure de/.test(y.v)))
})
test('l’historique du document dit quelles vacances ont changé, d’un accord à l’autre', () => {
  const a = C.avecEcole(RY(), FRANCE, AUJ).ecole.periodes, b = a.map((p) => (p.nom === 'Vacances de printemps' ? { ...p, debut: '2027-04-10', fin: '2027-04-26' } : p)).concat({ nom: 'Pont', debut: '2027-05-07', fin: '2027-05-08' })
  assert.deepEqual(M.congesChanges(a, b, AUJ).map((c) => [c.nom, c.avant.debut, c.apres.debut]), [['Vacances de printemps', '2027-04-03', '2027-04-10']])
  assert.deepEqual(M.congesChanges(a, a.map((p) => ({ ...p, nom: `${p.nom} 2027` })), AUJ), [], 'un nom qui change, seul, ne compte pas')
  assert.deepEqual(M.congesChanges(a, a.slice(1), '2027-03-01'), [], 'des vacances passées ne reviennent pas')
})
