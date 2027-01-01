import { aVille, decalage, fuseauMaison, lireA } from './fuseau'
import { fuseauDici } from './nuits'
import { autreJour } from '../langues/dates'
import { heureDite, isoJour, type Creneau } from './cours'

/** Toutes les conversions partent des instants d'origine, y compris le jour où l'heure change. */
export function deuxHeures(c: Creneau, ici = fuseauDici(), maison = fuseauMaison()) {
  if (!c.instants) return null
  const { debut, fin, zone } = c.instants
  const a = new Date(debut), b = new Date(fin)
  const cible = [maison, ici].find(z => z && z !== zone && (decalage(z, a) !== decalage(zone, a) || decalage(z, b) !== decalage(zone, b)))
  if (!cible) return null
  const local = lireA(a, zone), d = lireA(a, cible), f = lireA(b, cible)
  const heure = (v: Date) => heureDite(String(v.getHours()).padStart(2, '0') + ':' + String(v.getMinutes()).padStart(2, '0'))
  const jour = (v: Date) => {
    const n = Math.round((Date.parse(isoJour(v)) - Date.parse(isoJour(local))) / 86400000)
    if (Math.abs(n) > 1) return ' ' + v.toLocaleDateString()
    return autreJour(n) ?? (n < 0 ? ' la veille' : n > 0 ? ' le lendemain' : '')
  }
  return { ecole: aVille(zone), autre: heure(d) + (isoJour(d) === isoJour(f) ? '' : jour(d)) + ' – ' + heure(f) + jour(f) + ' ' + aVille(cible) }
}

export function autreHoraire(liste: Creneau[]) {
  const actifs = liste.filter(c => !c.annule)
  if (!actifs.length) return null
  const premier = actifs.reduce((a,b) => a.debut <= b.debut ? a : b)
  const dernier = actifs.reduce((a,b) => a.fin >= b.fin ? a : b)
  if (!premier.instants || !dernier.instants || premier.instants.zone !== dernier.instants.zone) return null
  return deuxHeures({ ...premier, instants: { ...premier.instants, fin: dernier.instants.fin } })
}
