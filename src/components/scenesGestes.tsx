// Un geste reçu, dans l'appli (Incoming, sheets.tsx) : la même scène que dans le widget « Câlins et bisous » de l'iPhone
// (ios/App/NidooWidgets/VuesGestes.swift), aux mêmes places et aux mêmes couleurs. Un câlin les bras autour de l'autre, un
// bisou qui laisse sa marque, un nuage où il pense à toi, une pancarte, sa lettre. Les images : lib/posesGestes.tsx.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { imageGeste, type PoseGeste, type Qui } from '../lib/posesGestes'
import type { Member, ThoughtKind } from '../lib/types'

const N = '\u00A0'
const qui = (m: Member): Qui => ({ avatar: m.avatar, graine: m.user_id ?? m.id })

/** Les couleurs de chaque geste (Geste.teinte, VuesGestes.swift). */
export const TEINTE_GESTE: Record<ThoughtKind, { haut: string; bas: string; encre: string; bouton: string }> = {
  calin: { haut: '#FFF0F4', bas: '#FBC6D7', encre: '#B4365F', bouton: '#CB3D70' },
  bisou: { haut: '#FFEDEA', bas: '#F9B7BC', encre: '#B02C48', bouton: '#C9354F' },
  coeur: { haut: '#F6F1FF', bas: '#D2C0FB', encre: '#5E3FC4', bouton: '#6D4AD6' },
  courage: { haut: '#FFF7DF', bas: '#FFD484', encre: '#8A4F00', bouton: '#B75208' },
  mot: { haut: '#EEF8FF', bas: '#BDDFF8', encre: '#1B659C', bouton: '#2573AE' },
}
/** Ce que dit le widget, son bouton, ce qui repart, et ce qu'il devient (Geste.fait, .rendre, .retour, .parti : Gestes.swift). */
export const GESTE_DIT: Record<ThoughtKind, { fait: string; rendre: string; rendu: string; retour: ThoughtKind }> = {
  calin: { fait: 'te fait un câlin', rendre: 'Rendre le câlin', rendu: 'Câlin rendu', retour: 'calin' },
  bisou: { fait: 'te fait un bisou', rendre: 'Rendre le bisou', rendu: 'Bisou rendu', retour: 'bisou' },
  coeur: { fait: 'pense à toi', rendre: 'Moi aussi', rendu: 'Cœur envoyé', retour: 'coeur' },
  courage: { fait: 'croit en toi', rendre: 'Merci, un bisou', rendu: 'Bisou envoyé', retour: 'bisou' },
  mot: { fait: 't’a écrit', rendre: 'Un cœur en retour', rendu: 'Cœur envoyé', retour: 'coeur' },
}

const gardees = new Map<string, Promise<string | null>>()
/** Une pose, dessinée une fois puis gardée. */
export function useGeste(pose: PoseGeste, de: Member | undefined, a?: Member) {
  const cle = de ? `${pose}|${de.id}|${de.avatar}|${a?.id ?? ''}|${a?.avatar ?? ''}` : ''
  const [u, setU] = useState<string | null>(null)
  useEffect(() => {
    if (!de) return
    let p = gardees.get(cle)
    if (!p) gardees.set(cle, (p = imageGeste(pose, qui(de), a ? qui(a) : undefined).catch(() => null)))
    let la = true
    void p.then((x) => la && setU(x))
    return () => void (la = false)
  }, [cle]) // eslint-disable-line react-hooks/exhaustive-deps
  return u
}

const place = (x: number, y: number, l: number, h: number, plus: CSSProperties = {}): CSSProperties => ({ position: 'absolute', left: x, top: y, width: l, height: h, ...plus })
const Coeur = ({ x, y, t, r = 0, o = 1, art = 'picto-coeur' }: { x: number; y: number; t: number; r?: number; o?: number; art?: string }) => (
  <img src={`./art/${art}.webp`} alt="" draggable={false} style={place(x - t / 2, y - t / 2, t, t, { maxWidth: 'none', objectFit: 'contain', transform: `rotate(${r}deg)`, opacity: o })} />
)
const Pose = ({ u, x, y, l, h, miroir }: { u: string | null; x: number; y: number; l: number; h: number; miroir?: boolean }) =>
  u ? <img src={u} alt="" draggable={false} className="anim-fondu" style={place(x, y, l, h, { maxWidth: 'none', ...(miroir ? { transform: 'scaleX(-1)' } : {}) })} /> : null

