// Des pages sous des onglets, toutes gardées en place (Elisa, 17 déc. : « le passage des onglets cadeaux, resto, sorties
// est catastrophique encore »). Avant, chaque toucher détruisait la page et en construisait une autre : sur iPhone, Safari
// redessine alors chaque photo, et pendant ce temps on voyait des trous, puis tout arriver d'un bloc. Ici, les pages sont
// prêtes d'avance, avec leurs photos déjà dessinées : on ne fait que montrer l'une ou l'autre, et celle qu'on quitte
// s'efface par-dessus celle qui est déjà là.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { effacer } from '../lib/mouvement'

const reduit = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Les photos du haut de la page, prêtes à être dessinées (une photo lente n'attend pas plus que `max` ms). */
function photosPretes(page: HTMLElement | null | undefined, max: number): Promise<unknown> {
  if (!page) return Promise.resolve()
  const haut = page.getBoundingClientRect().top
  const photos = [...page.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().top - haut < window.innerHeight)
  if (!photos.length) return Promise.resolve()
  return Promise.race([Promise.all(photos.map((i) => i.decode?.().catch(() => undefined))), new Promise((fin) => window.setTimeout(fin, max))])
}

/** `actif` : la page choisie. `onglets` : la rangée d'onglets juste au-dessus. `contenu(vue)` : la page ; `vue` dit si c'est
 *  elle qu'on regarde (les autres n'écoutent pas les boutons et n'interrogent pas le serveur). */
export function Volets<T extends string>({ actif, onglets, volets }: { actif: T; onglets: RefObject<HTMLElement | null>; volets: { cle: T; contenu: (vue: boolean) => ReactNode }[] }) {
  const boite = useRef<HTMLDivElement>(null)
  const [montre, setMontre] = useState(actif)
  const [partant, setPartant] = useState<T | null>(null)
  const page = (cle: T) => [...(boite.current?.children ?? [])].find((e) => (e as HTMLElement).dataset.volet === cle) as HTMLElement | undefined
  useEffect(() => {
    if (actif === montre) return
    let oublie = false
    void photosPretes(page(actif), 60).then(() => {
      if (oublie) return
      setPartant(reduit() ? null : montre)
      setMontre(actif)
    })
    return () => { oublie = true }
  }, [actif, montre])
  // celle qu'on quitte s'efface par-dessus la nouvelle, déjà dessinée
  useEffect(() => {
    const el = partant && page(partant)
    if (!el) return
    const arreter = effacer(el, 200, () => setPartant(null))
    return () => { arreter(); el.style.opacity = '' }
  }, [partant])
  // la page a toujours la même hauteur au moins, même avec une liste très courte : quand on est descendu et qu'on change
  // d'onglet, le haut de l'écran ne remonte pas d'un coup
  useLayoutEffect(() => {
    const b = boite.current, zone = b?.closest<HTMLElement>('.overflow-y-auto')
    if (!b || !zone || typeof ResizeObserver === 'undefined') return
    const mesurer = () => {
      const haut = onglets.current
      if (!zone.clientHeight || !haut) return
      const dessus = b.getBoundingClientRect().top - haut.getBoundingClientRect().top
      b.style.minHeight = `${Math.max(0, Math.floor(zone.clientHeight - dessus - parseFloat(getComputedStyle(zone).paddingBottom || '0')))}px`
      b.style.setProperty('--ecran', `${zone.clientHeight}px`)
    }
    mesurer()
    const ro = new ResizeObserver(mesurer)
    ro.observe(zone)
    return () => ro.disconnect()
  }, [onglets])
  return (
    <div ref={boite} className={partant ? 'relative' : undefined}>
      {volets.map(({ cle, contenu }) => {
        const place = cle === montre ? '' : cle === partant ? 'volet-part' : 'volet-cache'
        return (
          <div key={cle} data-volet={cle} className={`volet ${place}`}>
            {contenu(cle === actif)}
          </div>
        )
      })}
    </div>
  )
}
