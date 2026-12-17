// Une envie de la Wishlist racontée dans le Fil (Elisa, 17 déc. : « quand on met un truc dans la wishlist, pouvoir le
// partager dans le Fil »). Comme un verdict (verdictFil.ts), la publication reste un texte lisible partout (notifications,
// albums), écrit ligne par ligne pour que le Fil le reconnaisse et le mette en carte :
//   🎟️ Sortie à faire : Gulli Parc Carré Sénart
//   📍 Allée de l'avant-scène, 77127 Lieusaint
//   « On y va pendant les vacances ? »
//   https://maps.app.goo.gl/…
// et pour un cadeau :
//   🎁 Idée cadeau : New Balance 530
//   Pour Léa · Noël · 120 €
// Les anciennes (« 🍽️ Un resto à tester : Chez Lulu (Paris) — pour samedi ») sont reconnues aussi.

export type GenreEnvie = 'resto' | 'lieu' | 'cadeau'
export type EnvieFil = { genre: GenreEnvie; titre: string; /** d'un resto ou d'une sortie */ adresse: string; /** d'un cadeau : pour qui, quelle liste, quel prix */ detail: string; mot: string }

export const SORTES: Record<GenreEnvie, { emoji: string; nom: string }> = {
  resto: { emoji: '🍽️', nom: 'Resto à tester' },
  lieu: { emoji: '🎟️', nom: 'Sortie à faire' },
  cadeau: { emoji: '🎁', nom: 'Idée cadeau' },
}
/** la limite d'un message du Fil (moments_body_check) */
const MAX = 1000
const une = (s: string | undefined, n: number) => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, n)

/** Le texte de la publication. Le lien n'y est que s'il tient dans la limite du Fil. */
export function texteEnvie(x: { genre: GenreEnvie; titre: string; adresse?: string; detail?: string; mot?: string; lien?: string }): string {
  const s = SORTES[x.genre]
  const adresse = une(x.adresse, 160)
  const detail = une(x.detail, 120)
  const mot = une(x.mot, 200)
  const texte = [`${s.emoji} ${s.nom} : ${une(x.titre, 100)}`, adresse && `📍 ${adresse}`, detail, mot && `« ${mot} »`].filter(Boolean).join('\n')
  const lien = (x.lien ?? '').trim()
  return lien && texte.length + 1 + lien.length <= MAX ? `${texte}\n${lien}` : texte
}

const PREMIERE = /^(?:🍽️?|🎟️?|🎁) (Resto à tester|Sortie à faire|Idée cadeau|Un resto à tester|Une sortie à faire) : (.+)$/u
const MOT = /^« (.*) »$/u

/** Ce que dit une envie partagée ; une autre publication : null. */
export function lireEnvieFil(body: string | null | undefined): EnvieFil | null {
  if (!body) return null
  const lignes = body.split('\n').map((l) => l.trim()).filter(Boolean)
  const m = PREMIERE.exec(lignes[0] ?? '')
  if (!m) return null
  const genre: GenreEnvie = /resto/i.test(m[1]) ? 'resto' : /sortie/i.test(m[1]) ? 'lieu' : 'cadeau'
  const x: EnvieFil = { genre, titre: m[2].trim(), adresse: '', detail: '', mot: '' }
  for (const l of lignes.slice(1)) {
    const mot = MOT.exec(l)
    if (mot) x.mot = mot[1].trim()
    else if (l.startsWith('📍')) x.adresse = l.slice('📍'.length).trim()
    else if (!/^https?:\/\/\S+$/i.test(l) && !x.detail) x.detail = l
  }
  if (/^une? /i.test(m[1])) {
    // l'ancienne forme, sur une ligne : « Titre (Ville) — note »
    const tiret = x.titre.indexOf(' — ')
    if (tiret > 0) {
      x.mot ||= x.titre.slice(tiret + 3).trim()
      x.titre = x.titre.slice(0, tiret).trim()
    }
    const ville = /^(.+) \(([^()]+)\)$/u.exec(x.titre)
    if (ville) {
      x.titre = ville[1].trim()
      x.adresse ||= ville[2].trim()
    }
  }
  return x.titre ? x : null
}
