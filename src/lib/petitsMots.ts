// Les petits mots du compagnon (Elisa, 19 déc. : « Mochi • Les petits mots », 192 répliques écrites pour le panda,
// « à adapter » aux animaux). Les 16 thèmes et leurs 12 répliques sont ceux du document ; ce qui n'allait qu'au panda
// est adapté à chaque compagnon (ses bambous, « petit panda », « au pays des pandas »…), à son corps (le hibou et le
// pingouin ont des plumes et un bec, pas de fourrure ni d'oreilles), à son coin (coussin, panier, arbre, niche — ou
// l'herbe s'il n'en a pas) et à ses jouets. Son prénom est celui que la famille lui a donné.

export type Categorie =
  | 'caresse' | 'nuit' | 'reveil' | 'faim' | 'apresRepas' | 'friandise' | 'jeu' | 'brosse'
  | 'joie' | 'retrouvailles' | 'ennui' | 'tristesse' | 'grandir' | 'etoiles' | 'nid' | 'famille'
export type Mot = { emoji: string; texte: string }

/** Ce qu'on sait de lui et du moment, pour dire la bonne phrase. */
export type Contexte = {
  espece: string
  nom: string
  /** son coin (lit:coussin, lit:panier, lit:arbre, lit:niche), s'il en a un */
  coin?: string | null
  /** le jouet avec lequel on joue en ce moment (jeu:balle…) */
  jouet?: string | null
  /** les jouets qu'il a */
  jouets?: string[]
  /** l'heure du téléphone (0–23) */
  heure?: number
  /** plus une croquette au placard */
  placardVide?: boolean
  /** il est adulte (il ne grandira plus) */
  adulte?: boolean
  /** dans « Maison, coussin et accessoires » : une nouvelle tenue (look) ou un nouveau coin (coin) */
  quoi?: 'look' | 'coin'
}

type Espece = {
  /** son nom de petit (« un petit chaton ») */ petit: string
  /** adulte (« bientôt un grand chat ») */ grand: string
  /** au pluriel (« au pays des chats ») */ grands: string
  plumes: boolean
  /** ses ailes, s'il a des plumes */ ailes?: string
  moustaches: boolean
  /** ce qu'il compte pour s'endormir */ compte: string
  /** sa gourmandise de rêve */ reve: string
  /** les histoires qu'il s'invente (« de bambous ») */ histoires: string
}
const ESPECES: Record<string, Espece> = {
  chat: { petit: 'chaton', grand: 'chat', grands: 'chats', plumes: false, moustaches: true, compte: 'les pelotes de laine', reve: 'croquettes au thon', histoires: 'de souris' },
  chien: { petit: 'chiot', grand: 'chien', grands: 'chiens', plumes: false, moustaches: true, compte: 'les os', reve: 'os', histoires: 'd’os' },
  lapin: { petit: 'lapin', grand: 'lapin', grands: 'lapins', plumes: false, moustaches: true, compte: 'les carottes', reve: 'carottes', histoires: 'de carottes' },
  renard: { petit: 'renardeau', grand: 'renard', grands: 'renards', plumes: false, moustaches: true, compte: 'les étoiles filantes', reve: 'myrtilles', histoires: 'de forêt' },
  panda: { petit: 'panda', grand: 'panda', grands: 'pandas', plumes: false, moustaches: false, compte: 'les bambous', reve: 'bambous', histoires: 'de bambous' },
  koala: { petit: 'koala', grand: 'koala', grands: 'koalas', plumes: false, moustaches: false, compte: 'les feuilles d’eucalyptus', reve: 'feuilles d’eucalyptus', histoires: 'd’eucalyptus' },
  pingouin: { petit: 'pingouin', grand: 'pingouin', grands: 'pingouins', plumes: true, ailes: 'ailerons', moustaches: false, compte: 'les flocons', reve: 'poissons', histoires: 'de banquise' },
  hibou: { petit: 'hibou', grand: 'hibou', grands: 'hiboux', plumes: true, ailes: 'ailes', moustaches: false, compte: 'les étoiles', reve: 'noisettes', histoires: 'd’étoiles' },
}

