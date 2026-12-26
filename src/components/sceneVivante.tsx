// Une attention qui bouge (Elisa, 26 déc. : « est-ce possible d'animer un peu ? ») : la scène de lib/scenesVivantes.ts, jouée
// dans l'appli, chez celui qui la reçoit comme chez celui qui l'envoie. Le widget et l'île dynamique en montrent l'image fixe.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { animationsCalmes } from '../lib/fete'
import { longueurDuMot, MOT_MAX } from '../lib/petitMot'
import { nombreDeScenes } from '../lib/scenesRegles'
import type { Member, ThoughtKind } from '../lib/types'
import { Avatar } from './ui'

export type SceneJouee = { k: ThoughtKind; de: Member; a: Member; mot?: string | null; /** laquelle (lib/scenesRegles.ts) */ n: number }

/** Les proportions d'une scène (LARGE et HAUT, lib/scenesVivantes.ts). */
export const HAUT_SCENE = 614 / 940
const qui = (m: Member) => ({ avatar: m.avatar, graine: m.user_id ?? m.id })

/** `large` : en points. `fixe` : une image, sans mouvement (un aperçu de widget). `joue` : non, elle se prépare en attendant son
 *  tour, et commence au début quand il vient. `fond` : non, sans son fond (celui du widget est déjà là). `onPret` : elle
 *  commence. */
export function SceneVivante({ s, large, fixe = false, joue = true, fond = true, onPret }: { s: SceneJouee; large: number; fixe?: boolean; joue?: boolean; fond?: boolean; onPret?: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null)
  // le mot change à chaque lettre : on ne prépare pas tout à nouveau
  const mots = useRef({ mot: '', prenom: '' })
  // (un ancien mot, plus long que la lettre, se lit en entier dessous)
  const mot = s.mot?.trim() || 'Un petit mot pour toi'
  mots.current = { mot: longueurDuMot(mot) > MOT_MAX ? `${Array.from(mot).slice(0, MOT_MAX - 1).join('').replace(/\s+\S*$/, '')}…` : mot, prenom: s.a.display_name.split(' ')[0] }
  const dessiner = useRef<((t: number) => void) | null>(null)
  const [etat, setEtat] = useState<'prepare' | 'pret' | 'sans'>('prepare')
  const n = s.n % nombreDeScenes(s.k, s.mot)
  const haut = large * HAUT_SCENE
  const [scene, setScene] = useState<{ fixe: number; instant: (ms: number) => number }>({ fixe: 0, instant: () => 0 })

  useEffect(() => {
    let la = true
    dessiner.current = null
    setEtat('prepare')
    void (async () => {
      const m = await import('../lib/scenesVivantes')
      const j = await m.preparer(s.k, n, qui(s.de), qui(s.a))
      const t = toile.current
      if (!la) return
      if (!j || !t) return setEtat('sans')
      const e = Math.min(3, window.devicePixelRatio || 1)
      t.width = Math.round(large * e)
      t.height = Math.round(haut * e)
      const c = t.getContext('2d')
      if (!c) return setEtat('sans')
      c.imageSmoothingQuality = 'high'
      dessiner.current = (x) => {
        c.setTransform(t.width / m.LARGE, 0, 0, t.width / m.LARGE, 0, 0)
        c.clearRect(0, 0, m.LARGE, m.HAUT + 2)
        m.jouer(c, s.k, n, { ...j, ...mots.current }, x, { fond })
      }
      setScene({ fixe: m.SCENES[s.k][n].fixe, instant: (ms) => m.instant(m.SCENES[s.k][n], ms) })
      setEtat('pret')
    })().catch(() => la && setEtat('sans'))
    return () => void (la = false)
  }, [s.k, n, s.de.id, s.de.avatar, s.a.id, s.a.avatar, large, haut, fond]) // eslint-disable-line react-hooks/exhaustive-deps

  const debute = useRef(onPret)
  debute.current = onPret
  useEffect(() => { if (etat !== 'prepare') debute.current?.() }, [etat])

  const immobile = fixe || animationsCalmes()
  // une image fixe : redessinée quand le mot change
  useEffect(() => {
    if (etat === 'pret' && (immobile || !joue)) dessiner.current?.(immobile ? scene.fixe : 0)
  }, [etat, immobile, joue, scene, s.mot, s.a.display_name])
  useEffect(() => {
    if (etat !== 'pret' || immobile || !joue) return
    let image = 0, avant = 0, debut = 0
    const suite = (t: number) => {
      image = requestAnimationFrame(suite)
      debut ||= t
      // trente images par seconde suffisent, et le téléphone reste frais
      if (t - avant < 31) return
      avant = t
      dessiner.current?.(scene.instant(t - debut))
    }
    image = requestAnimationFrame(suite)
    return () => cancelAnimationFrame(image)
  }, [etat, immobile, joue, scene])

  if (etat === 'sans') {
    // un personnage d'avant, sans poses : leurs deux têtes
    return (
      <span aria-hidden="true" className="flex items-end justify-center" style={{ width: large, height: haut, paddingBottom: haut * 0.16 }}>
        <Avatar m={s.de} size={haut * 0.5} />
        <span style={{ marginLeft: -haut * 0.08 }}><Avatar m={s.a} size={haut * 0.5} /></span>
      </span>
    )
  }
  return <canvas ref={toile} aria-hidden="true" className={`block transition-opacity duration-500 ${etat === 'pret' ? '' : 'opacity-0'}`} style={{ width: large, height: haut }} />
}

/** Préparer à l'avance deux proches : leur scène commencera sans attendre. */
export function prechaufferScene(de: Member, a: Member) {
  void import('../lib/scenesVivantes').then(async (m) => {
    await m.acteur(qui(de))
    await m.acteur(qui(a))
  }).catch(() => undefined)
}

/** Son cadre, de toute la largeur de ce qui le contient, aux couleurs du geste ; ses enfants reçoivent cette largeur. */
export function CadreScene({ teinte, className = '', children }: { teinte: { haut: string; bas: string }; className?: string; children: (large: number) => ReactNode }) {
  const cadre = useRef<HTMLDivElement>(null)
  const [large, setLarge] = useState(0)
  useLayoutEffect(() => {
    const el = cadre.current
    if (!el) return
    const mesurer = () => setLarge(el.clientWidth)
    mesurer()
    const ro = new ResizeObserver(mesurer)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={cadre} className={`relative w-full overflow-hidden ${className}`} style={{ aspectRatio: '940 / 614', background: `linear-gradient(180deg, ${teinte.haut}, ${teinte.bas})` }}>
      {large > 0 && children(large)}
    </div>
  )
}
