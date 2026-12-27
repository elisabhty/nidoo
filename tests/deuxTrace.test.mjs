// L'historique du planning de garde, et les mots des deux parents (Elisa, 24 déc.)
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { loadTs } from './loadTs.mjs'
const T = await loadTs('src/lib/deuxTrace.ts'), D = await loadTs('src/lib/deuxMaisons.ts'), M = await loadTs('src/lib/deuxMots.ts'), G = await loadTs('src/lib/garde.ts')
const t = (m, s = 0) => new Date(Date.UTC(2027, 1, 3, 17, m, s)).toISOString(), noms = { a: 'Maman', b: 'Papa' }, net = (s) => s.replace(/\u00a0/g, ' ')
const e = (id, par, prend, rend, etat, cree, rep, vu) => ({ id, par, genre: 'echange', contenu: { pour: par, prend, rend }, etat, created_at: cree, repondu_at: rep, vu_at: vu })
const rythme = { ...G.rythmeDeDepart('2027-02-02', { premiere: 'a' }), zone: 'C' }
// la base rend les plus récentes d'abord
const demandes = [
  e('6', 'b', '2027-03-09', null, 'attend', t(50), null, null),
  e('5', 'a', '2027-02-20', '2027-02-26', 'annule', t(40), t(41), null),
  e('4', 'a', '2027-02-22', null, 'annule', t(37), t(39), t(38)),
  e('3', 'b', '2027-02-11', '2027-02-14', 'oui', t(34), t(35), t(34, 30)),
  e('2', 'a', '2027-02-17', '2027-02-26', 'non', t(33), t(34), t(33, 20)),
  { id: '1', par: 'a', genre: 'rythme', contenu: rythme, etat: 'oui', created_at: t(10), repondu_at: t(20), vu_at: t(19) },
]
const h = { demandes, acces: [{ quoi: 'autorise', quand: t(5) }] }

