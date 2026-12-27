// Le compagnon au quotidien, d'après la maquette d'Elisa (15 déc.) : sa prairie en plein écran, sa fiche, le repas du
// les quatre gestes, le repas du jour, puis son univers. Il n'est jamais malade et ne fait jamais de reproche (Elisa, 3 déc. :
// « par affection, et non par culpabilité ») ; la nuit, il dort, et un câlin le réveille le temps d'un câlin.
import { Check, ChevronRight, Plus } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { anniversaireAdoption, ilDort } from '../lib/compagnonDates'
import { FOOD, BROSSAGE_RECOMPENSE, LOVE, petStage, SHOP, shopItem, type ShopItem } from '../lib/data'
import { confettis } from '../lib/fete'
import { select, success, tap } from '../lib/haptic'
import { jouer, sonCompagnon } from '../lib/sons'
import { useHome } from '../lib/store'
import { tirer, type Categorie, type Contexte, type Mot } from '../lib/petitsMots'
import type { Member, Pet } from '../lib/types'
import { dayPhase, isToday, todayKey } from '../lib/util'
import { BagIcon, CareIcon, HandIcon, pettedToday, useCare, usePet } from './care'
import { BoutiqueCompagnon, type Rayon } from './compagnonBoutique'
import { BrosseIcon, CIEL, FicheCompagnon, SceneCompagnon, type Effect, type Humeur } from './compagnonScene'
import { jeuAnime, useClipPret } from './jeuCompagnon'
import { useMaintenant } from './nuits'
import { PetFigure } from './pet'
import { Art, Avatar, Nombre } from './ui'
import { MemberStack } from './folder'
import { Gain } from './gains'

