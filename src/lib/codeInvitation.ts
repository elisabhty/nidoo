export const CODE_LEN = 6

/** Accepte la saisie progressive, le lien ou le texte de shareInvite, sans ouvrir l'URL collée. */
export function normaliserCode(valeur: string): string {
  const lien = valeur.match(/https?:\/\/[^\s]+/i)
  if (lien) {
    try {
      const code = new URL(lien[0]).searchParams.get('code') ?? ''
      return /^[a-z0-9]{6}$/i.test(code) ? code.toUpperCase() : ''
    } catch {
      return ''
    }
  }
  const message = valeur.match(/\bcode\s*:\s*([a-z0-9]{6})\b/i)
  if (message) return message[1].toUpperCase()
  const code = valeur.toUpperCase().replace(/[\s-]/g, '')
  return /^[A-Z0-9]*$/.test(code) ? code.slice(0, CODE_LEN) : ''
}
