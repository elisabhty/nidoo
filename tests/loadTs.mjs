import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { build } from 'esbuild'

// Un module qui mêle des calculs et des « hooks » (src/lib/menus.ts, cuisine.ts) : ici, seuls ses calculs sont testés ;
// un React vide suffit pour le charger (sans lui, « react » ne se trouve pas depuis une adresse data:).
const reactVide = {
  name: 'react-vide',
  setup(b) {
    b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'vide' }))
    b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({
      contents: "const non = () => { throw new Error('React est vide dans ce test') }\n" + ['useCallback', 'useEffect', 'useLayoutEffect', 'useRef', 'useState', 'useSyncExternalStore'].map((h) => `export const ${h} = non`).join('\n'),
    }))
  },
}

// Un petit paquet de données (la carte des fuseaux) : lu pour de vrai, une adresse data: ne sachant pas où est node_modules.
const embarquer = (noms) => ({
  name: 'embarquer',
  setup(b) {
    b.onResolve({ filter: /^@?[a-z]/ }, (a) => (noms.includes(a.path) ? { path: createRequire(import.meta.url).resolve(a.path) } : undefined))
  },
})

/** Compile un module TypeScript pur (et les modules du projet qu'il importe) avec esbuild, déjà fourni par Vite. */
export async function loadTs(path, { sansReact = false, paquets = [] } = {}) {
  const r = await build({
    entryPoints: [resolve(process.cwd(), path)],
    bundle: true,
    write: false,
    format: 'esm',
    // NIDOO_VIEUX=1 : comme sur un iPhone d'avant iOS 16.4 (avec --import tests/vieuxTelephone.mjs)
    target: process.env.NIDOO_VIEUX ? 'safari15' : 'es2022',
    platform: 'neutral',
    packages: 'external',
    plugins: [...(sansReact ? [reactVide] : []), ...(paquets.length ? [embarquer(paquets)] : [])],
    external: ['*.css'], // une feuille de style chargée à la demande (src/lib/maplibre.css) n'a rien à faire dans un test
    define: { 'import.meta.env': '{}' }, // (src/config.ts : pas de serveur dans un test)
    logLevel: 'silent',
  })
  return import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'))
}
