// Siri dans les autres langues (Elisa, 27 déc.) : ce qui est dit, et ce que Nidoo doit répondre. Relu par nos tests
// (tests/siriLangues.test.mjs) et par le Mac de GitHub, avec le vrai moteur de l'iPhone (ci/siri/essais.swift). Les phrases sont
// dans ci/siri/dites/<langue>.txt : « genre|texte|{"quand": …} ». À relancer quand le cerveau change, puis à RELIRE :
//     node scripts/siri_langues.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
process.env.TZ = 'Europe/Paris'
const RACINE = new URL('..', import.meta.url)
export const FICHIER = fileURLToPath(new URL('ci/siri/langues.json', RACINE))
const LE = '2026-12-26T17:00:00Z'
const iso = (x) => new Date(x).toISOString()
const NOMS = {
  en: ['Dentist for Léa', 'Judo', 'Lunch at Grandpa’s', 'Parents’ meeting', 'Hairdresser', 'Take out the trash', 'Call the insurance'],
  es: ['Dentista de Léa', 'Judo', 'Comida en casa del abuelo', 'Reunión de padres', 'Peluquería', 'Sacar la basura', 'Llamar al seguro'],
  pt: ['Dentista da Léa', 'Judô', 'Almoço na casa do vovô', 'Reunião de pais', 'Cabeleireiro', 'Levar o lixo', 'Ligar para o seguro'],
  it: ['Dentista di Léa', 'Judo', 'Pranzo dal nonno', 'Riunione genitori', 'Parrucchiere', 'Portare fuori la spazzatura', 'Chiamare l’assicurazione'],
  de: ['Zahnarzt für Léa', 'Judo', 'Mittagessen bei Opa', 'Elternabend', 'Friseur', 'Müll rausbringen', 'Versicherung anrufen'],
}
/** Une maison qui écrit dans sa langue : ses rendez-vous, ses tâches ; les courses et le menu gardent leur nom français. */
export function maison(l) {
  const n = NOMS[l], ev = (id, title, starts_at, o = {}) => ({ id, title, kind: 'rdv', starts_at: iso(starts_at), all_day: false, lieu: null, members: [], repete: null, fuseau: null, par: 'e', modifiable: true, ...o })
  return JSON.stringify({
    moi: 'e', personnes: 4, endroits: [], enfants: ['Tom'],
    membres: [{ id: 'e', nom: 'Elisa', compte: true }, { id: 'p', nom: 'Papa', compte: true }, { id: 'l', nom: 'Léa', compte: true }, { id: 't', nom: 'Tom', compte: false }],
    evenements: [ev('1', n[0], '2026-12-29T14:00:00', { lieu: '12 rue de Paris', members: ['l'] }), ev('2', n[1], '2026-12-16T14:00:00', { repete: 'semaine', kind: 'activite', members: ['t'] }), ev('4', n[2], '2026-12-27T12:30:00', { kind: 'repas' }),
      ev('5', n[3], '2027-01-07T18:30:00', { par: 'p', modifiable: false }), ev('6', n[4], '2026-12-30T10:00:00'), ev('7', n[4], '2027-01-14T10:00:00')],
    taches: [{ id: 't1', titre: n[5], echeance: '2026-12-27', heure: '18:00', qui: [] }, { id: 't2', titre: n[6], echeance: null, heure: null, qui: [] }],
    courses: [{ id: 'c1', titre: 'Lait · 2' }, { id: 'c2', titre: 'Œufs · 12' }, { id: 'c3', titre: 'Pommes de terre' }],
    menus: [{ id: 'm1', jour: '2026-12-26', repas: 'soir', nom: 'Carbonara' }, { id: 'm3', jour: '2026-12-27', repas: 'midi', nom: 'Quiche lorraine' }],
    derniers: [{ sorte: 'course', id: 'c3', titre: 'Pommes de terre', le: iso('2026-12-26T21:50:00') }],
  })
}
const heure = (x) => (x ? new Date(x).toLocaleString('sv').slice(0, 16) : null)
export function fabriquer() {
  const c = vm.createContext({ console })
  vm.runInContext(readFileSync(new URL('ios/App/Partage/cerveau.js', RACINE), 'utf8'), c)
  const listes = JSON.parse(readFileSync(new URL('src/langues/siri-listes.json', RACINE), 'utf8'))
  const phrases = Object.keys(NOMS).flatMap((langue) => [
    ...readFileSync(new URL(`ci/siri/dites/${langue}.txt`, RACINE), 'utf8').split('\n').filter(Boolean).map((x) => x.split('|')).map(([genre, texte, o]) => ({ langue, genre, texte, ...(o ? JSON.parse(o) : {}) })),
    ...listes[langue].questions.map((texte) => ({ langue, genre: 'auto', texte })),
    ...listes[langue].rdv.map((x) => ({ langue, genre: 'evenement', texte: listes[langue].rdvDit.replace('{0}', x), quand: 'demain', heure: '10 h' })),
  ].map((p) => {
    const r = JSON.parse(c.lire(JSON.stringify({ ...p, le: LE, peut: true, frais: 'oui', sonne: true }), maison(langue)))
    return { ...p, attendu: r.manque ? `?${r.question}` : r.confirmer ? `??${r.confirmer}` : r.dit,
      ecrit: [...(r.lignes ?? []).map((x) => [x.genre, x.titre, x.kind, heure(x.starts_at), x.echeance, x.heure, x.jour && `${x.jour} ${x.repas}`, x.categorie, x.portions].filter(Boolean).join(' | ')), ...(r.changements ?? []).map((x) => `${x.action} ${x.titre}`)] }
  }))
  return JSON.stringify({ le: LE, maisons: Object.fromEntries(Object.keys(NOMS).map((l) => [l, maison(l)])), phrases }, null, 1) + '\n'
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(FICHIER, fabriquer())
  console.log(`${JSON.parse(readFileSync(FICHIER, 'utf8')).phrases.length} phrases`)
}
