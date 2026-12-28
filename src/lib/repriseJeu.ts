// Retrouver son jeu (Elisa, 27 déc. 2026 : « je suis allée dans une autre application, je suis revenue, j'ai perdu le jeu »).
// Quand on passe un moment ailleurs, l'iPhone peut vider la mémoire de Nidoo : au retour, l'appli repart de zéro, sur l'accueil.
// Le jeu ouvert est donc noté sur le téléphone ; si l'appli repart peu après, il se rouvre là où on en était. Quitter le jeu
// (« ‹ Jeux ») l'efface. Une partie avec un proche est déjà gardée par la maison ; celle contre le compagnon, qui ne se joue que
// sur ce téléphone, est gardée ici, coup par coup.

/** L'appli s'ouvre pour autre chose (une notification, un widget) : le jeu retrouvé lui laisse la place. */
export const AUTRE_CHOSE = 'nidoo-autre-chose'

const CLE = 'nidoo.jeu-ouvert'
const DUEL = 'nidoo.jeu-duel'
/** Parti depuis plus longtemps : on revient pour autre chose, l'accueil s'ouvre. */
export const REPRISE_MS = 30 * 60 * 1000
/** Rouvert il y a si peu, et l'appli repart encore : on ne s'obstine pas. */
const BOUCLE_MS = 25 * 1000

type Note = { maison: string; moi: string; jeu: string; le: number; rouvert?: number }
const lire = <T,>(cle: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? 'null') as T | null
  } catch {
    return null
  }
}
const ecrire = (cle: string, v: unknown) => {
  try {
    if (v == null) localStorage.removeItem(cle)
    else localStorage.setItem(cle, JSON.stringify(v))
  } catch {
    /* plein ou interdit : le jeu ne se rouvrira pas tout seul */
  }
}

/** `jeu` : l'identifiant d'une partie, ou le nom d'un jeu ; null : on l'a quitté. */
export function noterJeu(ou: { maison: string; moi: string; jeu: string } | null, maintenant = Date.now()) {
  if (!ou) {
    ecrire(CLE, null)
    ecrire(DUEL, null)
    return
  }
  const avant = lire<Note>(CLE)
  ecrire(CLE, { ...ou, le: maintenant, rouvert: avant?.jeu === ou.jeu ? avant.rouvert : undefined })
}
/** On passe dans une autre appli : c'est à partir de maintenant qu'on compte. */
export function onSort(maintenant = Date.now()) {
  const n = lire<Note>(CLE)
  if (n) ecrire(CLE, { ...n, le: maintenant })
}
/** Au démarrage : le jeu à rouvrir, s'il y en a un. */
export function jeuARouvrir(maison: string, moi: string, maintenant = Date.now()): string | null {
  const n = lire<Note>(CLE)
  if (!n?.jeu) return null
  const vieux = maintenant - n.le > REPRISE_MS || n.le > maintenant + 60000
  if (vieux || n.maison !== maison || n.moi !== moi || (n.rouvert && maintenant - n.rouvert < BOUCLE_MS)) {
    noterJeu(null)
    return null
  }
  ecrire(CLE, { ...n, le: maintenant, rouvert: maintenant })
  return n.jeu
}

/** La même chose, une seule fois par démarrage. */
let demande = false
export function jeuAuDemarrage(maison: string, moi: string): string | null {
  if (demande) return null
  demande = true
  return jeuARouvrir(maison, moi)
}

/** La partie contre le compagnon, telle qu'elle est après chaque coup. */
export const garderDuel = (jeu: string, etat: unknown) => ecrire(DUEL, { jeu, etat })
export function duelGarde<T>(jeu: string): T | null {
  const d = lire<{ jeu: string; etat: T }>(DUEL)
  return d?.jeu === jeu ? d.etat : null
}

// Une pause volontaire survit à la fermeture de Jeux, contrairement à la note
// de reprise automatique. Chaque joueur a une place par maison et par jeu.
type Joueur = { family: { id: string }; me: { id: string } }
const clePause = (s: Joueur, jeu: string) => 'nidoo.pause.v1.' + JSON.stringify([s.family.id, s.me.id, jeu])
export const pauseDuel = <T,>(s: Joueur, jeu: string): T | null => lire<T>(clePause(s, jeu))
export function mettreEnPause(s: Joueur, jeu: string, etat: unknown): boolean {
  const cle = clePause(s, jeu)
  try {
    if (etat == null) localStorage.removeItem(cle)
    else localStorage.setItem(cle, JSON.stringify(etat))
    return true
  } catch { return false }
}
