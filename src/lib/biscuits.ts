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
  { texte: 'Ce que tu organises avec patience portera ses fruits dès cette semaine.', motCle: 'Élan', numeros: [4, 16, 27] },
  { texte: 'Une bonne nouvelle arrive par message avant la fin de la journée.', motCle: 'Surprise', numeros: [11, 23, 38] },
  { texte: 'Prends cinq minutes rien que pour toi : ta meilleure inspiration t’y attend.', motCle: 'Calme', numeros: [2, 15, 30] },
  { texte: 'Quelqu’un autour de toi admire discrètement ton énergie et ta bienveillance.', motCle: 'Lien', numeros: [8, 17, 41] },
  { texte: 'Un projet mis de côté est prêt à redémarrer sous un angle beaucoup plus fluide.', motCle: 'Renouveau', numeros: [5, 12, 36] },
  { texte: 'La chance sourit aujourd’hui à ceux qui osent proposer en premier.', motCle: 'Audace', numeros: [1, 18, 29] },
  { texte: 'Un repas partagé sans écrans apportera la meilleure conversation de la semaine.', motCle: 'Partage', numeros: [6, 24, 39] },
  { texte: 'Tu vas résoudre sans effort un détail qui te tracassait depuis plusieurs jours.', motCle: 'Clarté', numeros: [10, 22, 44] },
  { texte: 'Un souvenir heureux va refaire surface et te donner un bel élan.', motCle: 'Gratitude', numeros: [13, 25, 31] },
  { texte: 'Fais confiance à ton premier choix : c’est le bon.', motCle: 'Cap', numeros: [7, 20, 35] },
  { texte: 'Une rencontre ou un échange imprévu ouvrira une porte intéressante.', motCle: 'Hasard', numeros: [4, 14, 40] },
  { texte: 'Ta bonne humeur est contagieuse aujourd’hui, sers-t’en comme super-pouvoir.', motCle: 'Rayonnement', numeros: [9, 26, 37] },
  { texte: 'Un petit pas aujourd’hui vaut mieux qu’un plan parfait remis à demain.', motCle: 'Action', numeros: [3, 11, 32] },
  { texte: 'La maison réserve une belle complicité ce week-end.', motCle: 'Famille', numeros: [8, 16, 28] },
  { texte: 'Tu es exactement au bon endroit pour franchir la prochaine étape.', motCle: 'Confiance', numeros: [12, 27, 45] },
  { texte: 'Un compliment sincère que tu vas faire changera la journée de quelqu’un.', motCle: 'Chaleur', numeros: [5, 19, 34] },
  { texte: 'L’équilibre entre travail et détente te réussit particulièrement bien en ce moment.', motCle: 'Harmonie', numeros: [2, 21, 30] },
  { texte: 'Une astuce trouvée par hasard va te faire gagner un temps précieux.', motCle: 'Ingéniosité', numeros: [6, 17, 43] },
  { texte: 'Ce soir, couche-toi fier de ce que tu as accompli, même les petites choses.', motCle: 'Fierté', numeros: [10, 23, 38] },
  { texte: 'Une envie d’évasion se précise : commence à noter tes idées.', motCle: 'Horizon', numeros: [15, 29, 41] },
  { texte: 'Ton calme face aux imprévus est ta plus grande force cette semaine.', motCle: 'Sérénité', numeros: [1, 13, 26] },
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
  return resultat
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
  return `🥠 Biscuit du jour NIDOO${prenom ? ` (${prenom})` : ''} · ${billet.motCle}\n« ${billet.texte} »\nNuméros porte-bonheur · ${billet.numeros.join(' · ')}`
}
