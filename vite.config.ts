import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { boites } from './scripts/boites.mjs'
import { recettesNidoo } from './scripts/recettes_widget_sql.mjs'
import { langues } from './scripts/langues-dico.mjs'

// La version de l'appli web : l'heure du commit, en chiffres (20261121104430). La même sur le site et dans l'appli
// iPhone construite depuis ce commit : c'est elle que la mise à jour à distance compare (src/lib/majDistance.ts).
const git = (cmd: string) => {
  try {
    return execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    return ''
  }
}
const chiffres = (d: Date) => Number(d.toISOString().slice(0, 19).replace(/[-T:]/g, ''))
const secondes = Number(git('log -1 --format=%ct'))
const VERSION = chiffres(secondes ? new Date(secondes * 1000) : new Date())
// Ce que Siri lit pour comprendre (scripts/siri_cerveau.mjs) : publié avec la page, l'appli le donne à l'iPhone quand il change.
const cerveau = readFileSync(new URL('./ios/App/Partage/cerveau.js', import.meta.url), 'utf8')
const CERVEAU = createHash('sha256').update(cerveau).digest('hex').slice(0, 12)
const APP_STORE = (JSON.parse(readFileSync(new URL('./src/lib/appStore.json', import.meta.url), 'utf8')) as { id: string }).id
const COMMIT = git('rev-parse --short HEAD') || 'local'

// base relative : marche sur GitHub Pages (/nidoo/) comme dans Capacitor
export default defineConfig({
  base: './',
  define: { __NIDOO_VERSION__: JSON.stringify(VERSION), __NIDOO_COMMIT__: JSON.stringify(COMMIT), __NIDOO_CERVEAU__: JSON.stringify(CERVEAU) },
  plugins: [
    // la ponctuation française ne passe jamais seule à la ligne (src/lib/typo/insecable.ts)
    react({ jsxImportSource: '/src/lib/typo' }),
    tailwindcss(),
    // les autres langues : un dictionnaire chacune, chargé seulement si on la parle (src/langues)
    langues(),
    // le bandeau d'Apple en haut des liens, dès que l'appli est sur l'App Store (src/components/bandeauAppli.tsx)
    { name: 'nidoo-app-store', transformIndexHtml: () => (APP_STORE ? [{ tag: 'meta', attrs: { name: 'apple-itunes-app', content: `app-id=${APP_STORE}` }, injectTo: 'head' as const }] : []) },
    {
      name: 'nidoo-version',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'nidoo-version.json', source: JSON.stringify({ version: VERSION, commit: COMMIT }) })
        // Les plats sont déjà dans l’application. Le widget associe le nom fourni par le serveur à l’image locale.
        const plats = recettesNidoo().map(({ nom, id }: { nom: string; id: string }) => [nom, id])
        this.emitFile({ type: 'asset', fileName: 'art/plats/widget.json', source: JSON.stringify(Object.fromEntries(plats)) })
        this.emitFile({ type: 'asset', fileName: 'siri/cerveau.js', source: cerveau })
      },
    },
  ],
  // les tailles des boîtes, écrites aussi pour les iPhone d'avant iOS 16
  css: { postcss: { plugins: [boites()] } },
  // la page de l'autre parent (enfant.html), celle qui vérifie un document (verifier.html), et la fiche confiée à quelqu'un (partage.html) : à part, sans l'appli
  build: { rollupOptions: { input: { index: 'index.html', enfant: 'enfant.html', verifier: 'verifier.html', partage: 'partage.html' } } },
  // le travailleur de la carte (MapLibre, « Où est la famille ») : un seul fichier, en module
  worker: { format: 'es' },
  // (les films des guides s'écrivent pendant qu'on filme, scripts/demo_ecrans.py : la page ne doit pas se recharger à chaque prise)
  server: { host: '0.0.0.0', allowedHosts: ['terminal.local'], watch: { ignored: ['**/demos/**', '**/public/art/demo/**', '**/src/lib/demosPlans.json'] } },
})