type Coin = { cle: string | null; mon: string; ce: string; sur: string; dans: string; a: string }
const COINS: Record<string, Omit<Coin, 'cle'>> = {
  'lit:coussin': { mon: 'mon coussin', ce: 'ce coussin', sur: 'sur mon coussin', dans: 'dans mon coussin', a: 'à mon coussin' },
  'lit:panier': { mon: 'mon panier', ce: 'ce panier', sur: 'dans mon panier', dans: 'dans mon panier', a: 'à mon panier' },
  'lit:arbre': { mon: 'mon arbre', ce: 'cet arbre', sur: 'dans mon arbre', dans: 'dans mon arbre', a: 'à mon arbre' },
  'lit:niche': { mon: 'ma niche', ce: 'cette niche', sur: 'dans ma niche', dans: 'dans ma niche', a: 'à ma niche' },
}
/** sans coin à lui, il vit dans la prairie */
const SANS_COIN: Omit<Coin, 'cle'> = { mon: 'mon petit coin d’herbe', ce: 'ce petit coin', sur: 'dans l’herbe', dans: 'dans l’herbe toute douce', a: 'aux fleurs' }

/** ses jouets : « ma balle », et prêt(e) */
const JOUETS: Record<string, { mon: string; pret: string }> = {
  'jeu:balle': { mon: 'ma balle', pret: 'prête' },
  'jeu:pelote': { mon: 'ma pelote', pret: 'prête' },
  'jeu:souris': { mon: 'ma petite souris', pret: 'prête' },
  'jeu:os': { mon: 'mon os', pret: 'prêt' },
  'jeu:plumeau': { mon: 'ma canne à plumes', pret: 'prête' },
}

type C = Contexte & { e: Espece; c: Coin; h: number }
type Ligne = string | ((c: C) => string | null)

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** « de bambous », « d’os » */
const de = (s: string) => (/^[aeiouyhéèêàâîôû]/i.test(s) ? `d’${s}` : `de ${s}`)