const STADES = ['bebe', 'jeune', 'adulte']
/** Comment va la personne qui le regarde (son humeur du jour) : il partage sa joie, ou il la réconforte. */
const HUMEURS_DOUCES = ['bof', 'fatigue', 'malade', 'stresse', 'agace', 'triste', 'chagrin', 'nostalgique']
const HUMEURS_GAIES = ['heureux', 'fete', 'motive', 'serein']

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

  // Ce qu'il dit (src/lib/petitsMots.ts, les 192 petits mots d'Elisa adaptés à chaque compagnon) : un petit mot
  // quelques secondes après un soin, sinon une phrase qui va au moment — choisie en arrivant sur sa page, et qui ne
  // change pas tant que rien ne change (rien qui saute).
  const contexte = (x: Partial<Contexte> = {}): Contexte => ({
    espece: pet.species, nom: pet.name, coin: pet.bed, jouets: toys.map((t) => t.key), heure: new Date().getHours(),
    placardVide: family.food <= 0, adulte: stage.key === 'adulte', ...x,
  })
  const [merci, setMerci] = useState<Mot | null>(null)
  const joue = jeuAnime() && fx.some((e) => e.kind === 'jeu')
  const vientDeJouer = useRef(false)
  useEffect(() => {
    // pendant qu'il joue, il ne change pas de sujet
    if (joue) vientDeJouer.current = true
    if (!merci || joue) return
    const t = window.setTimeout(() => setMerci(null), vientDeJouer.current ? 1600 : 4600)
    vientDeJouer.current = false
    return () => window.clearTimeout(t)
  }, [merci, joue])
  /** après un soin : son petit mot ; s'il rapporte une étoile, une fois sur deux, le petit mot des étoiles */
  const dire = (k: Categorie, o: { etoile?: boolean; jouet?: string } = {}) => {
    const cat: Categorie = k === 'caresse' && ilDort() ? 'nuit' : o.etoile && Math.random() < 0.5 ? 'etoiles' : k
    setMerci(tirer(cat, contexte({ jouet: o.jouet ?? null }), { sauf: mot.texte }))
  }
  // il grandit d'un stade : une petite fête
  const [lastStage, setLastStage] = useState(stage.key)
  useEffect(() => {
    if (stage.key === lastStage) return
    if (STADES.indexOf(stage.key) > STADES.indexOf(lastStage)) {
      success()
      jouer('etoiles')
      confettis()
      setMerci(tirer('grandir', contexte()))
    }
    setLastStage(stage.key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.key, lastStage])
  // une nouvelle tenue, un nouveau coin : il en parle en revenant de la boutique
  const avantBoutique = useRef<{ outfit: string | null; bed: string | null } | null>(null)
  useEffect(() => {
    if (rayon) {
      avantBoutique.current ??= { outfit: pet.outfit, bed: pet.bed }
      return
    }
    const avant = avantBoutique.current
    avantBoutique.current = null
    if (!avant) return
    if (pet.bed && pet.bed !== avant.bed) setMerci(tirer('nid', contexte({ quoi: 'coin' })))
    else if (pet.outfit && pet.outfit !== avant.outfit) setMerci(tirer('nid', contexte({ quoi: 'look' })))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rayon])
  const retour = useRetour()
  const humeur: Humeur = dort ? 'endormi' : repas ? 'comble' : family.food > 0 ? 'impatient' : 'affame'
  // le moment, dans l'ordre : il dort ; on n'a pas le moral (il réconforte) ; le premier bonjour du matin ; il a faim ;
  // il vient de manger ; on revient après une absence ; on est d'humeur joyeuse ; le soir, en famille ; personne n'a
  // encore joué avec lui ; plusieurs se sont occupés de lui ; sinon, il est content
  const heure = new Date().getHours()
  const humeurDuJour = me.mood && me.mood_at && isToday(me.mood_at) ? me.mood : null
  const repasRecent = !!repas && Date.now() - new Date(repas.created_at).getTime() < 2 * 3600 * 1000
  const personneNaJoue = !['caresse', 'jeu', 'brossage'].some((r) => aujourdHui(r).length)
  const moment: Categorie = dort ? 'nuit'
    : humeurDuJour && HUMEURS_DOUCES.includes(humeurDuJour) ? 'tristesse'
      : retour.matin ? 'reveil'
        : !repas ? 'faim'
          : repasRecent ? 'apresRepas'
            : retour.absent ? 'retrouvailles'
              : humeurDuJour && HUMEURS_GAIES.includes(humeurDuJour) ? 'joie'
                : heure >= 17 ? 'famille'
                  : personneNaJoue ? 'ennui'
                    : soigneurs.length > 1 ? 'famille' : 'joie'
  const auRepos = useMemo(() => tirer(moment, contexte()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [moment, family.food <= 0, pet.species, pet.name, pet.bed])
  const mot: Mot = merci ?? auRepos

  // on voit toujours l'effet de son geste : s'il est passé sous la barre, la page remonte jusqu'à lui
  const place = useRef<HTMLDivElement>(null)
  const montrer = () => {
    const zone = place.current?.closest<HTMLElement>('.overflow-y-auto')
    if (!zone || !place.current) return
    const barre = zone.parentElement?.querySelector('.ios-topbar')?.getBoundingClientRect().bottom ?? 0
    if (place.current.getBoundingClientRect().top < barre) zone.scrollTo({ top: 0, behavior: 'smooth' })
  }
  /** sa caisse à jouets, sous « Jouer » ; sur un petit iPhone, la page monte juste ce qu'il faut pour la voir, lui compris */
  const [caisse, setCaisse] = useState(false)
  const gestesDuJour = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!caisse) return
    const t = window.setTimeout(() => {
      const zone = place.current?.closest<HTMLElement>('.overflow-y-auto')
      if (!zone || !place.current || !gestesDuJour.current) return
      const barre = zone.parentElement?.querySelector('.ios-topbar')?.getBoundingClientRect().bottom ?? 0
      const manque = gestesDuJour.current.getBoundingClientRect().bottom + 14 - zone.getBoundingClientRect().bottom
      const libre = place.current.getBoundingClientRect().top - barre - 4
      if (manque > 0 && libre > 0) zone.scrollBy({ top: Math.min(manque, libre), behavior: 'smooth' })
    }, 340)
    return () => window.clearTimeout(t)
  }, [caisse])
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
    dire('caresse', { etoile: !petted })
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
  // il joue déjà : le jouet suivant attend la fin de sa partie (un double toucher sur le même ne le relance pas)
  const aSuivre = useRef<string | null>(null)
  useClipPret(pet.species, toys.length > 0 || !pet.outfit)
  const playWith = async (toy: string) => {
    tap()
    const partie = jeuAnime() ? fx.find((e) => e.kind === 'jeu') : null
    if (partie) {
      if (Date.now() - partie.id > 900) aSuivre.current = toy
      return
    }
    jouer('jouet')
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 700)
    dire('jeu', { etoile: !played, jouet: toy })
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
  const finir = (id: number) => {
    setFx((all) => all.filter((x) => x.id !== id))
    if (fx.find((x) => x.id === id)?.kind === 'jeu') setPret((n) => n + 1)
  }
  const [pret, setPret] = useState(0)
  useEffect(() => {
    const toy = aSuivre.current
    aSuivre.current = null
    if (toy) void playWith(toy)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret])
  const brosser = async () => {
    tap()
    window.setTimeout(() => jouer(sonCompagnon(pet.species), 0.8), 700)
    dire('brosse', { etoile: BROSSAGE_RECOMPENSE && !brosse })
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
      <SceneCompagnon pet={pet} gold={owned.includes('gamelle:or')} nuit={nuit} dort={dort} enPause={!!rayon} mot={mot} fx={fx} place={place} onFini={finir} onCaresse={() => void caress()} />
      <FicheCompagnon pet={pet} humeur={humeur} />
      <div className="px-4">
        {/* chaque année, le jour de son arrivée : sa fête */}
        {anniv > 0 && <div className="mt-4"><AnniversaireAdoption nom={pet.name} ans={anniv} /></div>}

        <section aria-labelledby="soins-du-jour" className="mt-5">
          <div className="mb-2.5 flex min-h-7 items-center justify-between gap-2 px-1">
            <h2 id="soins-du-jour" className="font-rond text-titre3">Soins du jour</h2>
            <Soigneurs membres={soigneurs} nom={pet.name} />
          </div>
          {/* les gestes, juste sous lui et sur une ligne : on les voit sans descendre, et on le voit réagir (Elisa, 25 déc. :
              « la partie jouer et tout, la mettre plus haut ») */}
          <div ref={gestesDuJour} className="rounded-[24px] bg-carte px-2 py-3 shadow-carte">
            <div className="soins-grille">
              <Geste icone={<HandIcon size={36} />} fond="#FDE8EF" titre="Caresser" onClick={() => void caress()}>
                {!petted ? <Gain etoiles={1} /> : caliners.length > 1 ? <Fait dit={`${calins} câlin${calins > 1 ? 's' : ''} sur ${caliners.length} aujourd’hui`}><Nombre n={calins} />/{caliners.length}</Fait> : <Fait />}
              </Geste>
              <Geste icone={<Art name={toys[0]?.art ?? 'jeu-balle'} size={38} />} fond="#EEE8FB" titre="Jouer" ouvert={toys.length > 1 ? caisse : undefined}
                onClick={() => (!toys.length ? (tap(), ouvrir('animalerie')) : toys.length > 1 ? (select(), setCaisse(!caisse)) : void playWith(toys[0].key))}>
                {!toys.length ? <Acheter /> : played ? <Fait /> : <Gain etoiles={1} />}
              </Geste>
              <Geste icone={<Art name="shop-friandises" size={38} />} fond="#FFF3DC" titre="Friandise" onClick={() => void treat()}>
                {treats ? <span className="rounded-full bg-neutre px-2 py-0.5 text-mini font-bold tabular-nums text-brume"><span className="sr-only">{treats} en stock</span><span aria-hidden="true">×<Nombre n={treats} /></span></span> : <Acheter />}
              </Geste>
              <Geste icone={<BrosseIcon size={38} />} fond="#E6F0FD" titre="Brosser" onClick={() => void brosser()}>
                {brosse ? <Fait /> : BROSSAGE_RECOMPENSE ? <Gain etoiles={1} /> : null}
              </Geste>
            </div>
            {toys.length > 1 && <CaisseAJouets ouverte={caisse} jouets={toys} complete={SHOP.every((i) => !i.key.startsWith('jeu:') || owned.includes(i.key))} onJouer={(k) => void playWith(k)} onAutre={() => (tap(), ouvrir('animalerie'))} />}
          </div>
          <div className="mt-2.5">
            <RepasDuJour nom={pet.name} reserve={family.food} fait={!!repas} par={nourriPar ?? null} moi={me.id} enCours={repasEnCours} onServir={() => void feed()} onAcheter={() => { if (Date.now() - servi.current > 900) { tap(); ouvrir('superette') } }} />
          </div>
        </section>

        <section aria-labelledby="son-univers" className="mt-6">
          <h2 id="son-univers" className="mb-2.5 px-1 font-rond text-titre3">Son univers</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <Univers titre="Sa garde-robe" sous={tenue?.name ?? 'Aucune tenue'} action="Voir en aperçu" fond="linear-gradient(135deg, #F1EAFF, #FDEBF3)" onClick={() => ouvrir('tenues')}>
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
          {/* pas de tête ici : la phrase dit déjà qui l'a servi, et sa tête est au-dessus, à côté d'« Aujourd'hui »
              (Elisa, 21 déc. : deux fois la même) */}
        </div>
        {!reserve && <button type="button" onClick={onAcheter} className="presse mt-3 min-h-11 w-full rounded-full bg-teinte-doux px-3.5 text-sous font-bold text-teinte-fonce">Voir les croquettes</button>}
        <p className="mt-3 border-t border-trait pt-2.5 text-note leading-snug text-brume">{nom} mange une fois par jour : le premier de la famille qui le nourrit lui donne son repas.</p>
      </div>
    )
  const pret = reserve > 0
  return (
    <div className="rounded-[24px] p-4 text-white shadow-[0_14px_28px_-12px_rgba(104,64,204,0.6)]" style={{ background: 'linear-gradient(135deg, #6840CC 0%, #7F57DD 100%)' }}>
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-white/20">{pret ? <CareIcon k="compagnon" size={34} /> : <BagIcon size={34} />}</span>
        <div className="min-w-0 flex-1">
          <p className="font-rond text-corps font-bold leading-tight">{pret ? 'Gamelle prête\u202F!' : 'Le placard est vide'}</p>
          {/* ce qui reste, ou ce que coûte un sac : on le sait avant de toucher (l'audit du 25 déc.) */}
          <p className="mt-0.5 text-note leading-snug text-white/90">{pret ? restants : `${FOOD.meals} repas pour ${FOOD.cost} étoiles`}</p>
        </div>
        {pret && <Gain fonce etoiles={3} amour={LOVE.feed} />}
      </div>
      <button type="button" disabled={enCours} onClick={pret ? onServir : onAcheter} className="presse mt-3 min-h-11 w-full rounded-full bg-white px-4 text-sous font-bold text-teinte-fonce disabled:opacity-70">{enCours ? 'Miam…' : pret ? `Servir ${nom}` : 'Voir les croquettes'}</button>
    </div>
  )
}

