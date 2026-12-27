// Les phrases dites à Siri, par milliers (Elisa, 26 déc. : « fais tous les tests possibles pour prévoir les erreurs et intégrer
// dans le code Siri »). « Un plat de pâtes carbonara demain soir » était allé à ce soir, sans sa recette. Chaque façon de dire
// est essayée avec chaque chose ; un raté montre la phrase, ce qu'on attendait et ce que Nidoo a compris.
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { loadTs } from './loadTs.mjs'
import { fabriquer, FICHIER } from '../scripts/siri_phrases.mjs'
const { lireSiri } = await loadTs('src/lib/siriCerveau.ts', { sansReact: true })
const { LES_RECETTES } = await loadTs('src/lib/recettes.ts')

const le = '2026-12-26T15:37:00' // un samedi
const ctx = { moi: 'e', membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 'l', nom: 'Léa', compte: true }, { id: 'p', nom: 'Papa', compte: true }, { id: 't', nom: 'Tom', compte: false }], endroits: [], evenements: [], enfants: ['Tom'] }
const lire = (genre, texte, o = {}) => lireSiri({ genre, texte, le, ...o }, ctx)
const deux = (n) => String(n).padStart(2, '0')
const heure = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())} ${deux(d.getHours())}:${deux(d.getMinutes())}` }
/** « repas | Carbonara | 2026-12-27 soir | Q02 », « ? quand » */
const vu = (r) => r.manque ? `? ${r.manque}` : r.lignes.map((l) => [l.genre, l.titre, l.jour && `${l.jour} ${l.repas}`, l.recette, l.starts_at && heure(l.starts_at) + (l.all_day ? ' journée' : ''), l.echeance, (l.qui ?? []).join('+')].filter(Boolean).join(' | ')).join(' ++ ')
function serie() {
  const rates = []
  let n = 0
  return {
    veut(genre, texte, attendu, o) {
      n++
      const v = vu(lire(genre, texte, o))
      if (attendu instanceof RegExp ? !attendu.test(v) : v !== attendu) rates.push(`[${genre}] ${texte}${o ? ` ${JSON.stringify(o)}` : ''}\n     → ${v}\n     attendu ${attendu}`)
    },
    fini(min) {
      assert.equal(rates.length, 0, `${rates.length} ratés sur ${n} :\n   ${rates.slice(0, 12).join('\n   ')}`)
      assert.ok(n >= min, `${n} phrases seulement`)
    },
  }
}
const min = (t) => (/^[A-ZÀ-Ý]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t)
const de = (x) => (/^[aeiouhéèêœ]/i.test(x) ? `d’${x}` : `de ${x}`)

test('chaque recette de l’appli, dite de toutes les façons, est trouvée au bon jour', () => {
  const s = serie()
  const quand = [['demain soir', '2026-12-27 soir'], ['ce soir', '2026-12-26 soir'], ['demain midi', '2026-12-27 midi'], ['lundi soir', '2026-12-28 soir'], ['samedi prochain', '2027-01-02 soir'], ['après-demain', '2026-12-28 soir'], ['le 31 décembre au soir', '2026-12-31 soir'], ['pour mercredi', '2026-12-30 soir'], ['jeudi au dîner', '2026-12-31 soir'], ['mardi au déjeuner', '2026-12-29 midi'], ['dans trois jours', '2026-12-29 soir']]
  const devant = [(x) => x, (x) => `un plat ${de(x)}`, (x) => `une assiette ${de(x)}`, (x) => `des ${x}`, (x) => `un bon ${x}`, (x) => `mes ${x}`, (x) => `ajoute ${x}`, (x) => `est-ce que tu peux ajouter un plat ${de(x)}`]
  // (« brunch », « barbecue », « anniversaire », « bébé »… sont des occasions, pas des plats)
  for (const r of LES_RECETTES.filter((x) => !/^(?:F0[456]|L\d\d)$/.test(x.id))) for (const [i, d] of devant.entries()) {
    const [q, jour] = quand[(i + r.nom.length) % quand.length], x = d(min(r.nom))
    s.veut('repas', `${x} ${q}`, `repas | ${r.nom} | ${jour} | ${r.id}`)
    if (!/soir|midi|dîner|déjeuner/i.test(r.nom)) s.veut('repas', x, '? quand')
  }
  s.fini(2000)
})

test('un repas : le plat seul dans le titre, où que soient le jour et l’endroit', () => {
  const s = serie(), attendu = 'repas | Carbonara | 2026-12-27 soir | Q02'
  const tours = `% demain soir;demain soir %;pour demain soir %;% pour demain soir;% au dîner demain;% pour le dîner de demain;% pour le repas de demain soir;% au menu de demain soir;% dans le menu de demain soir;ajoute % à mon menu de demain soir;ajoute % dans mes repas de demain soir;ajoute % à la liste des repas demain soir;ajoute % à ma liste de repas demain soir;ajoute % dans le planning de demain soir;ajoute % au planning des repas de demain soir;mets % au menu demain soir;mets-moi % demain soir;prévois % pour demain soir;on mange % demain soir;demain soir on mange %;demain soir c’est %;demain soir ce sera %;on va manger % demain soir;on fait % demain soir;je voudrais manger % demain soir;est-ce que tu peux mettre % demain soir s’il te plaît;tu peux ajouter % pour demain soir dans Nidoo;% demain soir dans Niloo;% demain soir pour quatre personnes;% demain soir pour 4;% en dîner demain;comme repas demain soir %;ajoute un repas demain soir %;ajoute comme plat % demain soir;% demain au soir;% le soir demain;% demain en soirée;% demain dans la soirée;cuisiner % demain soir;préparer % demain soir`.split(';')
  for (const genre of ['repas', 'auto']) for (const x of ['pâtes carbonara', 'des pâtes à la carbonara', 'un plat de pâtes carbonara', 'des tagliatelles carbonara', 'une carbonara']) for (const t of tours) s.veut(genre, t.replace('%', x), attendu)
  // le jour que Siri donne à part, ou la réponse à « C'est pour quand ? »
  for (const quand of ['le 27 décembre 2026', 'le 27 décembre 2026 à 20 h', 'demain soir', 'demain', 'demain soir s’il te plaît', 'euh demain soir', 'le soir de demain', 'dimanche']) for (const x of ['Pâtes carbonara', 'Plat de pâtes carbonara', 'Pâtes carbonara à mon menu']) s.veut('repas', x, attendu, { quand })
  // une réponse incomprise : on redemande, on n'invente pas « ce soir »
  for (const quand of ['oui', 'je sais pas', 'euh', 'plus tard', 'la semaine prochaine']) s.veut('repas', 'Pâtes carbonara', '? quand', { quand })
  for (const [x, v] of [['carbonara et tiramisu demain soir', 'repas | Carbonara | 2026-12-27 soir | Q02 ++ repas | Tiramisu | 2026-12-27 soir | D08'], ['un plat de saumon demain', 'repas | Saumon | 2026-12-27 soir'], ['des huîtres au réveillon', 'repas | Huîtres | 2026-12-31 soir | E02'], ['soirée raclette samedi', 'repas | Raclette | 2027-01-02 soir | W08'], ['un gratin de courge ce midi', /^repas \| Gratin de courge \| /]]) s.veut('repas', x, v)
  // dit à la question des courses : c'est quand même un repas ; « chez Mamie » est une sortie
  s.veut('course', 'pâtes carbonara demain soir', attendu)
  s.veut('course', 'du riz et des pâtes', 'course | Riz ++ course | Pâtes')
  s.veut('auto', 'on mange chez Mamie dimanche à midi', /^evenement \| /)
  s.fini(400)
})

// Elisa, 26 déc. : « Pourquoi tu poses pas pour combien de personnes ? »
test('pour combien de personnes : dit, demandé, ou comme d’habitude', () => {
  const chez = { ...ctx, personnes: 2 }, dire = (texte, o = {}) => lireSiri({ genre: 'repas', texte, le, demander: true, ...o }, chez)
  const q = dire('carbonara demain soir')
  assert.deepEqual([q.manque, q.question, q.lignes.length], ['combien', 'Pour combien de personnes ? D’habitude, c’est 2.', 0])
  // déjà dit : on ne redemande pas, et le nombre ne reste pas dans le titre
  for (const [x, n] of [['carbonara demain soir pour quatre personnes', 4], ['carbonara pour 4 demain soir', 4], ['des lasagnes demain soir pour 2 adultes et un enfant', 3], ['pour 6 une raclette demain soir', 6], ['demain soir on sera huit une raclette', 8], ['carbonara demain soir pour une personne', 1], ['ajoute une tartiflette pour douze personnes à mon menu de demain soir', 12]]) {
    const r = dire(x)
    assert.deepEqual([r.manque, r.lignes[0]?.portions, !!r.lignes[0]?.recette], [null, n, true], x)
    assert.ok(r.dit.endsWith(`pour ${n}.`), r.dit)
  }
  for (const [combien, n] of [['quatre', 4], ['4', 4], ['quatre personnes', 4], ['on sera six', 6], ['pour cinq s’il te plaît', 5], ['euh trois', 3], ['deux adultes et deux enfants', 4], ['juste moi', 1], ['une dizaine', 10], ['deux de plus', 4], ['dans Nidoo quatre', 4]]) assert.equal(dire('carbonara demain soir', { combien }).lignes[0]?.portions, n, combien)
  // comme d'habitude, ou une réponse incomprise : le nombre de la maison, et Siri le dit
  for (const combien of ['comme d’habitude', 'nous', 'toute la famille', 'je sais pas', 'oui', 'deux']) {
    const r = dire('carbonara demain soir', { combien })
    assert.deepEqual([r.manque, r.lignes[0].portions, r.dit], [null, undefined, 'C’est au menu : carbonara, demain soir, pour 2.'], combien)
  }
  assert.equal(dire('carbonara demain soir', { combien: 'quarante' }).manque, 'combien')
  // le jour d'abord, puis le nombre ; une appli d'avant, qui ne sait pas poser la question, n'est pas bloquée
  assert.equal(dire('carbonara').manque, 'quand')
  assert.equal(dire('carbonara', { quand: 'demain soir pour 5' }).lignes[0].portions, 5)
  assert.equal(lireSiri({ genre: 'repas', texte: 'carbonara demain soir', le }, chez).manque, null)
  // « pour deux jours », « à 20 heures » ne sont pas des gens
  for (const x of ['carbonara demain à 20 heures', 'carbonara demain soir à 8 h']) assert.equal(dire(x).manque, 'combien', x)
})

test('une course : l’article seul, sans le verbe, l’endroit ni « Nidoo »', () => {
  const s = serie()
  const tours = `%;ajoute %;rajoute %;ajoute-moi %;mets-moi %;note %;ajoute % dans ma liste de courses;ajoute % à la liste;ajoute % aux courses;ajoute % dans mes courses Nidoo;ajoute % dans ma liste de courses Nidou;ajoute % à ma liste de courses dans Niloo;% à ma liste de courses;est-ce que tu peux rajouter % dans ma liste de courses s’il te plaît;il faut acheter %;il faut %;il manque %;il nous faut %;acheter %;pense à acheter %;n’oublie pas d’acheter %;n’oublie pas %;rappelle-moi de prendre %;je dois acheter %;et %;et aussi %;aussi %;% aussi;% s’il te plaît;euh %;ajoute aussi % à ma liste de courses;non %;% dans Nidoo`.split(';')
  for (const [x, titre] of [['du fromage râpé', 'Fromage râpé'], ['un avocat', 'Avocat'], ['des œufs', 'Œufs'], ['de l’huile d’olive', 'Huile d’olive'], ['des pommes de terre', 'Pommes de terre'], ['de la crème fraîche', 'Crème fraîche'], ['des couches', 'Couches'], ['de l’eau', 'Eau'], ['des pâtes', 'Pâtes'], ['du sel', 'Sel']])
    for (const genre of ['course', 'auto']) for (const t of tours) s.veut(genre, t.replace('%', x), `course | ${titre}`)
  s.fini(600)
})

test('un rendez-vous : le nom, le jour et l’heure, dans tous les ordres', () => {
  const s = serie()
  const quand = [['demain à 14 heures', '2026-12-27 14:00'], ['demain à 14h30', '2026-12-27 14:30'], ['demain à deux heures de l’après-midi', '2026-12-27 14:00'], ['demain à 9 heures du matin', '2026-12-27 09:00'], ['demain à midi', '2026-12-27 12:00'], ['demain à midi et demi', '2026-12-27 12:30'], ['lundi à 8h15', '2026-12-28 08:15'], ['mardi 29 décembre à 16h45', '2026-12-29 16:45'], ['le 3 janvier à 11 heures', '2027-01-03 11:00'], ['à 15 heures mercredi', '2026-12-30 15:00'], ['après-demain à 18 heures', '2026-12-28 18:00'], ['demain à dix-sept heures trente', '2026-12-27 17:30']]
  const tours = `% @;ajoute % @;rappelle-moi % @;rappelle-moi que j’ai % @;j’ai % @;n’oublie pas % @;ajoute % @ dans mon agenda;ajoute % dans mon agenda @;mets % dans l’agenda de la famille @;@ j’ai %;@ %;est-ce que tu peux m’ajouter % @ s’il te plaît;ajoute % @ dans Nidoo;ajoute % dans le planning @;% à mon calendrier @;crée un événement % @;ajoute un rappel % @`.split(';')
  for (const [x, titre] of [['dentiste', 'Dentiste'], ['le dentiste', 'Dentiste'], ['un rendez-vous chez le médecin', 'Rendez-vous chez le médecin'], ['une réunion', 'Réunion'], ['rendez-vous à la CPAM', 'Rendez-vous à la CPAM'], ['le pédiatre de Tom', 'Pédiatre de Tom'], ['une visio avec le notaire', 'Visio avec le notaire']])
    for (const [q, d] of quand) for (const t of tours) s.veut('auto', t.replace('%', x).replace('@', q), `evenement | ${titre} | ${d}`)
  for (const heure of ['14h', 'à 14 heures', 'quatorze heures', '14', 'deux heures de l’après-midi', '14h dans Nidoo', 'euh 14 heures', '14 heures s’il te plaît']) s.veut('evenement', 'dentiste demain', 'evenement | Dentiste | 2026-12-27 14:00', { heure })
  for (const heure of ['je sais pas', 'toute la journée', 'pas d’heure', 'peu importe', 'non', 'je ne sais pas encore']) s.veut('evenement', 'dentiste demain', 'evenement | Dentiste | 2026-12-27 09:00 journée', { heure })
  s.fini(1400)
})

test('une tâche, une envie, un resto, un mot', () => {
  const s = serie()
  for (const [x, titre] of [['sortir les poubelles', 'Sortir les poubelles'], ['appeler le plombier', 'Appeler le plombier'], ['payer la cantine', 'Payer la cantine'], ['prendre rendez-vous chez le dentiste', 'Prendre rendez-vous chez le dentiste'], ['acheter un cadeau pour Mamie', 'Acheter un cadeau pour Mamie']])
    for (const [q, d] of [['demain', '2026-12-27'], ['lundi', '2026-12-28'], ['le 3 janvier', '2027-01-03']])
      for (const t of ['% @', `rappelle-moi ${de(x)} @`, `n’oublie pas ${de(x)} @`, 'il faut % @', 'je dois % @', 'pense à % @', 'ajoute % @ à ma liste de tâches', '% à ma liste de tâches @', 'ajoute une tâche % @', 'note qu’il faut % @', '@ il faut %', `rappelle-moi @ ${de(x)}`, 'fais-moi penser à % @']) s.veut('auto', t.replace('%', x).replace('@', q), `tache | ${titre} | ${d}`)
  for (const x of ['Léa doit ranger sa chambre demain', 'demande à Léa de ranger sa chambre demain', 'dis à Léa de ranger sa chambre demain', 'pour Léa ranger sa chambre demain']) s.veut('auto', x, 'tache | Ranger sa chambre | 2026-12-27 | l')
  for (const [x, titre] of [['un casque', 'Casque'], ['une robe rouge', 'Robe rouge'], ['des boucles d’oreilles', 'Boucles d’oreilles']]) for (const t of ['ajoute % à ma wishlist', '% à ma wishlist', 'ajoute % sur ma liste de cadeaux', 'ajoute % à ma liste de Noël', 'ajoute % à mes envies', 'je voudrais %', 'mets % dans ma wishlist dans Nidoo']) s.veut('auto', t.replace('%', x), `envie | ${titre}`)
  for (const [x, titre] of [['Chez Marcel', 'Chez Marcel'], ['le resto Chez Marcel', 'Chez Marcel'], ['un resto japonais', 'Resto japonais']]) for (const t of ['ajoute % à mes restos', '% à ma liste de restos', 'ajoute % à ma liste de restos dans Nidoo']) s.veut('auto', t.replace('%', x), `lieu | ${titre}`)
  for (const x of ['dis à la famille que je rentre tard', 'note pour la famille je rentre tard', 'préviens la famille que je rentre tard', 'dis à tout le monde que je rentre tard', 'publie je rentre tard dans le fil', 'écris dans le fil je rentre tard']) s.veut('auto', x, 'mot | Je rentre tard')
  s.fini(230)
})

test('au hasard : rien ne plante, rien ne tourne en rond, aucun titre sale', () => {
  let g = 7
  const al = (n) => (g = (g * 1103515245 + 12345) & 0x7fffffff) % n, un = (l) => l[al(l.length)]
  const choses = { course: ['du fromage râpé', '3 mangues', '2 kg de pommes', 'du lait et des œufs', 'une douzaine d’œufs'], repas: LES_RECETTES.filter((r) => r.cat === 'quotidien' || r.cat === 'weekend').map((r) => min(r.nom)), evenement: ['dentiste', 'réunion', 'judo de Tom', 'le coiffeur', 'l’anniversaire de Mamie', 'concert'], tache: ['sortir les poubelles', 'appeler Papi', 'laver la voiture', 'signer le carnet de Tom'], envie: ['un casque', 'des baskets'], lieu: ['Chez Marcel', 'le musée des Confluences'] }
  const ou = { course: ['', ' à ma liste de courses', ' dans ma liste de courses', ' aux courses'], repas: [' au menu', ' à ma liste de repas', ' dans mes repas', ''], evenement: ['', ' dans l’agenda', ' à mon calendrier'], tache: ['', ' à ma liste de tâches', ' dans mes tâches'], envie: [' à ma wishlist'], lieu: [' à mes restos', ' à ma liste de restos'] }
  const quand = ['', ' demain', ' demain soir', ' lundi à 14h', ' samedi midi', ' le 3 janvier', ' dans deux jours', ' demain à 9 heures']
  const debut = ['', 'ajoute ', 'Ajoute-moi ', 'note ', 'est-ce que tu peux ajouter ', 'euh ajoute ', 'Dis Siri ajoute ', 'Nidoo ajoute ', 'bon, ajoute '], fin = ['', ' dans Nidoo', ' dans Niloo', ' Nidou', ' dans Nido s’il te plaît', ' stp', ' merci', ' .', ' ?']
  const rates = []
  for (let i = 0; i < 6000; i++) {
    const genre = un(Object.keys(choses)), q = ['repas', 'evenement', 'tache'].includes(genre) ? un(quand) : '', o = un(ou[genre]), quoi = un(choses[genre])
    const d = { genre: al(2) ? 'auto' : genre, texte: `${un(debut)}${quoi}${al(2) ? q + o : o + q}${un(fin)}`.trim(), le: un([le, '2026-12-31T23:40:00', '2027-03-28T01:59:00', '2028-02-29T18:00:00']) }
    let r = lireSiri(d, ctx)
    for (let t = 0; r.manque && t < 4; t++) r = lireSiri(Object.assign(d, r.manque === 'quand' ? { quand: 'demain soir' } : r.manque === 'heure' ? { heure: '14 heures' } : { genre }), ctx)
    if (r.manque) rates.push(`${d.texte} : redemande « ${r.question} »`)
    for (const l of r.lignes) {
      if (l.genre !== genre) rates.push(`${d.texte} : ${l.genre} au lieu de ${genre}`)
      if (/(?:^|\s)(?:siri|nidoo|niloo|nidou|nido|stp|merci|wishlist|agenda|calendrier|demain|lundi|samedi|janvier)(?:\s|$)|^(?:de|du|des|d’|ajoute|note|euh|bon|et|à|au|aux)(?:\s|$)|\s(?:de|du|à|au|dans|pour|sur)$|undefined/i.test(l.titre)) rates.push(`${d.texte} : « ${l.titre} »`)
      if (genre === 'repas' && !l.recette) rates.push(`${d.texte} : sans recette`)
      if ((l.jour ?? l.echeance ?? '9') < d.le.slice(0, 10)) rates.push(`${d.texte} : jour passé, ${l.jour ?? l.echeance}`)
    }
  }
  assert.deepEqual(rates.slice(0, 12), [])
})

test('l’échantillon relu par le Mac de GitHub, avec le moteur de l’iPhone, est à jour', () => {
  assert.equal(readFileSync(FICHIER, 'utf8'), fabriquer(), 'node scripts/siri_phrases.mjs')
})