/** Les 16 thèmes du document, dans son ordre, 12 répliques chacun. */
export const PETITS_MOTS: Record<Categorie, Ligne[]> = {
  // 01 Caresses et câlins
  caresse: [
    'Hihi… ça chatouille sous les pattes !',
    'Encore un tout petit câlin ?',
    'Mmh… ne t’arrête pas !',
    'Tu as trouvé mon bouton à câlins !',
    'Je deviens une petite boule de bonheur.',
    (c) => (c.e.plumes ? 'Hihi… mon bec aussi !' : 'Hihi… mon nez aussi !'),
    'Je pourrais rester comme ça toute la journée.',
    (c) => (c.e.plumes ? 'Mes petites plumes adorent ça !' : 'Mes petites oreilles adorent ça !'),
    'Câlin reçu, câlin rendu !',
    'Je fonds comme un chamallow.',
    (c) => (c.espece === 'chien' ? 'Hihi… ma queue remue de bonheur !' : 'Hihi… je remue de bonheur !'),
    'Un câlin pour la route ?',
  ],
  // 02 Sommeil et nuit
  nuit: [
    (c) => `Chuuut… je compte ${c.e.compte}.`,
    'Hihi… je fais semblant de dormir.',
    'Encore cinq petites minutes…',
    'Mes paupières sont toutes lourdes.',
    'Tu me bordes ?',
    'Bonne nuit, mon humain préféré.',
    'Zzz… je rêve de goûter.',
    'Un bisou avant le dodo ?',
    (c) => `${cap(c.c.mon)} m’appelle…`,
    (c) => `Je suis déjà au pays des ${c.e.grands}.`,
    'Mmh… quel joli rêve !',
    'On se retrouve demain ?',
  ],
  // 03 Réveil et matin
  reveil: [
    'Coucou… mes yeux sont enfin ouverts !',
    'Hihi… j’ai dormi comme un bébé.',
    'Bonjour, toi !',
    'Un petit étirement et c’est parti !',
    (c) => `J’ai rêvé d’une montagne ${de(c.e.reve)}.`,
    'On commence par un câlin ?',
    'Mes petites pattes se réveillent.',
    'Il est déjà l’heure de se lever ?',
    'Une nouvelle journée avec vous !',
    'Mmh… ça sent le petit-déjeuner.',
    'Je suis prêt pour des aventures !',
    'Hihi… j’ai la tête toute ébouriffée.',
  ],
  // 04 Faim et placard vide
  faim: [
    'Mon bidou fait grou grou…',
    'Hihi… tu as entendu mon ventre ?',
    'Une petite croquette, s’il te plaît ?',
    'Je crois que mon bol a disparu… enfin, son contenu !',
    'Mon ventre réclame un goûter.',
    (c) => (c.placardVide ? 'On passe à la supérette ?' : null),
    'Je rêve de croquettes croustillantes.',
    'Mmh… qu’est-ce qu’on mange ?',
    (c) => `Un petit repas pour un petit ${c.e.petit} ?`,
    'Mon bidou attend son bonheur.',
    'Je garde une place pour le dessert !',
    'Hihi… je suis un petit gourmand.',
  ],
  // 05 Après le repas
  apresRepas: [
    'Miam… c’était trop bon !',
    'Mon bidou est tout rond.',
    (c) => (c.e.plumes ? 'Hihi… j’en ai plein le bec !' : c.e.moustaches ? 'Hihi… j’en ai plein les moustaches !' : 'Hihi… j’en ai plein les joues !'),
    'Merci pour ce festin !',
    'Je crois que je vais faire une sieste.',
    'Mission croquettes accomplie !',
    'Mmh… quel régal !',
    'Mon bol est tout propre maintenant.',
    'Je suis repu et tout content.',
    (c) => `Un petit rot de ${c.e.petit}… oups !`,
    'J’ai gardé la dernière bouchée pour la fin.',
    'Le chef mérite un câlin !',
  ],
  // 06 Friandises
  friandise: [
    'Hihi… c’est pour moi, ça ?',
    'Une surprise qui se mange !',
    'Je peux en avoir une toute petite ?',
    'Miam, mon goûter préféré !',
    'Mes yeux brillent de gourmandise.',
    'Je vais la savourer doucement.',
    'Hihi… j’ai senti le paquet !',
    'Une friandise et je danse !',
    'Crounch crounch… délicieux !',
    'Tu connais mes petits plaisirs.',
    'Je garde les miettes pour plus tard.',
    'Oh là là, quel trésor !',
  ],
  // 07 Jeu et amusement
  jeu: [
    'Hihi… à toi de jouer !',
    'Attrape-moi si tu peux !',
    (c) => `Attention, ${c.e.petit} en action !`,
    'On fait une petite partie ?',
    'Je suis rapide comme un escargot pressé !',
    'Hihi… encore une manche !',
    (c) => {
      const j = c.jouet ? JOUETS[c.jouet] : null
      return j ? `${cap(j.mon)} est ${j.pret} !` : null
    },
    'Oups… j’ai roulé trop loin.',
    'On invente un nouveau jeu ?',
    'Je parie que je vais rire !',
    'Mes pattes ont envie de bouger.',
    'Même quand je perds, je m’amuse !',
  ],
  // 08 Brossage et toilette
  brosse: [
    (c) => (c.e.plumes ? `Hihi… ça chatouille sous les ${c.e.ailes} !` : 'Hihi… ça chatouille les oreilles !'),
    'Tout doux, tout beau !',
    'Regarde comme je suis fluffy !',
    'Mmh… un vrai massage.',
    (c) => (c.e.plumes ? 'Mes petites plumes sont toutes légères.' : 'Ma petite fourrure est toute légère.'),
    'Je suis prêt pour une photo !',
    'Hihi… pas la mèche du dessus !',
    (c) => (c.e.plumes ? 'Encore un petit coup sur la tête.' : 'Encore un petit coup derrière les oreilles.'),
    'Je sens bon le propre !',
    'On dirait un nuage avec des pattes.',
    'Merci pour mon petit relooking.',
    'Je suis tout pomponné !',
  ],
  // 09 Joie et affection
  joie: [
    'Hihi… mon cœur fait boum boum !',
    'Je suis bien dans notre petit nid.',
    'Tu viens de faire ma journée !',
    (c) => `Je t’envoie un câlin de ${c.e.petit}.`,
    'Mes joues sont toutes roses.',
    (c) => (c.e.plumes ? 'Je souris jusqu’au bout du bec !' : 'Je souris jusque dans mes oreilles !'),
    'Quel bonheur d’être avec vous.',
    'Hihi… je ne tiens plus en place !',
    'Je garde ce moment dans mon petit cœur.',
    'Aujourd’hui, tout est doux.',
    'Un peu de bonheur à partager ?',
    'Je suis une boule de joie !',
  ],
  // 10 Retrouvailles et absence
  retrouvailles: [
    'Oh, coucou toi !',
    'Hihi… te revoilà !',
    'J’ai plein de câlins en réserve.',
    'Tu veux me raconter ta journée ?',
    'Je te gardais une petite place.',
    'Ça fait plaisir de te voir !',
    'Devine qui est content de te retrouver ?',
    (c) => `J’étais bien installé ${c.c.sur}.`,
    'Viens, on passe un petit moment ensemble.',
    'Hihi… surprise, je suis là !',
    'On reprend nos aventures ?',
    'Bienvenue dans notre petit nid !',
  ],
  // 11 Ennui et envie de compagnie
  ennui: [
    'On fait quelque chose ensemble ?',
    (c) => `Hihi… je parle ${c.c.a}.`,
    'Mes pattes cherchent une aventure.',
    'Un petit jeu me ferait plaisir.',
    'Je pourrais apprendre à danser…',
    // les étoiles se regardent le soir ; le jour, ce sont les nuages
    (c) => (c.h >= 17 || c.h < 6 ? 'On regarde les étoiles ?' : 'On regarde les nuages ?'),
    (c) => `Je m’invente des histoires ${c.e.histoires}.`,
    'Un petit coucou, ça me ferait plaisir.',
    (c) => {
      const j = c.jouets?.map((k) => JOUETS[k]).find(Boolean)
      return j ? `Je crois que ${j.mon} s’ennuie aussi.` : 'Je crois que les fleurs s’ennuient aussi.'
    },
    'Et si on faisait une cabane ?',
    'Je suis d’humeur à rigoler.',
    'On se fait une pause câlin ?',
  ],
  // 12 Tristesse et réconfort
  tristesse: [
    'Aujourd’hui, je suis un peu raplapla.',
    'J’ai envie d’un moment tout doux.',
    'Un petit câlin me ferait du bien.',
    (c) => `Je vais me blottir ${c.c.dans}.`,
    (c) => `Même les ${c.e.grands} ont des jours gris.`,
    'Mmh… je prends mon temps.',
    'On reste un peu au calme ?',
    'Je regarde les nuages passer.',
    'Une petite pensée douce pour aujourd’hui.',
    'Demain sera une nouvelle aventure.',
    'Je vais faire une petite pause.',
    'Hihi… un sourire revient doucement.',
  ],
  // 13 Progression et croissance
  grandir: [
    'Hihi… je grandis un petit peu !',
    'Mes pattes deviennent grandes !',
    'Encore un joli souvenir dans mon cœur.',
    'Je découvre le monde à mon rythme.',
    'Regarde comme j’ai grandi !',
    (c) => `Une nouvelle étape pour ${c.nom} !`,
    (c) => `Je reste ton petit ${c.e.petit}, promis.`,
    'Mes aventures ne font que commencer.',
    'Un cœur de plus à collectionner !',
    'Je suis fier de mes petites pattes.',
    (c) => (c.adulte ? null : `Hihi… bientôt un grand ${c.e.grand} !`),
    'On fête ça avec une petite danse ?',
  ],
  // 14 Étoiles et récompenses
  etoiles: [
    'Oh, une étoile qui brille !',
    'Hihi… un petit trésor !',
    'On ajoute ça à notre collection.',
    'Une étoile de plus dans notre ciel.',
    'Tadam… jolie récompense !',
    (c) => (c.e.plumes ? `Mes ${c.e.ailes} applaudissent !` : 'Mes pattes applaudissent !'),
    'Je fais une danse de la victoire.',
    'Quelle belle surprise !',
    'Hihi… ça scintille !',
    'Un petit pas, une belle étoile.',
    'On a bien joué !',
    'Je range mon trésor précieusement.',
  ],
  // 15 Maison, coussin et accessoires — un nouveau coin (coin) ou une nouvelle tenue (look)
  nid: [
    (c) => (c.quoi === 'look' ? null : 'Hihi… c’est mon nouveau coin préféré !'),
    (c) => (c.quoi === 'look' ? null : c.c.cle === 'lit:coussin' || c.c.cle === 'lit:panier' ? `${cap(c.c.mon)} est un petit nuage.` : null),
    (c) => (c.quoi === 'look' ? null : 'Je me sens comme chez moi.'),
    (c) => (c.quoi === 'look' ? null : 'Oh, c’est joli par ici !'),
    (c) => (c.quoi === 'look' ? null : 'On décore notre petit nid ?'),
    (c) => (c.quoi === 'look' || !c.c.cle ? null : `Je vais tester ${c.c.ce} très sérieusement.`),
    (c) => (c.quoi === 'coin' ? null : 'Hihi… regarde mon nouveau look !'),
    (c) => (c.quoi === 'look' ? null : 'Un petit coin rien qu’à moi.'),
    (c) => (c.quoi === 'look' ? null : 'Je pourrais faire la sieste ici.'),
    'Ça mérite une petite danse !',
    (c) => (c.quoi === 'look' ? null : 'Mon nid devient de plus en plus douillet.'),
    (c) => (c.quoi === 'coin' ? null : `Je suis prêt pour le défilé des ${c.e.grands}.`),
  ],
  // 16 Famille et moments partagés
  famille: [
    'Coucou, toute la famille !',
    'Hihi… câlin collectif !',
    'Notre petit nid est plein de vie.',
    'On se raconte nos aventures ?',
    'Une petite pensée pour chacun de vous.',
    'Je distribue des câlins imaginaires !',
    'Quel joli moment ensemble.',
    'Même de loin, on partage des sourires.',
    'Hihi… qui veut jouer avec moi ?',
    'Je vous envoie une pluie de douceur.',
    'Un souvenir de plus dans notre nid.',
    (c) => (c.h >= 17 ? 'Bonne soirée, mes humains !' : null),
  ],
}

