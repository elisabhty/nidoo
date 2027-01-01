import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
const N = await loadTs('src/lib/nuits.ts')

// Lou, et ses deux parents : Elisa (qui allaite) et Paul
const base = N.reglageDeDepart({ family_id: 'f', bebe_id: 'lou', parents: ['elisa', 'paul'], repas: 'sein', allaite: 'elisa', now: new Date(2026, 11, 9, 15) })
const le = (j, h, m = 0) => new Date(2026, 11, j, h, m)

test('les réglages de départ : 21 h – 7 h, relève à 2 h, 5 h d’affilée chacun', () => {
  assert.equal(base.debut, 21 * 60)
  assert.equal(base.fin, 7 * 60)
  assert.equal(base.releve, 2 * 60)
  assert.deepEqual(N.blocs(base), { premier: 300, second: 300 })
  // au sein : celle qui allaite dort la première, l'autre prend la première garde
  assert.equal(base.premier, 'paul')
  assert.equal(base.ref, '2026-12-09')
  // au biberon : personne n'allaite
  const bib = N.reglageDeDepart({ family_id: 'f', bebe_id: 'lou', parents: ['elisa', 'paul'], repas: 'biberon', allaite: 'elisa', now: le(9, 15) })
  assert.equal(bib.allaite, null)
  assert.equal(bib.premier, 'elisa')
})

test('la nuit dont on parle : celle en cours, sinon celle de ce soir', () => {
  assert.deepEqual(N.nuitConcernee(base, le(9, 15)), { cle: '2026-12-09', enCours: false })
  assert.deepEqual(N.nuitConcernee(base, le(9, 22)), { cle: '2026-12-09', enCours: true })
  // à 3 h du matin, c'est encore la nuit du 9
  assert.deepEqual(N.nuitConcernee(base, le(10, 3)), { cle: '2026-12-09', enCours: true })
  // à 7 h pile, elle est finie : on parle de celle du 10 au soir
  assert.deepEqual(N.nuitConcernee(base, le(10, 7)), { cle: '2026-12-10', enCours: false })
  assert.equal(N.nuitDerniere(base, le(10, 10)), '2026-12-09')
  assert.equal(N.nuitDerniere(base, le(10, 3)), '2026-12-08')
})

test('qui est de garde : on alterne chaque soir', () => {
  assert.equal(N.quiCommence(base, '2026-12-09'), 'paul')
  assert.equal(N.quiCommence(base, '2026-12-10'), 'elisa')
  assert.equal(N.quiCommence(base, '2026-12-11'), 'paul')
  assert.equal(N.quiCommence(base, '2026-12-08'), 'elisa')
  let e = N.etatNuit(base, le(9, 23, 30))
  assert.equal(e.garde, 'paul')
  assert.equal(e.jusqua.getHours(), 2)
  assert.equal(e.jusqua.getDate(), 10)
  e = N.etatNuit(base, le(10, 2, 30))
  assert.equal(e.garde, 'elisa')
  assert.equal(e.jusqua.getHours(), 7)
  e = N.etatNuit(base, le(10, 12))
  assert.equal(e.garde, null)
  assert.equal(e.enCours, false)
  // ce soir (le 10), c'est Elisa qui commence
  assert.equal(e.premier, 'elisa')
})

test('échanger cette nuit : l’autre commence, puis on alterne de nouveau', () => {
  const r = N.echanger(base, '2026-12-10')
  assert.equal(N.quiCommence(r, '2026-12-10'), 'paul')
  assert.equal(N.quiCommence(r, '2026-12-11'), 'elisa')
})

test('la relève : chaque garde dure au moins 3 h', () => {
  const possibles = N.relevesPossibles(base)
  assert.equal(possibles[0], 0) // minuit
  assert.equal(possibles.at(-1), 4 * 60)
  // une nuit plus courte : la relève revient au milieu
  const r = N.ajuster({ ...base, debut: 23 * 60, fin: 6 * 60, releve: 0 })
  assert.equal(r.releve, 2 * 60 + 30)
  assert.ok(N.relevesPossibles(r).includes(r.releve))
  assert.equal(N.ajuster(base), base)
})

