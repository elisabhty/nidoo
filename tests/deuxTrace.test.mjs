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
test('l’historique à télécharger : tout, dans l’ordre, chacun nommé', () => {
  const l = T.lignesHistorique(h, noms, 'Noé').map((x) => net(`${x.qui} ${x.quoi}`))
  assert.equal(l.length, 9)
  assert.equal(l[0], 'Maman valide l’accès de Papa au planning.')
  assert.match(l[1], /^Maman propose un planning de garde : Noé passe une semaine chez Maman, puis une semaine chez Papa\. Relais : le vendredi à 18 h, à l’école\. Vacances scolaires \(zone C\) : la moitié chacun, en commençant chez Maman pour l’année 2026-2027, puis en alternance\.$/)
  assert.equal(l[2], 'Papa accepte la demande n° 1. Le planning est modifié.')
  assert.equal(l[3], 'Maman propose deux changements : nuit du 17 au 18 février 2027 chez Maman ; nuit du 26 au 27 février 2027 chez Papa.')
  assert.equal(l[4], 'Papa répond à la demande n° 2 et propose d’autres dates : nuit du 11 au 12 février 2027 chez Papa ; nuit du 14 au 15 février 2027 chez Maman.')
  assert.equal(l[5], 'Maman accepte la demande n° 3. Le planning est modifié.')
  assert.equal(l[6], 'Maman propose un changement : nuit du 22 au 23 février 2027 chez Maman.')
  assert.equal(l[7], 'Maman retire sa demande n° 4. Le planning ne change pas.')
  assert.equal(l[8], 'Papa propose un changement : nuit du 9 au 10 mars 2027 chez Papa.')
  assert.ok(!/\b(tu|toi|ton)\b|échang|contre /i.test(l.join(' ')), 'personne n’est tutoyé, et rien de transactionnel')
  assert.deepEqual(T.sansReponse(h), [5]); assert.equal(net(T.dateEntiere(t(5))), '3 février 2027 à 18 h 05')
})
test('la même référence chez les deux parents, tant que rien ne change', async () => {
  const r = await T.referenceHistorique(h); assert.match(r, /^([0-9A-F]{4}-){3}[0-9A-F]{4}$/)
  // la base range les clés autrement, et l'heure peut s'écrire d'une autre façon
  const autre = { ...h, demandes: [...demandes].reverse().map((d) => ({ ...d, contenu: Object.fromEntries(Object.entries(d.contenu).reverse()), created_at: d.created_at.replace('Z', '+00:00') })) }
  assert.equal(await T.referenceHistorique(autre), r)
  assert.notEqual(await T.referenceHistorique({ ...h, demandes: demandes.map((d) => (d.id === '6' ? { ...d, etat: 'non', repondu_at: t(55) } : d)) }), r)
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
  for (const f of ['src/components/deuxMaisons.tsx', 'src/components/deuxEcrans.tsx', 'src/components/deuxHistoire.tsx', 'src/components/deuxBase.tsx', 'src/enfant/main.tsx', 'src/lib/deuxMots.ts', 'src/lib/deuxTrace.ts', 'src/lib/deuxPdf.ts']) {
    const texte = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')
    assert.ok(!/échang|contre (la )?nuit|contre le|à lui donner|en retour/i.test(texte), `${f} : ${/.{40}(échang|contre (la )?nuit|contre le|à lui donner|en retour).{30}/i.exec(texte)?.[0]}`)
  }
})
