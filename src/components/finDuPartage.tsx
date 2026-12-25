import { useEffect } from 'react'
import { arreterLeSuivi } from '../lib/localisation'
import { useHome } from '../lib/store'

/** « Où sont mes proches ? » est parti (Elisa, 25 déc.) : plus personne ne voit la carte, donc plus personne n'est suivi.
 *  À l'ouverture, ce téléphone cesse d'envoyer sa position (l'iPhone suivait aussi appli fermée), et la dernière gardée
 *  par la maison s'efface : c'est « Arrêter le partage », fait pour chacun. */
export function FinDuPartage() {
  const { state, api, reload } = useHome()
  const fid = state.family.id
  const partage = state.positions.some((p) => p.member_id === state.me.id)
  useEffect(() => void arreterLeSuivi(), [])
  useEffect(() => {
    if (partage) void api.arreterPosition(fid).then(reload).catch(() => undefined)
  }, [partage, fid]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
