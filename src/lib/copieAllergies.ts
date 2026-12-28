// La copie, sur ce téléphone, de ce que la maison ne mange pas et des allergies de chacun (lib/cuisine.ts) : sans réseau, Nidoo sait
// encore quoi éviter. C'est de la santé, souvent celle d'un enfant : elle s'en va avec la maison qu'on quitte, le compte qu'on ferme, et
// quand un autre compte s'ouvre sur ce téléphone (audit du 28 déc. : elle restait après « Me déconnecter »).
const ALLERGIES = 'nidoo.allergies.', CUISINE = 'nidoo.cuisine.'
export const cleAllergies = (maison: string) => ALLERGIES + maison
export const cleCuisine = (maison: string) => CUISINE + maison

/** Ne garder que les copies des maisons où j'habite ; sans maison donnée, il n'en reste aucune. */
export function rangerAllergies(maisons: readonly { family: { id: string } }[] = []) {
  try {
    const ici = new Set(maisons.map((c) => cleAllergies(c.family.id)))
    for (const k of Object.keys(localStorage)) if (k.startsWith(ALLERGIES) && !ici.has(k)) {
      localStorage.removeItem(k)
      localStorage.removeItem(cleCuisine(k.slice(ALLERGIES.length)))
    }
  } catch {
    /* pas de stockage : rien à ranger */
  }
}
