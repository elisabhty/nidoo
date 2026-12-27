// Se présenter à l'accueil (genre, âge, cheveux, peau, lunettes) pour qu'on te propose tout de suite
// la figurine qui te ressemble, dans la bonne couleur de peau. Sans import (les tests le chargent tel quel) :
// on reçoit la liste des figurines et leurs autres peaux.

export type Genre = 'femme' | 'homme' | 'neutre'
export type Age = 'enfant' | 'ado' | 'jeune' | 'adulte' | 'senior'
export type Cheveux = 'blond' | 'roux' | 'brun' | 'noir' | 'gris' | 'voile' | 'chauve'
/** Ce qu'une photo dit de plus (22 déc., Elisa : « on va mettre une photo et ça va proposer le personnage en fonction ») :
 *  la longueur, le mouvement et la coiffure des cheveux, la barbe — ce qui fait qu'on se reconnaît. */
export type Longueur = 'ras' | 'court' | 'milong' | 'long'
export type Texture = 'raide' | 'ondule' | 'boucle' | 'crepu'
export type Coiffure = 'libre' | 'attache' | 'queue' | 'tresses' | 'locks' | 'frange'
export type Barbe = 'non' | 'moustache' | 'courte' | 'longue'
export type Presentation = {
  genre?: Genre; age?: Age; cheveux?: Cheveux; teint?: number; lunettes?: boolean
  longueur?: Longueur; texture?: Texture; coiffure?: Coiffure; barbe?: Barbe
  /** la nuance de ses cheveux (châtain clair ou brun foncé, blond clair, gris ou blancs) */
  nuance?: 'clair' | 'moyen' | 'fonce'
  /** la couleur des yeux (YEUX de personnalise.ts, à partir de 1), des taches de rousseur, la monture (forme, couleur), le voile */
  yeux?: number; rousseur?: boolean; /** son grain de beauté, là où la photo le montre (grains.ts) */ grain?: { u: number; w: number }; monture?: [number, number]; voile?: number
  /** lu sur une photo (elle seule dit la coupe) : on propose alors les plus ressemblants */
  vue?: boolean
}

export const GENRES: { key: Genre; label: string }[] = [
  { key: 'femme', label: 'Une femme' },
  { key: 'homme', label: 'Un homme' },
  { key: 'neutre', label: 'Je préfère ne pas dire' },
]
export const AGES: { key: Age; label: string }[] = [
  { key: 'enfant', label: 'Moins de 12 ans' },
  { key: 'ado', label: '12 – 17 ans' },
  { key: 'jeune', label: '18 – 34 ans' },
  { key: 'adulte', label: '35 – 59 ans' },
  { key: 'senior', label: '60 ans et plus' },
]
export const CHEVEUX: { key: Cheveux; label: string; couleur: string }[] = [
  { key: 'blond', label: 'Blonds', couleur: '#E9C46A' },
  { key: 'roux', label: 'Roux', couleur: '#C8642E' },
  { key: 'brun', label: 'Châtains', couleur: '#7A4B2A' },
  { key: 'noir', label: 'Noirs', couleur: '#2B2224' },
  { key: 'gris', label: 'Gris ou blancs', couleur: '#D4D0D8' },
  { key: 'voile', label: 'Un voile', couleur: '#B9A6F2' },
  { key: 'chauve', label: 'Pas de cheveux', couleur: '#F2D6BF' },
]
/** Les cinq teints de la galerie, du plus clair au plus foncé (comme TONES dans persos.ts). */
export const TEINTS = [
  { couleur: '#F7DFCB', label: 'Peau très claire' },
  { couleur: '#EDC7A6', label: 'Peau claire' },
  { couleur: '#D4A276', label: 'Peau mate' },
  { couleur: '#A46B45', label: 'Peau foncée' },
  { couleur: '#6A4128', label: 'Peau très foncée' },
]

/** Reteindre des cheveux : le numéro de la couleur dans CHEVEUX (personnalise.ts), à partir de 1. */
const TEINTURE: Partial<Record<Cheveux, number>> = { noir: 1, brun: 3, blond: 4, roux: 6, gris: 7 }
/** Les brunes et les bruns dont les cheveux sont plutôt châtains (les autres : foncés). */
const CHATAINS = ['f08', 'f10', 'h02', 'h15', 'fa1', 'ga5']
function teinture(pr: Presentation): number {
  // (une brune reste brune : le châtain, avec ses reflets dorés, seulement quand ses cheveux sont clairs. Elisa, 27 déc. : « réf 4,
  // c'est pas brune », ses boucles brunes reconnues et trois figurines presque blondes)
  if (pr.cheveux === 'brun' && pr.nuance && pr.nuance !== 'clair') return 2
  if (pr.cheveux === 'blond' && pr.nuance === 'clair') return 5
  if (pr.cheveux === 'gris' && pr.nuance === 'clair') return 8
  return TEINTURE[pr.cheveux!] ?? 0
}

