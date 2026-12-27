// Les démonstrations dans la langue des réglages (Elisa, 27 déc. : « Pareil pour vidéos guide ») : les mêmes écrans, refilmés
// dans chaque langue. Le français est dans l'appli ; les autres langues restent sur le site (demos/, publiées par pages.yml) et
// n'arrivent qu'au moment de les regarder : ni l'appli ni ses mises à jour ne grossissent. Sans réseau, les écrans en français.
import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { PUBLIC_URL } from '../config'
import { langue, type Langue } from '../langues/parole'
import { FRANCAISES, type Prises } from './demos'

const pretes: Partial<Record<Langue, Prises>> = { fr: FRANCAISES }
const base = (l: Langue) => `${Capacitor.isNativePlatform() ? PUBLIC_URL : './'}art/demos/${l}/`
async function chercher(l: Langue): Promise<Prises> {
  const stop = new AbortController(), t = window.setTimeout(() => stop.abort(), 6000)
  try {
    const r = await fetch(`${base(l)}plans.json`, { signal: stop.signal })
    if (!r.ok) throw new Error(String(r.status))
    return (pretes[l] = { brut: (await r.json()) as Prises['brut'], base: base(l) })
  } catch {
    return FRANCAISES
  } finally {
    window.clearTimeout(t)
  }
}
/** Les prises de la langue ; null le temps de les demander au site. */
export function usePrises(): Prises | null {
  const l = langue(), [p, setP] = useState<Prises | null>(pretes[l] ?? null)
  useEffect(() => {
    if (p) return
    let la = true
    void chercher(l).then((x) => la && setP(x))
    return () => { la = false }
  }, [l, p])
  return p
}
