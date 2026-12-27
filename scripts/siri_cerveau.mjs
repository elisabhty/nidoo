// Le « cerveau » de Siri : src/lib/siriCerveau.ts (et ce qu'il utilise) en un seul fichier, que l'iPhone lit avec
// JavaScriptCore sans ouvrir la page (ios/App/Partage/Cerveau.swift). Le fichier est gardé dans le dépôt ;
// tests/siriCerveau.test.mjs vérifie qu'il est à jour. À relancer quand une de ces règles change :
//     node scripts/siri_cerveau.mjs
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'
import { tablesSiri } from './langues-dico.mjs'

const RACINE = resolve(fileURLToPath(import.meta.url), '../..')
export const FICHIER = resolve(RACINE, 'ios/App/Partage/cerveau.js')

// lib/menus.ts et lib/cuisine.ts mêlent des calculs et l'écran : ici, seuls leurs calculs servent, React reste dehors
const sansReact = {
  name: 'sans-react',
  setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'vide', sideEffects: false }))
    b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: ['useCallback', 'useEffect', 'useMemo', 'useRef', 'useState', 'useSyncExternalStore'].map((h) => `export const ${h} = null`).join('\n') }))
  },
}

/** Les produits et les plats que l'appli connaît : Siri les redit dans la langue de chacun. */
async function produits() {
  const r = await build({
    stdin: { contents: "import { CATALOGUE } from './src/lib/courses'\nimport { ALLERGENES } from './src/lib/cuisine'\nimport { LES_RECETTES } from './src/lib/recettes'\nexport default [...CATALOGUE.map((f) => f.nom), ...LES_RECETTES.map((r) => r.nom), ...ALLERGENES.map((x) => x.label)]", resolveDir: RACINE, loader: 'ts' },
    bundle: true, write: false, plugins: [sansReact], format: 'esm', platform: 'neutral', logLevel: 'error', define: { 'import.meta.env': '{}' },
  })
  return (await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)).default
}
export async function fabriquer() {
  const tables = tablesSiri(await produits())
  const r = await build({
    stdin: {
      contents: `import { direEn, lireSiriEn } from './src/langues/siriLangue'
globalThis.lire = (demande, contexte) => JSON.stringify(lireSiriEn(JSON.parse(demande), JSON.parse(contexte)))
globalThis.dire = (texte, langue) => direEn(texte, JSON.parse(langue))`,
      resolveDir: RACINE,
      loader: 'ts',
    },
    bundle: true, write: false, minify: true, format: 'iife', platform: 'neutral', target: ['safari16'], charset: 'utf8', logLevel: 'error', legalComments: 'none',
    define: { 'import.meta.env': '{}' },
    plugins: [sansReact, { name: 'langues', setup(b) {
      b.onResolve({ filter: /^virtual:langues-siri$/ }, (a) => ({ path: a.path, namespace: 'langues' }))
      b.onLoad({ filter: /.*/, namespace: 'langues' }, () => ({ contents: JSON.stringify(tables), loader: 'json' }))
    } }],
  })
  return r.outputFiles[0].text
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = await fabriquer()
  writeFileSync(FICHIER, t)
  console.log(`${Math.round(t.length / 1024)} Ko`)
}