const EMOJIS: Record<Categorie, string> = {
  caresse: '🥰', nuit: '🌙', reveil: '☀️', faim: '🥣', apresRepas: '😋', friandise: '🍪', jeu: '🎉', brosse: '✨',
  joie: '💜', retrouvailles: '👋', ennui: '💭', tristesse: '☁️', grandir: '🌱', etoiles: '⭐', nid: '🏡', famille: '💞',
}

/** Une espace fine insécable avant ! ? : ; (comme partout dans l'appli). */
const typo = (s: string) => s.replace(/ ([!?:;])/g, '\u202F$1')

const enrichir = (x: Contexte): C => ({
  ...x,
  e: ESPECES[x.espece] ?? ESPECES.panda,
  c: x.coin && COINS[x.coin] ? { cle: x.coin, ...COINS[x.coin] } : { cle: null, ...SANS_COIN },
  h: x.heure ?? new Date().getHours(),
})

/** Les répliques d'un thème qui vont à ce compagnon, à ce moment : [index dans le thème, texte]. */
export function repliques(cat: Categorie, x: Contexte): [number, string][] {
  const c = enrichir(x)
  const out: [number, string][] = []
  PETITS_MOTS[cat].forEach((l, i) => {
    const t = typeof l === 'string' ? l : l(c)
    if (t) out.push([i, typo(t)])
  })
  return out
}

