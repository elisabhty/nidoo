// La garde alternée, dite dans chaque langue (Elisa, 27 déc. : les guides refilmés ont montré « Il rejoint Papa… » au milieu de
// l'anglais) : ses phrases se composent (qui, chez qui, quand), alors on les fabrique toutes ici, et aucune ne reste en français.
import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { parole } from './langueNode.mjs'

const M = await import('../src/lib/deuxMots.ts'), G = await import('../src/lib/garde.ts'), T = await import('../src/lib/deuxTrace.ts')
await import('../src/langues/nomsDeux.ts')
after(() => parole.changerLangue('fr'))
parole.garderLesNoms(['Noé', 'Lou', 'Léa', 'Julie Martin', 'Karim Benali', 'devant la gare'])

/** Toutes les phrases que les deux parents peuvent lire, sur neuf rythmes, des deux côtés. */
function phrases() {
  const S = new Map(), dire = (t, d) => { if (t && !S.has(t)) S.set(t, d) }
  const RY = (x = {}) => ({ modele: 'semaine', cycle: G.cycleDe('semaine'), ref: '2027-02-01', heure: '18:00', lieu: 'ecole', ou: 'b', vacances: 'moitie', premiere: 'a', annee: 2026, zone: 'C', ...x })
  const RS = [RY(), RY({ cycle: G.cycleDe('semaine', { jour: 6 }), heure: '18:30' }), RY({ modele: 'weekend', cycle: G.cycleDe('weekend'), lieu: 'maison' }), RY({ modele: 'weekend', cycle: G.cycleDe('weekend', { mardi: true }) }), RY({ modele: 'weekend', cycle: G.cycleDe('weekend', { nuit: 2, chaque: true }), ou: 'a' }), RY({ modele: '223', cycle: G.cycleDe('223') }), RY({ modele: '2255', cycle: G.cycleDe('2255'), lieu: 'maison', ou: 'autre', adresse: 'devant la gare' }), RY({ modele: 'perso', cycle: 'aabbaabbaabbab', vacances: 'rythme', zone: undefined }), RY({ premiere: 'b', heure: '08:15', zone: 'A' }), RY({ zone: undefined, annee: 2026, ecole: { pays: 'CA', region: 'CA-QC', debut: '09-01', jours: '12345', periodes: [{ nom: 'Relâche', debut: '2027-02-27', fin: '2027-03-08' }, { nom: 'Vacances d’été', debut: '2027-06-24', fin: '2027-08-30' }] }, fuseau: 'America/Toronto' }), RY({ zone: undefined, premiere: 'b', lieu: 'maison', ecole: { pays: 'JP', debut: '04-01', jours: '12345', periodes: [{ nom: 'Relâche', debut: '2027-03-06', fin: '2027-03-15' }, { nom: 'Vacances de printemps', debut: '2027-03-26', fin: '2027-04-07' }] }, fuseau: 'Asia/Tokyo' })]
  const VAC = [{ nom: 'Vacances d’hiver', debut: '2027-02-06', fin: '2027-02-22' }, { nom: 'Vacances de printemps', debut: '2027-04-03', fin: '2027-04-19' }]
  const f = { prenom: 'Noé', avatar: 'perso:f1.l0.a2.v0.k62', color: 'soleil' }, lou = { prenom: 'Lou', avatar: 'panda', color: 'rose' }, lea = { prenom: 'Léa', avatar: 'perso:f1.l0.a1.v0.k50', color: 'rose' }
  const E = [{ pour: 'b', prend: '2027-02-12', rend: '2027-02-17' }, { pour: 'a', prend: '2027-02-28', rend: null }, { pour: 'b', prend: '2027-02-09', rend: '2027-03-02' }]
  for (const moi of ['a', 'b']) { const v = { moi, autre: moi === 'a' ? 'Papa' : 'Maman' }, a = v.autre
    for (const r of RS) { const g = { rythme: r, vacances: r.vacances === 'moitie' ? VAC : [], echanges: [E[0]] }
      dire(M.direHabitude(r, v), 'habitude'); dire(M.direPlanning(r), 'planning'); dire(M.expliquer(r, v, 'Noé'), 'expliquer'); dire(G.direRythme(r), 'rythme')
      for (let i = 0; i < 40; i++) { const c = M.direCeJour(g, G.plus('2027-02-01', i), v, f); dire(c.quand, 'jour quand'); dire(c.quoi, 'jour quoi') }
      for (const p of G.passages(g, '2027-02-03', '2027-04-20')) { dire(M.ouQuand(p, r, v), 'ou quand'); const q = M.direQuand(p, '2027-02-03'); for (const [z, s] of [['Il', ''], ['Elle', ''], ['Lou', ''], ['Ils', 'nt'], ['Elles', 'nt']]) dire(p.vers === moi ? `${z} ${s ? 'reviennent' : 'revient'} chez toi ${q}.` : `${z} ${s ? 'rejoignent' : 'rejoint'} ${a} ${q}.`, 'suite')
        dire(`À ${M.ouQuand(p, r, v)}`, 'aujourd’hui') }
      for (const w of g.vacances) for (const s of G.sejoursDesVacances(g, w)) { const t = M.direSejour(s, g, v, f); dire(t.titre, 'sejour titre'); dire(t.nuits, 'sejour nuits'); dire(t.fin, 'sejour fin') }
      for (const r2 of RS) { const l = M.differences(r, r2, v, '2027-02-03'); if (l.length) dire(M.direEcarts(l, a), 'ecarts'); for (const x of l) { dire(x.t, 'ecart t'); dire(x.avant, 'ecart'); dire(x.apres, 'ecart') } }
    }
    for (const [n, plur] of [['Noé', 0], ['Noé et Lou', 1], ['Noé, Lou et Léa', 1]]) { for (const ou of ['chez toi', `chez ${a}`]) { dire(`${n} ${plur ? 'dorment' : 'dort'} ${ou} ce soir`, 'ce soir'); dire(`Ce soir, ${n} ${plur ? 'dorment' : 'dort'} ${ou}`, 'ce soir') }
      dire(`${n} ${plur ? 'arrivent' : 'arrive'} chez toi aujourd’hui`, 'auj'); dire(`${n} ${plur ? 'rejoignent' : 'rejoint'} ${a} aujourd’hui`, 'auj'); dire(`Une proposition pour ${n}`, 'x') }
    for (const e of E) { dire(M.direChangement(e, v), 'changement')
      for (const [n, d] of [['Noé', 'dormirait'], ['Noé et Lou', 'dormiraient']]) { const c = (x) => (x === moi ? 'chez toi' : `chez ${a}`), [un, deux] = M.nuitsDe(e); dire(deux ? `${n} ${d} ${c(un.c)} le ${G.direDate(un.j)} et ${c(deux.c)} le ${M.jourCourt(deux.j, un.j)}.` : `${n} ${d} ${c(e.pour)} cette nuit-là. Aucune autre nuit ne change.`, 'effet') } }
    const pl = RS.map(M.direPlanning), ch = E.map((e) => M.direChangement(e, v))
    for (const qui of ['Tu as', `${a} a`]) { for (const x of ['proposé ce planning.', 'proposé ces deux changements.', 'proposé ce changement.']) dire(`${qui} ${x}`, 'trace')
      const ma = qui === 'Tu as' ? 'ta' : 'sa'
      for (const x of pl) { dire(`${qui} proposé ${x}.`, 'trace'); dire(`${qui} proposé un autre planning : ${x}.`, 'trace'); dire(`${qui} modifié ${ma} proposition : ${x}.`, 'trace') }
      ch.forEach((x, i) => { dire(`${qui} proposé ${x}.`, 'trace'); dire(`${qui} proposé ${E[i].rend ? 'd’autres dates' : 'une autre date'} : ${x}.`, 'trace'); dire(`${qui} modifié ${ma} demande : ${x}.`, 'trace') })
      for (const x of ['proposition', 'demande']) dire(`${qui} retiré ${ma} ${x}.`, 'trace')
      dire(`${qui} accepté.`, 'trace'); dire(`${qui} décliné.`, 'trace') }
    for (const n of [1, 2, 3, 9]) for (const i of [true, false]) { dire(M.direNuits(n, i), 'nuits'); dire(M.direNuits(n, i, true), 'nuits') }
    for (const n of [-2, 0, 1, 2]) dire(M.direChangements(n), 'relais')
    for (const z of ['America/Toronto', 'Asia/Tokyo', 'Europe/London']) for (const heure of ['08:20', '18:00']) { const h = M.soitIci({ jour: '2027-02-05', heure }, z, 'Europe/Paris'); dire(h, 'ailleurs'); dire(`${h[0].toUpperCase()}${h.slice(1)}`, 'ailleurs'); for (const lieu of ['ecole', 'maison']) dire(`À ${M.ouQuand({ jour: '2027-02-05', heure, lieu, vers: moi }, RS[0], v)} · ${h}`, 'ailleurs') }
    for (const m of [1, 20, 130]) for (const x of [true, false]) dire(M.direAttente(m, x), 'attente')
  }
  const noms = { a: 'Julie Martin', b: 'Karim Benali' }
  for (const r of RS) { for (const x of T.detailPlanning(r, noms, 'Noé')) { dire(x.t, 'pdf'); dire(x.v, 'pdf') } dire(T.direPlanningEntier(r, noms, 'Noé'), 'pdf entier') }
  const de = (i, par, etat, quand, rep, contenu, genre = 'echange', plus = {}) => ({ id: `d${i}`, par, genre, contenu, etat, created_at: quand, repondu_at: rep, vu_at: rep ?? quand, motif: null, motif_reponse: null, ...plus })
  const H = { demandes: [de(1, 'a', 'non', '2027-02-02T15:40:00Z', '2027-02-02T15:41:00Z', RS[0], 'rythme'), de(2, 'b', 'non', '2027-02-02T15:41:00Z', '2027-02-02T15:42:00Z', RS[1], 'rythme'), de(3, 'a', 'oui', '2027-02-02T15:42:00Z', '2027-02-02T15:43:00Z', RS[0], 'rythme'), de(4, 'b', 'oui', '2027-02-03T17:30:00Z', '2027-02-03T17:31:00Z', E[0]), de(5, 'a', 'non', '2027-02-03T17:33:00Z', '2027-02-03T17:35:00Z', E[1]), de(6, 'b', 'annule', '2027-02-04T17:33:00Z', '2027-02-04T17:35:00Z', E[1]), de(7, 'b', 'annule', '2027-02-05T17:33:00Z', '2027-02-05T17:35:00Z', E[2]), de(8, 'b', 'attend', '2027-02-05T17:35:00Z', null, E[0], 'echange', { vu_at: null }), de(9, 'a', 'oui', '2027-02-06T17:35:00Z', '2027-02-06T18:35:00Z', RS[3], 'rythme')], acces: [{ quoi: 'autorise', quand: '2027-02-02T15:32:00Z' }, { quoi: 'retire', quand: '2027-02-07T15:32:00Z' }, { quoi: 'lien', quand: '2027-02-08T15:32:00Z' }] }
  const P = T.pieceDe({ cote: 'a', moi: 'Maman', autre: 'Papa', cree: '2027-02-02T15:20:00Z', rythme: RS[0], fiche: { prenom: 'Noé' } }, H)
  for (const x of T.lignesHistorique(P, noms, 'Noé')) for (const k of ['titre', 'quoi', 'vue', 'effet', 'phrase']) dire(x[k], 'pdf ' + k)
  dire(T.bilan(P), 'pdf bilan'); for (const n of T.nuitsAcceptees(P, noms)) dire(n.nuit, 'pdf nuit')
  for (const d of T.dossiers(P, noms, 'Noé')) { let av; for (const e of d.lignes) { const c = T.ceQuiChange(av, e, noms); dire(c?.dit, 'pdf change'); if (e.rythme) av = e } }
  return S
}
const FR = /^(?:le|la|les|du|des|chez|et|puis|dort|dorment|dormirait|dormiraient|rejoint|rejoignent|arrive|arrivent|revient|reviennent|proposé|modifié|retiré|accepté|décliné|as|sa|ta|ce|cette|soir|nuits?|semaine|planning|relais|vacances|jour|heure|lieu|deux|autre|février|mars|avril|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|école|toi|lui|elle|une|un|sur|après|avant|Maman|Retour|Propose|Accepte|Décline|Retire|demande)$/iu
// (ces mots-là existent aussi dans la langue)
const AUSSI = { en: /^$/, es: /^(?:la|le|un|as|sa)$/i, pt: /^(?:la|sa|as|un)$/i, it: /^(?:la|le|un|sa|sur|una|lui|autre)$/i, de: /^(?:des|la)$/i }
test('aucune phrase de la garde ne reste en français, même à moitié', async () => {
  for (const l of Object.keys(AUSSI)) {
    await parole.changerLangue(l)
    const S = phrases()
    assert.ok(S.size > 1300)
    const restes = []
    for (const [t, d] of S) {
      if (/^(?:Zone [ABC]|Devant la gare)$/.test(t)) continue
      const x = parole.tr(t), sans = x.replace(/devant la gare/g, '')
      const reste = sans.split(/[^\p{L}]+/u).filter((m) => FR.test(m) && !AUSSI[l].test(m) && t.toLowerCase().includes(m.toLowerCase()))
      if (reste.length || /[.!?]’s/.test(sans) || (d !== 'attente' && /\d\s?h\b/.test(sans))) restes.push(`${l}, ${d} : ${t} → ${x}`)
    }
    assert.deepEqual(restes, [])
  }
})
test('quelques phrases de la garde, mot pour mot', async () => {
  const dit = async (l, t) => { await parole.changerLangue(l); return parole.tr(t).replace(/\u00a0/g, ' ') }
  assert.equal(await dit('en', 'Quelle nuit souhaites-tu demander ?'), 'Which night would you like to ask for?')
  assert.equal(await dit('de', 'Noé dort chez Maman ce soir'), 'Noé schläft heute bei Mama')
  assert.equal(await dit('es', 'Tu as proposé ce changement.'), 'Propusiste este cambio.')
  assert.equal(await dit('en', 'Noé dort chez Papa.'), 'Noé is sleeping at Dad’s.')
  assert.equal(await dit('it', 'Quelle nuit Noé pourrait-il passer chez Papa ?'), 'Quale notte potrebbe passare Noé da Papà?')
})
