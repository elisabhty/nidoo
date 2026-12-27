// Le « cerveau » de Siri : src/lib/siriCerveau.ts (et ce qu'il utilise) en un seul fichier, que l'iPhone lit avec
// JavaScriptCore sans ouvrir la page (ios/App/Partage/Cerveau.swift). Le fichier est gardé dans le dépôt ;
// tests/siriCerveau.test.mjs vérifie qu'il est à jour. À relancer quand une de ces règles change :
//     node scripts/siri_cerveau.mjs
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { writeFileSync } from 'node:fs'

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

export async function fabriquer() {
  const r = await build({
    stdin: {
      contents: `import { lireSiri } from './src/lib/siriCerveau'
globalThis.lire = (demande, contexte) => JSON.stringify(lireSiri(JSON.parse(demande), JSON.parse(contexte)))`,
      resolveDir: RACINE,
      loader: 'ts',
    },
    bundle: true, write: false, minify: true, plugins: [sansReact], format: 'iife', platform: 'neutral', target: ['safari16'], charset: 'utf8', logLevel: 'error', legalComments: 'none',
    define: { 'import.meta.env': '{}' },
  })
  return r.outputFiles[0].text
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = await fabriquer()
  writeFileSync(FICHIER, t)
  console.log(`${Math.round(t.length / 1024)} Ko`)
}
