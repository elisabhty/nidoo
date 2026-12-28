// Où est la maison, la première fois que ce téléphone la découvre : l'heure de son adresse sur la Carte. On prenait la ville la plus proche,
// même de l'autre côté d'une frontière (l'audit du 28 déc. : à Brest, chez soi, « 18h00 (17h00 à Guernsey) » ; pareil à Calais, Vigo, Delhi).
// La vraie carte des fuseaux (@photostructure/tz-lookup, domaine public, 73 Ko) ne se charge que ce jour-là, et rien ne sort du téléphone.
import ZONES from './fuseaux.json'
import { decalage, fuseauPerso, garderMaison } from './fuseau'
import { fuseauDici } from './nuits'
import { codePays, feriesFrancais, paysMaison } from './semainePays'

type Lieu = { lat: number; lon: number }
type Endroits = readonly { nom: string; lat: number; lon: number }[]
const adresse = (l: Endroits) => l.find((e) => e.nom.trim().toLowerCase() === 'maison' && Number.isFinite(e.lat) && Number.isFinite(e.lon))

/** L'ancienne façon : le fuseau de la ville la plus proche. Elle sert encore à reconnaître une maison qu'elle a mal placée. */
export function fuseauPres({ lat, lon }: Lieu): string | null {
  let mieux: string | null = null, min = Infinity
  const c = Math.cos((lat * Math.PI) / 180)
  for (const [region, villes] of Object.entries(ZONES as Record<string, string>)) {
    for (const v of villes.split('|')) {
      const [nom, la, lo] = v.split(' ')
      const dx = ((((lon - Number(lo) + 540) % 360) - 180) * c), dy = lat - Number(la)
      const d = dx * dx + dy * dy
      if (d < min) { min = d; mieux = `${region}/${nom}` }
    }
  }
  return mieux
}

/** Le fuseau d'une adresse, d'après la carte ; un nom que ce téléphone ne connaît pas encore : la ville la plus proche. */
export async function fuseauDe(l: Lieu): Promise<string | null> {
  const { default: carte } = await import('@photostructure/tz-lookup')
  const zone = carte(l.lat, l.lon)
  return decalage(zone, new Date()) === null ? fuseauPres(l) : zone
}

/** La première fois, on retient où est la maison : l'adresse « Maison » de la famille si ce téléphone en est loin (l'appli arrive pendant
 *  le voyage), sinon là où il est. Ensuite, elle ne change que si on le dit… ou si l'ancienne façon l'avait mise dans le pays d'à côté. */
export async function retenirMaison(endroits: Endroits = [], ici = fuseauDici(), now = new Date()): Promise<void> {
  if (!ici) return
  const deja = fuseauPerso(), la = adresse(endroits)
  if (deja && (!la || deja === ici || deja !== fuseauPres(la))) return
  if (!la) return garderMaison(ici)
  let vrai: string | null
  try { vrai = await fuseauDe(la) } catch { return /* pas de réseau : la prochaine ouverture */ }
  if (fuseauPerso() !== deja) return // « J'habite ici maintenant », pendant ce temps
  const loin = !!vrai && decalage(vrai, now) !== decalage(ici, now)
  const maison = loin ? vrai! : ici
  if (maison !== deja && !(deja && decalage(maison, now) === decalage(deja, now))) garderMaison(maison)
}

/** À la même heure toute l'année ? (Paris et Bruxelles, oui ; Paris et Lagos, l'hiver seulement) */
const memeHeure = (a: string, b: string, now: Date) => [0, 91, 182, 273].every((n) => { const d = new Date(now.getTime() + n * 86400000); return decalage(a, d) === decalage(b, d) })

/** Le fuseau à donner à la maison (families.fuseau), d'après le téléphone d'un responsable ; null : rien à changer. Une maison qui n'en a pas :
 *  celui de son adresse « Maison », sinon là où ce téléphone habite, et seulement si c'est bien le pays qu'il a dit (l'appli installée en
 *  vacances à Bangkok ne met pas la maison en Thaïlande). Une maison qui en a un le garde : une adresse qui dit autre chose (un vrai
 *  déménagement, ou une location de vacances appelée « Maison ») pose une question, `demander` (Elisa, 28 déc. : « qu'un responsable voyageant à
 *  l'étranger ne puisse pas modifier involontairement le fuseau d'une maison existante »). */
export async function fuseauADonner(endroits: Endroits, actuel: string | null, now = new Date()): Promise<{ zone: string; demander: boolean } | null> {
  const la = adresse(endroits)
  if (la) {
    let vrai: string | null
    try { vrai = await fuseauDe(la) } catch { return null /* pas de réseau : la prochaine ouverture */ }
    return vrai && (!actuel || !memeHeure(vrai, actuel, now)) ? { zone: vrai, demander: !!actuel } : null
  }
  const ici = fuseauPerso()
  if (actuel || !ici) return null
  const dit = paysMaison(), vu = codePays(null, ici, undefined)
  return dit === vu || (feriesFrancais(dit) && feriesFrancais(vu)) ? { zone: ici, demander: false } : null
}
