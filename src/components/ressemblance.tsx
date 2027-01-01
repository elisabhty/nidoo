// « On va mettre une photo et ça va proposer le personnage en fonction » (Elisa, 22 déc. 2026).
// Sous le personnage qui vient d'apparaître : la photo, les trois figurines qui lui ressemblent le plus, puis de quoi
// corriger en un geste ce que la photo n'a pas bien dit (cheveux, peau, yeux, lunettes). On ne quitte pas la scène : la
// caméra s'approche du visage pendant qu'on règle un détail.
import { Camera, Check, ChevronRight } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useLecteurPret } from '../lib/lecture/preparer'
import { habiller } from '../lib/habille'
import { select, success, tap, warn } from '../lib/haptic'
import { COULEURS_MONTURE, FORMES_LUNETTES } from '../lib/lunettes'
import { grainDePhoto, placeChoisie, placesDe, poserGrain, SANS_GRAIN } from '../lib/grains'
import { encodeLook, lookOf, type Look } from '../lib/look'
import { PEAUX } from '../lib/peaux'
import { PERSOS, persoOf } from '../lib/persos'
import { CHEVEUX, labHex, LUNETTES, MONTURES, nomPeau, peauOf, peauxDe, VOILES, YEUX } from '../lib/personnalise'
import { photoEnJpeg, presentationDePhoto, raisonPhoto } from '../lib/photoPersonnage'
import { decrire, figurinesPour, touches, type Presentation, type Proposee } from '../lib/presentation'
import { useStore } from '../lib/store'
import { VISAGES } from '../lib/visages'
import { Character } from './Character'
import { choisirPhotoNidoo } from './choisirPhotoNidoo'
import './ressemblance.css'

/** Une figurine proposée, sur ce qu'on avait déjà (ses habits de la boutique restent), avec ses petites touches. */
export const lookPropose = (base: Look, f: Proposee, p: Presentation): Look => ({ ...base, k: f.k, a: f.a, q: f.q, x: f.x, p: 0, n: 0, u: 0, ...touches(p, !!PERSOS[f.k - 1].l), ...(p.grain ? grainDePhoto(PERSOS[f.k - 1], p.grain) : SANS_GRAIN) })

/** Un petit visage, et le grain de beauté là où il ira. */
function MiniVisage({ u, w }: { u?: number; w?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={38} height={38} aria-hidden="true">
      <circle cx={20} cy={20} r={17} fill="#EFE8FF" />
      <circle cx={12.8} cy={18} r={2.5} fill="#3a2673" /><circle cx={27.2} cy={18} r={2.5} fill="#3a2673" />
      <path d="M16.6 25.6 Q20 28.6 23.4 25.6" fill="none" stroke="#3a2673" strokeWidth={1.9} strokeLinecap="round" />
      {u !== undefined && w !== undefined && <circle cx={20 + u * 15.4} cy={18 + w * 7.4} r={2.1} fill="#B4532A" />}
    </svg>
  )
}

export type Onglet = 'moi' | 'cheveux' | 'peau' | 'yeux' | 'lunettes'

