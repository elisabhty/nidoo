// La dictée : sur le site, la reconnaissance vocale du navigateur ; dans l'appli, c'est le micro du clavier d'iOS qui
// dicte (la reconnaissance du navigateur demanderait une autorisation que la version installée n'a pas encore :
// NSSpeechRecognitionUsageDescription, au prochain TestFlight).
import { Capacitor } from '@capacitor/core'

export type Reconnaissance = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex?: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

/** La reconnaissance vocale du navigateur, si on peut s'en servir ici ; sinon null (le micro du clavier). */
export function Dictee(): (new () => Reconnaissance) | null {
  if (Capacitor.isNativePlatform()) return null
  const w = window as unknown as { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** Le texte entendu jusqu'ici (les morceaux sûrs et celui en cours). */
export const entendu = (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) =>
  Array.from(e.results)
    .map((x) => x[0].transcript.trim())
    .filter(Boolean)
    .join(' ')