/** Les cheveux de chaque figurine : longueur, mouvement, coiffure ; puis sa barbe. (Les voiles et les crânes nus n'y sont pas.) */
const TRAITS: Record<string, [Longueur, Texture, Coiffure, Barbe?]> = {
  f01: ['long', 'raide', 'libre'], f02: ['long', 'ondule', 'libre'], f03: ['long', 'ondule', 'libre'], f05: ['milong', 'crepu', 'libre'], f06: ['long', 'crepu', 'tresses'],
  f07: ['court', 'raide', 'libre'], f08: ['long', 'ondule', 'attache'], f09: ['milong', 'raide', 'frange'], f10: ['milong', 'raide', 'frange'], f11: ['long', 'raide', 'tresses'],
  f12: ['court', 'crepu', 'libre'], f13: ['long', 'ondule', 'queue'], f14: ['long', 'boucle', 'libre'], f15: ['long', 'raide', 'libre'], f17: ['long', 'raide', 'attache'],
  f18: ['milong', 'crepu', 'locks'], f19: ['long', 'boucle', 'libre'], f20: ['long', 'raide', 'tresses'], f21: ['long', 'raide', 'libre'],
  gf1: ['court', 'boucle', 'libre'], gf2: ['long', 'raide', 'attache'], gf3: ['milong', 'raide', 'libre'], gf5: ['court', 'crepu', 'libre'], gf7: ['long', 'raide', 'attache'], gf8: ['long', 'raide', 'attache'], gf9: ['court', 'boucle', 'libre'],
  h01: ['court', 'ondule', 'libre'], h02: ['court', 'raide', 'libre', 'courte'], h03: ['court', 'ondule', 'libre', 'courte'], h04: ['court', 'crepu', 'libre'], h05: ['ras', 'crepu', 'libre', 'courte'],
  h06: ['court', 'raide', 'frange'], h07: ['court', 'ondule', 'libre', 'longue'], h08: ['ras', 'raide', 'libre'], h09: ['long', 'raide', 'attache', 'longue'], h10: ['court', 'crepu', 'libre'],
  h11: ['court', 'ondule', 'libre', 'moustache'], h12: ['long', 'crepu', 'locks', 'courte'], h13: ['court', 'boucle', 'libre'], h14: ['court', 'boucle', 'libre', 'courte'], h15: ['court', 'raide', 'libre', 'longue'],
  h16: ['court', 'crepu', 'locks'], h17: ['ras', 'raide', 'libre'], h18: ['ras', 'crepu', 'libre'], h19: ['ras', 'crepu', 'libre'], h20: ['court', 'raide', 'libre'], h21: ['court', 'boucle', 'libre', 'longue'], h22: ['ras', 'crepu', 'libre', 'longue'], h23: ['court', 'ondule', 'libre', 'courte'],
  gm1: ['ras', 'raide', 'libre', 'moustache'], gm2: ['court', 'ondule', 'libre', 'courte'], gm3: ['court', 'raide', 'libre', 'moustache'], gm4: ['court', 'crepu', 'libre', 'courte'],
  gm5: ['ras', 'raide', 'libre', 'courte'], gm6: ['court', 'raide', 'libre'], gm7: ['court', 'raide', 'libre'], gm8: ['court', 'raide', 'libre', 'moustache'], gm9: ['court', 'raide', 'libre'], gm10: ['court', 'crepu', 'libre', 'longue'],
  fi1: ['long', 'raide', 'queue'], fi2: ['milong', 'boucle', 'libre'], fi3: ['long', 'raide', 'libre'], fi4: ['milong', 'crepu', 'attache'], fi5: ['long', 'crepu', 'tresses'], fi6: ['milong', 'raide', 'frange'],
  fi7: ['milong', 'raide', 'queue'], fi8: ['long', 'raide', 'tresses'], fi9: ['long', 'raide', 'queue'], fi10: ['long', 'ondule', 'libre'], fa1: ['long', 'ondule', 'queue'], fa3: ['long', 'raide', 'libre'], fa4: ['long', 'boucle', 'libre'], fa5: ['long', 'raide', 'tresses'], fa6: ['court', 'crepu', 'libre'], fa7: ['long', 'raide', 'tresses'], fa8: ['milong', 'raide', 'frange'],
  gi1: ['court', 'ondule', 'libre'], gi2: ['court', 'raide', 'libre'], gi3: ['court', 'ondule', 'libre'], gi4: ['court', 'crepu', 'libre'], gi5: ['ras', 'crepu', 'libre'], gi6: ['court', 'raide', 'frange'], gi7: ['court', 'crepu', 'libre'], gi8: ['court', 'raide', 'libre'], gi9: ['court', 'ondule', 'libre'],
  ga1: ['court', 'ondule', 'libre'], ga2: ['court', 'boucle', 'libre'], ga3: ['court', 'crepu', 'libre'], ga4: ['court', 'crepu', 'locks'], ga5: ['milong', 'ondule', 'libre'], ga6: ['court', 'raide', 'libre'], ga7: ['court', 'raide', 'libre'],
}
const LONGUEURS: Longueur[] = ['ras', 'court', 'milong', 'long']
const TEXTURES: Texture[] = ['raide', 'ondule', 'boucle', 'crepu']

