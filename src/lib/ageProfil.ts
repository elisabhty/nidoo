/** Date civile locale, sans passer par UTC. Une date future ou impossible ne donne pas d’âge. */
export function ageProfil(jour: number, mois: number, annee: number, maintenant = new Date()): number | null {
  const an = maintenant.getFullYear()
  if (![jour, mois, annee].every(Number.isInteger) || annee < an - 120 || annee > an ||
      mois < 1 || mois > 12 || jour < 1 || jour > new Date(annee, mois, 0).getDate()) return null
  const avant = maintenant.getMonth() + 1 < mois || (maintenant.getMonth() + 1 === mois && maintenant.getDate() < jour)
  const age = an - annee - Number(avant)
  return age < 0 ? null : age
}

export function groupeAge(age: number) {
  return age < 12 ? 'enfant' : age < 18 ? 'ado' : age < 35 ? 'jeune' : age < 60 ? 'adulte' : 'senior'
}
