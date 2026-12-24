// L'historique d'un planning de garde, écrit pour être lu par quelqu'un d'autre (Elisa, 24 déc. : « un historique qu'on peut
// télécharger, en cas de conflit »). Ni « tu » ni « toi » : chacun est nommé, dans l'ordre où les choses se sont passées, avec
// la date et l'heure de Paris. Les deux parents obtiennent les mêmes lignes, et la même référence.
import { aGarder, enReponseA, remplaceePar, type Demande, type Historique } from './deuxMaisons'
import { direHabitude, expliquer, nuitsDe } from './deuxMots'
import { autreCote, direDate, plus, type Cote, type Echange, type Rythme } from './garde'

export type Noms = Record<Cote, string>
/** `n` : le numéro de la demande dont parle la ligne. */
export type Ligne = { quand: string; qui: string; quoi: string; ton: 'propose' | 'oui' | 'non' | 'retire' | 'acces'; n?: number }

/** Les mots de l'appli disent « chez toi » : ici, on nomme les deux maisons. */
const nomme = (t: string, noms: Noms) => t.replace(/chez toi/g, `chez ${noms.a}`).replace(/Chez toi/g, `Chez ${noms.a}`)
/** « nuit du 6 au 7 février 2027 chez Papa » */
export const nuitEntiere = (j: string, c: Cote, noms: Noms) => {
  const k = plus(j, 1), an = (x: string) => x.slice(0, 4), meme = j.slice(0, 7) === k.slice(0, 7)
  return `nuit du ${meme ? direDate(j).replace(/ .*/, '') : `${direDate(j)}${an(j) === an(k) ? '' : ` ${an(j)}`}`} au ${direDate(k)} ${an(k)} chez ${noms[c]}`
}
/** Un planning, en phrases complètes. */
export function direPlanningEntier(r: Rythme & { zone?: string }, noms: Noms, prenom: string): string {
  const v = { moi: 'a' as Cote, autre: noms.b }, une = nomme(expliquer(r, v, prenom), noms), h = nomme(direHabitude(r, v), noms)
  const vac = r.vacances === 'moitie'
    ? `Vacances scolaires${r.zone ? ` (zone ${r.zone})` : ''} : la moitié chacun, en commençant chez ${noms[r.premiere]} pour l’année ${r.annee}-${r.annee + 1}, puis en alternance.`
    : 'Pendant les vacances scolaires : comme d’habitude.'
  return `${une} Relais : ${h[0].toLowerCase()}${h.slice(1)}. ${vac}`
}
const direContenu = (d: Demande, noms: Noms, prenom: string) => (d.genre === 'rythme' ? direPlanningEntier(d.contenu, noms, prenom) : `${nuitsDe(d.contenu as Echange).map((n) => nuitEntiere(n.j, n.c, noms)).join(' ; ')}.`)

/** Les demandes dans l'ordre, numérotées : les mêmes numéros pour les deux parents. */
const enOrdre = (h: Historique) => aGarder(h.demandes).sort((x, y) => x.created_at.localeCompare(y.created_at) || x.id.localeCompare(y.id))

export function lignesHistorique(h: Historique, noms: Noms, prenom: string): Ligne[] {
  const l = enOrdre(h), num = new Map(l.map((d, i) => [d.id, i + 1])), out: Ligne[] = []
  for (const d of l) {
    const n = num.get(d.id)!, qui = noms[d.par], autre = noms[autreCote(d.par)], quoi = d.genre === 'rythme' ? 'un planning de garde' : d.contenu.rend ? 'deux changements' : 'un changement'
    const reponse = enReponseA(l, d), avant = l.find((z) => z.etat === 'annule' && remplaceePar(l, z)?.id === d.id)
    out.push({
      quand: d.created_at, qui, n, ton: 'propose',
      quoi: `${reponse ? `répond à la demande n° ${num.get(reponse.id)} et propose ${d.genre === 'rythme' ? 'un autre planning' : d.contenu.rend ? 'd’autres dates' : 'une autre date'}` : avant ? `modifie sa demande n° ${num.get(avant.id)}` : `propose ${quoi}`} : ${direContenu(d, noms, prenom)}`,
    })
    // la réponse est déjà dite par la demande qui la remplace
    if (!d.repondu_at || d.etat === 'attend' || remplaceePar(l, d)) continue
    if (d.etat === 'oui') out.push({ quand: d.repondu_at, qui: autre, n, ton: 'oui', quoi: `accepte la demande n° ${n}. Le planning est modifié.` })
    else if (d.etat === 'non') out.push({ quand: d.repondu_at, qui: autre, n, ton: 'non', quoi: `décline la demande n° ${n}. Le planning ne change pas.` })
    else out.push({ quand: d.repondu_at, qui, n, ton: 'retire', quoi: `retire sa demande n° ${n}. Le planning ne change pas.` })
  }
  for (const x of h.acces) out.push({ quand: x.quand, qui: noms.a, ton: 'acces', quoi: x.quoi === 'autorise' ? `valide l’accès de ${noms.b} au planning.` : x.quoi === 'retire' ? `retire l’accès de ${noms.b} au planning.` : `crée un nouveau lien d’accès pour ${noms.b}. L’ancien ne fonctionne plus.` })
  // (une demande et la réponse qui la remplace ont la même seconde : la première reste devant)
  return out.map((x, i) => ({ x, i })).sort((p, q) => Date.parse(p.x.quand) - Date.parse(q.x.quand) || p.i - q.i).map((p) => p.x)
}
/** Ce qui n'a pas encore eu de réponse. */
export const sansReponse = (h: Historique) => enOrdre(h).flatMap((d, i) => (d.etat === 'attend' ? [i + 1] : []))

/** « 3 février 2027 à 18 h 05 », à l'heure de Paris pour tout le monde */
const F = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
export function dateEntiere(iso: string | Date): string {
  const p = Object.fromEntries(F.formatToParts(new Date(iso)).map((x) => [x.type, x.value]))
  return `${p.day === '1' ? '1er' : p.day} ${p.month} ${p.year} à ${+p.hour} h ${p.minute}`
}

/** Une empreinte de l'historique : le même chez les deux parents tant que rien n'a changé. Elle ne dépend ni des noms
 *  écrits, ni du jour où l'on télécharge. */
export async function referenceHistorique(h: Historique): Promise<string> {
  const range = (o: unknown): unknown => (Array.isArray(o) ? o.map(range) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, range(v)])) : o)
  const t = (s: string | null) => (s ? Date.parse(s) : null)
  const net = [...enOrdre(h).map((d) => [d.id, d.par, d.genre, range(d.contenu), d.etat, t(d.created_at), t(d.repondu_at)]), ...h.acces.map((x) => [x.quoi, t(x.quand)])]
  const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(net))))
  return [...b.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase().replace(/(.{4})(?=.)/g, '$1-')
}
