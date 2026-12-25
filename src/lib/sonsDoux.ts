// Les sons doux des nuits du bébé (Elisa, 25 déc. : dix sons qui calment bébé, d'après les études, « avec un nom cozy »).
// Dix prises ElevenLabs, retravaillées par scripts/sons_nuit.py : un niveau régulier, peu d'aigus, une boucle sans couture.
//
// Ce que disent les études, et ce qu'elles ne disent pas (les sources sont dans le README, « Les sons doux ») : le bruit
// blanc, le battement de cœur, le souffle du ventre et les berceuses ont été essayés avec des bébés ; la pluie, la voiture,
// les vagues et le sèche-cheveux reprennent la même idée (un bruit régulier), sans étude à eux. `pourquoi` le dit tel quel.
//
// Toujours une fin : les pédiatres américains (AAP) conseillent un son bas, loin du lit, et pas toute la nuit. Le son
// s'éteint donc seul, tout doucement, et il n'y a pas de « toute la nuit ».
// Ici, la liste et les calculs ; le lecteur est dans src/lib/sonsNuit.ts.

export type IdSonNuit = 'cocon' | 'coeur' | 'chut' | 'nuage' | 'pluie' | 'vagues' | 'voiture' | 'souffle' | 'fredonne' | 'boite'
export type SonNuit = {
  id: IdSonNuit
  nom: string
  /** ce qu'on entend */
  dit: string
  /** pourquoi il apaise, sans rien promettre */
  pourquoi: string
  /** la durée de la boucle, en secondes (donnée par scripts/sons_nuit.py) */
  boucle: number
}

/** Du plus proche du ventre à la berceuse. */
export const SONS_NUIT: SonNuit[] = [
  { id: 'cocon', nom: 'Le petit cocon', dit: 'Comme dans le ventre', pourquoi: 'Dans une étude sur 272 prématurés, un souffle proche de celui du ventre a aidé leur sommeil.', boucle: 38.4 },
  { id: 'coeur', nom: 'Blotti contre toi', dit: 'Un cœur qui bat', pourquoi: 'Pendant une prise de sang au talon, des nouveau-nés ont pleuré moins longtemps avec un battement de cœur.', boucle: 29 },
  { id: 'chut', nom: 'Chuuut, je suis là', dit: 'Un « chut » qui dure', pourquoi: 'Le geste de tous les parents : un son long, qui revient toujours pareil.', boucle: 28 },
  { id: 'nuage', nom: 'Le nuage de coton', dit: 'Un bruit blanc doux', pourquoi: 'Dans une étude, 16 nouveau-nés sur 20 se sont endormis en 5 minutes avec un bruit blanc, contre 5 sur 20 sans.', boucle: 27.6 },
  { id: 'pluie', nom: 'Pluie sur la tente', dit: 'Bien au sec', pourquoi: 'Un bruit régulier couvre ceux de la maison : une porte, la vaisselle, un grand frère.', boucle: 27.6 },
  { id: 'vagues', nom: 'Les petites vagues', dit: 'Un lent va-et-vient', pourquoi: 'Treize vagues par minute : le rythme d’un adulte qui dort.', boucle: 32.45 },
  { id: 'voiture', nom: 'Retour de chez mamie', dit: 'La voiture, de nuit', pourquoi: 'Un ronron grave et stable, sans rien qui surprenne.', boucle: 33.6 },
  { id: 'souffle', nom: 'Le petit vent chaud', dit: 'Un sèche-cheveux, loin', pourquoi: 'Toujours le même air : il n’y a rien de nouveau à écouter.', boucle: 27.6 },
  { id: 'fredonne', nom: 'La chanson sans paroles', dit: 'Une voix qui fredonne', pourquoi: 'Dans une étude, 144 bébés se sont détendus avec des berceuses qu’ils ne connaissaient pas. Chante par-dessus, si tu veux.', boucle: 61.85 },
  { id: 'boite', nom: 'La boîte à étoiles', dit: 'Une boîte à musique', pourquoi: 'Lente, simple, peu de notes : elle est faite comme une berceuse.', boucle: 73.631 },
]
export const sonNuit = (id: string) => SONS_NUIT.find((s) => s.id === id)

/** Le fichier déborde de chaque côté de la boucle, avec la même matière (scripts/sons_nuit.py, MARGE). */
export const MARGE = 0.3
export const MINUTES = [15, 30, 60] as const
export type Minutes = (typeof MINUTES)[number]
/** Les dernières secondes, le son s'éteint tout doucement : un arrêt net réveille. */
export const FONDU = 90

/** Le volume à un moment de la fin : 1, puis de 1 à 0 pendant le fondu. */
export const volumeA = (reste: number) => Math.max(0, Math.min(1, reste / FONDU))
/** « Encore 24 min », « Bientôt fini ». */
export function direReste(reste: number) {
  if (reste <= FONDU) return 'Il s’éteint doucement'
  return `Encore ${Math.ceil(reste / 60)} min`
}

/** On change de son : il finit à l'heure prévue pour celui d'avant, sauf s'il ne reste presque rien. */
export const duree = (reste: number, minutes: Minutes) => (reste > 5 * 60 ? Math.round(reste) : minutes * 60)
