// supabase/functions/notifier/langues.js : le moteur (src/langues/notifier.ts) et les phrases (src/langues/notifications.tsv, et le nom
// des jeux où l'on s'invite) en un seul fichier. À relancer après avoir changé l'un ou l'autre ; « --verifier » dit s'il est à jour.
import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { COLONNES, lignes } from './langues-dico.mjs'

const RACINE = resolve(fileURLToPath(import.meta.url), '../..'), SORTIE = `${RACINE}/supabase/functions/notifier/langues.js`
/** Le nom des jeux qui invitent (« Une partie de « La tour » en direct ») : ceux des écrans de jeu. */
const JEUX = ['jeuxDirect', 'jeuxDirectDeux', 'jeuxDirectFamille', 'jeux', 'parties', 'porte', 'tour', 'salle', 'gamePresentation']
function nomsDesJeux() {
  const n = new Set()
  for (const f of JEUX) { let s = ''; try { s = readFileSync(`${RACINE}/src/components/${f}.tsx`, 'utf8') } catch { continue } for (const m of s.matchAll(/\b(?:name|nom|titre|title)(?:: |=)(?:'([^']{3,40})'|"([^"]{3,40})")/g)) n.add((m[1] ?? m[2]).replace(/\s+/g, ' ')) }
  for (const f of ['parties', 'jeux', 'jeuxSoiree', 'soireesDirect']) { let s = ''; try { s = readFileSync(`${RACINE}/src/lib/${f}.ts`, 'utf8') } catch { continue } for (const m of s.matchAll(/\b(?:name|nom|titre|title): '([^']{3,40})'/g)) n.add(m[1].replace(/\s+/g, ' ')) }
  return n
}
export async function notifier() {
  const phrases = readFileSync(`${RACINE}/src/langues/notifications.tsv`, 'utf8').split('\n').filter((x) => x && !x.startsWith('#')).map((x) => x.split('\t'))
  const jeux = nomsDesJeux(), noms = lignes().map(({ c }) => c).filter((c) => jeux.has(c[0].replace(/\s+/g, ' ')) && !c[0].includes('{'))
  // (le français une seule fois, et en compact : la fonction s'envoie d'un bloc)
  const table = [...noms, ...phrases].map((c) => c.slice(0, COLONNES.length + 1))
  const r = await build({
    stdin: { contents: `import { dire as d } from './src/langues/notifier.ts'\nconst TABLE = ${JSON.stringify(table)}\nconst DICOS = Object.fromEntries(${JSON.stringify(COLONNES)}.map((l, i) => [l, Object.fromEntries(TABLE.map((c) => [c[0], c[i + 1]]))]))\nexport const dire = (t, ou) => d(DICOS, t, ou)\n`, resolveDir: RACINE, loader: 'ts' },
    bundle: true, format: 'esm', write: false, target: 'es2022', minify: true, charset: 'utf8', legalComments: 'none',
  })
  return `// Fait par scripts/langues-notifier.mjs : ne pas modifier à la main.\n${r.outputFiles[0].text}`
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await notifier()
  if (process.argv.includes('--verifier')) { if (readFileSync(SORTIE, 'utf8') !== s) { console.error('langues.js n’est plus à jour : node scripts/langues-notifier.mjs'); process.exit(1) } }
  else { writeFileSync(SORTIE, s); console.log(`${Math.round(s.length / 1024)} Ko`) }
}
