// Dans une autre langue, les mots de tous les jours passent d'abord en français (src/langues/motsDuJour.ts) : « Football
// practice » trouve sa catégorie comme « Entraînement de foot ». Le nom, lui, reste comme on l'a écrit.
let mots: ((t: string) => string) | null = null
export const parlerCategories = (f: ((t: string) => string) | null) => { mots = f }
export const enMotsFrancais = (t: string) => (mots ? mots(t) : t)