/** Un geste : son dessin, son nom, et dessous ce qu'il rapporte ou où on en est. `ouvert` : il ouvre quelque chose. */
function Geste({ icone, fond, titre, ouvert, onClick, children }: { icone: ReactNode; fond: string; titre: string; ouvert?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={ouvert} aria-controls={ouvert === undefined ? undefined : 'caisse-a-jouets'} className="presse flex min-w-0 flex-col items-center rounded-[18px] px-0.5 py-1 text-center">
      <span className={`grid h-[58px] w-[58px] place-items-center rounded-[20px] transition-shadow duration-200 ${ouvert ? 'ring-2 ring-teinte/45' : ''}`} style={{ background: fond }} aria-hidden="true">{icone}</span>
      <span className={`mt-1.5 text-sous font-bold leading-tight ${ouvert ? 'text-teinte-fonce' : ''}`}>{titre}</span>
      <span className="mt-1.5 flex min-h-6 items-center">{children}</span>
    </button>
  )
}
const Fait = ({ dit, children = 'Fait' }: { dit?: string; children?: ReactNode }) => (
  <span className="anim-pop flex items-center gap-1 whitespace-nowrap rounded-full bg-vert-doux px-2 py-0.5 text-mini font-bold tabular-nums text-vert-fonce">
    <Check size={12} strokeWidth={3.2} aria-hidden="true" /> {dit && <span className="sr-only">{dit}</span>}<span aria-hidden={dit ? true : undefined}>{children}</span>
  </span>
)
const Acheter = () => <span className="text-mini font-bold text-teinte-fonce">Acheter</span>

