import { todayKey } from './util'

export interface Billet {
  texte: string
  motCle: string
  numeros: [number, number, number]
}

export const BILLETS: Billet[] = [
  { texte: 'Une petite attention aujourd’hui va illuminer toute la soirée à la maison.', motCle: 'Douceur', numeros: [7, 14, 28] },
  { texte: 'Ton idée qui semble simple est exactement celle dont tout le monde a besoin.', motCle: 'Intuition', numeros: [3, 19, 42] },
  { texte: 'Un fou rire inattendu approche : garde l’esprit léger.', motCle: 'Joie', numeros: [9, 21, 33] },
  { texte: 'Ce que tu donnes sans compter revient toujours, souvent par une autre porte.', motCle: 'Retour', numeros: [4, 16, 27] },
  { texte: 'Une bonne nouvelle arrive par message avant la fin de la journée.', motCle: 'Surprise', numeros: [11, 23, 38] },
  { texte: 'Prends cinq minutes rien que pour toi : ta meilleure inspiration t’y attend.', motCle: 'Calme', numeros: [2, 15, 30] },
  { texte: 'Quelqu’un autour de toi admire discrètement ton énergie et ta bienveillance.', motCle: 'Lien', numeros: [8, 17, 41] },
  { texte: 'Il n’est jamais trop tard pour reprendre ce que ton cœur n’a pas oublié.', motCle: 'Espoir', numeros: [5, 12, 36] },
  { texte: 'La chance sourit aujourd’hui à ceux qui osent proposer en premier.', motCle: 'Audace', numeros: [1, 18, 29] },
  { texte: 'Un repas partagé sans écrans apportera la meilleure conversation de la semaine.', motCle: 'Partage', numeros: [6, 24, 39] },
  { texte: 'Tu vas résoudre sans effort un détail qui te tracassait depuis plusieurs jours.', motCle: 'Clarté', numeros: [10, 22, 44] },
  { texte: 'Un souvenir heureux va refaire surface et te donner un bel élan.', motCle: 'Gratitude', numeros: [13, 25, 31] },
  { texte: 'Écoute ton cœur, mais laisse aussi le temps te répondre.', motCle: 'Patience', numeros: [7, 20, 35] },
  { texte: 'Les plus belles conversations commencent souvent par un simple bonjour.', motCle: 'Rencontre', numeros: [4, 14, 40] },
  { texte: 'Ta bonne humeur est contagieuse aujourd’hui, sers-t’en comme super-pouvoir.', motCle: 'Rayonnement', numeros: [9, 26, 37] },
  { texte: 'Un petit pas aujourd’hui vaut mieux qu’un plan parfait remis à demain.', motCle: 'Action', numeros: [3, 11, 32] },
  { texte: 'La maison réserve une belle complicité ce week-end.', motCle: 'Famille', numeros: [8, 16, 28] },
  { texte: 'Tu n’as pas besoin d’être parfait pour être exactement à ta place.', motCle: 'Acceptation', numeros: [12, 27, 45] },
  { texte: 'Un compliment sincère que tu vas faire changera la journée de quelqu’un.', motCle: 'Chaleur', numeros: [5, 19, 34] },
  { texte: 'Se reposer n’est pas perdre du temps, c’est reprendre des forces pour aimer mieux.', motCle: 'Repos', numeros: [2, 21, 30] },
  { texte: 'Ce qui semble un détour aujourd’hui deviendra peut-être le plus beau chemin.', motCle: 'Chemin', numeros: [6, 17, 43] },
  { texte: 'Ce soir, couche-toi fier de ce que tu as accompli, même les petites choses.', motCle: 'Fierté', numeros: [10, 23, 38] },
  { texte: 'Le bonheur habite souvent plus près qu’on ne le croit : à la table d’à côté.', motCle: 'Présence', numeros: [15, 29, 41] },
  { texte: 'Ton calme face aux imprévus est ta plus grande force cette semaine.', motCle: 'Sérénité', numeros: [1, 13, 26] },
  { texte: 'Un mot doux dit au bon moment peut rester dans un cœur toute une vie.', motCle: 'Parole', numeros: [6, 18, 37] },
  { texte: 'La famille, ce n’est pas seulement vivre sous le même toit, c’est se choisir chaque jour.', motCle: 'Choix', numeros: [2, 24, 41] },
  { texte: 'Ce que tu pardonnes te libère autant que celui que tu pardonnes.', motCle: 'Pardon', numeros: [9, 15, 30] },
  { texte: 'Les souvenirs les plus précieux ne coûtent rien : ils se vivent ensemble.', motCle: 'Ensemble', numeros: [4, 22, 44] },
  { texte: 'Prendre le temps d’écouter, c’est déjà offrir beaucoup.', motCle: 'Écoute', numeros: [11, 27, 39] },
  { texte: 'Chaque jour passé ensemble est un cadeau qu’on ne peut pas rattraper demain.', motCle: 'Aujourd’hui', numeros: [3, 16, 35] },
  { texte: 'Grandir ensemble demande du temps, et c’est ce temps qui crée les liens.', motCle: 'Grandir', numeros: [8, 25, 42] },
  { texte: 'Dire merci sincèrement change le regard sur toute la journée.', motCle: 'Merci', numeros: [5, 19, 31] },
  { texte: 'Ce que tu sèmes dans le cœur des autres fleurit souvent sans que tu le voies.', motCle: 'Graines', numeros: [12, 28, 45] },
  { texte: 'Le silence partagé avec ceux qu’on aime vaut parfois mille mots.', motCle: 'Silence', numeros: [7, 21, 34] },
  { texte: 'Tu es plus fort que les jours difficiles que tu as déjà traversés.', motCle: 'Force', numeros: [10, 26, 40] },
  { texte: 'Aimer, c’est aussi laisser à l’autre le temps de grandir à son rythme.', motCle: 'Respect', numeros: [1, 17, 33] },
  { texte: 'Les racines de la famille nourrissent les branches de demain.', motCle: 'Racines', numeros: [13, 29, 43] },
  { texte: 'Les jours simples passés ensemble deviennent les souvenirs les plus doux.', motCle: 'Simplicité', numeros: [6, 23, 38] },
  { texte: 'Ce que tu dis avec le cœur trouve toujours son chemin.', motCle: 'Cœur', numeros: [4, 20, 36] },
  { texte: 'La confiance se construit dans les petites promesses tenues.', motCle: 'Promesses', numeros: [9, 24, 32] },
  { texte: 'Regarder quelqu’un avec bienveillance, c’est déjà l’aider à grandir.', motCle: 'Bienveillance', numeros: [2, 18, 45] },
  { texte: 'Un sourire partagé le matin peut éclairer toute la maison.', motCle: 'Sourire', numeros: [11, 30, 41] },
  { texte: 'Les liens les plus forts se tissent dans les moments ordinaires.', motCle: 'Liens', numeros: [5, 22, 37] },
  { texte: 'Chaque personne de la maison apporte une lumière que les autres n’ont pas.', motCle: 'Lumière', numeros: [8, 27, 44] },
]

