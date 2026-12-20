// Le potager, un petit jardin vivant (maquette d'Elisa, 15 déc. : « édition cozy-game ») : le ciel, la barrière, le
// compagnon qui commente, les trois carrés en bois ; posés devant, la carte du jour et les outils du jardinier.
import { Check, Droplet, Lock, Plus, Sun } from 'lucide-react'
import { useId, type CSSProperties, type ReactNode } from 'react'
import { plantOf, plantStage } from '../lib/data'
import { CARRES } from '../lib/potager'
import type { Plot, Pet } from '../lib/types'
import { CIEL } from './compagnonScene'
import { PetFigure } from './pet'
import { Art } from './ui'
import { Pictos } from './gains'

/** Le décor derrière les carrés : l'horizon et la barrière restent à la même hauteur, la pelouse suit les carrés. */
function Decor({ nuit, brume }: { nuit: boolean; /** pas encore ouvert : une brume dorée du matin */ brume: boolean }) {
  return (
    <span className="jardin-decor absolute inset-x-0 top-0 block overflow-hidden" aria-hidden="true">
      <span data-bande={CIEL[nuit ? 1 : 0]} className="absolute inset-0 block" style={{ background: nuit ? `linear-gradient(180deg, ${CIEL[1]} var(--sat), #3F4488 calc(var(--sat) + 150px))` : `linear-gradient(180deg, ${CIEL[0]} var(--sat), #E9F3F4 calc(var(--sat) + 130px), #EEF7EA 100%)` }} />
      {nuit ? (
        <>
          <span className="lune-respire absolute left-[69%] top-[calc(var(--sat)+40px)] block h-[26px] w-[26px] rounded-full bg-[#FFF4C9]" />
          {[[34, 112], [52, 126], [66, 108], [93, 120]].map(([x, y], i) => (
            <span key={i} className="absolute block h-[3px] w-[3px] rounded-full bg-white" style={{ left: `${x}%`, top: `calc(var(--sat) + ${y}px)`, animation: `lueur ${2.4 + (i % 3) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
          ))}
        </>
      ) : (
        <>
          <span className="absolute right-[-14%] top-[calc(var(--sat)-40px)] block aspect-square w-[62%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,249,220,0.98) 0%, rgba(255,245,204,0.45) 45%, rgba(255,245,204,0) 70%)' }} />
          <span className="prairie-nuage absolute left-[13%] top-[calc(var(--sat)+50px)] block h-[20px] w-[21%]"><i /><i /></span>
          <span className="prairie-nuage prairie-nuage-2 absolute right-[20%] top-[calc(var(--sat)+74px)] block h-[22px] w-[24%]"><i /><i /></span>
        </>
      )}
      {/* les collines, la barrière, la pelouse */}
      <span className="jardin-colline absolute block" style={{ background: nuit ? '#4F6E5E' : '#C9E7B9' }} />
      {/* la déco du jardin (Elisa, 20 déc. : « fleur + papillon et déco ») : un arbre fruitier derrière la barrière, à gauche
          (la bulle du compagnon est à droite) ; le nichoir est dans le massif, en bas */}
      <img src="./art/deco-arbre.webp" alt="" draggable={false} className="jardin-objet jardin-arbre absolute" />
      <span className="jardin-barriere absolute inset-x-[-6px] block" style={nuit ? { filter: 'brightness(0.62)' } : undefined}><i /><i />{Array.from({ length: 10 }, (_, i) => <b key={i} style={{ left: `${i * 10.4 + 2}%` }} />)}</span>
      <span className="jardin-pelouse absolute block" style={{ background: nuit ? 'linear-gradient(180deg, #4C7A4F 0%, #335639 100%)' : 'linear-gradient(180deg, #BCE2A5 0%, #A3D188 55%, #8CBF70 100%)' }} />
      {/* des marguerites dans l'herbe, sur les bords, entre les carrés */}
      {([[91, 0.3, '#FFF', '#F5B82E'], [2.5, 0.47, '#FFE3EC', '#E77BA0'], [93, 0.6, '#F1EAFF', '#8E6BE0'], [3, 0.74, '#FFF', '#F5B82E'], [92, 0.86, '#FFE3EC', '#E77BA0']] as const).map(([x, y, c, coeur], i) => nuit ? (
        <span key={i} className="jardin-luciole absolute block" style={{ left: `${x}%`, top: `calc(var(--horizon) + (100% - var(--horizon)) * ${y})`, animationDelay: `${i * -1.4}s` }} />
      ) : (
        <Marguerite key={i} c={c} coeur={coeur} t={15} className="absolute" style={{ left: `${x}%`, top: `calc(var(--horizon) + (100% - var(--horizon)) * ${y})` }} />
      ))}
      {/* dans le ciel, entre les boutons du haut et la bulle */}
      {!nuit && <><Papillon className="left-[38%] top-[calc(var(--sat)+60px)]" c="#F5B82E" d="#FAD06C" t={24} /><Papillon className="right-[12%] top-[calc(var(--sat)+64px)]" c="#E77BA0" d="#F9B3C8" t={20} retard={-4.6} vol={2} /></>}
      {brume && !nuit && <span className="absolute inset-0 block" style={{ background: 'linear-gradient(180deg, rgba(255,246,214,0) var(--sat), rgba(255,246,214,0.5) calc(var(--sat) + 70px), rgba(255,248,230,0.34) 55%, rgba(255,248,230,0) 100%)' }} />}
    </span>
  )
}

/** Un papillon : il vole en boucle (vol 1, 2 ou 3 : trois trajets) et bat des ailes. */
const Papillon = ({ className, c, d, t, retard = 0, vol = 1 }: { className: string; c: string; d: string; t: number; retard?: number; vol?: 1 | 2 | 3 }) => (
  <span className={`jardin-papillon jardin-vol-${vol} absolute block ${className}`} style={{ animationDelay: `${retard}s` }}>
    <svg viewBox="0 0 24 24" width={t} height={t} className="block overflow-visible">
      <g className="papillon-ailes" style={{ animationDelay: `${retard / 7}s` }}>
        <path d="M12 11.5C9 4.5 2.5 4.5 3 9.5C3.4 12.6 8 13.4 12 12.4Z" fill={c} />
        <path d="M12 11.5C15 4.5 21.5 4.5 21 9.5C20.6 12.6 16 13.4 12 12.4Z" fill={c} />
        <path d="M12 12.6C9.5 13 6 14.5 6.6 17.6C7.2 20 10.4 18.6 12 14.2Z" fill={d} />
        <path d="M12 12.6C14.5 13 18 14.5 17.4 17.6C16.8 20 13.6 18.6 12 14.2Z" fill={d} />
        <circle cx="6.6" cy="8.6" r="1.3" fill="#fff" opacity="0.7" />
        <circle cx="17.4" cy="8.6" r="1.3" fill="#fff" opacity="0.7" />
      </g>
      <rect x="11.2" y="8.2" width="1.6" height="9.6" rx="0.8" fill="#4A3B2A" />
      <path d="M11.6 8.6C10.8 6.6 10 5.8 9 5.4M12.4 8.6C13.2 6.6 14 5.8 15 5.4" stroke="#4A3B2A" strokeWidth="0.8" strokeLinecap="round" fill="none" />
    </svg>
  </span>
)

/** Une marguerite : ses pétales, son cœur, un brin. */
const Marguerite = ({ c, coeur, t, className = '', style }: { c: string; coeur: string; t: number; className?: string; style?: CSSProperties }) => (
  <svg viewBox="0 0 24 24" width={t} height={t} className={className} style={style} aria-hidden="true">
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="12" cy="6.6" rx="3.4" ry="5" fill={c} transform={`rotate(${a} 12 12)`} />)}
    <circle cx="12" cy="12" r="3.6" fill={coeur} />
    <circle cx="11" cy="11" r="1.1" fill="#fff" opacity="0.55" />
  </svg>
)

/** Une marguerite sur sa tige, une petite feuille au milieu. */
const Tige = ({ c, coeur, t, h }: { c: string; coeur: string; t: number; h: number }) => (
  <span className="flex flex-col items-center">
    <Marguerite c={c} coeur={coeur} t={t} />
    <span className="relative -mt-0.5 block w-[2.5px] rounded-full bg-[#5E9A47]" style={{ height: h }}>
      <i className="absolute left-[1px] top-[40%] block h-[5px] w-[8px] rounded-[0_80%_0_80%] bg-[#6DA24F]" />
    </span>
  </span>
)

/** Le massif devant les outils : des tulipes, des tournesols, la lanterne et des marguerites, deux papillons au-dessus.
 *  Il prend la place libre entre la carte du jour et les outils ; ses pieds se cachent derrière la barre des outils. */
export function Massif({ nuit }: { nuit: boolean }) {
  return (
    <div data-nuit={nuit || undefined} className="jardin-massif relative z-10" aria-hidden="true">
      <img src="./art/deco-fleurs.webp" alt="" draggable={false} className="jardin-objet absolute bottom-[-20px] left-[2%] w-[92px]" />
      <img src="./art/deco-cabane.webp" alt="" draggable={false} className="jardin-objet absolute bottom-[-18px] left-[25%] w-[54px]" />
      <span className={`absolute bottom-[-20px] left-[44%] block w-[38px] ${nuit ? 'jardin-lanterne-allumee' : ''}`}><img src="./art/deco-lanterne.webp" alt="" draggable={false} className="jardin-objet block w-full" /></span>
      <span className="jardin-touffe jardin-balance absolute bottom-[-14px] left-[60%]" style={{ animationDelay: '-2.4s' }}><Tige c="#F1EAFF" coeur="#8E6BE0" t={17} h={18} /><Tige c="#FFFFFF" coeur="#F5B82E" t={21} h={28} /></span>
      <img src="./art/tournesol.webp" alt="" draggable={false} className="jardin-objet jardin-balance absolute bottom-[-18px] right-[17%] w-[46px]" />
      <img src="./art/tournesol.webp" alt="" draggable={false} className="jardin-objet jardin-balance absolute bottom-[-20px] right-[3%] w-[62px]" style={{ animationDelay: '-1.8s' }} />
      {!nuit && (
        <>
          <Papillon className="bottom-[30px] left-[14%]" c="#8E6BE0" d="#C9B6F5" t={22} retard={-2} vol={3} />
          <Papillon className="bottom-[36px] right-[28%]" c="#F5B82E" d="#FAD06C" t={20} retard={-6} vol={2} />
        </>
      )}
    </div>
  )
}

/** Le jardin : le compagnon et sa bulle, puis les carrés ; la pelouse continue sous la carte et les outils (suite). */
export function Jardin({ pet, nuit, brume, dit, saute, onCompagnon, children, suite }: { pet: Pet | null | undefined; nuit: boolean; brume: boolean; dit: string; suite: ReactNode; /** change à chaque bonne nouvelle : il saute de joie */ saute: number; onCompagnon: () => void; children: ReactNode }) {
  return (
    <div data-nuit={nuit || undefined} className="jardin relative isolate flex flex-col">
      <Decor nuit={nuit} brume={brume} />
      <div className="jardin-haut relative z-10 flex items-end justify-end gap-2 px-4">
        <p role="status" className="mb-3 min-w-0">
          {/* la bulle reste en place ; seuls ses mots changent (avant, elle disparaissait et revenait : un flash) */}
          <span className={`anim-pop block rounded-[18px] bg-white px-3.5 py-2 text-note font-semibold leading-snug text-encre shadow-[0_6px_18px_-8px_rgba(29,26,43,0.35)] ${pet ? 'rounded-br-[5px]' : ''}`}><span key={dit} className="bulle-mot"><Pictos>{dit}</Pictos></span></span>
        </p>
        {pet && (
          <button data-calme type="button" onClick={onCompagnon} aria-label={`Caresser ${pet.name}`} className="relative -mb-1 block w-[78px] shrink-0">
            <span key={saute} className={saute ? 'jardin-saute block' : 'block'}>
              <PetFigure pet={pet} yeux="cligne" className="w-full" style={{ animation: 'respire 3s ease-in-out infinite', transformOrigin: '50% 100%' }} filter={nuit ? 'brightness(0.9)' : undefined} />
            </span>
          </button>
        )}
      </div>
      <section aria-label="Le jardin" className="jardin-bacs relative z-10 flex flex-col px-3.5">{children}</section>
      {suite}
    </div>
  )
}

// (les bacs prennent toute la largeur : Elisa, 18 déc., « on peut élargir les bacs ? pour que ça prenne plus de place »)
const PLACES = ['', '', '']
const Pancarte = ({ children }: { children: ReactNode }) => <span className="carre-pancarte truncate">{children}</span>

/** Un carré encore fermé : ce qu'on y plantera, et son cadenas doré. */
export function CarreFerme({ n, palier, secoue, onClick }: { n: number; palier: number; secoue: number; onClick: () => void }) {
  const c = CARRES[n]
  return (
    <button type="button" onClick={onClick} className={`carre carre-ferme presse ${PLACES[n]}`} aria-label={`${c.nom}, fermé. S’ouvre à ${palier} étoiles`}>
      <span className="carre-ruban" aria-hidden="true" />
      <span className="carre-terre flex items-center gap-3" data-humide>
        <span className="carre-icone grid shrink-0 place-items-center rounded-[13px] bg-white/15"><Art name={`bac-${c.plante}`} size={38} /></span>
        <span className="min-w-0 flex-1 text-left">
          <Pancarte>{c.nom}</Pancarte>
          <span className="carre-palier mt-1 block font-semibold text-white/90"><Pictos taille={15}>{`S’ouvre à ${palier} ★`}</Pictos></span>
        </span>
      </span>
      <span key={secoue} className={`carre-cadenas ${secoue ? 'cadenas-secoue' : ''}`} aria-hidden="true"><Lock size={17} strokeWidth={2.6} /></span>
    </button>
  )
}

/** Un carré ouvert : vide (on sème), en pousse (on arrose), ou mûr (on récolte). Un seul geste : toucher le carré. */
export function Carre({ n, p, humide, verse, gain, enCours, onClick }: {
  n: number; p: Plot | undefined; /** arrosé aujourd'hui par moi */ humide: boolean; /** change à chaque arrosage : l'arrosoir passe */ verse: number
  /** les étoiles d'une récolte, qui jaillissent */ gain: { n: number; etoiles: number } | null; enCours: boolean; onClick: () => void
}) {
  const info = p ? plantOf(p.plant) : null
  const stade = p ? plantStage(p.plant, p.growth) : null
  const mur = stade === 'mur'
  const image = !p ? null : stade === 'graine' ? 'bac-plant-graine' : stade === 'pousse' ? 'bac-plant-pousse' : stade === 'jeune' ? `bac-${p.plant}-jeune` : `bac-${p.plant}`
  const etape = info && p ? `${Math.min(p.growth, info.ripe)}/${info.ripe}` : ''
  const dit = !info || !p ? `${CARRES[n].nom}, vide. Semer une graine` : mur ? `${info.name}, prêt. Récolter, ${info.reward} étoiles` : `${info.name}, étape ${p.growth} sur ${info.ripe}. ${humide ? 'Déjà arrosé aujourd’hui' : 'Arroser'}`
  return (
    <button type="button" disabled={enCours} onClick={onClick} aria-label={dit} className={`carre presse ${PLACES[n]} ${mur ? 'carre-mur' : ''}`}>
      {verse > 0 && p && !mur && (
        <span key={verse} className="carre-arrosoir" style={{ animationDelay: `${n * 130}ms` }} aria-hidden="true">
          <Arrosoir size={46} />
          {[0, 1, 2, 3].map((i) => <i key={i} style={{ left: `${30 + i * 5}px`, animationDelay: `${n * 130 + 330 + i * 120}ms` }} />)}
        </span>
      )}
      {gain && (
        <span key={gain.n} className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => <img key={i} src="./art/picto-etoile.webp" alt="" className="absolute left-[24%] top-[30%] w-[30px]" style={{ animation: `jaillit 1.1s ease-out ${i * 0.07}s both`, ['--jx' as string]: `${(i - 2) * 120}%` }} />)}
          <span className="gain-monte flex items-center gap-0.5 rounded-full bg-white px-2.5 py-0.5 font-rond text-sous font-bold text-vert-fonce shadow-carte" style={{ left: '30%', bottom: 'auto', top: '24%' }}>+{gain.etoiles} <Art name="picto-etoile" size={15} /></span>
        </span>
      )}
      <span className="carre-terre flex items-stretch gap-2" data-humide={humide || undefined}>
        <span className="relative flex min-w-0 flex-1 flex-col items-start justify-center">
          <span className="flex max-w-full items-center gap-2">
            <Pancarte>{info?.name ?? CARRES[n].nom}</Pancarte>
            {p && !mur && (
              <span className={`flex shrink-0 items-center gap-1 text-mini font-bold ${humide ? 'text-[#A9DBFF]' : 'text-[#FFD9A3]'}`}>
                {humide ? <Droplet size={12} fill="currentColor" strokeWidth={0} /> : <Sun size={13} strokeWidth={2.8} />} {humide ? 'Arrosé' : 'A soif'}
              </span>
            )}
          </span>
          {image ? (
            <span key={image} className="carre-rang" data-stade={stade}>{[0, 1, 2].map((i) => <img key={i} src={`./art/${image}.webp`} alt="" draggable={false} style={{ animationDelay: `${i * 80}ms` }} />)}</span>
          ) : (
            <span className="mt-2 flex items-center gap-2 pb-1 text-note font-bold text-white/95"><span className="grid h-8 w-8 place-items-center rounded-full bg-white/20"><Plus size={18} strokeWidth={2.8} /></span> Planter une graine</span>
          )}
        </span>
        {/* au-dessus des craquelures de la terre */}
        <span className="relative flex shrink-0 flex-col items-end justify-center">
          {!p ? <span className="carre-geste bg-white text-vert-fonce">Semer</span>
            : mur ? <span className="carre-geste bouton-brille bg-[#F8C64A] text-[#3B2A06]">Récolter</span>
              : humide ? <span className="carre-geste bg-white/15 text-white">{etape} · À demain</span>
                : <span className="carre-geste bg-[#E4F3FF] text-[#17629C]">{etape} · Arroser</span>}
        </span>
      </span>
    </button>
  )
}

/** Un outil du jardinier. */
export function Outil({ icone, fond, nom, badge, dit, onClick }: { icone: ReactNode; fond: string; nom: string; badge?: ReactNode; /** pour VoiceOver */ dit?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={dit ? `${nom}. ${dit}` : nom} className="presse relative flex min-w-0 flex-col items-center gap-1 rounded-[20px] px-0.5 pb-1.5 pt-2">
      <span className="relative grid h-11 w-11 place-items-center rounded-[15px]" style={{ background: fond }} aria-hidden="true">
        {icone}
        {badge && <span className="absolute -right-3 -top-1.5">{badge}</span>}
      </span>
      <span className="max-w-full truncate text-mini font-bold text-encre">{nom}</span>
    </button>
  )
}
export const Fait = () => <span className="anim-pop mr-1.5 grid h-5 w-5 place-items-center rounded-full bg-vert text-white ring-2 ring-white"><Check size={12} strokeWidth={3.4} /></span>

/** L'arrosoir (Elisa, 3 déc. : « l'arrosoir bleu en 2D dénote ») : vert sauge, en volume, comme les autres dessins. */
export function Arrosoir({ size }: { size: number }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}c`} cx="38%" cy="30%" r="80%">
          <stop offset="0" stopColor="#C6DCB6" />
          <stop offset="0.55" stopColor="#97B884" />
          <stop offset="1" stopColor="#6F925E" />
        </radialGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F6EEDC" />
          <stop offset="1" stopColor="#D9CBAA" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="42.5" rx="15" ry="2.6" fill="#3F5A33" opacity="0.16" />
      {/* l'anse */}
      <path d="M13 17c0-7 15-7 15 0" fill="none" stroke={`url(#${id}b)`} strokeWidth="3.6" strokeLinecap="round" />
      {/* le bec et sa pomme */}
      <path d="M31 27 41 15.5" stroke="#86A974" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M31 27 41 15.5" stroke="#B5CFA4" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <ellipse cx="42.2" cy="14.2" rx="3.4" ry="2.4" transform="rotate(-48 42.2 14.2)" fill={`url(#${id}b)`} />
      {/* le corps, bien rond */}
      <rect x="8" y="17" width="25" height="24" rx="8" fill={`url(#${id}c)`} />
      <path d="M12 22.5c2.5-2 6-2.6 9-2.2" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" fill="none" />
      <rect x="8" y="33" width="25" height="3.2" rx="1.6" fill="#6F925E" opacity="0.35" />
      {/* quelques gouttes */}
      <path d="M44.5 20.5c1 1.5 1.5 2.4 1.5 3.1a1.5 1.5 0 0 1-3 0c0-.7.5-1.6 1.5-3.1z" fill="#9CCBEA" />
      <path d="M40.5 23.5c.8 1.2 1.2 1.9 1.2 2.5a1.2 1.2 0 0 1-2.4 0c0-.6.4-1.3 1.2-2.5z" fill="#B7DAF2" />
    </svg>
  )
}

/** Le panier en osier, vide ou garni. */
export function PanierIcon({ size = 34, plein = false }: { size?: number; plein?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}o`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E7BA7C" /><stop offset="1" stopColor="#BE8347" /></linearGradient>
        <pattern id={`${id}t`} width="7" height="6" patternUnits="userSpaceOnUse"><path d="M0 1.5h3.5M3.5 4.5H7" stroke="#9C6833" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" /></pattern>
      </defs>
      <path d="M11 24C11 8 37 8 37 24" fill="none" stroke="#B57C42" strokeWidth="3.2" />
      {plein && <><circle cx="17" cy="22" r="5.5" fill="#E5523F" /><path d="M27 25l4-12 5 3z" fill="#F08A3C" /><path d="M32 13c1-3 3-4 5-4-1 2-1 4-2 6z" fill="#6DA24F" /><circle cx="26" cy="21" r="4.5" fill="#8CBF5C" /></>}
      <path d="M7 24h34l-3.6 14.5a4 4 0 0 1-3.9 3H14.5a4 4 0 0 1-3.9-3z" fill={`url(#${id}o)`} />
      <path d="M7 24h34l-3.6 14.5a4 4 0 0 1-3.9 3H14.5a4 4 0 0 1-3.9-3z" fill={`url(#${id}t)`} />
      <rect x="5" y="21.5" width="38" height="5.5" rx="2.75" fill="#D9A566" />
      <path d="M8 24h32" stroke="#FFE5BD" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

/** Le carnet du jardinier. */
export const CarnetIcon = ({ size = 32 }: { size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
    <path d="M24 13c-4-3.5-10-4-16-3v27c6-1 12-.5 16 3 4-3.5 10-4 16-3V10c-6-1-12-.5-16 3z" fill="#8E6BE0" />
    <path d="M24 13.5C20.5 10.8 15.5 10.2 11 10.8v23.4c4.5-.6 9.5 0 13 2.8z" fill="#FFFDF8" />
    <path d="M24 13.5c3.5-2.7 8.5-3.3 13-2.7v23.4c-4.5-.6-9.5 0-13 2.8z" fill="#F4EEFF" />
    <path d="M14 17c2.5-.2 5 .1 7 1M14 22c2.5-.2 5 .1 7 1M14 27c2.5-.2 5 .1 7 1" stroke="#CFC2EC" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path d="M31 29c0-5 0-7-.5-9 4 0 5.5 2 5 5-1.5 1-3 1-4.5.5M30.7 23.5c-3-.2-4-2-3.7-4 2 0 3.5 1 3.7 4z" fill="#6DA24F" />
  </svg>
)
