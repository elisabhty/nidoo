// Les fêtes qui portent leur date dans leur nom (« Noël chez Mamie ») : seulement quand la phrase commence par elles.
// « Marché de Noël », « Spectacle de Noël », « Noël de l'école » ont leur propre date.
import { joursSpeciaux, paques } from './joursSpeciaux'

const FIXES: [RegExp, number, number][] = [
  [/^(?:reveillon|soiree) (?:du nouvel an|de la saint[- ]sylvestre|du 31)|^(?:la )?saint[- ]sylvestre/, 11, 31],
  [/^(?:le )?(?:nouvel an|jour de l'an|premier de l'an)/, 0, 1],
  [/^(?:le )?reveillon/, 11, 24],
  [/^noel(?! (?:de|du|des|d') ?)/, 11, 25],
  [/^halloween/, 9, 31],
  [/^(?:la )?saint[- ]valentin/, 1, 14],
  [/^(?:la )?chandeleur/, 1, 2],
  [/^(?:la )?saint[- ]nicolas/, 11, 6],
]

const MOBILES: [RegExp, string][] = [
  [/^(?:la )?fete des (?:mere|maman)s?(?![a-z])/, 'Fête des mères'],
  [/^(?:la )?fete des (?:pere|papa)s?(?![a-z])/, 'Fête des pères'],
  [/^(?:la )?fete des (?:grands?[- ]mere|mamie)s?(?![a-z])/, 'Fête des grands-mères'],
  [/^(?:la )?fete des (?:grands?[- ]pere|papi|papy)s?(?![a-z])/, 'Fête des grands-pères'],
  [/^(?:la )?fete de la musique(?![a-z])/, 'Fête de la musique'],
  [/^mardi[- ]gras(?![a-z])/, 'Mardi gras'],
  [/^(?:l')?ascension(?![a-z])/, 'Ascension'],
  [/^(?:la )?pentecote(?![a-z])/, 'Pentecôte'],
  [/^(?:la )?toussaint(?![a-z])/, 'Toussaint'],
]

/** `p` : la phrase sans accents ni majuscules. */
export function feriesDuNom(p: string, auj: Date): Date | null {
  const t = p.trim()
  for (const [re, m, j] of FIXES) {
    const x = re.exec(t)
    if (!x || /^[a-z]/.test(t.slice(x[0].length))) continue
    const d = new Date(auj.getFullYear(), m, j)
    return d >= auj ? d : new Date(auj.getFullYear() + 1, m, j)
  }
  // celles qui changent de jour chaque année, lues dans notre calendrier : « Fête des mères », « Mardi gras »
  for (const [re, nom] of MOBILES) {
    if (!re.test(t)) continue
    const d = [auj.getFullYear(), auj.getFullYear() + 1].map((an) => joursSpeciaux(an).find((x) => x.nom === nom)?.date).map((x) => x && new Date(x.getFullYear(), x.getMonth(), x.getDate())).find((x) => x && x >= auj)
    if (d) return d
  }
  if (/^paques(?![a-z])/.test(t)) {
    const d = paques(auj.getFullYear())
    return d >= auj ? d : paques(auj.getFullYear() + 1)
  }
  return null
}