/** Sa caisse à jouets : elle s'ouvre sous « Jouer », avec tous ses jouets d'un coup (cinq par ligne : dix tiennent sur deux
 *  lignes, rien ne se cache sur le côté). Elle reste ouverte : on en lance un, puis un autre, en le regardant jouer. */
function CaisseAJouets({ ouverte, jouets, complete, onJouer, onAutre }: { ouverte: boolean; jouets: ShopItem[]; /** il les a tous */ complete: boolean; onJouer: (k: string) => void; onAutre: () => void }) {
  const [lance, setLance] = useState<{ k: string; n: number } | null>(null)
  return (
    <div id="caisse-a-jouets" className={`caisse ${ouverte ? 'caisse-ouverte' : ''}`}>
      <div className="min-h-0 overflow-hidden">
        <div role="group" aria-label="Choisir son jouet" className="caisse-grille mx-1.5 mt-2 border-t border-trait pt-3">
          {jouets.map((t) => (
            <button key={t.key} type="button" onClick={() => (setLance((l) => ({ k: t.key, n: (l?.n ?? 0) + 1 })), onJouer(t.key))} className="presse flex min-w-0 flex-col items-center">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[17px] bg-[#F4F0FD]" aria-hidden="true">
                <span key={lance?.k === t.key ? lance.n : 0} className={lance?.k === t.key ? 'jouet-lance' : ''}><Art name={t.art} size={38} /></span>
              </span>
              <span className="mt-1 w-full text-balance text-[12px] font-semibold leading-[1.15]">{t.name}</span>
            </button>
          ))}
          {!complete && (
            <button type="button" onClick={onAutre} className="presse flex min-w-0 flex-col items-center">
              <span className="grid h-[52px] w-[52px] place-items-center rounded-[17px] border-[1.5px] border-dashed border-[#CFC4EE] text-teinte" aria-hidden="true"><Plus size={22} strokeWidth={2.4} /></span>
              <span className="mt-1 w-full text-[12px] font-semibold leading-[1.15] text-teinte-fonce">Un autre</span>
            </button>
          )}
        </div>
      </div>
    </div>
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
    <span className="flex items-center gap-1.5 text-note font-semibold text-brume" role="img" aria-label={`${membres.map((m) => m.display_name).join(', ')} : occupé${membres.length > 1 ? 's' : ''} ${elideDe(nom)} aujourd’hui`}>
      Aujourd’hui
      <MemberStack ids={membres.map((m) => m.id)} size={26} max={membres.length > 5 ? 4 : 5} ring="var(--color-fond)" pop />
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

/** En arrivant sur sa page : est-ce le premier passage de la matinée (6 h – 10 h, sur ce téléphone) ? Revient-on
 *  après quatre heures sans l'avoir vu ? (Lu une fois, à l'arrivée.) */
function useRetour(): { matin: boolean; absent: boolean } {
  const [r] = useState(() => {
    const maintenant = Date.now(), h = new Date().getHours(), jour = new Date().toDateString()
    let vu = 0, salue = ''
    try {
      vu = Number(localStorage.getItem('nidoo.compagnon.vu')) || 0
      salue = localStorage.getItem('nidoo.compagnon.matin') ?? ''
      localStorage.setItem('nidoo.compagnon.vu', String(maintenant))
    } catch {
      /* sans conséquence */
    }
    return { matin: h >= 6 && h < 10 && salue !== jour, absent: vu > 0 && maintenant - vu >= 4 * 3600 * 1000 }
  })
  useEffect(() => {
    if (!r.matin) return
    try {
      localStorage.setItem('nidoo.compagnon.matin', new Date().toDateString())
    } catch {
      /* sans conséquence */
    }
  }, [r.matin])
  return r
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