export const NB_BISCUITS = 6

export interface BiscuitOuvert {
  date: string
  biscuitIndex: number
  fortuneIndex: number
}

/** Chaque biscuit a déjà son billet quand on le choisit. On écarte le dernier lu. */
export function preparerBoite(dernier?: number) {
  const billets = BILLETS.map((_, i) => i).filter(i => i !== dernier)
  return Array.from({ length: NB_BISCUITS }, () => billets.splice(Math.floor(Math.random() * billets.length), 1)[0])
}

export const cleBiscuit = (id: string) => `nidoo_fortune_cookie_${id}`
const enMemoire = new Map<string, BiscuitOuvert>()

export function dernierBiscuit(id: string): BiscuitOuvert | null {
  if (enMemoire.has(id)) return enMemoire.get(id)!
  try {
    const b = JSON.parse(localStorage.getItem(cleBiscuit(id)) ?? 'null')
    if (typeof b?.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return null
    if (!Number.isInteger(b.biscuitIndex) || b.biscuitIndex < 0 || b.biscuitIndex >= NB_BISCUITS) return null
    if (!Number.isInteger(b.fortuneIndex) || b.fortuneIndex < 0 || b.fortuneIndex >= BILLETS.length) return null
    return b
  } catch {
    return null
  }
}

/** Relire avant d'écrire, au cas où un autre onglet aurait déjà révélé le billet. */
export function ouvrirBiscuit(id: string, biscuitIndex: number, fortuneIndex: number, date = todayKey()): BiscuitOuvert {
  const precedent = dernierBiscuit(id)
  if (precedent?.date === date) return precedent
  const resultat = { date, biscuitIndex, fortuneIndex }
  try {
    localStorage.setItem(cleBiscuit(id), JSON.stringify(resultat))
    enMemoire.delete(id)
  } catch {
    // Si le stockage est bloqué ou plein, garder le billet le temps de la session.
    enMemoire.set(id, resultat)
  }
  noterAuCarnet(id, fortuneIndex, date)
  return resultat
}

/** Le carnet : les messages déjà découverts et les jours où l'on a ouvert un biscuit. */
export interface Carnet {
  vus: number[]
  jours: string[]
}

export const cleCarnet = (id: string) => `nidoo_fortune_carnet_${id}`
const carnetsEnMemoire = new Map<string, Carnet>()
const JOUR = /^\d{4}-\d{2}-\d{2}$/

function lireCarnet(id: string): Carnet {
  if (carnetsEnMemoire.has(id)) return carnetsEnMemoire.get(id)!
  try {
    const c = JSON.parse(localStorage.getItem(cleCarnet(id)) ?? 'null')
    return {
      vus: Array.isArray(c?.vus) ? c.vus.filter((i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < BILLETS.length) : [],
      jours: Array.isArray(c?.jours) ? c.jours.filter((j: unknown) => typeof j === 'string' && JOUR.test(j)) : [],
    }
  } catch {
    return { vus: [], jours: [] }
  }
}

function noterAuCarnet(id: string, fortuneIndex: number, date: string) {
  const c = lireCarnet(id)
  const carnet: Carnet = {
    vus: c.vus.includes(fortuneIndex) ? c.vus : [...c.vus, fortuneIndex],
    jours: (c.jours.includes(date) ? c.jours : [...c.jours, date]).sort().slice(-400),
  }
  try {
    localStorage.setItem(cleCarnet(id), JSON.stringify(carnet))
    carnetsEnMemoire.delete(id)
  } catch {
    carnetsEnMemoire.set(id, carnet)
  }
}

/** Le carnet d'un membre, avec le dernier biscuit ouvert (même s'il date d'avant le carnet). */
export function carnetBiscuits(id: string): Carnet {
  const c = lireCarnet(id)
  const d = dernierBiscuit(id)
  if (!d) return c
  return {
    vus: c.vus.includes(d.fortuneIndex) ? c.vus : [...c.vus, d.fortuneIndex],
    jours: c.jours.includes(d.date) ? c.jours : [...c.jours, d.date].sort(),
  }
}

function veille(jour: string) {
  const [a, m, j] = jour.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, j - 1)).toISOString().slice(0, 10)
}