/** Un nuage de pensée, et ses bulles (x, y, taille). */
function Nuage({ x, y, l, children, bulles }: { x: number; y: number; l: number; children: ReactNode; bulles: [number, number, number][] }) {
  const h = l * 0.78
  return (
    <>
      <svg viewBox="0 0 100 78" style={place(x, y, l, h, { filter: 'drop-shadow(0 3px 5px rgba(94,63,196,0.22))' })}>
        <path fill="#fff" d="M28 71C13 72 3 62 5 49C-2 38 6 25 18 26C21 10 40 3 51 11C62 2 82 7 84 22C96 24 101 39 94 48C97 62 86 72 73 69C64 77 48 78 41 72C36 75 31 74 28 71Z" />
      </svg>
      {bulles.map(([bx, by, t], i) => <span key={i} style={place(bx - t / 2, by - t / 2, t, t, { borderRadius: '50%', background: '#fff', boxShadow: '0 1.5px 3px rgba(94,63,196,0.2)' })} />)}
      <div style={place(x, y, l, h)}>{children}</div>
    </>
  )
}

/** Les rayons derrière celui qui encourage. */
const Rayons = ({ x, y }: { x: number; y: number }) => (
  <svg viewBox="-100 -100 200 200" style={place(x - 230, y - 230, 460, 460)}>
    {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0L-12 -100L12 -100Z" transform={`rotate(${i * 30 + 8})`} fill="#fff" opacity="0.36" />)}
  </svg>
)

// (les polices de l'appli, comme dans les widgets : Elisa, 25 déc., « j'aime pas du tout la police » de l'écriture à la main)
const petitMot = (court: boolean, t: number, e: number) => (court ? `800 ${t * e}px/1.24 var(--font-rond)` : `600 ${(t - 0.6) * e}px/1.28 var(--font-sans)`)

export type Scene = { k: ThoughtKind; de: Member; a: Member; mot?: string | null }

/** La scène ; `cx` : le milieu des personnages, `bas` : où ils sont coupés (le bord du widget, ou le bouton), `e` : leur
 *  taille ; `fete` : le geste vient d'être rendu, des cœurs s'envolent. */
export function Personnages({ s, cx, bas, e, fete, lignes = 3 }: { s: Scene; cx: number; bas: number; e: number; fete?: boolean; lignes?: number }) {
  const { k, de, a } = s
  const deux = k === 'calin' || k === 'bisou'
  const tient = k === 'courage' || k === 'mot'
  const duo = useGeste(k === 'bisou' ? 'bisou' : 'calin', deux ? de : undefined, a)
  const pense = useGeste('pense', k === 'coeur' ? de : undefined)
  const joie = useGeste('joie', tient ? de : undefined)
  const main = useGeste('main', tient ? de : undefined)
  const moi = useGeste('joie', k === 'coeur' ? a : undefined)
  const envol = fete ? [[-70, -46, 13, -20], [-58, -84, 18, 12], [-40, -106, 12, -8], [44, -108, 15, 10], [60, -82, 20, -12], [69, -44, 13, 18]].map(([x, y, t, r], i) => <Coeur key={i} x={cx + x * e} y={bas + y * e} t={t * e} r={r} art={k === 'coeur' ? 'geste-coeur' : 'picto-coeur'} />) : null
  if (deux) {
    const l = 152 * e, h = (l * 660) / 940
    return (
      <>
        <Coeur x={cx} y={bas - h * 0.56} t={164 * e} o={0.42} />
        <Pose u={duo} x={cx - l / 2} y={bas - h} l={l} h={h} />
        {envol ?? <>
          <Coeur x={cx - 62 * e} y={bas - 90 * e} t={16 * e} r={-16} />
          <Coeur x={cx + 62 * e} y={bas - 74 * e} t={20 * e} r={14} />
          <Coeur x={cx + 52 * e} y={bas - 102 * e} t={12 * e} r={-8} />
        </>}
      </>
    )
  }
  if (k === 'coeur') {
    const l = 112 * e
    return (
      <>
        <Pose u={pense} x={cx - 84 * e} y={bas - l} l={l} h={l} />
        <Nuage x={cx - 6 * e} y={bas - 122 * e} l={84 * e} bulles={[[cx + 6 * e, bas - 52 * e, 11 * e], [cx - 3 * e, bas - 41 * e, 6.5 * e]]}>
          <div style={place(20 * e, 9 * e, 44 * e, 44 * e, { borderRadius: '50%', overflow: 'hidden', background: 'linear-gradient(160deg,#EFE6FF,#D5C6F7)' })}>
            {moi && <img src={moi} alt="" draggable={false} style={place(-12 * e, -3 * e, 68 * e, 68 * e, { maxWidth: 'none' })} />}
          </div>
          <Coeur x={63 * e} y={48 * e} t={20 * e} r={12} art="geste-coeur" />
        </Nuage>
        {envol}
      </>
    )
  }
  // courage et petit mot : il tient sa pancarte (ou sa lettre) à deux mains
  // (en moyen, la lettre a trois lignes : elle monte ; « Bisous ! » s'écrit en grand, au milieu)
  const mot = k === 'mot', grande = lignes > 2
  const texte = s.mot ?? 'Un petit mot pour toi'
  const court = texte.length <= (grande ? 26 : 14)
  const ecrit = court ? (grande ? 17 : 16) : grande ? (texte.length <= 46 ? 13 : 11.4) : 12.5
  const l = (mot ? (grande ? 82 : 90) : 104) * e, haut = (mot ? (grande ? 66 : 58) : 52) * e
  const papier: CSSProperties = mot
    ? { background: '#FFFBF1', boxShadow: '0 3px 9px rgba(27,101,156,0.28)', transform: 'rotate(1.2deg)' }
    : { background: '#FFFDF6', boxShadow: '0 3px 9px rgba(138,79,0,0.3)', transform: 'rotate(-2deg)' }
  return (
    <>
      {!mot && <Rayons x={cx} y={bas - 58 * e} />}
      <Pose u={joie} x={cx - l / 2} y={bas - haut - (mot ? 0.745 : 0.72) * l} l={l} h={l} />
      <div style={place(cx - 74 * e, bas - haut, 148 * e, haut + 26 * e, { borderRadius: 10 * e, overflow: 'hidden', ...papier })}>
        {mot
          ? <p style={{ margin: 0, padding: `${(court ? 13 : 11) * e}px ${11 * e}px 0`, font: petitMot(court, ecrit, e), color: '#3B3350', textAlign: court ? 'center' : 'left', display: '-webkit-box', WebkitLineClamp: lignes, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{texte}</p>
          : <>
            <span style={place(4 * e, 4 * e, 140 * e, haut + 40 * e, { borderRadius: 7 * e, border: `${1.4 * e}px dashed #F2B34B` })} />
            <p style={{ margin: 0, paddingTop: 13 * e, textAlign: 'center', font: petitMot(true, 19, e), letterSpacing: '-0.02em', color: '#B75208', whiteSpace: 'nowrap' }}>Allez {a.display_name.split(' ')[0]}{N}!</p>
          </>}
      </div>
      <Pose u={main} x={cx - 68 * e} y={bas - haut - 13 * e} l={26 * e} h={26 * e} />
      <Pose u={main} x={cx + 42 * e} y={bas - haut - (mot ? 11 : 16) * e} l={26 * e} h={26 * e} miroir />
      {mot && <Coeur x={cx + 66 * e} y={bas - 10 * e} t={21 * e} r={10} />}
      {envol}
    </>
  )
}
