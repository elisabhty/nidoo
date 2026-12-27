// Les textes de l'iPhone (widgets, activités, Siri) dans chaque langue, à partir des mêmes dictionnaires que l'appli.
// `node scripts/langues-swift.mjs` écrit :
//   ios/App/Partage/langue-<langue>.json      ce que le code Swift dit lui-même (Langue.swift), et ce que Siri connaît d'avance
//                                             (« ‡Termin » : garde sa majuscule au milieu d'une phrase)
//   ios/App/App/Localizable.xcstrings, NidooWidgets/Localizable.xcstrings   les titres que l'iPhone cherche tout seul
//   ios/App/App/InfoPlist.xcstrings           les demandes d'autorisation
//   ios/App/App/<langue>.lproj/AppShortcuts.strings et AppIntentVocabulary.plist   les phrases de Siri
// `--manques` : les textes français du Swift sans traduction (et rien n'est écrit). `--verifier` : tout est-il à jour ?
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { COLONNES, DOSSIER, dictionnaire, lignes, tablesSiri } from './langues-dico.mjs'

const IOS = resolve(fileURLToPath(import.meta.url), '../../ios/App')
const DOSSIERS = ['NidooWidgets', 'NidooSiri', 'Partage', 'App', 'NidooPartager']
const fichiers = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? fichiers(p) : p.endsWith('.swift') ? [p] : [] })

/** Les chaînes d'un fichier Swift, chaque « \(…) » devenu {0}, {1}… ; les commentaires et les « "…" » dans une interpolation sont suivis. */
export function chaines(src) {
  const l = []
  let i = 0
  const chaine = () => {   // src[i] est le guillemet ouvrant
    const triple = src.startsWith('"""', i), debut = i
    i += triple ? 3 : 1
    let t = '', n = 0
    for (;;) {
      if (i >= src.length) return
      if (triple ? src.startsWith('"""', i) : src[i] === '"') { i += triple ? 3 : 1; break }
      if (src[i] === '\\') {
        if (src[i + 1] === '(') {
          i += 2; let p = 1
          while (p && i < src.length) { if (src[i] === '"') { chaine(); continue } if (src[i] === '(') p++; if (src[i] === ')') p--; i++ }
          t += `{${n++}}`; continue
        }
        if (src.startsWith('\\u{', i)) { const f = src.indexOf('}', i); t += String.fromCodePoint(parseInt(src.slice(i + 3, f), 16)); i = f + 1; continue }
        t += src[i + 1] === 'n' ? '\n' : src[i + 1]; i += 2; continue
      }
      t += src[i++]
    }
    l.push({ t: triple ? t.replace(/^\n/, '').replace(/\n[ \t]*$/, '').replace(/\n[ \t]+/g, '\n') : t, ligne: src.slice(0, debut).split('\n').length, avant: src.slice(Math.max(0, debut - 60), debut) })
  }
  while (i < src.length) {
    if (src.startsWith('//', i)) { i = src.indexOf('\n', i); if (i < 0) break; continue }
    if (src.startsWith('/*', i)) { i = src.indexOf('*/', i) + 2; continue }
    if (src[i] === '"') { chaine(); continue }
    i++
  }
  return l
}
const normal = (t) => t.replace(/[\s\u00a0\u202f]+/g, ' ').replace(/'/g, '’').trim()
const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1), min = (t) => t.charAt(0).toLowerCase() + t.slice(1)
/** Un texte à lire (pas une clé, une adresse ou un nom d'image). */
const lisible = (t) => { const nu = t.replace(/\{\d+\}/g, ' '); return /[a-zà-ÿ]{2}/i.test(nu) && !/^[a-z0-9_\-./:?=&%#|{}+*\\[\]^$(),]+$/.test(t) && !/^[A-Z][A-Za-z]+[A-Z][A-Za-z.]*$/.test(t) && !/https?:|\.(?:png|webp|json|ttf|fill|circle)\b|^[a-z]+\.[a-z.0-9]+$|SF|=eq|select=|Bearer|application\/|charset|yyyy|HH:mm/.test(t) }
export function textesSwift() {
  const vus = new Map()
  for (const d of DOSSIERS) for (const f of fichiers(`${IOS}/${d}`)) for (const { t, ligne, avant } of chaines(readFileSync(f, 'utf8'))) {
    const n = normal(t)
    // (« jours », « dans » : un mot tout en minuscules est souvent une clé ; il compte s'il est au dictionnaire)
    if (!(lisible(n) || /^[a-z]{3,}$/.test(n)) || /(?:Art|Image|systemName: ?|custom|kind: ?|forKey: ?|named: ?|NSLog|print|Logger)\(?"?$/.test(avant.trimEnd()) || /(?:systemName|systemImage|forKey|kind|named|forResource|withExtension|suiteName|identifier): $/.test(avant)) continue
    if (!vus.has(n)) vus.set(n, `${f.slice(IOS.length + 1)}:${ligne}`)
  }
  return vus
}
const tsv = (f) => readFileSync(resolve(DOSSIER, '..', f), 'utf8').split('\n').filter((x) => x && !x.startsWith('#')).map((x) => x.split('\t'))
/** Le portugais est écrit deux fois : « pt » (l'iPhone de Lisbonne le prend aussi) et « pt-BR » (celui que Siri connaît). */
const LPROJ = { en: ['en'], es: ['es'], pt: ['pt', 'pt-BR'], it: ['it'], de: ['de'] }

const module = async (contents) => {
  const r = await build({ stdin: { contents, resolveDir: resolve(IOS, '../..'), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'neutral', logLevel: 'error', define: { 'import.meta.env': '{}' } })
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)
}
/** Les produits et les plats que l'appli connaît (les widgets les affichent, Siri les redit). */
const produits = async () => (await module("import { CATALOGUE } from './src/lib/courses'\nimport { LES_RECETTES } from './src/lib/recettes'\nexport default [...CATALOGUE.map((f) => f.nom), ...LES_RECETTES.map((r) => r.nom)]")).default

/** « une mangue, des bananes, du lait » (ArticleCourant, SiriRaccourcis.swift) dans une autre langue : « a mango », « bananas », « milk ». */
function articles(l, d) {
  const src = readFileSync(`${IOS}/App/SiriRaccourcis.swift`, 'utf8'), a = src.indexOf('une mangue, des bananes')
  const fr = src.slice(a, src.indexOf('"""', a)).replace(/\\\n/g, ' ').split(',').map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean)
  return [...new Set(fr.map((x) => {
    const un = /^une? /.test(x), n = maj(x.replace(/^(?:une? |des |du |de la |de l’)/, '')), t = d[n] ?? d[min(n)] ?? d[n.replace(/s$/, '')] ?? d[min(n).replace(/s$/, '')]
    if (!t) return null
    const bas = l === 'de' ? t : min(t)
    return l === 'en' && un ? `${/^[aeiou]/i.test(bas) ? 'an' : 'a'} ${bas}` : bas
  }).filter(Boolean))]
}
/** `francais` : pour les clés qui ne sont pas du français (« NSCameraUsageDescription ») ; sans elle, l'iPhone affichait la clé elle-même. */
const catalogue = (cles, col, francais) => JSON.stringify({
  sourceLanguage: 'fr', version: '1.0',
  strings: Object.fromEntries(cles.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, c]) => [k, {
    extractionState: 'manual',
    localizations: Object.fromEntries([...(francais ? [['fr', { stringUnit: { state: 'translated', value: francais(k) } }]] : []), ...COLONNES.flatMap((l, i) => LPROJ[l].map((x) => [x, { stringUnit: { state: 'translated', value: c[i + col] } }]))]),
  }])),
}, null, 2) + '\n'

