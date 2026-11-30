// La dictée : sur le site, la reconnaissance vocale du navigateur ; dans l'appli, c'est le micro du clavier d'iOS qui
// dicte (la reconnaissance du navigateur demanderait une autorisation que la version installée n'a pas encore :
// NSSpeechRecognitionUsageDescription, au prochain TestFlight).
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { texteDicte } from './ponctuation'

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

/** Le texte entendu jusqu'ici (les morceaux sûrs et celui en cours), ponctué : la ponctuation dite (« virgule »,
 *  « point »…), une majuscule et un point à chaque pause (src/lib/ponctuation.ts). */
export const entendu = (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) =>
  texteDicte(Array.from(e.results).map((x) => ({ texte: x[0].transcript.trim(), fini: x.isFinal })))

/** La dictée d'un champ (le nom d'un événement…) : sur le site, le texte s'écrit pendant qu'on parle ; dans l'appli,
 *  on ouvre le clavier et l'aide montre son micro (etat « clavier »). */
export function useDictee(onTexte: (t: string) => void, champ?: () => HTMLInputElement | HTMLTextAreaElement | null) {
  const [etat, setEtat] = useState<'ecoute' | 'clavier' | null>(null)
  const r = useRef<Reconnaissance | null>(null)
  useEffect(() => () => r.current?.stop(), [])
  const demarrer = () => {
    if (etat === 'ecoute') return r.current?.stop()
    champ?.()?.focus({ preventScroll: true })
    const R = Dictee()
    if (!R) return setEtat('clavier')
    try {
      const x = new R()
      x.lang = 'fr-FR'
      x.continuous = false
      x.interimResults = true
      // un nom, sans le point final de la dictée
      x.onresult = (e) => onTexte(entendu(e).replace(/\.$/, ''))
      x.onerror = (e) => {
        if (e.error !== 'aborted' && e.error !== 'no-speech') setEtat('clavier')
      }
      x.onend = () => {
        r.current = null
        setEtat((d) => (d === 'ecoute' ? null : d))
      }
      r.current = x
      setEtat('ecoute')
      x.start()
    } catch {
      setEtat('clavier')
    }
  }
  const fermer = () => {
    r.current?.stop()
    setEtat(null)
  }
  return { etat, demarrer, fermer }
}
