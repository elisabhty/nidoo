// Le verdict d'un resto ou d'une sortie, raconté dans le Fil (Elisa, 15 déc. : la carte du Fil « transforme un
// changement de statut en souvenir », avec la photo, le verdict, l'avis et « Y aller »). La publication reste un texte
// lisible partout (notifications, albums), écrit ligne par ligne pour que le Fil le reconnaisse et le mette en carte :
//   😍 Pépite : Mamazini Restaurant
//   🍽️ Resto testé · 8 Allée Rose Dieng-Kuntz, 75019 Paris
//   « Le tiramisu ! »
//   https://www.tiktok.com/…
// Les anciennes publications (« 😍 Pépite : Mamazini (Paris) — Le tiramisu ! ») sont reconnues aussi.

type CleVerdict = 'pepite' | 'sympa' | 'bof'
type Genre = 'resto' | 'lieu'

const VERDICTS: { cle: CleVerdict; emoji: string; label: string }[] = [
  { cle: 'pepite', emoji: '😍', label: 'Pépite' },
  { cle: 'sympa', emoji: '👍', label: 'Sympa' },
  { cle: 'bof', emoji: '😐', label: 'Bof' },
]
const GENRES: Record<Genre, { emoji: string; mot: string }> = {
  resto: { emoji: '🍽️', mot: 'Resto testé' },
  lieu: { emoji: '🎟️', mot: 'Sortie faite' },
}
/** la limite d'un message du Fil (moments_body_check) */
const MAX = 1000

export type VerdictLu = { verdict: CleVerdict; genre: Genre | null; titre: string; adresse: string; avis: string }

/** Le texte de la publication. Le lien n'y est que s'il tient dans la limite du Fil. */
export function texteVerdict(x: { verdict: CleVerdict; genre: Genre; titre: string; adresse?: string; avis?: string; lien?: string }): string {
  const v = VERDICTS.find((y) => y.cle === x.verdict) ?? VERDICTS[1]
  const g = GENRES[x.genre]
  const une = (s: string | undefined, n: number) => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
  const titre = une(x.titre, 80)
  const adresse = une(x.adresse, 160)
  const avis = une(x.avis, 200)
  const texte = [`${v.emoji} ${v.label} : ${titre}`, `${g.emoji} ${g.mot}${adresse ? ` · ${adresse}` : ''}`, avis && `« ${avis} »`].filter(Boolean).join('\n')
  const lien = (x.lien ?? '').trim()
  return lien && texte.length + 1 + lien.length <= MAX ? `${texte}\n${lien}` : texte
}

const PREMIERE = /^(😍|👍|😐) (Pépite|Sympa|Bof) : (.+)$/u
const GENRE = /^(🍽️?|🎟️?) (Resto testé|Sortie faite)(?: · (.+))?$/u
const AVIS = /^« (.*) »$/u

/** Ce que dit une publication de verdict ; une autre publication : null. */
export function lireVerdict(body: string | null | undefined): VerdictLu | null {
  if (!body) return null
  const lignes = body.split('\n').map((l) => l.trim()).filter(Boolean)
  const m = PREMIERE.exec(lignes[0] ?? '')
  if (!m) return null
  const verdict = VERDICTS.find((v) => v.label === m[2])!.cle
  let titre = m[3].trim()
  let genre: Genre | null = null
  let adresse = ''
  let avis = ''
  for (const l of lignes.slice(1)) {
    const g = GENRE.exec(l)
    if (g) {
      genre = g[2] === 'Resto testé' ? 'resto' : 'lieu'
      adresse = (g[3] ?? '').trim()
      continue
    }
    const a = AVIS.exec(l)
    if (a) avis = a[1].trim()
  }
  if (!genre) {
    // l'ancienne forme, sur une ligne : « Titre (Ville) — avis »
    const tiret = titre.indexOf(' — ')
    if (tiret > 0) {
      avis = avis || titre.slice(tiret + 3).trim()
      titre = titre.slice(0, tiret).trim()
    }
    const ville = /^(.+) \(([^()]+)\)$/u.exec(titre)
    if (ville) {
      titre = ville[1].trim()
      adresse = ville[2].trim()
    }
  }
  return titre ? { verdict, genre, titre, adresse, avis } : null
}

/** Une image gardée en « data: » (la photo d'une envie), en fichier à publier. */
export function blobDeDataUrl(d: string | null | undefined): Blob | null {
  const m = /^data:([^;,]+);base64,(.+)$/.exec(d ?? '')
  if (!m) return null
  try {
    const bin = atob(m[2])
    const octets = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i)
    return new Blob([octets], { type: m[1] })
  } catch {
    return null
  }
}
