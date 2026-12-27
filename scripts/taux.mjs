// Les taux du jour (src/lib/taux.json) : combien vaut un euro dans chaque monnaie que Nidoo connaît. Pour convertir le budget quand la maison
// change de monnaie, un ticket de vacances, et donner le prix des recettes ailleurs qu'en France. Source : @fawazahmed0/currency-api (domaine
// public, CC0), un fichier par jour sur jsDelivr. Aucun téléphone ne l'appelle : c'est la mise en ligne qui rapporte les taux (avec CI=1, avant
// la construction) ; sans réseau, ou si un taux semble faux, celui d'avant reste.
//     node scripts/taux.mjs           rapporte les taux du jour
//     node scripts/taux.mjs --si-ci   seulement pendant une mise en ligne (npm run build)
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const FICHIER = resolve(fileURLToPath(import.meta.url), '../../src/lib/taux.json'), RACINE = resolve(FICHIER, '../../..')
if (process.argv.includes('--si-ci') && !process.env.CI) process.exit(0)
const connues = [...readFileSync(resolve(RACINE, 'src/lib/devises.ts'), 'utf8').matchAll(/\b([A-Z]{3}): \{ s:/g)].map((x) => x[1]).filter((d) => d !== 'EUR')
let avant = { jour: '2000-01-01', taux: {} }
try { avant = JSON.parse(readFileSync(FICHIER, 'utf8')) } catch { /* la première fois */ }
try {
  const source = process.argv.find((a) => a.endsWith('.json'))
  const r = source ? JSON.parse(readFileSync(source, 'utf8')) : await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.min.json', { signal: AbortSignal.timeout(15000) }).then((x) => { if (!x.ok) throw new Error(String(x.status)); return x.json() })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.date) || r.date < avant.jour) throw new Error(`une date étonnante : ${r.date}`)
  const taux = {}
  for (const d of connues.sort()) {
    const t = Number(r.eur?.[d.toLowerCase()]), a = avant.taux[d]
    // (une monnaie ne triple pas entre deux mises en ligne : on garde alors le taux d'avant)
    const juste = Number.isFinite(t) && t > 0 && (!a || (t < a * 3 && t > a / 3))
    if (!juste && !a) throw new Error(`pas de taux pour ${d}`)
    taux[d] = juste ? Number(t.toPrecision(7)) : a
  }
  writeFileSync(FICHIER, JSON.stringify({ jour: r.date, taux }) + '\n')
  console.log(`Taux du ${r.date} : ${Object.keys(taux).length} monnaies`)
} catch (e) { console.log(`Taux gardés, ceux du ${avant.jour} (${e.message})`) }
