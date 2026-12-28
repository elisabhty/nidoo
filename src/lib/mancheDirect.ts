import type { SalonDirect } from './soireesDirect'

// Le salon peut avancer pendant l'animation d'un choix ou un aller-retour réseau.
// Une simple arrivée ou réaction ne doit pas annuler le choix.
export function memeEtape(depart: SalonDirect, actuel: SalonDirect | null): actuel is SalonDirect {
  return !!actuel && actuel.id === depart.id && actuel.manche === depart.manche
    && (actuel.etape ?? 1) === (depart.etape ?? 1)
}

export function vedetteIndisponible(s: SalonDirect): boolean {
  if (s.jeu !== 'connait' || !s.contenu.total || s.reponses) return false
  const vedette = s.contenu.vedette
  return !vedette || !s.joueurs.includes(vedette)
    || (s.etape === 2 && !s.vue?.reponses?.[vedette])
}

export function revelableSeul(s: SalonDirect, moi: string, deuxTemps: boolean): boolean {
  return !deuxTemps && !s.reponses && s.joueurs.length === 1 && s.joueurs[0] === moi
    && s.ma_reponse != null
}

export async function envoyerChoix(
  depart: SalonDirect, lire: () => SalonDirect | null, moi: string, deuxTemps: boolean,
  envoyer: () => Promise<boolean>, reveler: () => Promise<boolean>,
) {
  const avant = lire()
  if (!memeEtape(depart, avant) || avant.reponses || avant.ma_reponse != null
      || !avant.joueurs.includes(moi) || vedetteIndisponible(avant)) return
  if (!(await envoyer())) return
  const apres = lire()
  if (memeEtape(depart, apres) && revelableSeul(apres, moi, deuxTemps)) await reveler()
}

// Au lancement, garder le choix fait dans la salle. Pour les manches suivantes,
// tourner parmi les présents, ou repartir du premier si la vedette est partie.
export function choisirVedette(joueurs: string[], vedette: string | undefined, changer: boolean, moi: string) {
  const i = vedette ? joueurs.indexOf(vedette) : -1
  if (i < 0) return joueurs[0] ?? moi
  return joueurs[changer ? (i + 1) % joueurs.length : i]
}