/** Le sac : chaque réplique d'un thème sort une fois avant qu'une autre ne revienne (« une phrase différente à chaque
 *  fois ») — ce qu'il reste à tirer, par thème. Gardé sur le téléphone. */
export type Sac = { lire: () => Record<string, number[]>; ecrire: (s: Record<string, number[]>) => void }
const CLE_SAC = 'nidoo.compagnon.mots'
export const sacDuTelephone: Sac = {
  lire: () => {
    try {
      return JSON.parse(localStorage.getItem(CLE_SAC) ?? '{}') as Record<string, number[]>
    } catch {
      return {}
    }
  },
  ecrire: (s) => {
    try {
      localStorage.setItem(CLE_SAC, JSON.stringify(s))
    } catch {
      /* sans conséquence : il redira peut-être une phrase */
    }
  },
}

const melange = (n: number, hasard: () => number) => {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Une réplique du thème, jamais `sauf` (ce qu'il vient de dire), en vidant le sac avant de le remplir à nouveau. */
export function tirer(cat: Categorie, x: Contexte, o: { sauf?: string; sac?: Sac; hasard?: () => number } = {}): Mot {
  const sac = o.sac ?? sacDuTelephone
  const hasard = o.hasard ?? Math.random
  const possibles = new Map(repliques(cat, x))
  const tout = sac.lire()
  let reste = (tout[cat] ?? []).filter((i) => i < PETITS_MOTS[cat].length)
  const choisir = () => reste.find((i) => possibles.has(i) && possibles.get(i) !== o.sauf)
  let i = choisir()
  if (i == null) {
    reste = melange(PETITS_MOTS[cat].length, hasard)
    i = choisir()
  }
  const texte = i != null ? possibles.get(i)! : [...possibles.values()][0] ?? '…'
  tout[cat] = reste.filter((k) => k !== i)
  sac.ecrire(tout)
  return { emoji: x.quoi === 'look' ? '🎀' : EMOJIS[cat], texte }
}
