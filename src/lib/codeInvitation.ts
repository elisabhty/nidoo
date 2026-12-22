export const CODE_LEN = 6

/** Les lettres et chiffres des codes (private.gen_invite_code) : ni I, ni L, ni O, ni 0, ni 1, qui se confondent. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** Le code écrit dans un lien ou un message d'invitation (celui que Nidoo envoie, ou un message à soi). */
function codeDuMessage(valeur: string): string {
  const lien = valeur.match(/https?:\/\/[^\s]+/i)
  if (lien) {
    try {
      const code = new URL(lien[0].replace(/[.,;!)»]+$/, '')).searchParams.get('code') ?? ''
      if (/^[a-z0-9]{6}$/i.test(code)) return code.toUpperCase()
    } catch {
      /* un lien abîmé : le message le dit peut-être en toutes lettres */
    }
  }
  const dit = valeur.match(/\bcode\s*:\s*([a-z0-9]{6})\b/i) // « code : abc234 »
    ?? valeur.match(/\bcode\b(?:\s+(?:c['’]est|est))?\s+([A-Z0-9]{6})\b/) // « utilise le code ABC234 » : en capitales
  if (dit) return dit[1].toUpperCase()
  // un seul mot qui ressemble à un code, au milieu d'une phrase
  const mots = lien ? [] : (valeur.match(/\b[A-Z0-9]{6}\b/g) ?? []).filter((m) => [...m].every((c) => ALPHABET.includes(c)) && /[2-9]/.test(m))
  return mots.length === 1 ? mots[0] : ''
}

/** Accepte la saisie progressive, le lien ou le texte de shareInvite, sans ouvrir l'URL collée. Une faute de frappe (un
 *  accent, un point) s'ignore : elle n'efface plus ce qui est déjà écrit. */
export function normaliserCode(valeur: string): string {
  if (/https?:\/\//i.test(valeur)) return codeDuMessage(valeur)
  const net = valeur.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  // plus long qu'un code : c'est un message
  if (net.length > CODE_LEN + 4) return codeDuMessage(valeur)
  const dit = /\bcode\b/i.test(valeur) ? codeDuMessage(valeur) : ''
  return dit || net.slice(0, CODE_LEN)
}

/** Le prénom de qui invite, dans un lien collé (« ?de=Marie »). */
export function invitantDuTexte(valeur: string): string {
  const lien = valeur.match(/https?:\/\/[^\s]+/i)
  if (!lien) return ''
  try {
    return prenomPropre(new URL(lien[0].replace(/[.,;!)»]+$/, '')).searchParams.get('de') ?? '')
  } catch {
    return ''
  }
}
export const prenomPropre = (v: string) => v.replace(/[<>]/g, '').trim().slice(0, 24)

/** Un code refusé contient un caractère qui n'existe dans aucun code : on dit lequel, et ce qu'il peut être. */
export function lettresImpossibles(code: string): string {
  const faux = [...new Set([...code.toUpperCase()].filter((c) => !ALPHABET.includes(c)))]
  if (!faux.length) return ''
  return faux.length === 1 ? `Le « ${faux[0]} » n’existe pas dans nos codes` : `Nos codes n’ont ni ${faux.map((c) => `« ${c} »`).join(', ni ')}`
}
