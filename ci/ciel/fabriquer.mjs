// Les cas de ci/ciel/cas.json : ce que répond le ciel de l'appli (src/lib/soleil.ts), pour vérifier que celui des widgets
// (ios/App/Partage/Soleil.swift) répond la même chose. À relancer quand soleil.ts change :
//   node ci/ciel/fabriquer.mjs
// `decalage` (minutes) : l'heure de la montre ce jour-là. Un Mac peut avoir de vieux fuseaux (Casablanca est à UTC depuis le
// 20 septembre 2026, celui de GitHub en Xcode 27 l'ignorait encore le 27 décembre) : l'essai prend alors ce décalage.
// tests/cielWidgets.test.mjs vérifie qu'il est à jour ; .github/workflows/ios.yml, que le Swift dit pareil.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { loadTs } from '../../tests/loadTs.mjs'

export async function fabriquer() {
  const S = await loadTs('src/lib/soleil.ts')
  const avant = process.env.TZ, cas = []
  const corbeil = { nom: 'Maison', lat: 48.6, lon: 2.5 }, reunion = { nom: 'Maison', lat: -21.1, lon: 55.3 }
  for (const [zone, maison] of [['Europe/Paris', null], ['Europe/Paris', corbeil], ['Africa/Casablanca', null], ['Africa/Casablanca', corbeil], ['America/New_York', null], ['Indian/Reunion', reunion], ['Asia/Tokyo', corbeil], ['Pacific/Auckland', null], ['Europe/Oslo', null], ['Arctic/Longyearbyen', null], ['America/Argentina/Buenos_Aires', null], ['UTC', null], ['UTC', corbeil]]) {
    process.env.TZ = zone
    const lieu = S.lieuDuCiel(maison ? [maison] : [], zone)
    for (const jour of ['2026-12-27', '2027-03-21', '2027-06-21'])
      for (let h = 0; h < 24; h += 1.5) {
        const d = new Date(Date.parse(`${jour}T00:00:00Z`) + h * 3600000)
        const s = lieu && S.soleil(d, lieu)
        cas.push({ zone, maison: maison && [maison.lat, maison.lon], lieu: lieu && [lieu.lat, lieu.lon], quand: d.getTime() / 1000, decalage: -d.getTimezoneOffset(), ciel: S.cielDe(d, lieu), soleil: s && [s.aube, s.lever, s.midi, s.coucher, s.nuit].map((x) => Math.round(x / 1000)) })
      }
  }
  if (avant === undefined) delete process.env.TZ
  else process.env.TZ = avant
  return cas
}

const ici = fileURLToPath(new URL('./cas.json', import.meta.url))
export const garde = () => JSON.parse(readFileSync(ici, 'utf8'))
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const cas = await fabriquer()
  writeFileSync(ici, `[\n${cas.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`)
  console.log(`${cas.length} cas`)
}
