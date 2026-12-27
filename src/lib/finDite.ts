import { heureDe } from './nuits'
import { joursAvantDate } from './util'

/** Quand une partie s'est finie, en deux lignes au bout de la sienne : « Aujourd’hui » « 17 h 22 », « 21 déc. » « 15 h 55 ». */
export function finDite(iso: string, maintenant = new Date()): { jour: string; heure: string } {
  const d = new Date(iso)
  const n = joursAvantDate(maintenant, d)
  return {
    jour: n === 0 ? 'Aujourd’hui' : n === 1 ? 'Hier' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
    heure: heureDe(d),
  }
}
