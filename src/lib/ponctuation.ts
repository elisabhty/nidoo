// La ponctuation d'une dictée (Elisa, 30 nov. : « il n'y a pas les virgules, points et tout »). La reconnaissance
// vocale du navigateur rend des mots sans ponctuation ; ici :
// - on dit la ponctuation : « virgule », « point », « point d'interrogation », « point d'exclamation », « deux points »,
//   « point-virgule », « points de suspension », « à la ligne », « nouveau paragraphe » ;
// - chaque phrase dite d'une traite (jusqu'à une pause) prend une majuscule et finit par un point (un point
//   d'interrogation si c'est une question) ;
// - une virgule avant « mais ».
// (Dans l'appli, c'est la dictée du clavier d'iOS : elle ponctue déjà toute seule.)

import type { Langue } from '../langues/moteur'

const NBSP = ' '

type Regles = {
  /** ce qu'on dit → le signe, du plus long au plus court (« point à la ligne » avant « point ») */
  dits: [string, string][]
  /** le mot (« point », « virgule », « deux points ») est un nom, pas un signe : après ceux-ci… */
  apres: Record<string, RegExp>
  /** … ou devant ceux-là */
  devant: Record<string, RegExp>
  question: RegExp
}
// L'audit du 28 déc. : « rendez-vous au rond point » donnait « Rendez-vous au rond. », « mettre les deux points de suture »
// « Mettre les : de suture », « tissu à virgule » « Tissu à, ». Et chaque langue a ses mots : « mais » veut dire « plus » en
// portugais, « en punto » « pile » en espagnol.
const REGLES: Record<Langue, Regles> = {
  fr: {
    dits: [
      ['point à la ligne', '.\n'], ['points de suspension', '…'], ['trois petits points', '…'], ['point d’interrogation', '?'], ['point d’exclamation', '!'],
      ['point virgule', ';'], ['point-virgule', ';'], ['deux points', ':'], ['deux-points', ':'], ['retour à la ligne', '\n'], ['nouvelle ligne', '\n'],
      ['à la ligne', '\n'], ['nouveau paragraphe', '\n\n'], ['virgule', ','], ['point', '.'],
    ],
    apres: {
      point: /^(?:un|une|le|ce|bon|au|mon|ton|son|du|quel|leur|notre|votre|chaque|deux|trois|quatre|cinq|dix|mauvais|petit|premier|dernier|même|gros|sur|rond|en|à|demi|autre|seul|nouveau|quelques?|aucun|sans|par|chez)$/,
      'deux points': /^(?:les|ces|mes|tes|ses|nos|vos|leurs|des|en|ou|avec|sans|sur|pour|par|à|a|as|ai|plus|moins|faire|fait|mettre|mis|coudre|recoudre|marquer|marqué|gagner|gagné|perdre|perdu|retirer|enlever|ajouter|donner|vaut|avoir|eu)$/,
      virgule: /^(?:à|la|une|cette|chaque|sa|ma|ta|en|de|sans|zéro)$/,
    },
    devant: {
      point: /^(?:de|du|des|d’.*|commun|fort|faible|final|précis|culminant|noir|rouge|vert|bleu|blanc|jaune|chaud|froid|mort|presse|relais|info|infos|accueil|rencontre|mousse|arrière|p|g|zéro|positif|négatif|important|sensible)$/,
      'deux points': /^(?:d’.*|en|sur|par|chacun|noirs?|rouges?|importants?|forts?|faibles?|communs?)$/,
      virgule: /^(?:zéro)$/,
    },
    question: /^(?:est-ce|est ce|pourquoi|comment|où|qui|quoi|combien|quel|quelle|quels|quelles|qu’est-ce|as-tu|es-tu|veux-tu|peux-tu|vas-tu|tu veux|tu peux|on fait|on se|quand(?! (?:tu|on|il|elle|je|vous|nous|ils|elles|le|la|les|l’|mon|ma|ton|ta) ))(?![\p{L}])/iu,
  },
  en: {
    dits: [
      ['dot dot dot', '…'], ['question mark', '?'], ['exclamation mark', '!'], ['exclamation point', '!'], ['new paragraph', '\n\n'], ['new line', '\n'],
      ['full stop', '.'], ['semicolon', ';'], ['colon', ':'], ['comma', ','], ['period', '.'],
    ],
    apres: {
      period: /^(?:a|an|the|my|your|her|his|our|their|this|that|each|every|first|second|third|fourth|fifth|last|next|free|trial|school|lunch|notice|her|same|long|short|time|on|for|no|of|\d+)$/,
      colon: /^(?:the|my|your|his|her|a|of)$/, comma: /^(?:a|the)$/, 'new line': /^(?:a|the)$/, 'full stop': /^(?:a|the)$/, 'question mark': /^(?:a|the)$/,
    },
    devant: { period: /^(?:pads?|pains?|pants|underwear|products?|cramps?|tracker|of|drama|costumes?|pieces?|one|two|three|four|five|six|\d+)$/, colon: /^(?:cancer|cleanse|screening|exam)$/ },
    question: /^(?:who|what|when(?! (?:you|we|i|he|she|they|the|my) )|where|why|how|which|is it|is there|are you|are we|do you|do we|does|did|can you|can we|can i|could you|will you|would you|shall we|should we|have you)(?![\p{L}])/iu,
  },
  es: {
    dits: [
      ['signo de interrogación', '?'], ['signo de exclamación', '!'], ['puntos suspensivos', '…'], ['punto y aparte', '.\n'], ['punto y seguido', '.'], ['punto y coma', ';'],
      ['punto final', '.'], ['dos puntos', ':'], ['nueva línea', '\n'], ['nuevo párrafo', '\n\n'], ['coma', ','], ['punto', '.'],
    ],
    apres: {
      punto: /^(?:un|el|al|en|a|del|cada|este|ese|buen|mi|tu|su|otro|mismo|primer|último|qué|de|media)$/,
      'dos puntos': /^(?:los|esos|estos|en|con|a|poner|dar|quitar|ganar|perder|unos)$/,
      coma: /^(?:que|no|se|la|una|en|lo|para|y|ya|\p{Lu}.*)$/u,
    },
    devant: { punto: /^(?:de|del|limpio|fijo|medio|débil|fuerte|clave|muerto|g)$/, 'dos puntos': /^(?:de|en|más|menos)$/, coma: /^(?:bien|mucho|poco|más|menos|algo|todo|solo|sola|fruta|verduras?|con|en|sin|el|la|los|las|antes|después)$/ },
    question: /^(?:qué|quién|quiénes|cuándo|dónde|por qué|cómo|cuánto|cuánta|cuántos|cuántas|cuál|cuáles|puedes|quieres)(?![\p{L}])/iu,
  },
  pt: {
    dits: [
      ['ponto de interrogação', '?'], ['ponto de exclamação', '!'], ['ponto e vírgula', ';'], ['ponto final', '.'], ['dois pontos', ':'], ['reticências', '…'],
      ['nova linha', '\n'], ['novo parágrafo', '\n\n'], ['vírgula', ','], ['ponto', '.'],
    ],
    apres: { ponto: /^(?:um|o|ao|no|em|do|cada|este|esse|bom|meu|seu|teu|outro|mesmo|a|ao|quase|de|bate)$/, 'dois pontos': /^(?:os|em|com|dar|tirar|ganhar|perder|uns)$/, vírgula: /^(?:a|uma|sem)$/ },
    devant: { ponto: /^(?:de|do|da|cruz|fraco|forte|alto|certo|g)$/, 'dois pontos': /^(?:de|em|a|mais|menos)$/ },
    question: /^(?:quem|o que|que horas|onde|por que|porque é que|como é que|quanto|quantos|quantas|qual|quais|você pode|você quer|pode|podes)(?![\p{L}])/iu,
  },
  it: {
    dits: [
      ['punto interrogativo', '?'], ['punto di domanda', '?'], ['punto esclamativo', '!'], ['puntini di sospensione', '…'], ['punto e virgola', ';'], ['punto e a capo', '.\n'],
      ['due punti', ':'], ['nuovo paragrafo', '\n\n'], ['a capo', '\n'], ['virgola', ','], ['punto', '.'],
    ],
    apres: { punto: /^(?:un|il|al|in|a|del|sul|ogni|questo|quel|buon|mio|tuo|suo|altro|stesso|di|da|che)$/, 'due punti': /^(?:i|in|con|dei|ai|dare|mettere|togliere|perdere|vincere)$/, virgola: /^(?:la|una|senza)$/, 'a capo': /^(?:è|sta|mettere|essere)$/ },
    devant: { punto: /^(?:di|del|della|vendita|croce|debole|forte|fermo|morto|g|d’.*)$/, 'due punti': /^(?:di|in|al|sul)$/, 'a capo': /^(?:di|del|della)$/ },
    question: /^(?:chi|che cosa|cosa|quando(?! (?:torni|arrivi|esci|vai|vieni|puoi) )|dove|perché|quanto|quanta|quanti|quante|quale|quali|puoi|vuoi|c’è)(?![\p{L}])/iu,
  },
  de: {
    dits: [
      ['punkt punkt punkt', '…'], ['fragezeichen', '?'], ['ausrufezeichen', '!'], ['strichpunkt', ';'], ['semikolon', ';'], ['doppelpunkt', ':'], ['neue zeile', '\n'],
      ['neuer absatz', '\n\n'], ['komma', ','], ['punkt', '.'],
    ],
    apres: { punkt: /^(?:ein|einen|der|den|dem|dieser|diesen|jeder|jeden|am|im|zum|pro|mein|dein|guter|guten|erster|letzter|um|\d+)$/, komma: /^(?:ein|das|kein|null|\d+)$/ },
    devant: { punkt: /^(?:\d.*|ein|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|mitternacht|mittag|für)$/, komma: /^\d+$/ },
    question: /^(?:wer|was|wann|wo|warum|wieso|wie|welche|welcher|welches|kannst du|willst du|hast du|bist du|können wir|gibt es)(?![\p{L}])/iu,
  },
}
const FIN = /[.?!…:;,]$/
/** Un nombre à virgule, dit en toutes lettres : « 1 virgule 5 kg ». */
const UNITE = /^(?:kg|kilos?|g|grammes?|l|litres?|cl|ml|m|mètres?|cm|km|€|euros?|%|degrés?|heures?|chilos?|litros?|litri|gramos|gramas|kilometer|liter|gramm|metros?|euro)$/i

