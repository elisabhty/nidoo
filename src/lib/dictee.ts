// La dictée : sur le site, la reconnaissance vocale du navigateur. Dans l'appli iPhone, la même, quand la coque la
// déclare (NSSpeechRecognitionUsageDescription dans Info.plist : sans elle, iOS refuse d'écouter) ; elle le dit par sa
// méthode `ecouteDirecte`. Une appli plus ancienne ne l'a pas : c'est alors le micro du clavier d'iOS qui dicte.
import { langue, locale } from '../langues/parole'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { ecrireEnParlant, texteDicte, uneSeuleChose } from './ponctuation'
import { pontSait } from './pont'
import { prendreLeMicro } from './sons'

export { ecrireEnParlant, enSuspens, suiteDictee, suiteListe } from './ponctuation'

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
  const R = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return R ? avecLeMicro(R) : null
}

/** La même, qui prévient les sons de l'appli avant d'ouvrir le micro : quand ils passent le mode silencieux, iOS le refuserait. */
const enveloppes = new WeakMap<new () => Reconnaissance, new () => Reconnaissance>()
function avecLeMicro(R: new () => Reconnaissance) {
  let deja = enveloppes.get(R)
  if (!deja) {
    deja = function () {
      const x = new R() as Reconnaissance & Partial<EventTarget>
      const [start, stop] = [x.start.bind(x), x.stop.bind(x)]
      let rendre: (() => void) | undefined
      const fini = () => { rendre?.(); rendre = undefined }
      x.addEventListener?.('end', fini)
      x.start = () => {
        rendre ??= prendreLeMicro()
        try { start() } catch (e) { fini(); throw e }
      }
      // (une écoute qui n'a jamais démarré ne dit pas toujours sa fin)
      x.stop = () => { window.setTimeout(fini, 1500); stop() }
      return x
    } as unknown as new () => Reconnaissance
    enveloppes.set(R, deja)
  }
  return deja
}

/** L'écoute se fait-elle dans l'appli iPhone (et non sur le site) ? Là, on surveille qu'elle démarre vraiment. */
export const dicteeDansLAppli = () => Capacitor.isNativePlatform()

/** Le texte entendu jusqu'ici (les morceaux sûrs et celui en cours), ponctué : la ponctuation dite (« virgule »,
 *  « point »…), une majuscule et un point à chaque pause (src/lib/ponctuation.ts). */
type Entendu = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
const morceaux = (e: Entendu) => Array.from(e.results).map((x) => ({ texte: x[0].transcript.trim(), fini: x.isFinal }))
export const entendu = (e: Entendu) => texteDicte(morceaux(e), langue())
/** La même, pour une seule chose à dire (un nom, une tâche) : une pause n'y met pas de point. */
export const entenduDUneTraite = (e: Entendu) => uneSeuleChose(morceaux(e), langue())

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
    const R = Dictee()
    if (!R) return setEtat('clavier')
    const s = ecrireEnParlant(champ?.())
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
        s.fin()
        try { x.stop() } catch { /* déjà arrêtée */ }
        setEtat('clavier')
      }, 15000)
      // (une écoute remplacée ou refermée ne dit plus rien : sa fin coupait le lien avec la nouvelle, qui écoutait encore)
      x.onresult = (e) => {
        if (r.current !== x) return
        partie = true
        const dit = s.entendre(longue ? entendu(e).replace(/\.$/, '') : entenduDUneTraite(e))
        if (dit !== null) onTexte(dit)
      }
      x.onerror = (e) => {
        if (r.current !== x) return
        if (e.error !== 'aborted' && e.error !== 'no-speech') setEtat('clavier')
      }
      x.onend = () => {
        s.fin()
        if (r.current !== x) return
        r.current = null
        setEtat((d) => (d === 'ecoute' ? null : d))
      }
      r.current = x
      setEtat('ecoute')
      x.start()
    } catch {
      r.current = null
      s.fin()
      setEtat('clavier')
    }
  }
  const fermer = () => {
    const x = r.current
    r.current = null
    x?.stop()
    setEtat(null)
  }
  return { etat, demarrer, fermer }
}