test('les réveils : la relève sait où on en est', () => {
  const r = (id, kind, at, cote = null) => ({ id, family_id: 'f', bebe_id: 'lou', member_id: 'paul', kind, cote, at: at.toISOString() })
  const liste = [
    r('a', 'tetee', le(9, 22, 40), 'g'),
    r('b', 'couche', le(9, 22, 50)),
    r('c', 'tetee', le(10, 1, 40), 'd'),
    r('d', 'calin', le(10, 1, 55)),
    { ...r('e', 'tetee', le(10, 1, 0), 'g'), bebe_id: 'autre' },
  ]
  const nuit = N.journalDe(liste, base, '2026-12-09', le(10, 2, 10))
  assert.deepEqual(nuit.map((x) => x.id), ['d', 'c', 'b', 'a'])
  assert.equal(N.compterReveils(nuit), 2)
  const rel = N.pourLaReleve(liste, 'lou', le(10, 2, 10))
  assert.equal(rel.repas.id, 'c')
  assert.equal(rel.coteSuivant, 'g')
  assert.equal(rel.couche.id, 'b')
})

test('les mots : heures et durées', () => {
  assert.equal(N.heure(0), 'minuit')
  assert.equal(N.heure(150), '2 h 30')
  assert.equal(N.heure(21 * 60), '21 h')
  assert.equal(N.duree(270), '4 h 30')
  assert.equal(N.duree(45), '45 min')
  assert.equal(N.ilYA(le(10, 1, 40).toISOString(), le(10, 3)), 'il y a 1 h 20')
  assert.deepEqual(N.genresPour('mixte'), ['tetee', 'biberon', 'couche', 'rendormi'])
})

const reveil = (id, qui, at, kind = 'tetee', cote = 'g') => ({ id, family_id: 'f', bebe_id: 'lou', member_id: qui, kind, cote, at: at.toISOString() })
const net = ({ parents, debut, releve, fin, premier, ref, repas, allaite }) => ({ parents, debut, releve, fin, premier, ref, repas, allaite })
const change = (id, par, at, avant, apres) => ({ id, bebe_id: 'lou', par, at: at.toISOString(), avant: net(avant), apres: net(apres) })

test('les nuits d’un bébé ne sont que pour ses deux parents (24 déc.)', () => {
  const tout = { reglages: [base], reveils: [reveil('a', 'paul', le(9, 23))], changements: [change('c', 'paul', le(9, 20), base, { ...base, releve: 180 })] }
  for (const parent of ['elisa', 'paul']) {
    const n = N.pourMoi(tout, parent)
    assert.deepEqual([n.reglages.length, n.reveils.length, n.changements.length], [1, 1, 1])
  }
  for (const autre of ['tom', 'mamie']) {
    const n = N.pourMoi(tout, autre)
    assert.deepEqual([n.reglages.length, n.reveils.length, n.changements.length], [0, 0, 0])
    assert.deepEqual(n.prises, ['lou'], 'on sait seulement que c’est déjà réglé')
  }
  assert.deepEqual(N.pourMoi({ reglages: [], reveils: [], prises: ['lou'] }, 'tom').prises, ['lou'])
})

test('des heures changées en pleine nuit attendent le lendemain, et la nuit d’avant garde les siennes', () => {
  const apres = { ...base, debut: 20 * 60, releve: 60, fin: 6 * 60 }
  const c = [change('c', 'elisa', le(10, 3), base, apres)]
  // la nuit en cours (commencée à 21 h, changée à 3 h) : elle finit toujours à 7 h
  assert.equal(N.reglageDuMoment(apres, c, le(10, 3, 5)).fin, 7 * 60)
  assert.equal(N.etatNuit(N.reglageDuMoment(apres, c, le(10, 6, 30)), le(10, 6, 30)).enCours, true)
  // le soir suivant : les nouvelles
  assert.equal(N.reglageDuMoment(apres, c, le(10, 20, 30)).debut, 20 * 60)
  assert.equal(N.reglageDeLaNuit(apres, c, '2026-12-09').debut, 21 * 60)
  assert.equal(N.reglageDeLaNuit(apres, c, '2026-12-10').debut, 20 * 60)
  // changées dans la journée : elles valent dès ce soir
  assert.equal(N.reglageDuMoment(apres, [change('c', 'elisa', le(9, 15), base, apres)], le(9, 20, 30)).debut, 20 * 60)
  // deux changements la même nuit : ce sont les heures du début qui comptent
  const encore = { ...apres, fin: 8 * 60 }
  assert.equal(N.reglageDuMoment(encore, [change('d', 'paul', le(10, 4), apres, encore), ...c], le(10, 4, 30)).fin, 7 * 60)
  // sans trace (l'ancienne base) : les réglages tels quels
  assert.equal(N.reglageDuMoment(base, [], le(10, 3)), base)
})

