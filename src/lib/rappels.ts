// « Dis Siri, ajoute un avocat à ma liste de courses », sans dire « dans Nidoo » (Elisa, 26 déc.) : Siri l'écrit toujours dans
// les Rappels d'Apple. Si on l'active, Nidoo reprend ce qui attend dans la liste « Courses » des Rappels à chaque ouverture, le
// met dans la liste de la famille, et le coche là-bas. Seulement cette liste-là (ios/App/App/NidooPlugin.swift), sur ce
// téléphone.
import { retenir } from './courses'
import { aAjouter, deRappel, nomDeLigne } from './ditASiri'
import { pont, pontSait } from './pont'
import type { Backend, FamilyState } from './types'

export const rappelsPossibles = () => pontSait('rappels')

const cle = (fid: string, moi: string) => `nidoo.rappels.courses.${fid}.${moi}`
export function rappelsActifs(fid: string, moi: string): boolean {
  try {
    return localStorage.getItem(cle(fid, moi)) === '1'
  } catch {
    return false
  }
}
export function noterRappels(fid: string, moi: string, oui: boolean) {
  try {
    if (oui) localStorage.setItem(cle(fid, moi), '1')
    else localStorage.removeItem(cle(fid, moi))
  } catch {
    /* sans conséquence : à réactiver */
  }
}

/** La question d'Apple, puis la liste « Courses » (créée si elle n'existe pas). `nom` vide : à créer soi-même dans Rappels. */
export async function activerRappels(fid: string, moi: string): Promise<{ etat: 'oui' | 'refuse' | 'demander'; nom?: string }> {
  const r = await pont!.rappels({ demander: true })
  noterRappels(fid, moi, r.etat === 'oui')
  return r
}

/** L'accès aux Rappels a été retiré dans les Réglages de l'iPhone (sans rien demander). */
export const rappelsCoupes = async () => rappelsPossibles() && (await pont!.rappels({ demander: false }).catch(() => null))?.etat === 'refuse'

let enCours: Promise<string[]> | null = null
/** Ce qui attend dans les Rappels → la liste de la famille ; rend les noms arrivés. Coché là-bas seulement une fois écrit ici. */
export function ramasserRappels(api: Backend, state: Pick<FamilyState, 'family' | 'me' | 'items' | 'events'>): Promise<string[]> {
  const fid = state.family.id, moi = state.me.id
  if (!rappelsPossibles() || !rappelsActifs(fid, moi)) return Promise.resolve([])
  enCours ??= (async () => {
    const { liste } = await pont!.rappelsLire()
    const faits: string[] = []
    for (const r of liste) {
      const { ecrire } = aAjouter(deRappel(r, fid), fid, state)
      for (const { ligne } of ecrire) {
        await api.addItem(fid, moi, 'course', ligne.titre, null)
        retenir(fid, nomDeLigne(ligne))
        faits.push(nomDeLigne(ligne))
      }
      await pont!.rappelsPris({ ids: [r.id] })
    }
    return faits
  })().finally(() => { enCours = null })
  return enCours
}
