// Le compagnon au quotidien, d'après la maquette d'Elisa (15 déc.) : sa prairie en plein écran, sa fiche, le repas du
// jour, les quatre petits soins, puis son univers. Il n'est jamais malade et ne fait jamais de reproche (Elisa, 3 déc. :
// « par affection, et non par culpabilité ») ; la nuit, il dort, et un câlin le réveille le temps d'un câlin.
import { Check, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { anniversaireAdoption, ilDort } from '../lib/compagnonDates'
import { BROSSAGE_RECOMPENSE, LOVE, petStage, SHOP, shopItem } from '../lib/data'
import { confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { jouer, sonCompagnon } from '../lib/sons'
import { useHome } from '../lib/store'
import type { Member, Pet } from '../lib/types'
import { dayPhase, isToday, todayKey } from '../lib/util'
import { CareIcon, HandIcon, pettedToday, useCare, usePet } from './care'
import { BoutiqueCompagnon, type Rayon } from './compagnonBoutique'
import { BrosseIcon, CIEL, FicheCompagnon, SceneCompagnon, type Effect, type Humeur } from './compagnonScene'
import { useMaintenant } from './nuits'
import { PetFigure, useGestes } from './pet'
import { Art, Avatar, Nombre } from './ui'
import { Gain } from './gains'

const STADES = ['bebe', 'jeune', 'adulte']
type Mot = { emoji: string; texte: string }
/** Ce qu'il dit quand on s'occupe de lui (une phrase différente à chaque fois). */
const MERCIS: Record<Exclude<Effect['kind'], 'repas'>, Mot[]> = {
  caresse: [{ emoji: '🥰', texte: 'Encore un câlin, s’il te plaît\u202F!' }, { emoji: '💜', texte: 'Qu’on est bien, dans tes bras.' }, { emoji: '🥰', texte: 'Juste là, derrière l’oreille…' }],
  friandise: [{ emoji: '😋', texte: 'Trop bon\u202F! Il en reste\u202F?' }, { emoji: '😋', texte: 'Miam, une friandise rien que pour moi\u202F!' }],
  jeu: [{ emoji: '🎉', texte: 'Youpi\u202F! Lance encore\u202F!' }, { emoji: '🎉', texte: 'On recommence\u202F?' }],
  brosse: [{ emoji: '✨', texte: 'Je suis tout doux, regarde\u202F!' }, { emoji: '✨', texte: 'Hihi, ça chatouille\u202F!' }],
}

export function VieCompagnon({ pet, rayon, ouvrir }: { pet: Pet; rayon: Rayon | null; ouvrir: (r: Rayon | null) => void }) {
  const { state, api, run, reload } = useHome()
  const { family, cares, stock, owned, starLog, me, members } = state
  const [fx, setFx] = useState<Effect[]>([])
  const [repasEnCours, setRepasEnCours] = useState(false)
  // un double toucher sur « Servir » : « Acheter » prend sa place quand c'était le dernier repas, il ne part pas avec
  const servi = useRef(0)
  const care = useCare(() => ouvrir('superette'))
  const stroke = usePet()
  const stage = petStage(pet.love)
  const aujourdHui = (raison: string) => starLog.filter((s) => s.reason === raison && s.member_id && isToday(s.created_at))
  const repas = cares.find((c) => c.item_key === 'compagnon' && c.day === todayKey())
  const nourriPar = members.find((m) => m.id === repas?.member_id)
  const petted = pettedToday(starLog, me.id)
  const played = aujourdHui('jeu').some((s) => s.member_id === me.id)
  const [brosse, setBrosse] = useBrosseDuJour(aujourdHui('brossage').some((s) => s.member_id === me.id))
  const nuit = useNuit()
  const dort = ilDort() && fx.length === 0
  const gestes = useGestes(!dort && fx.length === 0, 2500)
  const anniv = anniversaireAdoption(pet.adopted_at)
  // les câlins du jour, un par personne (celles qui ont leur téléphone) : 1/4, 2/4…
  const caliners = members.filter((m) => m.user_id)
  const ontCaline = new Set(aujourdHui('caresse').map((x) => x.member_id))
  const calins = caliners.filter((m) => ontCaline.has(m.id)).length
  // ceux qui se sont occupés de lui aujourd'hui
  const ids = new Set([repas?.member_id, ...['caresse', 'jeu', 'brossage'].flatMap((r) => aujourdHui(r).map((s) => s.member_id))])
  const soigneurs = members.filter((m) => ids.has(m.id))
  const toys = SHOP.filter((i) => i.key.startsWith('jeu:') && owned.includes(i.key))
  const treats = stock.friandises ?? 0

  // ce qu'il dit : un merci quelques secondes après un soin, sinon comment il va
  const [merci, setMerci] = useState<Mot | null>(null)
  useEffect(() => {
    if (!merci) return
    const t = window.setTimeout(() => setMerci(null), 4600)
    return () => window.clearTimeout(t)
  }, [merci])
  const dire = (k: keyof typeof MERCIS) => {
    const l = MERCIS[k].filter((m) => m.texte !== merci?.texte)
    setMerci(l[Math.floor(Math.random() * l.length)])
  }
  // il grandit d'un stade : une petite fête
  const [lastStage, setLastStage] = useState(stage.key)
  useEffect(() => {
    if (stage.key === lastStage) return
    if (STADES.indexOf(stage.key) > STADES.indexOf(lastStage)) {
      success()
      jouer('etoiles')
      confettis()
      setMerci({ emoji: '🎉', texte: `J’ai grandi : me voilà ${stage.label.toLowerCase()}\u202F!` })
    }
    setLastStage(stage.key)
  }, [stage.key, lastStage, stage.label])
  const humeur: Humeur = dort ? 'endormi' : repas ? 'comble' : family.food > 0 ? 'impatient' : 'affame'
  const mot: Mot = merci
    ?? (dort ? { emoji: '🌙', texte: `${pet.name} dort… chut\u202F!` }
      : repas ? { emoji: '😋', texte: `Miam, c’était délicieux\u202F!${nourriPar ? ` Merci ${nourriPar.display_name}\u202F!` : ''}` }
        : family.food > 0 ? { emoji: '🥣', texte: 'Ma gamelle est prête, j’ai hâte\u202F!' }
          : { emoji: '🐾', texte: 'J’ai le ventre qui gargouille…' })

  // on voit toujours l'effet de son geste : s'il est passé sous la barre, la page remonte jusqu'à lui
  const place = useRef<HTMLDivElement>(null)
  const montrer = () => {
    const zone = place.current?.closest<HTMLElement>('.overflow-y-auto')
    if (!zone || !place.current) return
    const barre = zone.parentElement?.querySelector('.ios-topbar')?.getBoundingClientRect().bottom ?? 0
    if (place.current.getBoundingClientRect().top < barre) zone.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const effet = (e: Omit<Effect, 'id'>) => {
    const id = Date.now() + Math.random()
    setFx((all) => [...all, { ...e, id }])
    montrer()
    return id
  }
  const gagne = (id: number, love: number, stars: number) => setFx((all) => all.map((x) => (x.id === id ? { ...x, love, stars } : x)))

  const feed = async () => {
    if (repas || repasEnCours) return
    if (family.food <= 0) return tap(), ouvrir('superette')
    setRepasEnCours(true)
    servi.current = Date.now()
    try {
      if (await care('compagnon')) effet({ kind: 'repas', love: LOVE.feed, stars: 3 })
    } finally {
      setRepasEnCours(false)
    }
  }
  const caress = async () => {
    tap()
    jouer(sonCompagnon(pet.species))
    dire('caresse')
    const id = effet({ kind: 'caresse', love: 0, stars: 0 })
    const n = await stroke('compagnon')
    if (n) gagne(id, LOVE.pet, n)
  }
  const treat = async () => {
    tap()
    if (!treats) return ouvrir('superette')
    jouer('croquettes')
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 900)
    dire('friandise')
    effet({ kind: 'friandise', love: LOVE.treat, stars: 0 })
    await run((a) => a.giveTreat(family.id))
  }
  const playWith = async (toy: string) => {
    tap()
    jouer('jouet')
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 700)
    dire('jeu')
    const id = effet({ kind: 'jeu', love: 0, stars: 0, toy })
    try {
      const n = await api.playPet(family.id, toy)
      if (!n) return
      await reload()
      gagne(id, LOVE.play, n)
    } catch {
      /* l'animation suffit */
    }
  }
  const brosser = async () => {
    tap()
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 700)
    dire('brosse')
    setBrosse()
    const id = effet({ kind: 'brosse', love: 0, stars: 0 })
    try {
      const n = await api.brushPet(family.id)
      if (!n) return
      await reload()
      gagne(id, LOVE.brush, n)
    } catch {
      /* l'animation suffit */
    }
  }

  const aDecouvrir = SHOP.filter((i) => i.shop === 'animalerie' && !owned.includes(i.key)).length
  const tenue = pet.outfit ? shopItem(pet.outfit) : null
  const coin = pet.bed ? shopItem(pet.bed) : null
  return (
    <div className="compagnon-vie relative isolate" style={{ ['--ciel' as string]: CIEL[nuit ? 1 : 0] }}>
      <SceneCompagnon pet={pet} gold={owned.includes('gamelle:or')} nuit={nuit} dort={dort} gestes={gestes} mot={mot} fx={fx} place={place} onFini={(id) => setFx((all) => all.filter((x) => x.id !== id))} onCaresse={() => void caress()} />
      <FicheCompagnon pet={pet} humeur={humeur} />
      <div className="px-4">
        {/* chaque année, le jour de son arrivée : sa fête */}
        {anniv > 0 && <div className="mt-4"><AnniversaireAdoption nom={pet.name} ans={anniv} /></div>}

        <section aria-labelledby="soins-du-jour" className="mt-5">
          <div className="mb-2.5 flex min-h-7 items-center justify-between gap-2 px-1">
            <h2 id="soins-du-jour" className="font-rond text-titre3">Soins du jour</h2>
            <Soigneurs membres={soigneurs} nom={pet.name} />
          </div>
          <RepasDuJour nom={pet.name} reserve={family.food} fait={!!repas} par={nourriPar ?? null} moi={me.id} enCours={repasEnCours} onServir={() => void feed()} onAcheter={() => { if (Date.now() - servi.current > 900) { tap(); ouvrir('superette') } }} />
          <div className="soins-grille mt-2.5">
            <Soin icone={<HandIcon size={34} />} fond="#FDE8EF" titre="Caresser" sous={petted ? 'Pour le plaisir' : <Gain etoiles={1} amour={LOVE.pet} />} onClick={() => void caress()}
              badge={caliners.length > 1 ? { texte: <span><Nombre n={calins} />/{caliners.length}</span>, dit: `${calins} câlin${calins > 1 ? 's' : ''} sur ${caliners.length} aujourd’hui` } : etat(petted)} />
            <Soin icone={<Art name="shop-friandises" size={36} />} fond="#FFF3DC" titre="Friandises" sous={treats ? <Gain amour={LOVE.treat} /> : 'À la supérette'} lien={!treats} onClick={() => void treat()}
              badge={{ texte: treats ? <span><Nombre n={treats} /> en stock</span> : 'Aucune', dit: treats ? `${treats} en stock` : undefined }} />
            <Soin icone={<Art name={toys[0]?.art ?? 'jeu-balle'} size={36} />} fond="#EEE8FB" titre="Jouer" sous={!toys.length ? 'À l’animalerie' : played ? 'Pour le plaisir' : <Gain etoiles={1} amour={LOVE.play} />} lien={!toys.length}
              onClick={() => (toys.length ? void playWith(toys[Math.floor(Math.random() * toys.length)].key) : (tap(), ouvrir('animalerie')))} badge={toys.length ? etat(played) : { texte: 'Aucun' }} />
            <Soin icone={<BrosseIcon size={36} />} fond="#E6F0FD" titre="Brossage" sous={BROSSAGE_RECOMPENSE && !brosse ? <Gain etoiles={1} amour={LOVE.brush} /> : 'Pour le plaisir'} onClick={() => void brosser()} badge={brosse ? { texte: 'Tout doux', fait: true } : etat(false)} />
          </div>
          {toys.length > 1 && (
            <div className="no-bar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 py-0.5" role="group" aria-label="Choisir son jouet">
              {toys.map((t) => (
                <button key={t.key} type="button" onClick={() => void playWith(t.key)} className="presse flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-carte pl-1.5 pr-3.5 text-note font-semibold shadow-carte">
                  <Art name={t.art} size={30} /> {t.name}
                </button>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="son-univers" className="mt-6">
          <h2 id="son-univers" className="mb-2.5 px-1 font-rond text-titre3">Son univers</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <Univers titre="Sa garde-robe" sous={tenue?.name ?? 'Aucune tenue'} action="Essayer" fond="linear-gradient(135deg, #F1EAFF, #FDEBF3)" onClick={() => ouvrir('tenues')}>
              <span className="block w-[58px]"><PetFigure pet={pet} className="w-full" /></span>
            </Univers>
            <Univers titre="Son nid" sous={coin?.name ?? 'Prairie fleurie'} action="Aménager" fond="linear-gradient(135deg, #E2F3E6, #F3F8E4)" onClick={() => ouvrir('nid')}>
              <Art name={coin?.art ?? 'deco-fleurs'} size={58} />
            </Univers>
          </div>
          <button type="button" onClick={() => (tap(), ouvrir('animalerie'))} className="presse mt-2.5 flex w-full items-center gap-3 rounded-[24px] bg-carte p-3.5 text-left shadow-carte">
            <span className="grid h-16 w-[76px] shrink-0 place-items-center rounded-[18px]" style={{ background: 'linear-gradient(135deg, #EFE8FF, #FFEAF1)' }}><img src="./art/centre-commercial.webp" alt="" className="w-[70px] object-contain" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-rond text-corps font-bold">L’animalerie</span>
                {aDecouvrir > 0 && <span className="rounded-full bg-teinte-doux px-2 py-px text-mini font-bold text-teinte-fonce">{aDecouvrir} à découvrir</span>}
              </span>
              <span className="mt-0.5 block text-note leading-snug text-brume">Jeux, tenues, gamelle dorée…</span>
            </span>
            <ChevronRight size={18} strokeWidth={2.5} className="shrink-0 text-pale" aria-hidden="true" />
          </button>
        </section>
      </div>
      {rayon && (
        <BoutiqueCompagnon pet={pet} rayon={rayon} onRayon={ouvrir} onClose={() => ouvrir(null)}
          onServir={!repas && family.food > 0 ? () => (ouvrir(null), void feed()) : null} />
      )}
    </div>
  )
}

/** Le repas du jour, en grand : le placard est vide, la gamelle est prête, ou c'est fait (et par qui). */
function RepasDuJour({ nom, reserve, fait, par, moi, enCours, onServir, onAcheter }: { nom: string; reserve: number; fait: boolean; par: Member | null; moi: string; enCours: boolean; onServir: () => void; onAcheter: () => void }) {
  const restants = `${reserve} repas en réserve`
  if (fait)
    return (
      <div className="anim-fondu rounded-[24px] bg-carte p-4 shadow-carte">
        <div className="flex items-center gap-3">
          <span className="anim-pop grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-vert-doux text-vert-fonce"><Check size={23} strokeWidth={3} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-rond text-corps font-bold leading-tight">{par ? (par.id === moi ? 'Tu as servi son repas' : `Repas servi par ${par.display_name}`) : 'Repas servi aujourd’hui'}</p>
            <p className="mt-0.5 text-note text-brume">{reserve ? restants : 'Le placard est vide pour demain'}</p>
          </div>
          {reserve ? par && <Avatar m={par} size={34} /> : <button type="button" onClick={onAcheter} className="presse min-h-11 shrink-0 rounded-full bg-teinte-doux px-3.5 text-note font-bold text-teinte-fonce">Acheter</button>}
        </div>
        <p className="mt-3 border-t border-trait pt-2.5 text-note leading-snug text-brume">{nom} mange une fois par jour : le premier de la famille qui le nourrit lui donne son repas.</p>
      </div>
    )
  const pret = reserve > 0
  return (
    <div className="flex items-center gap-3 rounded-[24px] p-4 text-white shadow-[0_14px_28px_-12px_rgba(104,64,204,0.6)]" style={{ background: 'linear-gradient(135deg, #6840CC 0%, #7F57DD 100%)' }}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-white/20"><CareIcon k="compagnon" size={34} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] font-bold uppercase leading-tight tracking-[0.06em] text-white/85">{pret ? restants : 'Repas du jour'}</p>
        <p className="mt-0.5 font-rond text-corps font-bold leading-tight">{pret ? 'Gamelle prête\u202F!' : 'Le placard est vide'}</p>
        {pret ? <p className="mt-1.5 flex"><Gain fonce etoiles={3} amour={LOVE.feed} /></p> : <p className="mt-0.5 text-note leading-snug text-white/90">Il lui faut des croquettes</p>}
      </div>
      <button type="button" disabled={enCours} onClick={pret ? onServir : onAcheter} className="presse min-h-11 shrink-0 rounded-full bg-white px-4 text-note font-bold text-teinte-fonce disabled:opacity-70">{enCours ? 'Miam…' : pret ? 'Servir' : 'Acheter'}</button>
    </div>
  )
}

type Badge = { texte: ReactNode; fait?: boolean; pret?: boolean; dit?: string }
const etat = (fait: boolean): Badge => (fait ? { texte: 'Fait', fait: true } : { texte: 'Prêt', pret: true })
/** Un petit soin : une tuile. `lien` : il faut d'abord passer à la boutique. */
function Soin({ icone, fond, titre, sous, badge, lien = false, onClick }: { icone: ReactNode; fond: string; titre: string; /** ce qu'on y gagne, ou ce qu'il faut faire */ sous: ReactNode; badge: Badge; lien?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="presse flex flex-col rounded-[22px] bg-carte p-3.5 text-left shadow-carte">
      <span className="mb-2 flex w-full items-start justify-between gap-1.5">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] ${lien ? 'opacity-70' : ''}`} style={{ background: fond }} aria-hidden="true">{icone}</span>
        <span className={`flex min-w-0 items-center gap-1 rounded-full px-2 py-0.5 text-mini font-bold whitespace-nowrap tabular-nums ${badge.fait || badge.pret ? 'bg-vert-doux text-vert-fonce' : 'bg-neutre text-brume'}`}>
          {badge.fait && <Check size={12} strokeWidth={3.2} aria-hidden="true" />} {badge.dit ? <><span className="sr-only">{badge.dit}</span><span aria-hidden="true">{badge.texte}</span></> : badge.texte}
        </span>
      </span>
      <span className="font-rond text-corps font-bold leading-tight">{titre}</span>
      <span className={`${typeof sous === 'string' ? 'mt-0.5' : 'mt-1.5 flex'} text-note leading-snug ${lien ? 'font-semibold text-teinte-fonce' : 'text-brume'}`}>{sous}</span>
    </button>
  )
}

/** Sa garde-robe, son nid : ce qu'il a sur lui ou autour de lui, et la porte pour en changer. */
function Univers({ titre, sous, action, fond, onClick, children }: { titre: string; sous: string; action: string; fond: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className="presse rounded-[22px] bg-carte p-2.5 pb-3.5 text-left shadow-carte">
      <span className="relative mb-2.5 flex h-[84px] items-end rounded-[16px] pb-2 pl-3" style={{ background: fond }} aria-hidden="true">
        {children}
        <span className="absolute right-1.5 top-1.5 rounded-full bg-white/92 px-2 py-0.5 text-mini font-bold text-teinte-fonce">{action}</span>
      </span>
      <span className="block px-1 font-rond text-corps font-bold leading-tight">{titre}</span>
      <span className="mt-0.5 block truncate px-1 text-note text-brume">{sous}</span>
    </button>
  )
}

/** Qui s'est occupé de lui aujourd'hui (les soins sont à toute la famille). */
function Soigneurs({ membres, nom }: { membres: Member[]; nom: string }) {
  if (!membres.length) return <span className="text-note font-semibold text-brume">Avec toute la famille</span>
  return (
    <span className="flex items-center gap-1.5 text-note font-semibold text-brume" role="img" aria-label={`${membres.map((m) => m.display_name).join(', ')} : occupé${membres.length > 1 ? 's' : ''} de ${nom} aujourd’hui`}>
      Aujourd’hui
      <span className="flex -space-x-1.5">{membres.slice(0, 5).map((m) => <span key={m.id} className="anim-pop rounded-full ring-2 ring-fond"><Avatar m={m} size={26} /></span>)}</span>
    </span>
  )
}

/** L'ai-je brossé aujourd'hui ? D'après les étoiles gagnées ; tant que le brossage n'en rapporte pas, d'après ce téléphone. */
function useBrosseDuJour(gagne: boolean): [boolean, () => void] {
  const cle = `nidoo.compagnon.brosse.${new Date().toDateString()}`
  const [fait, setFait] = useState(() => {
    try {
      return localStorage.getItem(cle) === '1'
    } catch {
      return false
    }
  })
  return [gagne || (!BROSSAGE_RECOMPENSE && fait), () => {
    setFait(true)
    try {
      localStorage.setItem(cle, '1')
    } catch {
      /* sans conséquence */
    }
  }]
}

/** Il fait nuit dehors, comme dans la Maison (le vrai soleil, src/lib/soleil.ts) : revu toutes les 30 secondes. */
export function useNuit() {
  const { state } = useHome()
  return dayPhase(useMaintenant(), state.endroits) === 'nuit'
}

/** Chaque année, le jour de son arrivée : sa fête, avec des confettis (une fois par jour sur ce téléphone). */
function AnniversaireAdoption({ nom, ans }: { nom: string; ans: number }) {
  useEffect(() => {
    const cle = `nidoo.compagnon.fete.${new Date().toDateString()}`
    try {
      if (localStorage.getItem(cle)) return
      localStorage.setItem(cle, '1')
    } catch {
      /* la fête a lieu quand même */
    }
    const t = window.setTimeout(() => {
      success()
      confettis()
    }, 600)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <div className="anim-pop mb-3 flex items-center gap-3 rounded-groupe bg-[#FFF4DD] px-3.5 py-3" role="status">
      <Art name="picto-gateau" size={44} />
      <p className="min-w-0 text-sous leading-snug">
        <span className="block font-rond text-titre3 leading-tight">
          {ans} an{ans > 1 ? 's' : ''} dans la famille !
        </span>
        Joyeux anniversaire d’adoption, {nom} 🎉
      </p>
    </div>
  )
}