test('une nuit trop courte pour deux gardes de 3 h n’est jamais acceptée', () => {
  assert.equal(N.nuitPossible({ debut: 23 * 60 + 30, fin: 5 * 60 }), false)
  assert.equal(N.nuitPossible({ debut: 23 * 60, fin: 5 * 60 }), true)
  for (const debut of N.DEBUTS) for (const fin of N.FINS) {
    const r = N.ajuster({ ...base, debut, fin })
    const { premier, second } = N.blocs(r)
    assert.ok(Math.min(premier, second) >= N.GARDE_MIN, `${N.heure(debut)} – ${N.heure(fin)}`)
  }
})

test('un parent a quitté la maison : on le voit, et un autre prend sa place partout', () => {
  assert.deepEqual(N.parentsPartis(base, [{ id: 'elisa' }, { id: 'lou' }]), ['paul'])
  assert.deepEqual(N.parentsPartis(base, [{ id: 'elisa' }, { id: 'paul' }]), [])
  const r = N.remplacer(base, 'paul', 'mamie')
  assert.deepEqual([r.parents, r.premier, r.allaite, r.releve], [['elisa', 'mamie'], 'mamie', 'elisa', base.releve])
  // celle qui allaitait est partie : on redemande, on ne devine pas
  assert.equal(N.remplacer(base, 'elisa', 'mamie').allaite, null)
})

test('un réveil noté en retard se recule, jamais dans le futur ni trop loin', () => {
  const now = le(10, 4)
  assert.equal(N.decaler(le(10, 3, 50).toISOString(), -30, now), le(10, 3, 20).toISOString())
  assert.equal(N.decaler(le(10, 3, 58).toISOString(), 5, now), now.toISOString())
  assert.equal(N.decaler(le(9, 17).toISOString(), -120, now), le(9, 16).toISOString())
})

test('un parent en voyage voit les gardes à l’heure de la maison', () => {
  const ici = N.fuseauDici()
  const d = new Date(Date.UTC(2026, 11, 10, 2, 0))
  assert.equal(N.aLHeureDe(d, ici), d)
  assert.equal(N.aLHeureDe(d, null), d)
  const tokyo = N.aLHeureDe(d, ici === 'Asia/Tokyo' ? 'Europe/Paris' : 'Asia/Tokyo')
  assert.equal(tokyo.getHours(), ici === 'Asia/Tokyo' ? 3 : 11)
  assert.equal(N.aLHeureDe(d, 'n’importe quoi'), d)
})

test('ce qui a changé se dit en mots', () => {
  const nom = (id) => ({ elisa: 'toi', paul: 'Paul', mamie: 'Mamie' })[id]
  const dit = (x) => N.direChangement({ avant: net(base), apres: net({ ...base, ...x }) }, nom)
  assert.deepEqual(dit({ releve: 180 }), ['relais à 3 h (avant : 2 h)'])
  assert.deepEqual(dit({ premier: 'elisa' }), ['le tour échangé'])
  assert.deepEqual(dit({ parents: ['elisa', 'mamie'], premier: 'mamie' }), ['Mamie à la place de Paul'])
  assert.deepEqual(dit({ repas: 'biberon', allaite: null }), ['au biberon'])
  assert.deepEqual(dit({}), [])
})

test('un parent seul : on note tout de suite, et l’autre arrive quand il veut (Elisa, 26 déc.)', () => {
  const now = le(10, 3, 10)
  const seule = N.reglageDeDepart({ family_id: 'f', bebe_id: 'lou', parents: ['elisa'], repas: 'sein', allaite: 'elisa', now })
  assert.ok(N.enSolo(seule) && !N.enSolo(base))
  assert.deepEqual([seule.premier, seule.allaite], ['elisa', 'elisa'])
  // chaque soir, c'est elle ; jamais quelqu'un d'autre
  for (const j of [9, 10, 11, 12]) assert.equal(N.etatNuit(seule, le(j, 23)).garde, 'elisa')
  // l'autre arrive : ses heures restent, il veille en premier (au sein, elle dort d'abord)
  const deux = N.partager({ ...seule, debut: 20 * 60 }, 'elisa', 'paul', now)
  assert.deepEqual([deux.parents, deux.premier, deux.allaite, deux.debut, deux.fin], [['elisa', 'paul'], 'paul', 'elisa', 20 * 60, seule.fin])
  assert.ok(N.relevesPossibles(deux).includes(deux.releve))
  // « Juste moi »
  const re = N.veillerSeul(deux, 'elisa')
  assert.deepEqual([re.parents, re.premier, re.allaite, re.debut], [['elisa'], 'elisa', 'elisa', 20 * 60])
  assert.equal(N.veillerSeul({ ...deux, repas: 'biberon', allaite: null }, 'paul').allaite, null)
  const nom = (id) => ({ elisa: 'toi', paul: 'Paul' })[id] ?? 'l’autre'
  const dit = (a, b) => N.direChangement({ avant: net(a), apres: net(b) }, nom)
  assert.deepEqual(dit(seule, { ...seule, parents: ['elisa', 'paul'], premier: 'paul' }), ['avec Paul'])
  assert.deepEqual(dit(base, N.veillerSeul(base, 'elisa')), ['sans Paul'])
  assert.deepEqual(dit({ ...base, parents: ['elisa', 'parti'], premier: 'elisa' }, N.veillerSeul(base, 'elisa')), ['sans l’autre parent'])
})

