// Les décos, telles que l'appli les donne au widget, pour les captures (ci/galerie) et le film (ci/film) :
//     node scripts/decos_json.mjs            (--verifier : est-ce à jour ?)
import { readFileSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'

const OU = 'ci/galerie/decos.json'
const r = await build({ entryPoints: ['src/lib/decos.ts'], bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'silent' })
const { DECOS, couchesDuWidget, enFete, solDeNuit } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)
// un anniversaire, sur la neige et sur l'herbe
const TOUTES = [...DECOS, ...['noel', 'jardin'].map((id) => ({ ...enFete(DECOS.find((d) => d.id === id)), id: `anniversaire-${id}` }))]
// (chacune son jour, en janvier 2001 : ci/galerie/Galerie.swift les montre toutes en changeant la date)
const jour = (i) => `2001-01-${String(i + 1).padStart(2, '0')}`
const json = `[\n${TOUTES.map((d, i) => JSON.stringify({ id: d.id, du: jour(i), au: jour(i), sol: { jour: d.sol, nuit: solDeNuit(d) }, couches: couchesDuWidget(d) })).join(',\n')}\n]\n`
if (process.argv.includes('--verifier')) process.exit(readFileSync(OU, 'utf8') === json ? 0 : 1)
writeFileSync(OU, json)
console.log(OU, TOUTES.length, 'décos')