/** Combien ses cheveux et sa barbe ressemblent à ceux de la photo. */
export function noterCoupe(pr: Presentation, id: string, chauveOuVoile: boolean): number {
  let s = 0
  const t = TRAITS[id]
  if (pr.barbe) {
    const b = t?.[3] ?? 'non'
    if (b === pr.barbe) s += pr.barbe === 'non' ? 2 : 4
    else if (b === 'non' || pr.barbe === 'non') s -= 5
    else s += b === 'moustache' || pr.barbe === 'moustache' ? -1.5 : 2.5
  }
  if (chauveOuVoile || !t || pr.cheveux === 'voile' || pr.cheveux === 'chauve') return s
  if (pr.longueur) s += [3.2, 0.2, -2.4, -4][Math.abs(LONGUEURS.indexOf(pr.longueur) - LONGUEURS.indexOf(t[0]))]
  if (pr.texture) s += [2.6, 1, -1.2, -2.4][Math.abs(TEXTURES.indexOf(pr.texture) - TEXTURES.indexOf(t[1]))]
  // lâchés avec ou sans frange, c'est presque pareil ; un chignon, des tresses ou des locks, ça change tout
  const laches = (c: Coiffure) => c === 'libre' || c === 'frange'
  if (pr.coiffure) s += pr.coiffure === t[2] ? 2.4 : laches(pr.coiffure) && laches(t[2]) ? 0 : -2
  return s
}

type Fig = { id: string; g: string; a: number; t: number; c: string; l?: boolean; b?: boolean; s?: boolean; v?: boolean }
type AutresPeaux = Record<string, { t: number; b: number }[]>

/** Les cheveux qu'on propose selon l'âge et le genre (pas de cheveux gris à 10 ans, pas de voile pour un homme). */
export function cheveuxPossibles(pr: Presentation): typeof CHEVEUX {
  return CHEVEUX.filter((c) => {
    if (c.key === 'gris' && (pr.age === 'enfant' || pr.age === 'ado')) return false
    if (c.key === 'voile' && pr.genre === 'homme') return false
    if (c.key === 'chauve' && (pr.genre === 'femme' || pr.age === 'enfant' || pr.age === 'ado')) return false
    return true
  })
}

/**
 * Combien une figurine ressemble à ce qu'on a dit (sans hasard) : `null` si elle n'est pas du bon âge ou du bon genre.
 * Avec l'image de peau à prendre (q, 0 : la sienne) et la couleur des cheveux si on doit les reteindre (x, 0 : les siens).
 */
