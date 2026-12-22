// Que faire, une fois connecté avec Apple ou Google ? (Elisa, 22 déc. : « tous les cas possibles ». Le responsable qui touche
// « J'ai un code » et rentre celui de sa propre maison, le compte qui a déjà une maison, le mauvais bouton…) Rien que des
// décisions, sans écran ni réseau : tests/casCompte.test.mjs.
import type { Fournisseur } from './connexionRegles'
import type { Dernier } from './dernierCompte'
import type { Apercu, Circle, HouseType, MyRequest } from './types'

/** Ce qu'il était en train de faire : retrouver sa maison, en créer une, ou en rejoindre une avec un code. */
export type But = 'revenir' | 'creer' | 'rejoindre'
export type EtatCompte =
  | { la: 'choix' }
  /** la clé est à lui, il continue */ | { la: 'pret'; chez: Fournisseur }
  /** il a déjà une maison (ou plusieurs) */ | { la: 'retrouve'; but: But; maisons: Circle[]; /** il peut quand même créer la nouvelle */ peutCreer: boolean }
  /** il rejoint une maison, et en a déjà une autre */ | { la: 'ailleurs'; maisons: Circle[] }
  /** une demande attend déjà sa réponse */ | { la: 'demande'; but: But; demande: MyRequest }
  /** pas de maison avec ce compte. `autre` : la dernière fois, c'était l'autre bouton ; `perdue` : il n'y est plus */
  | { la: 'sans'; chez: Fournisseur; autre?: Fournisseur; perdue?: string }
  /** « J'y habite déjà », mais pas avec ce compte */ | { la: 'pas-ici'; chez: Fournisseur; autre?: Fournisseur }

const meme = (a: { nom: string; maison: HouseType }, nom: string, type: HouseType) => a.nom.trim() === nom.trim() && a.maison === type

/** La version gratuite permet de créer une seule maison (la même règle que la base, create_family). */
export const peutEnCreer = (maisons: Circle[]) => {
  const creees = maisons.filter((m) => m.family.created_by === m.me.user_id)
  return !creees.length || creees.some((m) => m.family.plan === 'plus')
}

export function casCompte(o: {
  but: But; chez: Fournisseur; maisons: Circle[]; demandes: MyRequest[]; dernier: Dernier | null
  /** la maison du code, relue avec ce compte */ apercu?: Apercu | null
  /** il a dit « J'y habite déjà » */ habite?: boolean
}): EtatCompte {
  const { but, chez, maisons, demandes, dernier, apercu } = o
  const autre = dernier && dernier.chez !== chez ? dernier.chez : undefined
  const attente = demandes.filter((d) => d.status === 'attente')
  if (but === 'rejoindre') {
    // c'est déjà chez lui, qu'il en soit responsable ou non : pas de demande à envoyer
    if (apercu?.etat === 'dedans') return { la: 'retrouve', but, maisons: [...maisons].sort((a, b) => Number(b.family.id === apercu.id) - Number(a.family.id === apercu.id)).slice(0, 1), peutCreer: false }
    const visee = apercu && 'personnes' in apercu ? apercu : null
    const demande = visee && attente.find((d) => meme(visee, d.family_name, d.house_type))
    if (demande) return { la: 'demande', but, demande }
    if (o.habite) return { la: 'pas-ici', chez, autre }
    if (maisons.length) return { la: 'ailleurs', maisons }
    return { la: 'pret', chez }
  }
  if (maisons.length) return { la: 'retrouve', but, maisons, peutCreer: but === 'creer' && peutEnCreer(maisons) }
  if (attente.length) return { la: 'demande', but, demande: attente[0] }
  if (but === 'creer') return { la: 'pret', chez }
  return { la: 'sans', chez, autre, perdue: autre ? undefined : dernier?.maison }
}

/** L'invitation ouverte mène-t-elle à la maison où ce téléphone habitait ? (avant même de se reconnecter) */
export const cestChezLui = (dernier: Dernier | null, apercu: Apercu | null) =>
  !!dernier?.maison && !!dernier.type && !!apercu && 'personnes' in apercu && meme(apercu, dernier.maison, dernier.type)
