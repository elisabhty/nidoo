// Mochi est centré sur lui-même, pas sur son image : sa queue prend de la place à gauche et le poussait vers la droite du titre
// (Elisa, 26 déc. : « j'ai l'impression que c'est pas centré »). L'axe de son corps (la truffe, les pieds), mesuré dans chaque
// dessin de public/art/accueil : 0 à gauche, 1 à droite.
const AXE: Record<string, number> = { 'mochi-enveloppe': 0.61, 'mochi-sablier': 0.61, 'mochi-telephones': 0.61, 'mochi-assis': 0.59, 'mochi-perplexe': 0.555, 'mochi-referme': 0.56, 'panda-cle': 0.47 }
/** Le décalage à lui donner (la propriété `translate`, pour ne pas gêner les animations, qui se servent de `transform`). */
export const centrerMochi = (n: string) => ({ translate: `${((0.5 - (AXE[n] ?? 0.5)) * 100).toFixed(1)}% 0` })
