// La dictée : sur le site, la reconnaissance vocale du navigateur. Dans l'appli iPhone, la même, quand la coque la
// déclare (NSSpeechRecognitionUsageDescription dans Info.plist : sans elle, iOS refuse d'écouter) ; elle le dit par sa
// méthode `ecouteDirecte`. Une appli plus ancienne ne l'a pas : c'est alors le micro du clavier d'iOS qui dicte.
import { locale } from '../langues/parole'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { suiteDictee, texteDicte } from './ponctuation'
import { pontSait } from './pont'

export { suiteDictee, suiteListe } from './ponctuation'

export type Reconnaissance = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { resultIndex?: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onend: (() => void) | null
  onstart?: (() => void) | null
  onerror: ((e: { error: string }) => void) | null
}

/** La reconnaissance vocale du navigateur, si on peut s'en servir ici ; sinon null (le micro du clavier). */
export function Dictee(): (new () => Reconnaissance) | null {
  if (Capacitor.isNativePlatform() && !pontSait('ecouteDirecte')) return null
  const w = window as unknown as { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

/** L'écoute se fait-elle dans l'appli iPhone (et non sur le site) ? Là, on surveille qu'elle démarre vraiment. */
export const dicteeDansLAppli = () => Capacitor.isNativePlatform()

/** Le texte entendu jusqu'ici (les morceaux sûrs et celui en cours), ponctué : la ponctuation dite (« virgule »,
 *  « point »…), une majuscule et un point à chaque pause (src/lib/ponctuation.ts). */
export const entendu = (e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) =>
  texteDicte(Array.from(e.results).map((x) => ({ texte: x[0].transcript.trim(), fini: x.isFinal })))

/** La dictée d'un champ (le nom d'un événement…) : sur le site, le texte s'écrit pendant qu'on parle ; dans l'appli,
 *  on ouvre le clavier et l'aide montre son micro (etat « clavier »). `longue` : une phrase entière, avec des pauses : on
 *  écoute jusqu'à ce qu'on touche le bouton. */
export function useDictee(onTexte: (t: string) => void, champ?: () => HTMLInputElement | HTMLTextAreaElement | null, longue = false) {
  const [etat, setEtat] = useState<'ecoute' | 'clavier' | null>(null)
  const r = useRef<Reconnaissance | null>(null)
  useEffect(() => () => r.current?.stop(), [])
  const demarrer = () => {
    if (etat === 'ecoute') return r.current?.stop()
    champ?.()?.focus({ preventScroll: true })
    const R = Dictee(), avant = champ?.()?.value ?? ''
    if (!R) return setEtat('clavier')
    try {
      const x = new R()
      x.lang = locale()
      x.continuous = longue
      x.interimResults = true
      // un nom, sans le point final de la dictée
      // dans l'appli : pas démarrée au bout de 15 s, on montre le micro du clavier (voir Organize, `dicter`)
      let partie = false
      x.onstart = () => { partie = true }
      if (dicteeDansLAppli()) window.setTimeout(() => {
        if (partie || r.current !== x) return
        r.current = null
        try { x.stop() } catch { /* déjà arrêtée */ }
        setEtat('clavier')
      }, 15000)
      x.onresult = (e) => (partie = true, onTexte(suiteDictee(avant, entendu(e).replace(/\.$/, ''))))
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
