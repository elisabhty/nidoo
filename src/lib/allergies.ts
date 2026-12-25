// Les allergies de chacun (Elisa, 25 déc.) : notées sur la fiche d'une personne, relues dans les préférences de la maison.
// Une seule source : les repas, les recettes, les courses et les urgences lisent la même fiche.
//
// C'est une information de santé : elle n'est gardée qu'avec l'accord de la personne qui l'écrit, qui choisit aussi qui la
// voit. Ceux qui ne la voient pas savent seulement qu'elle existe (« pas encore renseigné » serait faux, et dangereux).
// Les droits sont dans la base (20261225190000_allergies.sql) ; ici, les mêmes, pour la démo et pour les boutons.
import type { Acces } from './accesTaches'
import type { Allergene, PrefsCuisine } from './cuisine'

export type Gravite = 'severe' | 'legere'
/** Un allergène de la liste, ou « libre:Kiwi » (écrit à la main). */
export type CleAllergie = Allergene | `libre:${string}`
export type AllergieNotee = { k: CleAllergie; /** null : non précisée (jamais choisie d'avance) */ gravite: Gravite | null }
/** Quelqu'un de la maison (son numéro reste le sien, à jour), ou une personne qui n'est pas sur Nidoo. */
export type Contact = { m: string } | { nom: string; numero: string }
export const cleContact = (c: Contact) => ('m' in c ? c.m : c.numero)
export const MAX_CONTACTS_FICHE = 6
/** Des allergies notées, « aucune connue » dit par un adulte, ou rien de renseigné (« inconnu ») : trois réponses différentes. */
export type StatutAllergies = 'liste' | 'aucune' | 'inconnu'
export type SaisieAllergies = { statut: StatutAllergies; liste: AllergieNotee[]; /** « À savoir » : où est son traitement, ce qu'a dit son médecin */ consigne: string; /** à prévenir, le contact prioritaire d'abord */ prevenir: Contact[]; acces: Acces }
export type FicheAllergies = SaisieAllergies & {
  membre: string
  /** son prénom, pour le dire dans les alertes */
  nom: string
  /** qui l'a écrite et règle qui la voit ; null : cette personne a quitté la maison */
  par: string | null
  maj_le: string
  /** elle existe, mais on ne l'a pas partagée avec moi : rien d'autre n'est donné */
  masquee?: boolean
}
export const SAISIE_VIDE: SaisieAllergies = { statut: 'inconnu', liste: [], consigne: '', prevenir: [], acces: { visibilite: 'famille', visible_par: [] } }
export const GRAVITES: Record<Gravite, string> = { severe: 'Sévère', legere: 'Légère' }
export const MAX_ALLERGIES = 30
export const MAX_CONSIGNE = 300

type M = { id: string; user_id: string | null; managed_by?: string | null; role: string }
/** Écrire la fiche de quelqu'un : la sienne ; celle d'un proche sans téléphone, pour qui s'en occupe ou un responsable. */
export const peutGererAllergies = (m: M, moi: M) => m.id === moi.id || (!m.user_id && (m.managed_by === moi.id || moi.role === 'responsable'))
/** Seule la personne qui l'a écrite règle qui la voit (ou un adulte qui la gère, si elle a quitté la maison). */
export const peutReglerAllergies = (f: Pick<FicheAllergies, 'par'> | null, moi: string) => !f || f.par === null || f.par === moi
export const ficheVisible = (f: Pick<FicheAllergies, 'par' | 'acces' | 'membre'>, moi: string) =>
  f.acces.visibilite === 'famille' || f.par === moi || f.membre === moi || (f.acces.visibilite === 'selection' && f.acces.visible_par.includes(moi))

export const estSevere = (f: Pick<FicheAllergies, 'liste'> | null | undefined) => !!f?.liste.some((x) => x.gravite === 'severe')
/** Les plus graves d'abord. */
export const parGravite = (l: AllergieNotee[]): AllergieNotee[] => {
  const rang = (g: Gravite | null) => (g === 'severe' ? 0 : g === null ? 1 : 2)
  return [...l].sort((a, b) => rang(a.gravite) - rang(b.gravite))
}

/** Les préférences de la maison, avec les allergies de chacun : ce que les repas et les courses écartent ou signalent.
 *  `qui` : pour chaque allergie, les prénoms (vide : notée pour toute la maison, sans dire qui). */
export function avecPersonnes(brutes: PrefsCuisine, fiches: FicheAllergies[]): PrefsCuisine {
  const maison = brutes.maison ?? brutes.allergies
  const qui: Record<string, string[]> = {}
  for (const f of fiches) if (!f.masquee && f.statut === 'liste') for (const { k } of f.liste) qui[k] = [...(qui[k] ?? []), f.nom]
  return { ...brutes, maison, qui, allergies: [...new Set<CleAllergie>([...maison, ...(Object.keys(qui) as CleAllergie[])])] }
}
/** Ce qui est noté pour toute la maison seulement : ce qu'on modifie dans ses préférences, et ce qu'on y enregistre. */
export const sansPersonnes = (p: PrefsCuisine): PrefsCuisine => {
  const { maison, qui: _, ...reste } = p
  return maison ? { ...reste, allergies: maison } : reste
}
