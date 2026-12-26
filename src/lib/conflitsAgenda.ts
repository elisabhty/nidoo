import type { FamEvent, Member, Repete } from './types'
import { evenementVisible } from './accesAgenda'
import { aussiMaison } from './fuseau'
import { occursOn, timeLabel } from './util'
import { creneauxDuJour, heureDite, isoJour, jourSemaine, listeDeNoms, plusJours, semaineDe, vacancesDu, type CoursNouveau, type Creneau, type DonneesCours, type Vacances } from './cours'

type Participant = Pick<Member, 'id' | 'display_name'>
type Plage = Pick<Creneau, 'member_id' | 'debut' | 'fin' | 'annule' | 'titre'>
type Demande = { debut: Date; participants: string[]; kind: FamEvent['kind']; id?: string; repete: Repete | null }
export type MaisonLoin = { /** un instant, à l'heure de la maison */ lire: (quand: Date) => Date; /** « à Paris » */ ou: string }
type Occupation = { qui: string[]; titre: string; heure: string }

const PREND_DU_TEMPS: ReadonlySet<string> = new Set(['rdv', 'activite', 'ecole'])

/** Seulement les données déjà lisibles par la personne connectée. Le filtre d'affichage du calendrier
 *  n'a pas d'effet sur la vérification. Pour une série, signaler la première date occupée sur 4 semaines. */
export function conflitsAgenda(d: Demande, events: FamEvent[], membres: Participant[], moi: string, horaires: (jour: Date) => Plage[],
  /** en voyage, les emplois du temps sont à l'heure de la maison (10 h à Bangkok, il est 4 h à l'école), et ils le disent */ maison?: MaisonLoin) {
  const pour = membres.filter(m => !d.participants.length || d.participants.includes(m.id))
  const visibles = events.filter(e => e.id !== d.id && !e.all_day && e.kind !== 'anniversaire' && evenementVisible(e, moi))
  const pas = d.repete === 'jour' ? 1 : d.repete === 'semaine' ? 7 : d.repete === '2semaines' ? 14 : 28
  const minutes = d.debut.getHours() * 60 + d.debut.getMinutes()
  const h = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5))
  for (let n = 0; n < 28; n += pas) {
    const jour = plusJours(d.debut, n)
    jour.setHours(d.debut.getHours(), d.debut.getMinutes())
    const occupations: Occupation[] = []
    for (const e of visibles) {
      const communs = pour.filter(m => !e.members?.length || e.members.includes(m.id))
      if (!communs.length) continue
      // Les événements n'ont pas d'heure de fin. Même début, ou deux choses qui prennent du temps à la même personne
      // (un rendez-vous, une séance de sport, l'école) à moins d'une heure : le judo de 14 h et le dentiste de 14 h 30.
      const marge = PREND_DU_TEMPS.has(d.kind) && PREND_DU_TEMPS.has(e.kind) ? 60 : 1
      for (const decalage of marge > 1 && (minutes < 60 || minutes >= 1380) ? [-1, 0, 1] : [0]) {
        const quand = occursOn(e, plusJours(jour, decalage))
        if (quand && Math.abs(quand.getTime() - jour.getTime()) < marge * 60000) {
          occupations.push({ qui: communs.map(m => m.id), titre: e.title, heure: timeLabel(quand) + aussiMaison(quand, e.fuseau) })
        }
      }
    }
    const la = maison ? maison.lire(jour) : jour, minutesLa = la.getHours() * 60 + la.getMinutes()
    for (const c of horaires(la)) {
      if (c.annule || !pour.some(m => m.id === c.member_id) || minutesLa < h(c.debut) || minutesLa >= h(c.fin)) continue
      occupations.push({ qui: [c.member_id], titre: c.titre, heure: `${heureDite(c.debut)} – ${heureDite(c.fin)}${maison ? ` ${maison.ou}` : ''}` })
    }
    if (occupations.length) {
      const noms = pour.filter(m => occupations.some(o => o.qui.includes(m.id))).map(m => m.id === moi ? 'toi' : m.display_name)
      const date = jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      const details = occupations.map(o => {
        const personnes = pour.filter(m => o.qui.includes(m.id)).map(m => m.id === moi ? 'toi' : m.display_name)
        const qui = personnes.length < noms.length ? ` (${listeDeNoms(personnes)})` : ''
        return `${o.heure} · ${o.titre}${qui}`
      })
      return { jour, occupations, titre: `Conflit pour ${listeDeNoms(noms)} le ${date}`, details }
    }
  }
  return null
}

/** Réciproque lors de la saisie d'un créneau. Respecte semaines A/B, vacances, exceptions
 *  datées, cours annulés et, en édition, l'identité du créneau qu'on est en train de déplacer. */
export function conflitsHoraires({ membre, moi, nouveaux, donnees, events, vacances, ignorer = [], date, aujourdHui = new Date(), maison }: {
  membre: Participant; moi: string; nouveaux: CoursNouveau[]; donnees: DonneesCours; events: FamEvent[]
  vacances: Vacances[]; ignorer?: string[]; date?: Date; aujourdHui?: Date; /** voir conflitsAgenda */ maison?: MaisonLoin
}) {
  const origine = donnees.enfants.find(e => e.member_id === membre.id)?.semaine_a
  const visibles = events.filter(e => evenementVisible(e, moi) && !e.all_day && e.kind !== 'anniversaire' &&
    (!e.members?.length || e.members.includes(membre.id)))
  for (let i = 0; i < (date ? 1 : 28); i++) {
    const jour = date ?? plusJours(aujourdHui, i)
    if (vacancesDu(jour, vacances)) continue
    const semaine = semaineDe(jour, origine)
    const ajouts = nouveaux.filter(n => n.member_id === membre.id && n.jour === jourSemaine(jour) &&
      (n.semaine === 'toutes' || n.semaine === semaine))
    if (!ajouts.length) continue
    const existants = creneauxDuJour(donnees, membre.id, jour)
      .filter(c => !c.annule && !(c.cours && ignorer.includes(c.cours.id)))
    const details = new Set<string>()
    for (const [k, n] of ajouts.entries()) {
      for (const c of [...existants, ...ajouts.slice(0, k)]) {
        if (n.debut < c.fin && c.debut < n.fin) details.add(`${heureDite(c.debut)} – ${heureDite(c.fin)} · ${c.titre}`)
      }
      for (const e of visibles) {
        // (en voyage, le jour de l'école peut commencer la veille ou finir le lendemain d'ici)
        const at = maison
          ? [0, -1, 1].map((k) => occursOn(e, plusJours(jour, k))).flatMap((x) => (x ? [maison.lire(x)] : [])).find((x) => isoJour(x) === isoJour(jour))
          : occursOn(e, jour)
        if (!at) continue
        const heure = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
        if (n.debut <= heure && heure < n.fin) details.add(`${timeLabel(at)} · ${e.title}`)
      }
    }
    if (details.size) {
      const quand = jour.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
      return { titre: `Conflit pour ${membre.id === moi ? 'toi' : membre.display_name} le ${quand}`, details: [...details], jour: isoJour(jour) }
    }
  }
  return null
}
