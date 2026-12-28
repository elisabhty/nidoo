// Le widget « À faire » réglé sur « Tout » : « Voir les 5 autres dans NIDOO » ouvrait l'agenda (28 déc.).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const dossier = await mkdtemp(join(tmpdir(), 'nidoo-autres-'))
await build({ entryPoints: ['src/lib/demandes.ts'], outfile: join(dossier, 'b.mjs'), bundle: true, format: 'esm', platform: 'node', logLevel: 'silent', external: ['react'], banner: { js: '' }, plugins: [{ name: 'sans-react', setup: (b) => { b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'vide' })); b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: 'export const useEffect=()=>{},useRef=(x)=>({current:x}),useState=(x)=>[x,()=>{}],useMemo=(f)=>f(),useCallback=(f)=>f,useLayoutEffect=()=>{}' })) } }] })
const { demandeDuChemin, segmentDemande } = await import(pathToFileURL(join(dossier, 'b.mjs')))
await rm(dossier, { recursive: true, force: true })

const chose = (kind, done = false) => ({ kind, done })

test('« Tout » ouvre les tâches, ou les courses quand il ne reste qu’elles, jamais l’agenda', () => {
  const d = demandeDuChemin('organiser')
  assert.equal(segmentDemande(d, [chose('tache'), chose('course')]), 'tache')
  assert.equal(segmentDemande(d, [chose('course')]), 'course')
  assert.equal(segmentDemande(d, [chose('tache', true), chose('course')]), 'course')
  assert.equal(segmentDemande(d, []), 'tache')
})

test('les autres chemins des widgets n’ont pas changé', () => {
  const items = [chose('course')]
  for (const [chemin, seg] of [['afaire', 'tache'], ['courses', 'course'], ['repas', 'repas'], ['agenda', 'agenda'], ['agenda/e1/y-aller', 'agenda'], ['budget/maison', 'budget']]) assert.equal(segmentDemande(demandeDuChemin(chemin), items), seg, chemin)
})

test('le widget envoie bien ce chemin, et l’onglet Organiser s’en sert', async () => {
  assert.match(await readFile('ios/App/NidooWidgets/VuesOrganisation.swift', 'utf8'), /e\.liste == "tout" \? "organiser" : "afaire"/)
  assert.match(await readFile('src/screens/Organize.tsx', 'utf8'), /seg: segmentDemande\(recue, state\.items\)/)
})