test('une demande retirée avant d’avoir été vue n’est pas dans l’historique ; vue, elle y reste', () => {
  assert.deepEqual(D.aGarder(demandes).map((d) => d.id), ['6', '4', '3', '2', '1'])
  // la base d'avant ne dit pas si elle a été vue : on ne la montre pas non plus
  assert.deepEqual(D.aGarder([{ ...demandes[2], vu_at: undefined }]), [])
})
const X = { cote: 'a', moi: 'Maman', autre: 'Papa', cree: t(0), rythme, fiche: { prenom: 'Noé' } }
test('l’historique à télécharger : tout, dans l’ordre, chacun nommé, avec les mots d’Elisa', () => {
  const p = T.pieceDe(X, h), l = T.lignesHistorique(p, { a: 'Julie Martin', b: 'Karim Benali' }, 'Noé').map((x) => net(`${x.n ?? '-'} ${x.qui} · ${x.titre} · ${x.quoi}`))
  assert.deepEqual(p.demandes.map((d) => [d.n, d.id]), [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '6']]); assert.equal(p.initial.id, '1'); assert.equal(p.actuel.id, '1')
  assert.equal(l.length, 9)
  assert.equal(l[0], '- Julie Martin · Accès validé · Valide l’accès de Karim Benali au planning.')
  assert.match(l[1], /^1 Julie Martin · Proposition initiale · Propose un planning de garde\. Noé passe une semaine chez Julie Martin, puis une semaine chez Karim Benali\. Semaine du 1er février 2027 : nuits du lundi au jeudi chez Julie Martin, du vendredi au dimanche chez Karim Benali\. Relais : le vendredi à 18 h, à l’école\. Vacances scolaires : la moitié chacun \(zone C\), en commençant chez Julie Martin pour l’année 2026-2027, puis en alternance\.$/)
  assert.equal(l[2], '1 Karim Benali · Acceptation · Accepte la demande n° 1. Planning appliqué.')
  assert.match(l[4], /^3 Karim Benali · Réponse à la demande n° 2 · Propose la nuit du 11 au 12 février 2027 chez Karim Benali et celle du 14 au 15 février 2027 chez Julie Martin\.$/)
  assert.equal(l[5], '3 Julie Martin · Acceptation · Accepte la demande n° 3. Modification appliquée.')
  assert.equal(l[7], '4 Julie Martin · Retrait de sa demande · Retire sa demande n° 4. Planning inchangé.')
  assert.equal(l[8], '5 Karim Benali · Proposition · Propose que Noé passe la nuit du 9 au 10 mars 2027 chez Karim Benali.')
  assert.ok(!/ toi|vous |\btu\b/i.test(l.join(' ')))
  assert.deepEqual(T.sansReponse(p), [5]); assert.equal(net(T.bilan(p)), '5 demandes : 2 acceptées, 1 déclinée, 1 retirée, 1 sans réponse.')
  assert.deepEqual(T.nuitsAcceptees(p, noms).map((x) => [x.nuit, x.chez, x.n]), [['Du 11 au 12 février 2027', 'Papa', 3], ['Du 14 au 15 février 2027', 'Maman', 3]])
})
test('rangé par demande : ses réponses, son résultat, ce qui change, et les nuits à dessiner', () => {
  const p = T.pieceDe(X, h), l = T.dossiers(p, noms, 'Noé')
  assert.deepEqual(l.map((d) => [d.genre, d.etat, d.numeros, d.lignes.length]), [['acces', null, [], 1], ['rythme', 'oui', [1], 2], ['echange', 'oui', [2, 3], 3], ['echange', 'annule', [4], 2], ['echange', 'attend', [5], 1]])
  assert.equal(l.reduce((n, d) => n + d.lignes.length, 0), T.lignesHistorique(p, noms, 'Noé').length, 'rien ne se perd')
  assert.deepEqual(l[2].lignes.map((e) => [e.cote, e.effet ?? '']), [['a', ''], ['b', ''], ['a', 'Modification appliquée']]); assert.deepEqual(l[2].lignes[1].nuits, [{ j: '2027-02-11', c: 'b' }, { j: '2027-02-14', c: 'a' }])
  const e1 = l[1].lignes[0], e2 = { ...e1, rythme: { ...rythme, cycle: G.cycleDe('semaine', { jour: 6 }), lieu: 'maison', ou: 'b' } }
  assert.equal(T.ceQuiChange(undefined, e1, noms), null); const c = T.ceQuiChange(e1, e2, noms); assert.equal(c.dit, 'Ce qui change : le jour du relais et le lieu.'); assert.equal(c.vacances, false); assert.equal(c.rythme, false)
  assert.equal(T.ceQuiChange(e1, { ...e1, rythme: { ...rythme, vacances: 'rythme' } }, noms).vacances, true); assert.equal(T.ceQuiChange(e1, { ...e1, rythme: { ...rythme, cycle: G.cycleDe('223'), modele: '223' } }, noms).rythme, true)
  assert.equal(T.deuxSemaines(rythme)[1][0].j, '2027-02-08'); assert.equal(T.deuxSemaines(rythme).flat().map((x) => x.c).join(''), rythme.cycle)
})
test('les initiales des deux parents ne sont jamais les mêmes', () => {
  const i = (a, b) => Object.values(T.initiales({ a, b })).join(' ')
  assert.equal(i('Julie Martin', 'Karim Benali'), 'JM KB'); assert.equal(i('Maman', 'Papa'), 'M P'); assert.equal(i('Julie Martin', 'Jean Martin'), 'Ju Je'); assert.equal(i('Marie-Charlotte de La Tour', 'Élodie'), 'MT É'); assert.equal(i('Alex Roy', 'Alex Roy'), '1 2')
})
test('un refus sans autre proposition, un motif : écrits tels quels', () => {
  const d = [{ ...e('z', 'a', '2027-02-20', null, 'non', t(50), t(55), t(52)), motif: '  Déplacement ; « ok » ?\nMerci 🚆', motif_reponse: 'Non.' }]
  const l = T.lignesHistorique(T.pieceDe(X, { demandes: d, acces: [] }), noms, 'Noé')
  assert.equal(l[0].motif, d[0].motif); assert.equal(l[1].motif, 'Non.'); assert.equal(net(l[1].quoi), 'Décline la demande n° 1. Planning inchangé.'); assert.match(net(l[0].vue), /^Lue par Papa le 3 février 2027 à 18 h 52\.$/)
})
test('une période : ce qui s’y est passé, avec les numéros de tout l’historique', () => {
  const vieux = { ...demandes[5], created_at: '2026-10-31T22:59:00Z', vu_at: null, repondu_at: '2026-10-31T23:30:00Z' }, H = { demandes: [...demandes.slice(0, 5), vieux], acces: h.acces }
  const n = (du, au) => T.pieceDe(X, H, du, au).demandes.map((d) => d.n)
  // 23 h 30 en temps universel, c'est déjà le 1er novembre à Paris
  assert.deepEqual(n('2026-10-01', '2026-10-31'), [1]); assert.deepEqual(n('2026-11-01', '2026-11-01'), [1]); assert.deepEqual(n('2026-11-02', '2026-11-30'), []); assert.deepEqual(n('2027-02-03', null), [2, 3, 4, 5]); assert.deepEqual(n(null, null), [1, 2, 3, 4, 5])
  assert.equal(T.pieceDe(X, H, '2027-02-03', null).avant.n, 1); assert.equal(T.pieceDe(X, H, null, null).avant, null)
  assert.equal(net(T.direPeriode({ du: '2027-02-02', au: '2027-02-28' })), 'Du 2 au 28 février 2027'); assert.equal(net(T.direPeriode({ du: '2026-12-20', au: '2027-01-05' })), 'Du 20 décembre 2026 au 5 janvier 2027'); assert.equal(net(T.direPeriode({ du: '2027-02-03', au: '2027-02-03' })), 'Le 3 février 2027')
  assert.match(net(T.direPeriode(T.pieceDe(X, h))), /^Depuis la création du planning, le 3 février 2027$/)
})
test('un planning personnalisé se lit nuit par nuit', () => {
  const l = T.detailPlanning({ ...rythme, modele: 'perso', cycle: 'aabbaaabbaabbb' }, noms, 'Noé').map((x) => net(x.v))
  assert.equal(l[1], 'Semaine du 1er février 2027 : nuits des lundi et mardi chez Maman, des mercredi et jeudi chez Papa, du vendredi au dimanche chez Maman.')
})
test('la référence : seize caractères, lisible, retrouvée comme on l’écrit', () => {
  assert.equal(T.direReference('954667b43438b251'), '9546-67B4-3438-B251'); assert.equal(T.referenceValable(' 9546-67b4 3438-B251'), true); for (const x of ['', '9546', '9546-67B4-3438-B25', '9546-67B4-3438-B251-0']) assert.equal(T.referenceValable(x), false, x)
})
test('la démo : motif gardé, document avec sa référence, copie de chacun après la suppression', async () => {
  const boite = new Map(); globalThis.localStorage = { getItem: (k) => boite.get(k) ?? null, setItem: (k, v) => void boite.set(k, String(v)), removeItem: (k) => void boite.delete(k) }
  try {
    const S = await loadTs('src/lib/deuxDemo.ts'), f = { prenom: 'Noé', avatar: 'x', color: 'rose' }, id = S.demoRelier('fa', 'noe', f, 'Maman', 'Papa', undefined, () => 'b', 'maman'), vu = () => S.demoListe('fa', () => f, 'maman')[0], j = vu().jeton, cle = 'c'.repeat(43)
    await S.pageDemo(j, cle, 'moi', {}); S.demoAgir(id, 'fa', 'confirmer', { appareil: vu().appareils[0].id, oui: true }, () => 'b'); S.demoAgir(id, 'fa', 'proposer', { genre: 'rythme', contenu: { ...rythme, motif: ' Comme d’habitude. ' } }, () => 'b')
    assert.equal(vu().demandes[0].motif, 'Comme d’habitude.'); assert.equal(vu().demandes[0].contenu.motif, undefined)
    await S.pageDemo(j, cle, 'repondre', { enfant: id, demande: vu().demandes[0].id, oui: true, motif: 'Oui.' }); assert.equal(vu().demandes[0].motif_reponse, 'Oui.')
    const p = S.demoDocument(id, ['fa'], null, null); assert.equal(p.par, 'a'); assert.match(p.ref, /^[0-9A-F]{16}$/); assert.deepEqual(S.demoVerifier(T.direReference(p.ref)), p); assert.equal(S.demoVerifier('0'.repeat(16)), null)
    S.demoAgir(id, 'fa', 'couper', {}, () => 'b'); assert.equal(S.demoCopies(['fa'])[0].piece.demandes.length, 1); assert.deepEqual(S.demoCopies(['fb']), [])
    const v = await S.pageDemo(j, cle, 'document', { enfant: id, du: null, au: null }); assert.equal(v.etat, 'fini'); assert.equal(v.document.par, 'b'); assert.equal((await S.pageDemo(j, 'd'.repeat(43), 'voir', {})).etat, 'ferme')
    S.demoEffacerCopie(id, ['fa']); assert.deepEqual(S.demoCopies(['fa']), []); assert.equal((await S.pageDemo(j, cle, 'voir', {})).etat, 'fini')
  } finally { delete globalThis.localStorage }
})
test('la pastille : une par demande qui m’attend, une seule pour deux frères et sœurs', () => {
  const x = (id, cote, l, appareils) => ({ id, lien: 'L', cote, decide: true, demandes: l, appareils })
  const un = demandes[0], planning = { ...demandes[5], id: '9', par: 'b', etat: 'attend' }
  assert.equal(D.compterDeux([x('n', 'a', demandes)]), 1); assert.equal(D.compterDeux([x('n', 'b', demandes)]), 0)
  assert.equal(D.compterDeux([x('n', 'a', [un, planning])]), 2); assert.equal(D.compterDeux([x('n', 'a', [un]), x('l', 'a', [{ ...un, id: '7' }])]), 1)
  assert.equal(D.compterDeux([x('n', 'a', [], [{ id: 'p', etat: 'attend', cree: t(1) }])]), 1); assert.equal(D.compterDeux([{ ...x('n', 'a', [un]), decide: false }]), 0)
})
test('un changement, dit pareil aux deux parents', () => {
  const deux = { pour: 'b', prend: '2027-02-06', rend: '2027-02-13' }
  assert.equal(M.direChangement(deux, { moi: 'a', autre: 'Papa' }), 'le 6 février chez Papa et le 13 chez toi')
  assert.equal(M.direChangement(deux, { moi: 'b', autre: 'Maman' }), 'le 6 février chez toi et le 13 chez Maman')
  assert.equal(M.direChangement({ pour: 'a', prend: '2027-02-28', rend: '2027-02-27' }, { moi: 'a', autre: 'Papa' }), 'le 27 février chez Papa et le 28 chez toi')
  const d = { genre: 'echange', contenu: deux }, o = { reponse: false, premier: false }
  assert.equal(M.direProposition(d, 'Papa', o), 'Papa propose deux changements'); assert.equal(M.direProposition({ ...d, contenu: { ...deux, rend: null } }, 'Papa', o), 'Papa propose un changement')
  assert.equal(M.direProposition(d, 'Maman', { ...o, reponse: true }), 'Maman propose d’autres dates'); assert.equal(M.direProposition({ genre: 'rythme' }, 'Maman', { ...o, premier: true }), 'Maman te propose un planning de garde')
})
test('ce sont des enfants : ni « échange », ni « contre », ni « à lui donner » dans les deux maisons', () => {
  for (const f of ['src/components/deuxMaisons.tsx', 'src/components/deuxEcrans.tsx', 'src/components/deuxHistoire.tsx', 'src/components/deuxBase.tsx', 'src/enfant/main.tsx', 'src/lib/deuxMots.ts', 'src/lib/deuxTrace.ts', 'src/lib/deuxPdf.ts', 'src/components/deuxDocument.tsx', 'src/verifier/main.tsx']) {
    const texte = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')
      // (« vos échanges » : ce que les deux parents se sont dit, ses mots à elle du 27 déc.)
      .replace(/[Vv]os échanges|Échanges entre/g, '')
    assert.ok(!/échang|contre (la )?nuit|contre le|à lui donner|en retour/i.test(texte), `${f} : ${/.{40}(échang|contre (la )?nuit|contre le|à lui donner|en retour).{30}/i.exec(texte)?.[0]}`)
  }
})
