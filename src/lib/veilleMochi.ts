// Mochi attend avec moi devant la porte (Elisa, 25 déc. : « mon élément préféré reste Mochi qui attend avec l'utilisateur »).
// Ses dix scènes et ses mots sont les siens. Elles viennent au hasard, mais toutes passent avant qu'on en revoie une ; quand
// il bâille, il s'endort, puis il se réveille en sursaut. Rien n'y promet une réponse pour tout de suite.
import type { PlaceMochi, PoseMochi } from '../components/ileNid'
import type { NomGeste } from './gestesPersos'

export type NomScene = 'cle' | 'ecoute' | 'assis' | 'biscuit' | 'baille' | 'dort' | 'sursaute' | 'etoile' | 'pres' | 'calin'
export type Reaction = {
  pose: PoseMochi; mot: string; /** le jour, quand le mot parle des étoiles */ motJour?: string
  /** où il va (sinon, il reste où il est) */ place?: PlaceMochi
  /** comment il bouge */ bond?: 'saute' | 'tourne'
  /** ce que fait mon personnage avec lui */ moi?: NomGeste
  son?: 'biscuit' | 'calin'
  /** une étoile file */ etoile?: boolean
}
type Scene = {
  pose: PoseMochi; place: PlaceMochi; mot: string; motJour?: string
  /** le temps de sa phrase, puis le temps où il reste là sans rien dire (l'attente est longue : il ne parle pas sans arrêt) */ dit: number; tait: number
  moi?: NomGeste; etoile?: boolean
  /** la première fois qu'on le touche pendant cette scène ; ensuite, au hasard parmi REACTIONS */ touche?: Reaction
}
export const SCENES: Record<NomScene, Scene> = {
  cle: { pose: 'doute', place: 'herbe', mot: 'J’ai la clé… enfin, je crois.', dit: 5200, tait: 3200, touche: { pose: 'cle', mot: 'Si, si, c’est la bonne\u00a0!', bond: 'saute' } },
  ecoute: { pose: 'oreille', place: 'porte', mot: 'Chut… j’ai entendu quelque chose\u00a0!', dit: 5200, tait: 2600, moi: 'regarde', touche: { pose: 'oreille', mot: 'Chuuut…' } },
  assis: { pose: 'assis', place: 'marches', mot: 'On est plutôt bien ici, non\u00a0?', dit: 5200, tait: 4200 },
  biscuit: { pose: 'offre', place: 'avec', mot: 'J’en ai gardé un pour toi\u00a0!', dit: 5600, tait: 3000, moi: 'joie', touche: { pose: 'biscuit', mot: 'On partage\u00a0?', son: 'biscuit' } },
  baille: { pose: 'baille', place: 'marches', mot: 'Je ferme juste un œil…', dit: 4200, tait: 400, moi: 'etire', touche: { pose: 'baille', mot: 'Même pas fatigué…' } },
  dort: { pose: 'dort', place: 'marches', mot: 'Zzz…', dit: 9500, tait: 0 },
  sursaute: { pose: 'sursaute', place: 'marches', mot: 'C’est ouvert\u00a0?!', dit: 4200, tait: 1800 },
  etoile: { pose: 'etoile', place: 'marches', mot: 'Celle-là, elle est pour toi.', motJour: 'Ce nuage-là, il est pour toi.', dit: 5600, tait: 3400, moi: 'regarde', etoile: true, touche: { pose: 'etoile', mot: 'Fais un vœu…', motJour: 'On dirait un biscuit\u00a0!', etoile: true } },
  pres: { pose: 'ami', place: 'avec', mot: 'Heureusement qu’on est deux.', dit: 5600, tait: 3600, moi: 'coucou', touche: { pose: 'ami', mot: 'Tu me donnes la main\u00a0?', bond: 'saute' } },
  calin: { pose: 'calin', place: 'contre', mot: 'Je te tiens compagnie.', dit: 5600, tait: 3000, moi: 'calin', touche: { pose: 'calin', place: 'contre', mot: 'Encore un peu…', son: 'calin' } },
}
/** On le touche : jamais deux fois de suite la même chose. */
export const REACTIONS: Reaction[] = [
  { pose: 'rire', mot: 'Hihi, ça chatouille\u00a0!' },
  { pose: 'confettis', mot: 'Encore, encore\u00a0!', bond: 'saute', moi: 'joie' },
  { pose: 'cle', mot: 'Et hop\u00a0!', bond: 'tourne' },
  { pose: 'coeur', mot: 'Toi, je t’aime bien.', son: 'calin' },
]
/** Beaucoup de petites tapes d'affilée. */
export const CHATOUILLE: Reaction = { pose: 'rire', mot: 'Stop, stop… hihi\u00a0!', moi: 'rire' }
/** Le doigt qui reste : il vient me serrer dans ses bras. */
export const GROS_CALIN: Reaction = { pose: 'calin', place: 'contre', mot: 'Gros câlin\u00a0!', moi: 'calin', son: 'calin' }
/** « Envoyer un petit rappel » : il est parti ; ou le dernier est encore tout frais (un toutes les trois heures). */
export const RAPPEL: Reaction = { pose: 'confettis', mot: 'C’est parti\u00a0!', bond: 'saute' }
export const RAPPEL_RECENT: Reaction = { pose: 'coeur', mot: 'Ils ont déjà ton rappel. On leur laisse un peu de temps.' }
export const ENTRE_RAPPELS = 3 * 3600e3

/** Celles qu'on tire au sort ; dormir et sursauter suivent le bâillement. */
const AU_SORT: NomScene[] = ['cle', 'ecoute', 'assis', 'biscuit', 'baille', 'etoile', 'pres', 'calin']

/** La scène suivante. `vues` : celles d'avant, dans l'ordre. La clé d'abord ; il ne bâille pas en arrivant. */
export function sceneSuivante(vues: NomScene[], alea: () => number = Math.random): NomScene {
  const derniere = vues[vues.length - 1]
  if (!derniere) return 'cle'
  if (derniere === 'baille') return 'dort'
  if (derniere === 'dort') return 'sursaute'
  const fois = (s: NomScene) => vues.filter((x) => x === s).length
  const libres = AU_SORT.filter((s) => s !== derniere && !(s === 'baille' && vues.length < 4) && !(s === 'calin' && vues.length < 2))
  const min = Math.min(...libres.map(fois))
  const choix = libres.filter((s) => fois(s) === min)
  return choix[Math.min(choix.length - 1, Math.floor(alea() * choix.length))]
}
/** Une réaction, différente des deux dernières. */
export const reactionSuivante = (dernieres: Reaction[], alea: () => number = Math.random): Reaction => {
  const choix = REACTIONS.filter((r) => !dernieres.slice(-2).includes(r))
  return choix[Math.min(choix.length - 1, Math.floor(alea() * choix.length))]
}
