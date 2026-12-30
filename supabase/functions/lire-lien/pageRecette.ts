// Ce qu'une page de recette dit d'elle-même, même écrite de travers (Elisa, 16 déc. : « si on met une recette, est-ce qu'il
// reprend bien les ingrédients ? »). Les sites ne rangent pas tous leur recette pareil : un JSON avec une virgule en trop,
// les ingrédients en un seul texte, d'anciens noms de champs, des microdonnées, ou rien du tout — et la recette tout en
// bas d'un long article. tests/pageRecette.test.mjs : une page par façon de faire.
type Objet = Record<string, unknown>

const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ecirc: 'ê', ocirc: 'ô', icirc: 'î', iuml: 'ï', acirc: 'â', ucirc: 'û', ugrave: 'ù', euro: '€', oelig: 'œ', OElig: 'Œ', Eacute: 'É', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', ndash: '–', mdash: '—', times: '×' }
export const decoder = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m
    }
    return ENTITES[e] ?? ENTITES[e.toLowerCase()] ?? m
  })
/** Du HTML en lignes de texte. */
const enLignes = (html: string) =>
  decoder(html.replace(/<(script|style|noscript|svg|template|iframe|head|nav|footer|select|button)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|li|h[1-6]|div|tr|dd|dt|section|article)>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\f\r\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim()

/** Un bloc JSON-LD, réparé quand il est mal formé : commentaires autour, retours à la ligne dans les textes, virgule en trop. */
export function lireJson(brut: string): unknown {
  const t = brut.replace(/^\s*(?:<!--|\/\*\s*<!\[CDATA\[\s*\*\/|<!\[CDATA\[|\/\/\s*<!\[CDATA\[)/, '').replace(/(?:-->|\/\*\s*\]\]>\s*\*\/|\/\/\s*\]\]>|\]\]>)\s*;?\s*$/, '').trim().replace(/;$/, '')
  try {
    return JSON.parse(t)
  } catch {
    // deno-lint-ignore no-control-regex
    return JSON.parse(t.replace(/"(?:[^"\\]|\\[\s\S])*"/g, (x) => x.replace(/[\u0000-\u001f]+/g, ' ')).replace(/,\s*([\]}])/g, '$1'))
  }
}
/** Tous les objets JSON-LD de la page, à plat. */
export function donnees(html: string): Objet[] {
  const out: Objet[] = []
  const aplatir = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(aplatir)
    else if (x && typeof x === 'object') {
      const o = x as Objet
      out.push(o)
      for (const k of ['@graph', 'mainEntity', 'hasVariant']) if (o[k]) aplatir(o[k])
    }
  }
  for (const m of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      aplatir(lireJson(m[1]))
    } catch {
      /* illisible pour de bon : le texte de la page prendra le relais */
    }
  }
  return out
}
/** « Recipe », « http://schema.org/Recipe », ou une liste de types. */
export const estDeType = (o: Objet, t: string) => [o['@type']].flat().some((x) => typeof x === 'string' && (x.split(/[/#:]/).pop() ?? '').toLowerCase() === t.toLowerCase())

const lignesDe = (x: unknown, max: number): string[] => {
  if (typeof x === 'string') return enLignes(x).split('\n').map((l) => l.replace(/^[\s•\-–*·▢☐]+/, '').trim().slice(0, max)).filter(Boolean)
  if (Array.isArray(x)) return x.flatMap((y) => lignesDe(y, max))
  if (x && typeof x === 'object') {
    const o = x as Objet
    // une section (« Pour la pâte ») ou une étape ; certains sites n'écrivent l'étape que dans son nom
    if (!o.itemListElement) return lignesDe(o.text ?? o.name ?? o.item ?? '', max)
    const pas = lignesDe(o.itemListElement, max), titre = typeof o.name === 'string' ? enLignes(o.name).replace(/\s*:\s*$/, '') : ''
    // (deux préparations : « Mélange » tout seul ne dit pas quoi. Le titre d'une section se dit devant sa première étape)
    return pas.length && /^(?:pour |la |le |les |l['’]|for the |the )/i.test(titre) && titre.length < 50 ? [`${titre} : ${pas[0]}`, ...pas.slice(1)] : pas
  }
  return []
}
/** Les valeurs d'un itemprop dans la page (les microdonnées), du HTML de chaque balise. */
const microdonnees = (html: string, prop: string): string[] =>
  [...html.matchAll(new RegExp(`<(\\w+)\\b[^>]*\\bitemprop\\s*=\\s*["']?${prop}\\b["']?[^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi'))].map((m) => m[2])

export type RecettePage = { nom: string; ingredients: string[]; etapes: string[]; parts: string; objet: Objet | undefined }
/** La recette telle que la page la range ; des listes vides quand elle ne le fait pas. */
export function recetteDeLaPage(html: string, objets: Objet[] = donnees(html)): RecettePage {
  // plusieurs recettes sur la page (des suggestions) : celle qui en dit le plus
  const toutes = objets.filter((x) => estDeType(x, 'Recipe'))
  const o = toutes.sort((a, b) => JSON.stringify(b).length - JSON.stringify(a).length)[0]
  let ingredients = lignesDe(o?.recipeIngredient ?? o?.ingredients, 160)
  // (un seul texte, séparé par des virgules ou des points-virgules)
  if (ingredients.length === 1 && /[,;].*[,;]/.test(ingredients[0])) ingredients = ingredients[0].split(/;|,(?!\d)(?![^()]*\))/).map((x) => x.trim()).filter(Boolean)
  if (!ingredients.length) ingredients = microdonnees(html, '(?:recipeIngredient|ingredients)').flatMap((x) => lignesDe(x, 160))
  let etapes = lignesDe(o?.recipeInstructions, 4000)
  if (!etapes.length) etapes = microdonnees(html, 'recipeInstructions').flatMap((x) => lignesDe(x, 4000))
  const parts = [o?.recipeYield ?? o?.yield].flat().map((x) => (typeof x === 'string' || typeof x === 'number' ? String(x) : '')).find((x) => /\d/.test(x)) ?? ''
  return { nom: typeof o?.name === 'string' ? o.name : '', ingredients: ingredients.slice(0, 60), etapes: etapes.slice(0, 60), parts: parts.slice(0, 60), objet: o }
}

/** Le texte de la page, là où il compte : autour des ingrédients quand il y en a (sur un blog, la recette arrive après des
 *  pages de récit), sinon depuis le début. */
export function texteUtile(html: string, max = 7000): string {
  const t = enLignes(html)
  if (t.length <= max) return t
  // un titre « Ingrédients » : une ligne courte, suivie de quantités ; le sommaire en haut de la page n'en a pas
  let mieux = -1, note = 0
  for (const m of t.matchAll(/(?:^|\n)[^\n]{0,40}\bingr[ée]dients?\b[^\n]{0,60}(?=\n)/gi)) {
    const suite = t.slice(m.index, m.index + 1200)
    const n = (suite.match(/(?:^|\n)[^\n]{0,6}(?:\d|½|¼|¾|une?\b)[^\n]{0,80}/gi) ?? []).length
    if (n > note) (note = n, mieux = m.index)
  }
  if (mieux < 0) return t.slice(0, max)
  const debut = t.slice(0, 500)
  return `${debut}\n[…]\n${t.slice(Math.max(0, mieux - 700), mieux - 700 + max - 520)}`
}


/** Un article « Menu de la semaine » : les plats sont souvent les liens sous les titres Lundi, Mardi…,
 *  pas une recette JSON-LD. Uniquement les intitulés de recettes réellement présents, sur au moins trois jours.
 *  Pas de menus de restaurants (traités séparément), ni d'éléments de navigation ou de prix devinés. */
export type IdeeMenu = { nom: string; jour?: number; repas?: 'midi' | 'soir' }
const cheminRecette = (u: URL) => !/^\/recipes\/\d+\//i.test(u.pathname) && /\/(?:recettes?|recipes?|recetas?(?:-[\w-]+)?|videos-recetas|postres|curso-de-cocina)\/[^/]+|\/recetario\/[^/]*receta[^/]*$|[-/]recipe-\d+\/?$/i.test(u.pathname)
export function menuDeLaPage(html: string, titre: string, lien: URL): IdeeMenu[] {
  const entete = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)
  const titreArticle = entete ? enLignes(entete[1]).replace(/\n/g, ' ') : titre
  const listeAnnoncee = [titreArticle, titre].map(x => x.match(/\b(\d{1,2})\s+(?:[\p{L},-]+\s+){0,3}(?:recettes|repas|plats|d[îi]ners|dinners|meals|recipes|lunches|id[ée]es|propositions|men[uú]s)\b/iu)).find(Boolean)
  const nombre = Number(listeAnnoncee?.[1] ?? 0)
  const collection = nombre >= 3 && nombre <= 28 && /recettes?|repas|plats?|d[îi]ners?|meal|dinners?|recipes?|lunches?|men[uú]s?|batchcooking/i.test(titreArticle+' '+titre)
  if (!collection && !/(?:menu[s]? (?:de la )?semaine|menu[s]? hebdomadaire[s]?|id[ée]es? de repas|weekly meal plan|men[uú] (?:semanal|de la semana)|\b\d{1,2}\s+(?:recettes?|repas|plats?|d[îi]ners?)\b[^.!?]{0,100}\b(?:semaine|jours?)\b|\b\d{1,2}\s+(?:dinners?|meals?|recipes?|lunches?)\b[^.!?]{0,100}\b(?:week|days?)\b)/i.test(titre)) return []
  const memeSite = (u:URL) => u.hostname.replace(/^www\./,'') === lien.hostname.replace(/^www\./,'') && u.pathname !== lien.pathname
  const liensDe = (bloc:string) => [...bloc.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].flatMap(a=>{
    let u:URL;try{u=new URL(decoder(a[1]),lien)}catch{return []}
    return memeSite(u)&&cheminRecette(u) ? [{u,nom:enLignes(a[2]).replace(/\n/g,' ').trim()}] : []
  })
  // Un recueil mensuel peut intégrer une recette de base en JSON-LD. Les menus annoncés
  // sont distincts : prendre les plats principaux réellement nommés, sans leur attribuer de semaine inventée.
  if(collection && /\bmen[uú]s?\b.*\b(?:mes|mois|month)\b/i.test(titreArticle)) {
    const plats=[...html.matchAll(/<li\b[^>]*>\s*<strong>\s*(?:Segundo plato|Plat principal|Main course)\s*<\/strong>([\s\S]*?)<\/li>/gi)].flatMap(x=>{
      const a=liensDe(x[1])[0];return a&&a.nom.length>=3 ? [{nom:a.nom}] : []
    })
    if(plats.length===nombre)return plats
  }
  const jours = /^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)(?:\s*[:–—-]\s*[^\n]{3,110})?$/i
  const jourDe = (x: string) => ['lundi monday lunes','mardi tuesday martes','mercredi wednesday miercoles','jeudi thursday jueves','vendredi friday viernes','samedi saturday sabado','dimanche sunday domingo'].findIndex((j) => j.split(' ').includes(x.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')))
  const corps = html.replace(/<(script|style|noscript|nav|header|footer|aside)\b[\s\S]*?<\/\1>/gi, ' ')
  const h = [...corps.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)]
  const r: IdeeMenu[] = []
  for (let k = 0; k < h.length; k++) {
    const j = enLignes(h[k][1]).trim()
    const jourLu = jours.exec(j)
    if (!jourLu) continue
    const jour = jourDe(jourLu[1])
    const section = corps.slice(h[k].index! + h[k][0].length, Math.min(h[k+1]?.index ?? corps.length, h[k].index! + 12000))
    const etiquettes = [...section.matchAll(/<li\b[^>]*>\s*(?:<strong>\s*)?(Comida|Almuerzo|Cena|D[ée]jeuner|D[îi]ner|Lunch|Dinner|Supper)\s*(?:[.:]\s*(?:<\/strong>)?|<\/strong>\s*[.:]?)([\s\S]*?)<\/li>/gi)]
    if(etiquettes.length) {
      for(const x of etiquettes) {
        const repas = /^(?:comida|almuerzo|d[ée]jeuner|lunch)$/i.test(x[1]) ? 'midi' : 'soir'
        const a = liensDe(x[2])[0]
        if (a && a.nom.length>=3 && !r.some(y=>y.jour===jour&&y.repas===repas))r.push({nom:a.nom,jour,repas})
      }
      continue
    }
    for (const a of section.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      let u: URL
      try { u = new URL(decoder(a[1]), lien) } catch { continue }
      if (u.hostname.replace(/^www\./, '') !== lien.hostname.replace(/^www\./, '') || !cheminRecette(u) && !/\/20\d{2}\/\d{2}\//i.test(u.pathname) || u.pathname === lien.pathname || /menu-de-la-semaine|weekly-meal-plan/i.test(u.pathname)) continue
      const nom = enLignes(a[2]).trim()
      if (nom.length < 6 || nom.length > 100 || !/\p{L}{2}\s+\p{L}/u.test(nom) || /^(?:ici|lire|clique|voir|en savoir|recette|source|d[eé]couvrir)\b/i.test(nom) || /[€£$]|\bprix\b/i.test(nom)) continue
      if (!r.some(x => x.jour === jour || x.nom.toLowerCase() === nom.toLowerCase())) r.push({nom, jour})
      break
    }
  }
  if (new Set(r.map(p => p.jour)).size >= 3) return r.slice(0, 14)
  // Les collections sans jour (« 5 idées de repas ») contiennent plusieurs fiches, pas un dîner.
  // Exiger le nombre annoncé et exactement autant de liens de recettes uniques dans le corps éditorial.
  // Les suggestions après le bloc commentaires sont délibérément exclues.
  if (!collection || !entete) return []
  const article = html.slice(entete.index! + entete[0].length).replace(/<(script|style|noscript|nav|header|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
  const fin = [...article.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)].find(x => /^(?:commentaires?|(?:[àa] )?lire aussi|[àa] lire [ée]galement|vous aimerez|derniers dossiers|related (?:recipes|posts)|you.ll also love|you may also like)\b|^comments?\s*(?:\(\d+\))?$/i.test(enLignes(x[1]).trim()))
  const bloc = fin ? article.slice(0, fin.index) : article
  const plats = new Map<string, { nom: string }>()
  for (const a of bloc.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let u: URL
    try { u = new URL(decoder(a[1]), lien) } catch { continue }
    if (u.hostname.replace(/^www\./, '') !== lien.hostname.replace(/^www\./, '') || !cheminRecette(u) || u.pathname === lien.pathname) continue
    let nom = enLignes(a[2]).replace(/\n/g, ' ').trim()
    // « View Recipe » pointe vers une fiche précise : le titre H2 de cette section en donne le nom.
    if (/^(?:view (?:the )?recipe|get (?:the )?recipe|voir (?:la )?recette)$/i.test(nom)) {
      const t=[...bloc.slice(0,a.index).matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/gi)].pop()
      nom=t?enLignes(t[1]).replace(/\n/g,' ').trim():''
    }
    if (nom.length < 6 || nom.length > 130 || !/\p{L}{2}\s+\p{L}/u.test(nom) || /^(?:ici|lire|clique|voir|en savoir|recette|source|d[eé]couvrir)\b/i.test(nom) || /[€£$]|\bprix\b/i.test(nom)) continue
    if (!plats.has(u.pathname)) plats.set(u.pathname, { nom })
  }
  return plats.size === nombre ? [...plats.values()] : []
}