export function noterFigurine(pr: Presentation, f: Fig, peaux: AutresPeaux): { score: number; q: number; x: number } | null {
  const filles = pr.genre === 'homme' ? [] : ['fille']
  const garcons = pr.genre === 'femme' ? [] : ['garcon']
  const groupes =
    pr.age === 'enfant' || pr.age === 'ado'
      ? [...filles, ...garcons]
      : [...(pr.genre === 'homme' ? [] : ['femme']), ...(pr.genre === 'femme' ? [] : ['homme'])]
  if (pr.age && !groupes.includes(f.g)) return null
  if (!pr.age && pr.genre && !(pr.genre === 'femme' ? ['femme', 'fille'] : pr.genre === 'homme' ? ['homme', 'garcon'] : [f.g]).includes(f.g)) return null
  if (f.g === 'bebe') return null
  let score = 0
  // l'âge
  if (pr.age === 'enfant') score += f.a === 2 ? 6 : -6
  else if (pr.age === 'ado') score += f.a === 1 ? 6 : -6
  else if (pr.age === 'senior') score += f.s ? 6 : -8
  else if (pr.age) score += f.s ? -6 : 2
  // les cheveux : ceux de la figurine, sinon on les reteint (x : numéro dans CHEVEUX de personnalise.ts, à partir de 1)
  let x = 0
  if (pr.cheveux) {
    if (f.c === pr.cheveux) {
      score += 5
      // brune elle aussi, mais pas de la même nuance : on l'ajuste
      if (pr.cheveux === 'brun' && ((pr.nuance && pr.nuance !== 'clair' && CHATAINS.includes(f.id)) || (pr.nuance === 'clair' && !CHATAINS.includes(f.id)))) {
        x = teinture(pr)
        score -= 1.2
      }
    }
    else if (pr.cheveux === 'chauve' && f.c === 'gris') score += 1
    else if (pr.cheveux === 'voile' || f.c === 'voile' || pr.cheveux === 'chauve' || f.c === 'chauve') score -= 6
    else {
      x = teinture(pr)
      score += 3.2 // la teinture est fidèle : la bonne coupe compte plus que la couleur d'origine
    }
  } else if (f.c === 'voile' || f.c === 'chauve') score -= 1.5
  // les lunettes
  // (celles d'une figurine ne s'enlèvent pas ; à une figurine sans lunettes, on en met)
  if (pr.lunettes !== undefined) score += !!f.l === pr.lunettes ? 2.5 : f.l ? -4 : -0.5
  // la peau : la sienne, ou une autre image de la même figurine
  let q = 0
  if (pr.teint !== undefined) {
    if (f.t === pr.teint) score += 3
    else {
      const autre = (peaux[f.id] ?? []).find((x) => x.b === pr.teint)
      if (autre) {
        q = autre.t
        score += 2.4
      } else {
        // pas sa peau exacte : la plus proche de ses images. À deux teintes ou plus, ce n'est plus lui, même avec la bonne barbe
        // (Elisa, 27 déc. : essayé sur de vrais visages, un papi à la peau claire se voyait proposer une peau très foncée)
        const loin = (b: number) => Math.abs(b - pr.teint!), proche = (peaux[f.id] ?? []).reduce((m, x) => (loin(x.b) < loin(m.b) ? x : m), { t: 0, b: f.t })
        q = proche.t
        score -= [0, q ? 2.4 : 0.4, 9, 13, 16][loin(proche.b)]
      }
    }
  }
  score += noterCoupe(pr, f.id, f.c === 'voile' || f.c === 'chauve')
  // un voile d'une autre couleur : on lui donne la sienne
  if (f.c === 'voile' && pr.cheveux === 'voile' && pr.voile) x = pr.voile
  return { score, q, x }
}

/** Le groupe de la galerie (femme, fille…) qui va avec ce qu'on a dit, s'il n'y en a qu'un. */
export function groupePour(pr: Presentation): string | null {
  if (!pr.age) return pr.genre === 'femme' ? 'femme' : pr.genre === 'homme' ? 'homme' : null
  const enfant = pr.age === 'enfant' || pr.age === 'ado'
  if (pr.genre === 'femme') return enfant ? 'fille' : 'femme'
  if (pr.genre === 'homme') return enfant ? 'garcon' : 'homme'
  return null
}

/**
 * La figurine la plus ressemblante : d'abord le bon âge et le bon genre, puis les cheveux, les lunettes, la peau.
 * Renvoie son numéro (k, à partir de 1), sa taille (a), l'image de peau à prendre (q, 0 : la sienne)
 * et la couleur des cheveux si on doit les reteindre (x, 0 : les siens).
 * `hasard` (entre 0 et 1) départage deux figurines aussi ressemblantes.
 */
export function figurinePour(pr: Presentation, figurines: Fig[], peaux: AutresPeaux, hasard: () => number = Math.random): Proposee | null {
  return figurinesPour(pr, figurines, peaux, 1, hasard)[0] ?? null
}

export type Proposee = { k: number; a: number; q: number; x: number }

/** Les `n` figurines les plus ressemblantes, de la meilleure à la moins bonne. */
export function figurinesPour(pr: Presentation, figurines: Fig[], peaux: AutresPeaux, n: number, hasard: () => number = Math.random): Proposee[] {
  const notes: (Proposee & { score: number })[] = []
  for (let i = 0; i < figurines.length; i++) {
    const f = figurines[i]
    // le vitiligo ne se devine pas : ces figurines-là, on les choisit soi-même dans la galerie
    if (f.v) continue
    const note = noterFigurine(pr, f, peaux)
    if (!note) continue
    notes.push({ k: i + 1, a: f.a, q: note.q, x: note.x, score: note.score + hasard() * 0.6 })
  }
  return notes.sort((a, b) => b.score - a.score).slice(0, n).map(({ k, a, q, x }) => ({ k, a, q, x }))
}

