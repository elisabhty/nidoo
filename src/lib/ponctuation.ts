// La ponctuation d'une dictée (Elisa, 30 nov. : « il n'y a pas les virgules, points et tout »). La reconnaissance
// vocale du navigateur rend des mots sans ponctuation ; ici :
// - on dit la ponctuation : « virgule », « point », « point d'interrogation », « point d'exclamation », « deux points »,
//   « point-virgule », « points de suspension », « à la ligne », « nouveau paragraphe » ;
// - chaque phrase dite d'une traite (jusqu'à une pause) prend une majuscule et finit par un point (un point
//   d'interrogation si c'est une question) ;
// - une virgule avant « mais ».
// (Dans l'appli, c'est la dictée du clavier d'iOS : elle ponctue déjà toute seule.)

const NBSP = ' '

/** Les mots de ponctuation, du plus long au plus court (« point à la ligne » avant « point »). */
const COMMANDES: [string[], string][] = [
  [['point', 'à', 'la', 'ligne'], '.\n'],
  [['points', 'de', 'suspension'], '…'],
  [['point', "d'interrogation"], '?'],
  [['point', 'd’interrogation'], '?'],
  [['point', "d'exclamation"], '!'],
  [['point', 'd’exclamation'], '!'],
  [['point', 'virgule'], ';'],
  [['point-virgule'], ';'],
  [['deux', 'points'], ':'],
  [['deux-points'], ':'],
  [['retour', 'à', 'la', 'ligne'], '\n'],
  [['nouvelle', 'ligne'], '\n'],
  [['à', 'la', 'ligne'], '\n'],
  [['nouveau', 'paragraphe'], '\n\n'],
  [['virgule'], ','],
  [['point'], '.'],
]
// « point » reste un mot dans « un bon point », « le point de vue », « au point », « point commun »…
const AVANT_UN_POINT_NOM = new Set(['un', 'le', 'ce', 'bon', 'au', 'mon', 'ton', 'son', 'du', 'quel', 'leur', 'notre', 'votre', 'chaque', 'deux', 'trois', 'quatre', 'cinq', 'dix', 'mauvais', 'petit', 'premier', 'dernier', 'même', 'gros', 'sur', 'ce'])
const APRES_UN_POINT_NOM = new Set(['de', 'du', 'des', 'commun', 'fort', 'faible', 'final', 'précis', 'culminant', 'noir', 'chaud', 'mort', 'presse'])
const QUESTION = /^(est-ce|est ce|pourquoi|comment|quand|où|qui|quoi|combien|quel|quelle|quels|quelles|qu['’]est-ce|as-tu|es-tu|veux-tu|peux-tu|vas-tu|tu veux|tu peux|on fait|on se)\b/i
const FIN = /[.?!…:;,]$/

const majuscule = (t: string) => t.replace(/^(\s*)(\p{L})/u, (_, a: string, b: string) => a + b.toUpperCase())

/** Les mots de ponctuation dits deviennent la ponctuation ; les majuscules suivent les fins de phrase. */
export function ponctuer(brut: string): string {
  const mots = brut.trim().split(/\s+/).filter(Boolean)
  let out = ''
  let majusculeApres = false
  for (let i = 0; i < mots.length; ) {
    const bas = (k: number) => (mots[k] ?? '').toLowerCase()
    const cmd = COMMANDES.find(([m]) => m.every((x, k) => bas(i + k) === x))
    const estPointNom = cmd && cmd[0].length === 1 && cmd[0][0] === 'point' && (AVANT_UN_POINT_NOM.has(bas(i - 1)) || APRES_UN_POINT_NOM.has(bas(i + 1)) || /^d['’]/.test(bas(i + 1)))
    if (cmd && !estPointNom && out) {
      const signe = cmd[1]
      out = out.replace(/[  ]+$/, '')
      out += signe === '?' || signe === '!' || signe === ';' || signe === ':' ? NBSP + signe : signe
      if (!signe.endsWith('\n')) out += ' '
      majusculeApres = /[.?!…\n]/.test(signe)
      i += cmd[0].length
      continue
    }
    let mot = mots[i]
    if (majusculeApres) mot = majuscule(mot)
    majusculeApres = false
    // une virgule avant « mais » (pas en début de phrase, pas déjà ponctuée)
    if (bas(i) === 'mais' && out && !/[.?!…,;:\n]\s*$/.test(out)) out = out.replace(/\s+$/, '') + ', '
    out += mot + ' '
    i += 1
  }
  return out.replace(/ +$/, '').replace(/ +\n/g, '\n')
}

/** Une phrase dite jusqu'à la pause : sa ponctuation, une majuscule, et un point (ou « ? ») à la fin. */
export function phraseDictee(brut: string, finie: boolean): string {
  let t = majuscule(ponctuer(brut))
  if (!t) return ''
  if (finie && !FIN.test(t.trim())) t = t.trim() + (QUESTION.test(t.trim()) ? `${NBSP}?` : '.')
  return t
}

/** Tout ce qui a été dit : chaque morceau (une phrase par pause), ponctué. */
export function texteDicte(morceaux: { texte: string; fini: boolean }[]): string {
  return morceaux
    .map((m) => phraseDictee(m.texte, m.fini))
    .filter(Boolean)
    .join(' ')
    .replace(/\n /g, '\n')
}

/** Ce qu'on dicte s'ajoute à ce qui est déjà écrit (Elisa, 27 déc. : « quand je veux parler à la suite, ça efface tout »).
 *  La phrase continue : « On se relaie le lundi », puis « À 18 h » donne « On se relaie le lundi à 18 h ». */
const SUITE = /^(?:à|au|aux|le|la|les|l[’']|un|une|des|du|de|d[’']|et|ou|mais|puis|chez|avec|sans|pour|pendant|dans|devant|sur|en|par|vers|il|elle|on|je|j[’']|tu|nous|vous|ils|elles|qui|que|quand|mon|ma|mes|son|sa|ses|toutes?|tous|sauf|après|avant)(?![\p{L}])/iu
export function suiteDictee(avant: string, dit: string): string {
  const a = avant.replace(/\s+$/, '')
  if (!a || !dit) return a || dit
  return `${a} ${/[.!?…]$/.test(a) ? dit[0].toUpperCase() + dit.slice(1) : SUITE.test(dit) ? dit[0].toLowerCase() + dit.slice(1) : dit}`
}

/** Dans une liste de courses, « Lait » puis « Des œufs » font deux articles ; « Un kilo de » puis « Carottes », un seul. */
export const suiteListe = (avant: string, dit: string): string => {
  const a = avant.replace(/[\s,]+$/, '')
  return a && dit ? `${a}${/(?:^|\s)(?:de|des|du|un|une|le|la|les|et|deux|trois|quatre|\d+)$|[’']$/i.test(a) ? ' ' : ', '}${dit[0].toLowerCase()}${dit.slice(1)}` : a || dit
}

// ───── Parler et corriger en même temps ─────
const MOT = /\S*[\p{L}\d]\S*/gu
/** Ce qui a été dit après les `n` premiers mots. */
const apresLesMots = (dit: string, n: number): string => {
  const m = [...dit.matchAll(MOT)]
  return n < m.length ? dit.slice(m[n].index).trim() : ''
}
type ChampTexte = { value: string; addEventListener: (quoi: 'input', f: () => void) => void; removeEventListener: (quoi: 'input', f: () => void) => void }
/** Écrit ce qu'on dit dans un champ sans effacer ce qu'on y corrige (l'audit du 28 déc. : « Dentiste de Léa », corrigé à la main,
 *  redevenait « Dentiste demain »). La reconnaissance redonne toute la phrase à chaque mot : tant qu'on ne touche pas au champ, elle le
 *  remplit ; dès qu'on corrige, la correction reste, et seuls les mots dits ensuite s'y ajoutent. `joindre` : comment ce qu'on dit suit
 *  ce qui était déjà écrit (une phrase, ou une liste). */
export function ecrireEnParlant(champ: ChampTexte | null | undefined, joindre = suiteDictee) {
  const avant = champ?.value ?? ''
  let texte = '', base: string | null = null, entendus = 0, passes = 0
  // (l'évènement du clavier : une valeur posée par l'appli ne le déclenche pas)
  const corriger = () => { texte = base = champ!.value; passes = entendus }
  champ?.addEventListener('input', corriger)
  return {
    /** Toute la phrase entendue jusqu'ici → ce qu'il faut écrire ; null : rien de neuf, on ne touche pas au champ. */
    entendre(dit: string): string | null {
      entendus = dit.match(MOT)?.length ?? 0
      if (base === null) return (texte = joindre(avant, dit))
      const suite = apresLesMots(dit, passes)
      return suite ? (texte = suiteDictee(base, suite)) : null
    },
    get corrige() { return base !== null },
    /** le champ, tel qu'il doit être */
    get texte() { return texte },
    fin: () => champ?.removeEventListener('input', corriger),
  }
}