const majuscule = (t: string) => t.replace(/^(\s*)(\p{L})/u, (_, a: string, b: string) => a + b.toUpperCase())
const simple = (m: string | undefined) => (m ?? '').toLowerCase().replace(/['ʼ]/g, '’')

/** Les mots de ponctuation dits deviennent la ponctuation ; les majuscules suivent les fins de phrase. */
export function ponctuer(brut: string, langue: Langue = 'fr'): string {
  const { dits, apres, devant } = REGLES[langue]
  const mots = brut.trim().split(/\s+/).filter(Boolean)
  let out = ''
  let majusculeApres = false
  for (let i = 0; i < mots.length; ) {
    const cmd = dits.find(([m]) => m.split(' ').every((x, k) => simple(mots[i + k]) === x))
    const n = cmd ? cmd[0].split(' ').length : 0
    if (cmd && out) {
      // « 1 virgule 5 kg »
      if (cmd[1] === ',' && /^\d+$/.test(mots[i - 1] ?? '') && /^\d+$/.test(mots[i + 1] ?? '') && UNITE.test(mots[i + 2] ?? '')) {
        out = `${out.trimEnd()},${mots[i + 1]} `
        i += 2
        continue
      }
      // (un nom propre garde sa majuscule : « que Léa coma »)
      const cle = cmd[0].replace('-', ' '), av = simple(mots[i - 1]), ap = simple(mots[i + n])
      const nom = apres[cle]?.test(av) || (apres[cle]?.unicode && apres[cle].test(mots[i - 1] ?? '')) || (!!ap && devant[cle]?.test(ap))
        // « les deux points de suture », mais « il faut deux points de l’eau »
        || (cle === 'deux points' && ap === 'de' && !/^(?:la|l’)/.test(simple(mots[i + n + 1])))
      if (!nom) {
        const signe = cmd[1]
        out = out.replace(/[ \u00a0]+$/, '')
        out += langue === 'fr' && /[?!;:]/.test(signe) ? NBSP + signe : signe
        if (!signe.endsWith('\n')) out += ' '
        majusculeApres = /[.?!…\n]/.test(signe)
        i += n
        continue
      }
      // (le nom entier : « les deux points » ne se relit pas « point »)
      out += (majusculeApres ? majuscule(mots[i]) : mots[i]) + ' ' + mots.slice(i + 1, i + n).map((x) => x + ' ').join('')
      majusculeApres = false
      i += n
      continue
    }
    let mot = mots[i]
    if (majusculeApres) mot = majuscule(mot)
    majusculeApres = false
    // une virgule avant « mais » (pas en début de phrase, pas déjà ponctuée)
    if (langue === 'fr' && simple(mots[i]) === 'mais' && out && !/[.?!…,;:\n]\s*$/.test(out)) out = out.replace(/\s+$/, '') + ', '
    out += mot + ' '
    i += 1
  }
  return out.replace(/ +$/, '').replace(/ +\n/g, '\n')
}

/** Une phrase dite jusqu'à la pause : sa ponctuation, une majuscule, et un point (ou « ? ») à la fin. */
export function phraseDictee(brut: string, finie: boolean, langue: Langue = 'fr'): string {
  let t = majuscule(ponctuer(brut, langue)).trimEnd()
  if (!t) return ''
  if (finie && !FIN.test(t)) t += REGLES[langue].question.test(t.replace(/['ʼ]/g, '’')) ? (langue === 'fr' ? `${NBSP}?` : '?') : '.'
  return langue === 'es' && t.endsWith('?') && !t.includes('¿') ? t.replace(/(^|[.!…\n] ?)([^.!…\n]*\?)$/, '$1¿$2') : t
}

/** Tout ce qui a été dit : chaque morceau (une phrase par pause), ponctué. */
export function texteDicte(morceaux: { texte: string; fini: boolean }[], langue: Langue = 'fr'): string {
  return morceaux
    .map((m) => phraseDictee(m.texte, m.fini, langue))
    .filter(Boolean)
    .join(' ')
    .replace(/\n /g, '\n')
}

/** Une seule chose, dite avec des pauses (« Acheter… du pain ») : les morceaux se suivent, sans point entre eux. */
export const uneSeuleChose = (morceaux: { texte: string }[], langue: Langue = 'fr'): string =>
  phraseDictee(morceaux.map((m) => m.texte.trim()).filter(Boolean).join(' '), false, langue).replace(/\.$/, '')

/** Ces mots attendent la suite, dans les six langues : « acheter du… », « call the… ». */
const ATTEND = /(?:^|\s|’)(?:à|au|aux|le|la|les|l|un|une|des|du|de|d|et|ou|pour|chez|avec|sans|dans|sur|en|par|vers|mon|ma|mes|ton|ta|tes|son|sa|ses|que|the|a|an|to|for|of|and|or|with|my|her|his|our|at|on|in|from|el|los|las|una|unos|unas|al|del|con|para|por|mi|su|y|o|os|as|um|uma|ao|do|da|dos|das|com|meu|minha|e|il|lo|gli|uno|di|per|mio|mia|der|die|das|den|dem|ein|eine|einen|und|oder|mit|für|zum|zur|bei|am|um|mein|meine|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|\d+)$/i
/** Une phrase encore ouverte : un seul mot (« Acheter… »), ou un petit mot qui appelle la suite. Un silence n'y met pas fin aussi vite. */
export const enSuspens = (t: string): boolean => {
  const x = t.trim().replace(/['ʼ]/g, '’')
  return !!x && !/[.?!]$/.test(x) && (!/\s/.test(x) || (ATTEND.test(x) && !/(?:^|\s)(?:à|a|at|um|às|as|alle|las)\s+\d+$/i.test(x)))
}

/** Ce qu'on dicte s'ajoute à ce qui est déjà écrit (Elisa, 27 déc. : « quand je veux parler à la suite, ça efface tout »).
 *  La phrase continue : « On se relaie le lundi », puis « À 18 h » donne « On se relaie le lundi à 18 h ». */
const SUITE = /^(?:à|au|aux|le|la|les|l[’']|un|une|des|du|de|d[’']|et|ou|mais|puis|chez|avec|sans|pour|pendant|dans|devant|sur|en|par|vers|il|elle|on|je|j[’']|tu|nous|vous|ils|elles|qui|que|quand|mon|ma|mes|son|sa|ses|toutes?|tous|sauf|après|avant|demain|the|an?|to|for|of|and|or|with|at|on|in|from|before|after|tomorrow|el|los|las|una|al|del|con|para|por|y|mañana|antes|após|os|as|um|uma|ao|aos|às|do|da|com|e|amanhã|il|lo|gli|alle|dal|dalla|di|per|domani|der|die|das|den|dem|ein|eine|und|oder|mit|für|zum|zur|bei|beim|am|um|morgen)(?![\p{L}])/iu
export function suiteDictee(avant: string, dit: string): string {
  const a = avant.replace(/\s+$/, '')
  if (!a || !dit) return a || dit
  return `${a} ${/[.!?…]$/.test(a) ? dit[0].toUpperCase() + dit.slice(1) : SUITE.test(dit) ? dit[0].toLowerCase() + dit.slice(1) : dit}`
}

/** Une quantité seule attend son produit : « Deux kilos » puis « De pommes » font un article. */
export const QUANTITE_SEULE = /(?:^|[\s,.])(?:une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|douze|quelques|plusieurs|beaucoup|un peu|\d+(?:[.,]\d+)?)(?:\s+(?:demi-?|petite?s?|grande?s?|grosse?s?|gros))?(?:\s*(?:kilos?|kg|grammes?|g|litres?|l|cl|paquets?|bo[iî]tes?|bouteilles?|packs?|sachets?|barquettes?|tranches?|bottes?|pots?|briques?|tablettes?|rouleaux?|sacs?|filets?|canettes?|plaquettes?|douzaines?|livres?|morceaux?|gousses?|t[eê]tes?))$/i
const DE_QUOI = /^(?:de\s+(?!la\s|l’)|d’)/i
/** Dans une liste de courses, « Lait » puis « Des œufs » font deux articles ; « Un kilo de » puis « Carottes », un seul. */
export const suiteListe = (avant: string, dit: string): string => {
  const a = avant.replace(/[\s,]+$/, '')
  const colle = /(?:^|\s)(?:de|des|du|un|une|le|la|les|et|deux|trois|quatre|\d+|of|a|an|the|and|el|los|las|una|y|do|da|di|il|e|und|ein|eine)$|[’']$/i.test(a) || (DE_QUOI.test(dit.replace(/['ʼ]/g, '’')) && QUANTITE_SEULE.test(a))
  return a && dit ? `${a}${colle ? ' ' : ', '}${dit[0].toLowerCase()}${dit.slice(1)}` : a || dit
}
/** Les mêmes, dits d'une traite avec une pause : « Deux kilos. De pommes. » */
export const recollerQuantites = (t: string): string =>
  t.replace(/([^.,;\n]+)[.,]\s+(?=(?:de\s+(?!la\s|l['’])|d['’])\S)(\S)/gi, (tout, a: string, d: string) => (QUANTITE_SEULE.test(a.trim()) ? `${a} ${d.toLowerCase()}` : tout))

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