/** Les petites touches qui finissent de lui ressembler : ses yeux, ses taches de rousseur, ses lunettes (si la figurine n'en
 *  porte pas déjà). Ce sont des champs du look (y, f, j, w). */
export function touches(pr: Presentation, aDesLunettes: boolean): { y: number; f: number; j: number; w: number } {
  return {
    y: pr.yeux ?? 0,
    f: pr.rousseur ? 1 : 0,
    j: pr.lunettes && !aDesLunettes ? pr.monture?.[0] ?? 1 : 0,
    w: pr.lunettes && !aDesLunettes ? pr.monture?.[1] ?? 0 : 0,
  }
}

/** Ceux qui vont à tout le monde, femme ou homme (Elisa, 27 déc. : « quand c'est un voile, toujours dire autre chose, et tes
 *  beaux yeux, etc. »). Le regard d'abord, l'allure ensuite : jamais deux fois la même idée. */
const POUR_TOUS = ['tes beaux yeux', 'ton regard pétillant', 'ton air chaleureux', 'ta belle allure']
/** Le compliment qui accompagne celui-ci quand il est seul : sans redire « beau », et le même à chaque fois pour une photo. */
function avecCa(seul: string, pr: Presentation): string {
  const choix = POUR_TOUS.filter((x) => !(/\bbe(au|lle)/.test(seul) && /\bbe(au|lle)/.test(x)) && !(/regard/.test(seul) && /regard|yeux/.test(x)))
  const n = [...JSON.stringify(pr)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  return choix[n % choix.length]
}

/** Ce que Mochi a reconnu sur la photo : toujours un compliment (« J'ai reconnu tes belles boucles brunes et tes jolies lunettes ! » ; Elisa, 27 déc.).
 *  Jamais l'âge, la peau ni l'absence de cheveux : ça se voit sur le personnage, ça ne se commente pas. '' : on n'a rien lu. `autre` : la photo d'un proche (« ses jolies lunettes »). */
export function decrire(pr: Presentation, autre = false): string {
  const mots: string[] = []
  if (pr.cheveux === 'voile') mots.push('ton joli voile')
  else if (pr.cheveux && pr.cheveux !== 'chauve') {
    const boucles = pr.texture === 'boucle' || pr.texture === 'crepu'
    const [ils, elles] = { blond: ['blonds', 'blondes'], roux: ['roux', 'rousses'], brun: pr.nuance === 'clair' ? ['châtains', 'châtain'] : ['bruns', 'brunes'], noir: ['noirs', 'noires'], gris: ['argentés', 'argentées'] }[pr.cheveux as 'blond']
    if (pr.coiffure === 'tresses') mots.push('tes jolies tresses')
    else if (pr.coiffure === 'locks') mots.push('tes belles locks')
    else if (pr.coiffure === 'queue') mots.push('ta jolie queue de cheval')
    else if (boucles && pr.longueur !== 'ras') mots.push(`tes ${pr.longueur === 'long' ? 'magnifiques longues' : 'belles'} boucles ${elles}`)
    else if (pr.longueur === 'long' && pr.coiffure !== 'attache') mots.push(`tes magnifiques longs cheveux ${ils}`)
    else mots.push(`tes beaux cheveux ${ils}`)
  }
  if (pr.barbe === 'moustache') mots.push('ta superbe moustache')
  else if (pr.barbe === 'courte' || pr.barbe === 'longue') mots.push('ta superbe barbe')
  // (jamais deux fois « joli » dans la même phrase)
  if (pr.lunettes) mots.push(/joli/.test(mots.join()) ? 'tes super lunettes' : 'tes jolies lunettes')
  if (pr.rousseur) mots.push('tes adorables taches de rousseur')
  if (pr.grain) mots.push('ton charmant grain de beauté')
  // ni cheveux, ni barbe, ni lunettes : un compliment quand même
  if (!mots.length && pr.cheveux) mots.push('ton beau regard')
  if (!mots.length) return ''
  // une seule chose reconnue (un voile, des cheveux) : elle n'est jamais dite seule
  if (mots.length === 1) mots.push(avecCa(mots[0], pr))
  const m = mots.slice(0, 3)
  const dit = `J’ai reconnu ${m.length === 1 ? m[0] : `${m.slice(0, -1).join(', ')} et ${m[m.length - 1]}`}\u00a0!`
  // la photo d'un proche : ses cheveux, pas « tes cheveux »
  return autre ? dit.replace(/\bt(on|a|es)\b/g, 's$1') : dit
}