/** Les jours d'affilée : la série tient encore tant qu'hier compte et qu'on n'a pas ouvert celui d'aujourd'hui. */
export function serieBiscuits(jours: string[], aujourdhui: string) {
  const faits = new Set(jours)
  let jour = faits.has(aujourdhui) ? aujourdhui : veille(aujourdhui)
  let n = 0
  while (faits.has(jour)) {
    n++
    jour = veille(jour)
  }
  return n
}

/** Le texte publié dans le fil : le billet, sans les numéros (ils sont pour soi). */
export const DEBUT_FIL = '🥠 Mon biscuit porte-bonheur'
export function texteFilBiscuit(billet: Billet) {
  return `${DEBUT_FIL} · ${billet.motCle}\n« ${billet.texte} »`
}

export function msAvantMinuit(maintenant = new Date()) {
  const demain = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1)
  return demain.getTime() - maintenant.getTime()
}

export function decompteBiscuit(maintenant = new Date()) {
  const s = Math.ceil(msAvantMinuit(maintenant) / 1000)
  const deux = (n: number) => String(n).padStart(2, '0')
  return `${deux(Math.floor(s / 3600))} h ${deux(Math.floor(s / 60) % 60)} min ${deux(s % 60)} s`
}

export function messageBiscuit(billet: Billet, prenom?: string) {
  return `🥠 Biscuit du jour Nidoo${prenom ? ` (${prenom})` : ''} · ${billet.motCle}\n« ${billet.texte} »`
}