export function Ressemblance({ avatar, propositions, photo, depuis, onglet, ouvrir, choisir, regler, lunettes, reprendre }: {
  avatar: string
  /** les plus ressemblantes, de la meilleure à la moins bonne (vide : pas de photo) */
  propositions: string[]
  photo?: string
  /** où était la photo pendant la lecture : elle vole jusqu'à sa place */
  depuis?: DOMRect | null
  onglet: Onglet
  ouvrir: (o: Onglet) => void
  choisir: (avatar: string) => void
  regler: (p: Partial<Look>) => void
  /** forme (0 : sans) et monture */
  lunettes: (j: number, w: number) => void
  reprendre: () => void
}) {
  const look = lookOf(avatar)
  const p = persoOf(look)
  const vis = VISAGES[p.id]
  const voile = p.c === 'voile'
  const onglets: { k: Onglet; label: string }[] = [
    ...(propositions.length ? [{ k: 'moi' as const, label: 'Moi' }] : []),
    ...(vis?.ha ? [{ k: 'cheveux' as const, label: voile ? 'Voile' : 'Cheveux' }] : []),
    { k: 'peau', label: 'Peau' },
    { k: 'yeux', label: 'Yeux' },
    { k: 'lunettes', label: 'Lunettes' },
  ]
  const vu = onglets.some((o) => o.k === onglet) ? onglet : onglets[0].k
  const vignette = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const el = vignette.current
    if (!el || !depuis?.width || typeof el.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const r = el.getBoundingClientRect()
    el.animate(
      [
        { transform: `translate(${depuis.x + depuis.width / 2 - r.x - r.width / 2}px, ${depuis.y + depuis.height / 2 - r.y - r.height / 2}px) scale(${depuis.width / r.width})` },
        { transform: 'none' },
      ],
      { duration: 640, easing: 'cubic-bezier(.3,.7,.2,1)' },
    )
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pastilles = (liste: { n: number; label: string; hex: string }[], choisie: number, prendre: (n: number) => void) =>
    liste.map((c) => (
      <button key={c.n} type="button" className="rs-pastille" aria-label={c.label} aria-pressed={choisie === c.n} onClick={() => (select(), prendre(c.n))}>
        <i style={{ background: c.hex }} />
      </button>
    ))
  const teintes = voile ? VOILES : CHEVEUX
  const j = look.j ?? 0, w = look.w ?? 0
  const grain = placeChoisie(p, look)

  return (
    <div className="rs" data-onglet={vu}>
      <div className="rs-onglets" role="tablist" aria-label="Ajuster ton personnage">
        {onglets.map((o) => (
          <button key={o.k} type="button" role="tab" aria-selected={vu === o.k} onClick={() => (select(), ouvrir(o.k))}>{o.label}</button>
        ))}
      </div>
      <div key={vu} className="rs-choix" role="tabpanel" aria-label={onglets.find((o) => o.k === vu)?.label}>
        {vu === 'moi' && <>
          {photo && (
            <button ref={vignette} type="button" className="rs-photo" aria-label="Prendre une autre photo" onClick={reprendre}>
              <img src={photo} alt="" draggable={false} />
              <Camera aria-hidden="true" />
            </button>
          )}
          {propositions.map((a, i) => {
            const elle = persoOf(lookOf(a)).id === p.id
            return (
              <button key={persoOf(lookOf(a)).id} type="button" className="rs-perso" style={{ animationDelay: `${0.18 + i * 0.09}s` }} aria-pressed={elle} aria-label={`${i === 0 ? 'Le plus ressemblant' : `Proposition ${i + 1}`} : ${persoOf(lookOf(a)).label}`} onClick={() => { select(); if (!elle) choisir(a) }}>
                <span><Character look={lookOf(elle ? avatar : a)} bust still className="block h-full w-full" /></span>
                {elle && <Check aria-hidden="true" />}
              </button>
            )
          })}
        </>}
        {vu === 'cheveux' && pastilles([{ n: 0, label: 'D’origine', hex: labHex(vis!.ha!) }, ...teintes.map((t, i) => ({ n: i + 1, label: t.label, hex: labHex(t.lab) }))], look.x ?? 0, (x) => regler({ x }))}
        {vu === 'peau' && pastilles([...peauxDe(p)].sort((a, b) => b.lab[0] - a.lab[0]).map((s) => ({ n: s.t, label: nomPeau(s.lab[0]), hex: labHex(s.lab) })), peauOf(p, look), (q) => regler({ q }))}
        {vu === 'peau' && <>
          <span className="rs-trait" />
          <span className="rs-mot">Grain de<br />beauté</span>
          {[{ label: 'Sans grain de beauté' }, ...placesDe(p).map((q) => ({ ...q, label: `Grain de beauté : ${q.label.toLowerCase()}` }))].map((q: { label: string; u?: number; w?: number }, i) => (
            <button key={q.label} type="button" className="rs-lunettes" aria-label={q.label} aria-pressed={grain === i} onClick={() => (select(), regler(q.u === undefined ? SANS_GRAIN : poserGrain(p, q.u, q.w!)))}>
              <MiniVisage u={q.u} w={q.w} />
            </button>
          ))}
        </>}
        {vu === 'yeux' && pastilles([{ n: 0, label: 'D’origine', hex: '#17100f' }, ...YEUX.slice(0, 5).map((t, i) => ({ n: i + 1, label: t.label, hex: labHex(t.lab) }))], look.y ?? 0, (y) => regler({ y }))}
        {vu === 'lunettes' && <>
          {p.l && <button type="button" className="rs-lunettes" aria-pressed="true">Les siennes</button>}
          {LUNETTES.map((nom, i) => (
            <button key={nom} type="button" className="rs-lunettes" aria-pressed={!p.l && j === i} aria-label={i ? `Lunettes ${nom.toLowerCase()}` : 'Sans lunettes'} onClick={() => (select(), lunettes(i, w))}>
              {i ? <img src={`./art/persos/lun-${FORMES_LUNETTES[i - 1]}-${COULEURS_MONTURE[w] ?? 'noire'}.webp`} alt="" draggable={false} /> : 'Sans'}
            </button>
          ))}
          {!p.l && j > 0 && <><span className="rs-trait" />{pastilles(MONTURES.map((m, i) => ({ n: i, label: `Monture ${m.label.toLowerCase()}`, hex: m.hex })), w, (n) => lunettes(j, n))}</>}
        </>}
      </div>
    </div>
  )
}

/** La même chose, plus tard, quand on change de personnage : « Partir d'une photo », puis les trois qui lui ressemblent. */
/** autre : le personnage de quelqu'un d'autre (un grand-père sans téléphone), pas le mien. */
export function DepuisPhoto({ avatar, choisir, autre = false }: { avatar: string; choisir: (avatar: string) => void; autre?: boolean }) {
  const { api } = useStore()
  const champ = useRef<HTMLInputElement>(null)
  useLecteurPret('visage')
  const [photo, setPhoto] = useState('')
  const [etat, setEtat] = useState<'repos' | 'lit' | 'ok'>('repos')
  const [msg, setMsg] = useState('')
  const [trouves, setTrouves] = useState<string[]>([])
  const lire = async (f: File | undefined) => {
    if (!f || etat === 'lit') return
    let p = ''
    try {
      setMsg('')
      setEtat('lit')
      setPhoto((p = await photoEnJpeg(f)))
      const pr = presentationDePhoto(await api.lirePhoto(p), {})
      const looks = figurinesPour(pr, PERSOS, PEAUX, 3).map((x) => lookPropose(lookOf(avatar), x, pr))
      if (looks[0]) await Promise.race([habiller(looks[0]).catch(() => ''), new Promise((ok) => window.setTimeout(ok, 1500))])
      setTrouves(looks.map(encodeLook))
      setMsg(decrire(pr, autre))
      setEtat('ok')
      success()
      if (looks[0]) choisir(encodeLook(looks[0]))
    } catch (e) {
      warn()
      setMsg(raisonPhoto(p ? e : new Error('photo'), autre))
      setEtat('repos')
      setPhoto('')
    }
  }
  const moi = persoOf(lookOf(avatar)).id
  return (
    <div className="dp" aria-live="polite">
      <button type="button" className="dp-ligne presse" disabled={etat === 'lit'} onClick={() => { tap(); void choisirPhotoNidoo(champ) }}>
        <span className="dp-rond" data-lit={etat === 'lit' || undefined}>{photo ? <img src={photo} alt="" draggable={false} /> : <Camera aria-hidden="true" />}</span>
        <span className="min-w-0 flex-1">
          <b>{etat === 'lit' ? (autre ? 'Je regarde la photo…' : 'Je regarde ta photo…') : etat === 'ok' ? (autre ? 'Ils lui ressemblent' : 'Ils te ressemblent') : 'Partir d’une photo'}</b>
          <small>{msg || (etat === 'ok' ? 'Touche pour changer de photo.' : `Nidoo trouve ceux qui ${autre ? 'lui' : 'te'} ressemblent. La photo reste sur ton téléphone.`)}</small>
        </span>
        {etat === 'repos' && <ChevronRight size={18} strokeWidth={2.4} className="shrink-0 text-pale" aria-hidden="true" />}
      </button>
      {etat === 'ok' && (
        <div className="dp-trois">
          {trouves.map((a, i) => {
            const elle = persoOf(lookOf(a)).id === moi
            return (
              <button key={a} type="button" className="rs-perso" aria-pressed={elle} aria-label={`${i === 0 ? 'Le plus ressemblant' : `Proposition ${i + 1}`} : ${persoOf(lookOf(a)).label}`} onClick={() => { select(); if (!elle) choisir(a) }}>
                <span><Character look={lookOf(elle ? avatar : a)} bust still className="block h-full w-full" /></span>
                {elle && <Check aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      )}
      <input ref={champ} type="file" accept="image/*" hidden onChange={(e) => (void lire(e.target.files?.[0]), (e.target.value = ''))} />
    </div>
  )
}