export async function fabriquer() {
  const textes = textesSwift(), sorties = {}, listes = JSON.parse(readFileSync(resolve(DOSSIER, '../siri-listes.json'), 'utf8'))
  const { apprendreNoms, sansMajuscule } = await module("export * from './src/langues/majuscules'")
  apprendreNoms(dictionnaire('de')['#noms'])
  // (« vendredi » dans le Swift, « Vendredi » au dictionnaire : la traduction prend la majuscule qu'il faut)
  const table = tablesSiri(await produits()), a = (d, t, l = 'es') => d[t] ?? (d[maj(t)] !== undefined ? sansMajuscule(d[maj(t)], l) : d[min(t)] !== undefined ? maj(d[min(t)]) : undefined)
  const gardees = lignes().filter(({ f }) => f === 'complements.tsv' || f === 'liaisons.tsv').map(({ c }) => c[0].replace(/\\n/g, '\n'))
  COLONNES.forEach((l, i) => {
    const d = dictionnaire(l), s = {}
    // les mots qu'une tâche ou un rendez-vous reprend tels quels (« Dentiste », « Piscine », « Faire les lits »)
    // et les petites phrases à trous (« Appeler {0} »)
    for (const [k, v] of Object.entries(d)) if (k.length <= (k.includes('{0}') ? 34 : 24) && v && !/[|#]/.test(k)) s[normal(k)] = v
    for (const c of table.lignes) if (c[i + 1]) s[normal(c[0])] = c[i + 1]
    for (const k of gardees) if (!k.includes('|') && d[k]) s[normal(k)] = d[k]
    for (const [t] of textes) { const x = a(d, t, l); if (x !== undefined) s[t] = x }
    const L = listes[l]
    Object.assign(s, { '#questions': L.questions.join('|'), '#gestes': L.gestes.map((x) => x.join('=')).join('|'), '#rdv': L.rdv.join('|'), '#rdvDit': L.rdvDit, '#attentions': L.attentions.join('|'), '#listes': L.listes.join('|'), '#famille': L.famille.join('|'), '#articles': articles(l, d).join('|') })
    sorties[`Partage/langue-${l}.json`] = JSON.stringify(Object.fromEntries(Object.entries(s).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => [k, /^[A-ZÀ-Ý]/.test(k) && /^\p{Lu}/u.test(v) && sansMajuscule(v, l) === v ? `‡${v}` : v])), null, 0) + '\n'
  })
  // les titres : ceux des raccourcis pour l'appli, la galerie et les réglages pour les widgets
  const iphone = tsv('iphone.tsv'), connus = new Set(iphone.map((c) => c[0]))
  sorties['App/Localizable.xcstrings'] = catalogue(iphone.map((c) => [c[0], c]), 1)
  const D = COLONNES.map((l) => dictionnaire(l)), galerie = new Map()
  for (const f of fichiers(`${IOS}/NidooWidgets`)) for (const m of readFileSync(f, 'utf8').matchAll(/(?:LocalizedStringResource = |IntentDescription\(|configurationDisplayName\(|\.description\(|title: |TypeDisplayRepresentation = |: DisplayRepresentation\(title: |\.\w+: )"((?:[^"\\]|\\.)+)"/g)) {
    const t = m[1], c = D.map((d, i) => a(d, normal(t), COLONNES[i]))
    if (c.every(Boolean)) galerie.set(t, c)
    else if (/[à-ÿ’ ]/.test(t) && !/\\\(/.test(t) && !connus.has(t)) sorties['!manques'] = [...(sorties['!manques'] ?? []), t]
  }
  sorties['NidooWidgets/Localizable.xcstrings'] = catalogue([...galerie], 0)
  // (le français est dans Info.plist : on le redit dans le catalogue, sinon fr.lproj reçoit le nom de la clé ; Apple, 27 déc., 90738)
  const plist = readFileSync(`${IOS}/App/Info.plist`, 'utf8'), enClair = (x) => x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
  sorties['App/InfoPlist.xcstrings'] = catalogue(tsv('autorisations.tsv').map((c) => [c[0], c]), 1, (k) => {
    const m = new RegExp(`<key>${k}</key>\\s*<string>([^<]+)</string>`).exec(plist)
    if (!m) throw new Error(`${k} : pas de texte français dans Info.plist`)
    return enClair(m[1])
  })
  // les phrases
  const phrases = tsv('siri-phrases.tsv'), echappe = (x) => x.replace(/"/g, '\\"')
  COLONNES.forEach((l, i) => { for (const x of LPROJ[l]) {
    sorties[`App/${x}.lproj/AppShortcuts.strings`] = `/* node scripts/langues-swift.mjs (src/langues/siri-phrases.tsv) */\n${phrases.map((c) => `"${echappe(c[0])}" = "${echappe(c[i + 1])}";`).join('\n')}\n`
    const v = listes[l].exemples, xml = (y) => y.replace(/&/g, '&amp;')
    sorties[`App/${x}.lproj/AppIntentVocabulary.plist`] = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n\t<key>IntentPhrases</key>\n\t<array>\n${Object.entries(v).map(([k, e]) => `\t\t<dict>\n\t\t\t<key>IntentName</key>\n\t\t\t<string>${k}</string>\n\t\t\t<key>IntentExamples</key>\n\t\t\t<array>\n${e.map((y) => `\t\t\t\t<string>${xml(y)}</string>\n`).join('')}\t\t\t</array>\n\t\t</dict>\n`).join('')}\t</array>\n</dict>\n</plist>\n`
  } })
  return sorties
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const francais = (t) => /[àâçéèêëîïôùûœ’«]/i.test(t) || /\b(?:le|la|les|un|une|des|du|de|et|ton|ta|tes|dans|avec|sur|ce|pour|est|pas|en|au|à|rien|jour|jours|nuit|maison|demain|hier|ouvre|ajoute|touche)\b/i.test(t) || /^[A-ZÀ-Ý][a-zà-ÿ]+(?: [a-zà-ÿ]+)*$/.test(t)
  if (process.argv.includes('--manques')) {
    const en = dictionnaire('en'), dits = new Set([...tsv('siri.tsv'), ...tsv('iphone.tsv')].map((c) => c[0]))
    for (const [t, ou] of textesSwift()) if (en[t] === undefined && en[maj(t)] === undefined && en[min(t)] === undefined && !dits.has(t) && francais(t)) console.log(`${ou}\t${t.replace(/\n/g, '\\n')}`)
    process.exit()
  }
  const { '!manques': manques, ...sorties } = await fabriquer()
  if (manques) console.log('galerie sans traduction :', manques)
  let vieux = 0
  for (const [f, t] of Object.entries(sorties)) {
    const p = `${IOS}/${f}`
    if (existsSync(p) && readFileSync(p, 'utf8') === t) continue
    if (process.argv.includes('--verifier')) { console.log(`à refaire : ${f}`); vieux++; continue }
    mkdirSync(resolve(p, '..'), { recursive: true })
    writeFileSync(p, t)
    console.log(`${f} (${Math.round(t.length / 1024)} Ko)`)
  }
  if (vieux) process.exit(1)
}
