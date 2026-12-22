// Fabrique src/lib/ciel/etoiles.ts : les étoiles qu'on voit à l'œil nu en ville (magnitude 4,7 au plus) et les traits
// des constellations, d'après les données de d3-celestial (BSD-3, © 2015 Olaf Frohn ; étoiles : catalogue Hipparcos).
// Usage : node scripts/ciel.mjs <dossier data de d3-celestial>
import { readFileSync, writeFileSync } from 'node:fs'
const d = process.argv[2]
const lire = (f) => JSON.parse(readFileSync(`${d}/${f}`, 'utf8')).features
const NOMS = {
  Ori: ['Orion', 10], UMa: ['la Grande Ourse', 9], Cas: ['Cassiopée', 8], Cyg: ['le Cygne', 8], Sco: ['le Scorpion', 8], Leo: ['le Lion', 8], Cru: ['la Croix du Sud', 9],
  Gem: ['les Gémeaux', 6], Tau: ['le Taureau', 6], Peg: ['Pégase', 6], Lyr: ['la Lyre', 5], Aql: ['l’Aigle', 5], Boo: ['le Bouvier', 5], Per: ['Persée', 5], And: ['Andromède', 5],
  Aur: ['le Cocher', 5], CMa: ['le Grand Chien', 6], Sgr: ['le Sagittaire', 6], UMi: ['la Petite Ourse', 6], Vir: ['la Vierge', 5], Cen: ['le Centaure', 6], Her: ['Hercule', 4],
  Dra: ['le Dragon', 3], Cep: ['Céphée', 3], Ari: ['le Bélier', 3], Psc: ['les Poissons', 3], Aqr: ['le Verseau', 3], Cap: ['le Capricorne', 3], Cnc: ['le Cancer', 3], Lib: ['la Balance', 3],
  CrB: ['la Couronne boréale', 3], CMi: ['le Petit Chien', 3], Del: ['le Dauphin', 3], Car: ['la Carène', 3], Gru: ['la Grue', 3], Eri: ['l’Éridan', 2], Cet: ['la Baleine', 2],
}
const c = (x) => Math.round(x * 100)
const etoiles = lire('stars.6.json')
  .filter((f) => f.properties.mag <= 4.7)
  .sort((a, b) => a.properties.mag - b.properties.mag)
  .map((f) => {
    const [ra, dec] = f.geometry.coordinates
    const bv = Number(f.properties.bv) || 0
    // sa couleur : bleutée, blanche, dorée, orangée
    return [c((ra + 360) % 360), c(dec), Math.round(f.properties.mag * 10), bv < 0.05 ? 0 : bv < 0.6 ? 1 : bv < 1.2 ? 2 : 3]
  })
const traits = lire('constellations.lines.json')
  .filter((f) => NOMS[f.id])
  .map((f) => ({ id: f.id, nom: NOMS[f.id][0], rang: NOMS[f.id][1], lignes: f.geometry.coordinates.map((l) => l.flatMap(([ra, dec]) => [c((ra + 360) % 360), c(dec)])) }))
writeFileSync('src/lib/ciel/etoiles.ts', `// Le ciel qu'on voit à l'œil nu, fabriqué par scripts/ciel.mjs (ne pas modifier à la main).
// Données : d3-celestial, © 2015 Olaf Frohn, licence BSD-3-Clause (« Redistributions of source code must retain the above
// copyright notice, this list of conditions and the following disclaimer ») ; étoiles du catalogue Hipparcos (ESA).

/** Quatre nombres par étoile : ascension droite et déclinaison (centièmes de degré), magnitude (dixièmes), couleur
 *  (0 bleutée, 1 blanche, 2 dorée, 3 orangée) ; de la plus brillante à la plus faible. */
export const ETOILES: readonly number[] = [${etoiles.flat().join(',')}]

export type Constellation = { id: string; nom: string; /** la plus facile à reconnaître d'abord */ rang: number; /** des lignes brisées : ascension, déclinaison… */ lignes: readonly (readonly number[])[] }
export const CONSTELLATIONS: readonly Constellation[] = [
${traits.map((t) => `  { id: '${t.id}', nom: '${t.nom}', rang: ${t.rang}, lignes: [${t.lignes.map((l) => `[${l.join(',')}]`).join(', ')}] },`).join('\n')}
]
`)
console.log(etoiles.length, 'étoiles', traits.length, 'constellations')
