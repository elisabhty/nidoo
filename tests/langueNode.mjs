// Les tests qui parlent une autre langue : les modules TypeScript de src, et les dictionnaires comme vite les donne.
import { register } from 'node:module'
register('data:text/javascript,' + encodeURIComponent(`
import { readFileSync } from 'node:fs'
import { dictionnaire, recettesDites } from '${new URL('../scripts/langues-dico.mjs', import.meta.url)}'
export async function resolve(s, c, n) {
  if (/^virtual:(langue|recettes)[/]/.test(s)) return { url: s, shortCircuit: true }
  try { return await n(s, c) } catch (e) { if (s.startsWith('.')) for (const x of ['.ts', '.tsx', '/index.ts']) { try { return await n(s + x, c) } catch {} } throw e }
}
export async function load(u, c, n) {
  if (u.startsWith('virtual:recettes/')) return { format: 'module', source: 'export default ' + JSON.stringify(recettesDites(u.slice(17))), shortCircuit: true }
  if (u.startsWith('virtual:langue/')) return { format: 'module', source: 'export default ' + JSON.stringify(dictionnaire(u.slice(15))), shortCircuit: true }
  return u.endsWith('.json') ? { format: 'json', source: readFileSync(new URL(u)), shortCircuit: true } : n(u, c)
}`))
globalThis.document ??= { documentElement: {} }
export const parole = await import('../src/langues/parole.ts')
