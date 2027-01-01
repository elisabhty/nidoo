// Les mots des courses dans les autres langues que la correction des fautes, en français, prenait pour des fautes (l'essai international
// du 1er janv. : une famille qui écrit en espagnol sur un téléphone en français voyait « Jabón » devenir « Jambon », « Seife » « Seize »,
// « Chicken breast » « Chicken brest »). Relit src/langues/textes/courses.tsv et les autres noms de src/langues/lexique.ts ; écrit
// src/lib/motsAilleurs.ts. À relancer quand un produit ou sa traduction change : node scripts/courses-ailleurs.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { loadTs } from '../tests/loadTs.mjs'

const SORTIE = 'src/lib/motsAilleurs.ts', verifier = process.argv.includes('--verifier')
const ENTETE = `// Fabriqué par scripts/courses-ailleurs.mjs : ne pas corriger à la main.
// Des mots de courses en anglais, espagnol, portugais, italien et allemand qui ressemblent à un mot français : ce ne sont pas des fautes.
`
const ecrire = (l) => `${ENTETE}export const MOTS_AILLEURS =\n  '${l.join(' ')}'\n`
/** Ce qu'on écrit vraiment sur une liste, et que le catalogue ne traduit pas tel quel. */
const PLUS = {
  'Bougies': 'candles candele velas kerzen', 'Fil dentaire': 'floss', 'Côtes de porc': 'chops', 'Saucisse': 'sausage sausages salsiccia wurst', 'Éponges': 'sponges spugne esponjas', 'Piles': 'batteries batterien', 'Mouchoirs': 'tissues',
  'Gâteaux': 'galletas biscoitos biscotti kekse', 'Couches': 'panales pannolini fraldas windeln', 'Bière': 'cerveza cervezas cerveja cervejas birra', 'Boudin noir': 'morcilla', 'Savon': 'jabon jabones sabao sapone seife seifen', 'Salade': 'salat ensalada insalata',
  'Jus': 'succo succhi jugo jugos', 'Poisson': 'fisch pescado pesce peixe', 'Pêches': 'pesche peaches', 'Lait': 'leche', 'Huile': 'aceite', 'Farine': 'harina farinha', 'Haricots': 'frijoles feijao fagioli', 'Jambon': 'jamon jamones', 'Citrons': 'limones limoni',
}
const noms = readFileSync('src/langues/textes/courses.tsv', 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => { const [fr, ...t] = l.split('\t'); return t.map((x, i) => [x, fr, i]).filter(([x]) => x) })
for (const [, l] of readFileSync('src/langues/lexique.ts', 'utf8').matchAll(/'((?:[^'=|]+=[^'=|]+\|)+[^'=|]+=[^'=|]+)'/g)) for (const x of l.split('|')) { const [a, fr] = x.split('='); noms.push([a, fr, -1]) }
for (const [fr, l] of Object.entries(PLUS)) for (const x of l.split(' ')) noms.push([x, fr, -1])

/** Un tour : les mots qu'on corrige encore à tort. (Un mot protégé peut en laisser voir un autre : on refait jusqu'à ce qu'il n'y en ait plus.) */
async function encore() {
  const { corrigerArticle, cle, memeArticle } = await loadTs('src/lib/courses.ts'), { plat, fautes } = await loadTs('src/lib/orthographe.ts')
  const mots = new Set(), justes = new Set(), paires = new Set()
  for (const [nom, fr] of noms) {
    const bon = corrigerArticle(nom), a = plat(nom).split(' '), b = plat(bon).split(' '), vrai = plat(fr).split(' ')
    if (cle(bon) === cle(nom)) continue
    // (« Caffè » corrigé en « Café », « alcohol » en « alcool » : c'est bien ça, et c'est aussi une faute qu'on fait en français)
    if (memeArticle(bon, fr)) { if (a.length === 1) justes.add(a[0]); continue }
    if (a.length !== b.length) for (const m of a) { if (m.length > 3) mots.add(m) }
    else a.forEach((m, i) => { if (m !== b[i] && !vrai.some((v) => v === b[i] || `${v}s` === b[i] || v === `${b[i]}s`)) mots.add(m) })
  }
  // deux produits d'une même langue pris l'un pour l'autre (« Pesce », le poisson, et « Pesche », les pêches)
  for (const l of new Set(noms.map((x) => x[2]))) {
    const ceux = noms.filter((x) => x[2] === l).map(([n, fr]) => ({ n, fr, p: plat(n) }))
    ceux.forEach((x, i) => { for (const y of ceux.slice(i + 1)) if (cle(x.n) !== cle(y.n) && Math.abs(x.p.length - y.p.length) < 3 && fautes(x.p, y.p) && !memeArticle(x.fr, y.fr) && memeArticle(x.n, y.n)) {
      const a = x.p.split(' '), b = y.p.split(' ')
      a.forEach((m, k) => { if (m !== b[k]) (paires.add(m), paires.add(b[k]), mots.add(m), mots.add(b[k])) })
    } })
  }
  return [...mots].filter((m) => !justes.has(m) || paires.has(m))
}

if (verifier) {
  const l = await encore()
  if (l.length) { console.error(`${l.length} mots d’ailleurs encore corrigés : ${l.slice(0, 12).join(', ')}`); process.exit(1) }
  console.log('mots d’ailleurs : à jour')
} else {
  const tous = new Set()
  writeFileSync(SORTIE, ecrire([]))
  for (let n = 0; n < 6; n++) {
    const l = await encore()
    if (!l.length) break
    for (const m of l) tous.add(m)
    writeFileSync(SORTIE, ecrire([...tous].sort()))
  }
  console.log(`${tous.size} mots d’ailleurs`)
}