test('ce qui est noté dans la journée se retrouve, sans se mélanger à la nuit', () => {
  const v = (id, d, kind = 'tetee') => ({ id, family_id: 'f', bebe_id: 'lou', member_id: 'elisa', kind, cote: null, at: d.toISOString() })
  const l = [v('nuit', le(10, 4)), v('matin', le(10, 7, 30)), v('midi', le(10, 12)), v('bib', le(10, 13), 'biberon'), v('couche', le(10, 13, 5), 'couche')]
  const now = le(10, 14)
  const jour = N.journeeDe(l, base, now), nuit = N.journalDe(l, base, N.nuitDerniere(base, now), now)
  assert.deepEqual(jour.map((x) => x.id), ['couche', 'bib', 'midi'])
  assert.deepEqual(nuit.map((x) => x.id), ['matin', 'nuit'])
  assert.equal(N.compterRepas(jour), '2 repas')
  assert.equal(N.compterRepas([v('a', now)]), '1 tétée')
  assert.equal(N.compterRepas([v('a', now, 'biberon'), v('b', now, 'biberon')]), '2 biberons')
  assert.equal(N.compterRepas([v('a', now, 'couche')]), null)
})

test('un parent seul : l’appli, la base et le widget disent la même chose', () => {
  const sql = readFileSync('supabase/migrations/20261226120000_nuits_seul.sql', 'utf8'), page = readFileSync('src/components/nuits.tsx', 'utf8')
  assert.ok(/cardinality\(parents\) between 1 and 2/.test(sql))
  assert.equal(sql.match(/= cardinality\(parents\)/g).length, 2, 'poser et changer')
  assert.ok(/when cardinality\(n\.parents\) = 1 then jsonb_build_array\(jsonb_build_object\([^)]*'la', false/.test(sql), 'une place vide pour les widgets déjà installés')
  assert.ok(/!\$0\.la/.test(readFileSync('ios/App/Partage/NuitsRegles.swift', 'utf8')))
  assert.ok(!page.includes('titre="Il faut être deux"'))
})

test('historique : le 31 au soir et le 1er au matin forment une seule nuit, sans les autres bébés', () => {
  const notes = [[31, 23, 15, 'couche'], [32, 2, 51, 'biberon'], [32, 2, 54, 'calin'], [32, 13, 30, 'tetee'], [32, 22, 0, 'couche']]
    .map(([j, h, m, kind]) => ({ bebe_id: 'lou', at: le(j, h, m).toISOString(), kind }))
  notes.push({ ...notes[1], bebe_id: 'autre' })
  const nuit = N.journalDe(notes, base, '2026-12-31', le(35, 10))
  assert.deepEqual(nuit.map(x => x.kind), ['calin', 'biberon', 'couche'])
  assert.equal(N.compterReveils(nuit), 2)
  assert.equal(N.journalDe(notes, base, '2027-01-01', le(35, 10)).length, 1)
})

test('« Qui veille cette nuit ? » : mamie pour une nuit, le planning ne bouge pas (31 déc.)', () => {
  const m = N.cleDuNom('  Mamie '), r = N.arranger({ ...base, apart: {} }, '2026-12-09', [m, m])
  assert.equal(m, 'nom:Mamie')
  assert.equal(N.nomLibre(m), 'Mamie')
  assert.equal(N.nomLibre('elisa'), null)
  let e = N.etatNuit(r, le(9, 23))
  assert.deepEqual([e.garde, e.entiere, e.avantReleve, N.heureDe(e.jusqua)], [m, true, false, N.heureDe(e.fin)])
  assert.equal(N.etatNuit(r, le(10, 3)).garde, m)
  // le lendemain : comme si de rien n'était
  assert.deepEqual(N.toursDe(r, '2026-12-10'), N.toursDe(base, '2026-12-10'))
  assert.deepEqual([r.premier, r.ref, r.parents], [base.premier, base.ref, base.parents])
  // deux tours, inversés, puis le planning habituel
  const d = N.arranger(r, '2026-12-09', [m, 'elisa'])
  assert.deepEqual(N.toursDe(N.echanger(d, '2026-12-09'), '2026-12-09'), ['elisa', m])
  assert.equal(N.echanger(d, '2026-12-09').premier, base.premier)
  assert.deepEqual(N.arranger(d, '2026-12-09', null).apart, {})
  assert.deepEqual(N.arranger(d, '2026-12-09', ['paul', 'elisa']).apart, {})
  // les vieilles nuits s'oublient ; les prénoms déjà venus se proposent
  assert.deepEqual(Object.keys(N.arranger(d, '2026-12-20', [m, m]).apart), ['2026-12-20'])
  assert.deepEqual(N.prenomsDejaVenus(d), ['Mamie'])
  // un parent seul : mamie prend un tour, cette nuit-là seulement
  const seul = N.arranger({ ...N.veillerSeul(base, 'elisa'), apart: {} }, '2026-12-09', [m, 'elisa'])
  assert.equal(N.sansTour(seul, '2026-12-09'), false)
  assert.equal(N.sansTour(seul, '2026-12-10'), true)
  assert.equal(N.etatNuit(seul, le(10, 3)).garde, 'elisa')
  // quelqu'un ne partage plus ces nuits : les nuits à part où il veillait partent avec lui
  assert.deepEqual(N.veillerSeul(N.arranger({ ...base, apart: {} }, '2026-12-09', ['paul', m]), 'elisa').apart, {})
})

const geste = (kind, min, member_id = 'elisa') => ({ kind, at: le(10, 1, min).toISOString(), member_id, bebe_id: 'lou' })
test('un réveil suivi reste ouvert pendant les soins, même après 30 minutes', () => {
  const debut = geste('reveil', 0)
  const soins = [geste('couche', 39), { ...geste('biberon', 8), ml: 110, commentaire: 'A bu doucement' }, debut]
  assert.deepEqual(N.bilanNuit(soins), { nombre: 1, temps: 0, mesurees: 0, enCours: debut })
  const fini = [geste('rendormi', 43, 'paul'), ...soins]
  assert.deepEqual(N.bilanNuit(fini), { nombre: 1, temps: 43 * 60000, mesurees: 1, enCours: null })
  assert.equal(N.compterRepas(fini), '1 biberon')
  assert.equal(N.pourLaReleve(fini, 'lou', le(10, 2)).repas.commentaire, 'A bu doucement')
})
test('un autre réveil rapproché après Rendormi compte séparément', () => {
  const liste = [geste('reveil', 0), geste('rendormi', 10), geste('reveil', 15), geste('rendormi', 19)]
  assert.deepEqual(N.bilanNuit(liste.reverse()), { nombre: 2, temps: 840000, mesurees: 2, enCours: null })
})
test('un oubli ou deux prises en charge simultanées ne gonflent pas le bilan', () => {
  assert.equal(N.compterReveils([geste('rendormi', 1)]), 0)
  assert.equal(N.bilanNuit([geste('calin', 0), geste('rendormi', 55)]).mesurees, 0)
  assert.equal(N.compterReveils([geste('reveil', 0), geste('reveil', 0, 'paul')]), 1)
  assert.equal(N.compterReveils([geste('couche', 0), geste('couche', 31)]), 2)
})

test('les activités du jour restent lisibles après le coucher et après minuit, sans doublons', () => {
  const v=(id,d)=>({id,family_id:'f',bebe_id:'lou',member_id:'elisa',kind:'tetee',cote:null,at:d.toISOString()})
  const soir={...base,debut:21*60,fin:7*60,releve:2*60}
  const l=[v('matin',le(10,8,30)),v('midi',le(10,14)),v('avant-debut',le(10,20)),v('nuit',le(10,21,30))]
  for(const now of [le(10,22),le(11,3)]){
    const jour=N.journeeDe(l,soir,now)
    const nuit=N.journalDe(l,soir,'2026-12-10',now)
    assert.deepEqual(jour.map(x=>x.id),['midi','matin'])
    assert.deepEqual(nuit.map(x=>x.id),['nuit','avant-debut'])
  }
  assert.deepEqual(N.journeeDe(l,soir,le(10,20,30)).map(x=>x.id),['avant-debut','midi','matin'])
})

test('une tétée et une couche notées rapidement : l’échec de la première ne fait pas disparaître la seconde', async () => {
  const {fileEcrituresNuits}=await loadTs('src/lib/nuitsEcritures.ts')
  let donnees={reglages:[],reveils:[]}, relues=0, refuse
  const env=[]
  const f=fileEcrituresNuits(()=>donnees, n=>{donnees=n},()=>{relues++})
  const ajouter=id=>n=>({...n,reveils:[{id},...n.reveils]})
  const a=f.ajouter(ajouter('tetee'),()=>{env.push('tetee'); return new Promise((_,non)=>{refuse=non})})
  const b=f.ajouter(ajouter('couche'),async()=>{env.push('couche')})
  assert.deepEqual(donnees.reveils.map(x=>x.id),['couche','tetee'])
  assert.deepEqual(env,['tetee'])
  assert.equal(f.active(),true)
  refuse(Error('réseau'))
  assert.equal(await a,false)
  assert.equal(await b,true)
  assert.deepEqual(env,['tetee','couche'])
  assert.deepEqual(donnees.reveils.map(x=>x.id),['couche'])
  assert.equal(f.active(),false)
  assert.equal(relues,1)
})

test('un réveil commencé avant 8 h garde son responsable et sa durée au-delà du tampon', () => {
  const v=(id,kind,h,m,member_id='elisa')=>({id,kind,member_id,bebe_id:'lou',at:le(10,h,m).toISOString()})
  const debut=v('debut','reveil',7,55), fin=v('fin','rendormi',8,5,'paul'), couche=v('couche','couche',8,2), repas=v('repas','biberon',9,0)
  const ouvert=N.journalDe([debut,couche],base,'2026-12-09',le(10,8,3))
  assert.equal(N.bilanNuit(ouvert).enCours.member_id,'elisa')
  const rows=[repas,fin,couche,debut]
  const nuit=N.journalDe(rows,base,'2026-12-09',le(10,10)), jour=N.journeeDe(rows,base,le(10,10))
  assert.deepEqual(nuit.map(x=>x.id),['fin','couche','debut'])
  assert.deepEqual(N.bilanNuit(nuit),{nombre:1,mesurees:1,temps:600000,enCours:null})
  assert.deepEqual(jour.map(x=>x.id),['repas'])
  const nouvelle=N.journalDe([debut,v('soir','reveil',21,15)],base,'2026-12-09',le(10,22))
  assert.deepEqual(nouvelle.map(x=>x.id),['debut'])
})

test('Les sept nuits commencent après la nuit en cours et gardent les dates personnalisées', () => {
  const special = ['nom:Mamie','nom:Mamie']
  const r = {...base, apart:{'2026-12-11':special}}
  const {planning,dates,plein} = N.preparerSemaine(r,le(9,23),'entiere')
  assert.equal(plein,false)
  assert.equal(dates.length,7)
  assert.equal(dates[0],'2026-12-10')
  assert.deepEqual(N.toursDe(planning,dates[1]),special)
  assert.deepEqual(N.toursDe(planning,dates[0]),['elisa','elisa'])
  assert.deepEqual(N.toursDe(planning,dates[3]),['paul','paul'])
  assert.deepEqual(N.toursDe(planning,'2026-12-17'),N.toursDe(base,'2026-12-17'))
  assert.deepEqual(r.apart,{'2026-12-11':special})
})
test('Les tours fixes passent le nouvel an et le planning initial reste disponible', () => {
  const r = {...base, apart:{}}
  const {planning,dates} = N.preparerSemaine(r,le(31,12),'fixe')
  assert.equal(dates[6],'2027-01-06')
  for (const date of dates) assert.deepEqual(N.toursDe(planning,date),N.toursDe(r,dates[0]))
  assert.deepEqual(N.preparerSemaine(r,le(31,12),'actuel').planning,r)
})
test('Respecter les dix exceptions sans effacer les nuits déjà organisées', () => {
  const apart = Object.fromEntries([1,2,3,4].map(i=>['2026-12-0'+i,['paul','paul']]))
  assert.equal(N.preparerSemaine({...base,apart},le(9,12),'entiere').plein,true)
  const solo = N.veillerSeul({...base,apart:{}},'elisa')
  assert.deepEqual(N.preparerSemaine(solo,le(9,12),'entiere').planning.apart,{})
})
