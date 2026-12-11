import { Check, ChevronRight, Droplet, Lock, Sprout } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { DECOS, PLANTS, plantArt, plantOf, plantStage, shopItem, STAGE_LABEL, type Shop } from '../lib/data'
import { confettis } from '../lib/fete'
import { success, tap } from '../lib/haptic'
import { arrosageDuJour, encorePour, prochaineVariete, totalRecoltes } from '../lib/potager'
import { jouer } from '../lib/sons'
import { useHome } from '../lib/store'
import { useCare } from './care'
import type { AchatCible } from './centre'
import { StarsPill } from './compagnon'
import { StarsSheet } from './stars'
import { Art, Avatar, Btn, confirmer, Nombre, Page, Sheet } from './ui'

// Le potager : trois parcelles. On sème des graines achetées à la supérette ; chaque jour
// où le potager est arrosé (et chaque engrais), tout ce qui est planté pousse d'un cran.
// Une fois mûr, on récolte : la parcelle se libère et la maison gagne des étoiles.

export function PotagerPage({ onClose, onShop }: { onClose: () => void; onShop: (shop: Shop, achat?: AchatCible) => void }) {
  const { state, run } = useHome()
  const { family, houseItems, plots, stock, members, me } = state
  const [sow, setSow] = useState<number | null>(null)
  const [aideEtoiles, setAideEtoiles] = useState(false)
  const [cheer, setCheer] = useState<{ plot: number; n: number; gain: number } | null>(null)
  const [arroserEnCours, setArroserEnCours] = useState(false)
  // l'arrosoir se penche et quelques gouttes tombent, dès qu'on touche (Elisa, 4 déc. : les micro-interactions)
  const [verse, setVerse] = useState(0)
  const [engraisEnCours, setEngraisEnCours] = useState(false)
  // il vient d'être débloqué : « Faisons pousser notre potager ! »
  const [debloque, setDebloque] = useState(false)
  const care = useCare()
  const has = houseItems.includes('potager')
  const pousse = plots.some((p) => {
    const plante = plantOf(p.plant)
    return !!plante && p.growth < plante.ripe
  })
  const aRecolter = plots.filter((p) => plantStage(p.plant, p.growth) === 'mur').length
  const soinsEnPremier = pousse && !aRecolter
  const deco = DECOS.find((d) => d.key === 'potager')!
  const engrais = stock.engrais ?? 0
  const recoltes = state.recoltes ?? {}
  const total = totalRecoltes(recoltes)
  // l'arrosage du jour : chacun peut arroser (ceux qui ont l'appli) ; quand tous l'ont fait, ça pousse deux fois plus
  const peuvent = members.filter((m) => m.user_id)
  const arroseurs = state.arroseurs ?? []
  const chacun = !!state.arrosageFamille && peuvent.length >= 2
  const jour = arrosageDuJour(peuvent.map((m) => m.id), arroseurs)
  const aiArrose = chacun ? arroseurs.includes(me.id) : arroseurs.length > 0
  const premier = members.find((m) => m.id === arroseurs[0])

  if (!has) {
    const manque = Math.max(0, deco.cost - family.stars)
    const parcouru = Math.min(99, Math.floor((family.stars / deco.cost) * 100))
    return (
      <Page title="Notre potager" onClose={onClose} trailing={<StarsPill />}>
        <div className="px-4">
          {/* ce que la famille va obtenir : ses trois parcelles, un peu grises, sous cadenas (Elisa, 3 déc.) */}
          <section className="overflow-hidden rounded-[24px] bg-carte shadow-carte" aria-labelledby="potager-futur">
            <div className="potager-futur relative" aria-hidden="true">
              {FUTUR.map((x, i) => (
                <span key={x} className="absolute bottom-[9%] block w-[31%]" style={{ left: `${2 + i * 32.5}%` }}>
                  <span className="absolute inset-x-[8%] bottom-[2%] block h-[12%] rounded-[50%] bg-[#3F5F35]/20 blur-xs" />
                  {/* le bois au naturel ; seules les plantations, encore à venir, sont transparentes (Elisa, 3 déc.) */}
                  <img src={`./art/${x}.webp`} alt="" className="absolute bottom-[34%] left-[18%] block w-[64%] opacity-50" />
                  <img src="./art/potager-bac.webp" alt="" className="relative block w-full" />
                  <span className="absolute bottom-[12%] left-1/2 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full bg-white/90 text-[#5E7D5A] shadow-[0_2px_6px_rgba(40,60,35,0.28)]">
                    <Lock size={16} strokeWidth={2.6} />
                  </span>
                </span>
              ))}
            </div>
            <div className="px-4 pb-4 pt-3 text-center">
              {/* « potager » une seule fois à l'écran, dans le titre de la page (Elisa, 3 déc. : « réduire les répétitions ») */}
              <h2 id="potager-futur" className="font-rond text-titre2 leading-tight text-[#36583D]">Cultivons ensemble !</h2>
              <p className="mt-1 text-sous text-brume">Plantez, arrosez et récoltez en famille.</p>
            </div>
          </section>

          <section className="mt-3 rounded-groupe bg-carte p-4 shadow-carte" aria-labelledby="potager-deblocage">
            <h2 id="potager-deblocage" className="font-rond text-titre3">Objectif familial</h2>
            <div className="mt-2 flex items-center justify-between gap-2">
              <label htmlFor="potager-etoiles" className="text-note text-brume">Potager à débloquer</label>
              <span className="inline-flex shrink-0 items-center gap-1 font-rond text-titre3 tabular-nums text-[#36583D]">
                {Math.min(family.stars, deco.cost)} / {deco.cost} <Art name="picto-etoile" size={22} />
              </span>
            </div>
            <progress
              id="potager-etoiles"
              aria-label="Étoiles de la famille pour débloquer le potager"
              className="potager-progression mt-2 block h-2.5 w-full"
              value={Math.min(family.stars, deco.cost)}
              max={deco.cost}
            />
            {manque > 0 ? (
              <>
                {/* le chemin déjà fait, plutôt que ce qu'il manque (Elisa, 3 déc. : « valoriser la progression ») */}
                <p className="mt-2.5 text-center text-sous text-encre/80">
                  {parcouru > 0 ? `Vous avez déjà parcouru ${parcouru} % du chemin !` : 'Chaque étoile vous rapproche du but !'}
                </p>
                <button type="button" onClick={() => (tap(), setAideEtoiles(true))} className="presse mt-3 flex min-h-[50px] w-full items-center justify-center gap-1 rounded-full bg-teinte-doux px-4 text-corps font-bold text-teinte-fonce">
                  Gagner des étoiles <ChevronRight size={18} strokeWidth={2.6} aria-hidden="true" />
                </button>
              </>
            ) : (
              <Btn
                className="mt-4"
                onClick={async () => {
                  if (await run((a) => a.unlock(family.id, 'potager'))) {
                    success()
                    confettis()
                    setDebloque(true)
                  }
                }}
              >
                Débloquer le potager · {deco.cost} <Art name="picto-etoile" size={20} />
              </Btn>
            )}
          </section>

          <h2 className="mb-2 mt-5 px-1 font-rond text-titre3">Comment ça marche ?</h2>
          <ul className="grid grid-cols-3 gap-2.5">
            {DECOUVRIR.map((x, i) => (
              <li key={x.label} className="ligne-arrive-pop flex flex-col items-center rounded-[18px] bg-carte px-1.5 pb-3 pt-2.5 text-center shadow-carte" style={{ animationDelay: `${i * 70}ms` }}>
                <span className="grid h-[52px] place-items-center" aria-hidden="true">{x.icone}</span>
                <span className="mt-1 text-sous font-semibold">{x.label}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-groupe bg-[#E7EFE0] px-3.5 py-3">
            <p className="flex items-start gap-2 font-rond text-titre3 leading-tight text-[#36583D]">
              <Sprout size={20} strokeWidth={2.4} className="mt-px shrink-0" aria-hidden="true" /> Ensemble, ça pousse deux fois plus vite !
            </p>
            <p className="mt-1 text-sous text-[#4A6650]">Chaque membre de la famille peut arroser les plantes tous les jours.</p>
          </div>
        </div>
        {aideEtoiles && <StarsSheet onClose={() => setAideEtoiles(false)} />}
      </Page>
    )
  }

  const soins = (
    <section className="rounded-groupe bg-[#E7EFE0] p-3" aria-labelledby="soins-potager">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h2 id="soins-potager" className="font-rond text-titre3 text-[#36583D]">L’arrosage du jour</h2>
        {chacun && (
          <span className="shrink-0 text-note font-semibold tabular-nums text-[#36583D]">
            <Nombre n={jour.n} />/{jour.total}
          </span>
        )}
      </div>
      {/* chacun son tour : qui a arrosé aujourd'hui (une goutte), qui peut encore le faire */}
      {chacun && (
        <ul className="mb-2.5 flex flex-wrap gap-2.5 px-1" aria-label="Qui a arrosé aujourd’hui">
          {peuvent.map((m) => {
            const fait = arroseurs.includes(m.id)
            return (
              <li key={m.id} className="relative" aria-label={`${m.display_name} : ${fait ? 'a arrosé' : 'pas encore'}`}>
                <span className={`block rounded-full transition-[filter,opacity] duration-500 ${fait ? '' : 'opacity-60 grayscale-[0.7]'}`}>
                  <Avatar m={m} size={36} />
                </span>
                {fait && (
                  <span className="anim-pop absolute -bottom-0.5 -right-1 grid h-[18px] w-[18px] place-items-center rounded-full bg-white shadow-[0_1px_3px_rgba(29,26,43,0.25)]" aria-hidden="true">
                    <Droplet size={11} fill="#4AA3E8" strokeWidth={0} />
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {/* l'un sous l'autre : les textes de chacun tiennent sans se tasser */}
      <div className="space-y-2">
        <button
          type="button"
          disabled={aiArrose || arroserEnCours}
          onClick={async () => {
            setArroserEnCours(true)
            setVerse(Date.now())
            try {
              await care('potager')
            } finally {
              setArroserEnCours(false)
            }
          }}
          className={`presse flex w-full items-center gap-3 rounded-groupe p-3 text-left shadow-carte ${aiArrose ? 'bg-remplissage' : 'bg-carte'}`}
        >
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#EEF4E8]">
            <span key={verse} className={verse ? 'arrosoir-verse block' : 'block'}>
              <Arrosoir size={38} />
            </span>
            {verse > 0 && (
              <span key={`g${verse}`} className="pointer-events-none absolute right-[3px] top-[30px]" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="goutte absolute block h-[6px] w-[4px] rounded-full bg-[#4AA3E8]" style={{ left: `${i * 4 - 4}px`, animationDelay: `${260 + i * 110}ms` }} />
                ))}
              </span>
            )}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-corps font-semibold">
              {aiArrose ? (chacun ? 'Tu as arrosé' : 'Arrosé') : arroserEnCours ? 'Arrosage…' : 'Arroser'}
              {aiArrose && <Check size={15} strokeWidth={3} className="anim-pop text-vert-fonce" aria-hidden="true" />}
            </span>
            <span className="block text-note leading-snug text-brume">
              {chacun
                ? jour.tous
                  ? 'Toute la famille a arrosé : ça pousse deux fois plus !'
                  : aiArrose
                    ? `Encore ${jour.total - jour.n} pour la double pousse`
                    : arroseurs.length
                      ? '+1 étoile · à ton tour'
                      : pousse ? 'Les plantes poussent · +1 étoile' : '+1 étoile aujourd’hui'
                : aiArrose
                  ? premier?.id === me.id ? 'Tu as arrosé aujourd’hui' : premier ? `Par ${premier.display_name} aujourd’hui` : 'Déjà fait aujourd’hui'
                  : pousse ? 'Les plantes poussent · +1 étoile' : '+1 étoile aujourd’hui'}
            </span>
          </span>
        </button>
        {pousse && (
          <button
            type="button"
            disabled={engraisEnCours}
            onClick={async () => {
              if (engraisEnCours) return
              if (!engrais) return onShop('superette', { article: 'engrais', retour: 'Retour au potager' })
              setEngraisEnCours(true)
              try {
                if (await run((a) => a.fertilize(family.id))) success()
              } finally {
                setEngraisEnCours(false)
              }
            }}
            className="presse flex w-full items-center gap-3 rounded-groupe bg-carte p-3 text-left shadow-carte"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#E6F4DF]">
              <Art name="shop-engrais" size={34} />
            </span>
            <span className="min-w-0">
              <span className="block text-corps font-semibold">{engraisEnCours ? 'Engrais en cours…' : engrais ? 'Ajouter de l’engrais' : 'Acheter de l’engrais'}</span>
              <span className="block text-note leading-snug text-brume">{engrais ? `${engrais} en stock · +1 étape de pousse` : 'À la supérette'}</span>
            </span>
          </button>
        )}
      </div>
    </section>
  )

  return (
    <Page title="Notre potager" onClose={onClose} trailing={<StarsPill />}>
      <div className="px-4">
        {/* tout juste débloqué, ou rien encore de semé ni de récolté : l'invitation à commencer */}
        {(debloque || (!plots.length && !total)) && (
          <div className="anim-pop mb-4 flex items-center gap-3 rounded-groupe bg-[#E7EFE0] px-3.5 py-3">
            <Art name="plant-pousse" size={52} />
            <p className="min-w-0 text-sous leading-snug text-[#36583D]">
              <span className="block font-rond text-titre3 leading-tight">Faisons pousser notre potager !</span>
              Choisis une parcelle et sème tes premières graines.
            </p>
          </div>
        )}

        {soinsEnPremier && soins}

        <h2 className={`mb-2 px-1 font-rond text-titre3 ${soinsEnPremier ? 'mt-5' : ''}`}>Parcelles</h2>
        {aRecolter > 0 && (
          <p className="mb-3 px-1 text-note font-semibold text-vert-fonce">
            {aRecolter === 1 ? 'Une récolte est prête.' : `${aRecolter} récoltes sont prêtes.`}
          </p>
        )}
        <div className="space-y-2.5">
          {[0, 1, 2].map((n) => {
            const p = plots.find((x) => x.plot === n)
            const info = p ? plantOf(p.plant) : null
            const stage = p ? plantStage(p.plant, p.growth) : null
            const ripe = stage === 'mur'
            return (
              <div key={n} className={`groupe ligne-arrive-pop relative flex items-center gap-3 p-3 shadow-carte transition-shadow duration-500 ${ripe ? 'ring-2 ring-vert/60' : ''}`} style={{ animationDelay: `${n * 80}ms` }}>
                {/* la récolte : « +17 ★ » monte de la parcelle, en plus des étoiles qui jaillissent */}
                {cheer?.plot === n && cheer.gain > 0 && (
                  <span key={`g${cheer.n}`} className="gain-monte z-10 flex items-center gap-0.5 rounded-full bg-white/95 px-2 py-0.5 font-rond text-sous font-bold text-vert-fonce shadow-carte" style={{ left: 58, bottom: 'auto', top: '42%' }} aria-hidden="true">
                    +{cheer.gain} <Art name="picto-etoile" size={14} />
                  </span>
                )}
                <span className="relative flex h-[92px] w-[92px] shrink-0 items-end justify-center overflow-hidden rounded-[18px]" style={{ background: 'linear-gradient(180deg, #F3F8EC 0%, #E4F0D6 62%, #9C7350 62.5%, #7E5A3C 100%)' }}>
                  {p ? (
                    <img key={`${p.plant}${p.growth}`} src={`./art/${plantArt(p.plant, p.growth)}.webp`} alt="" className="relative mb-[6%] w-[86%]" style={{ animation: ripe ? 'pop 0.5s var(--ressort) both, mure 2.8s ease-in-out 0.6s infinite' : 'pop 0.5s var(--ressort) both, balance 5s ease-in-out 0.5s infinite', transformOrigin: '50% 100%' }} />
                  ) : (
                    <Sprout size={28} strokeWidth={2} className="mb-[38%] text-[#9C7350]/50" />
                  )}
                  {cheer?.plot === n && (
                    <span key={cheer.n} className="pointer-events-none absolute inset-0">
                      {[0, 1, 2, 3].map((i) => (
                        <img key={i} src="./art/picto-etoile.webp" alt="" className="absolute left-[34%] top-[30%] w-[32%]" style={{ animation: `jaillit 1.1s ease-out ${i * 0.08}s both`, ['--jx' as string]: `${(i - 1.5) * 110}%` }} />
                      ))}
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  {p && info ? (
                    <>
                      <p className="text-corps font-semibold">{info.name}</p>
                      <p className={`text-note ${ripe ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>
                        {ripe ? `Prêt à récolter · +${info.reward} étoiles pour la famille` : STAGE_LABEL[stage!]}
                        {!ripe && ` · encore ${info.ripe - p.growth} arrosage${info.ripe - p.growth > 1 ? 's' : ''}`}
                      </p>
                      <div className="mt-2 h-[7px] overflow-hidden rounded-full bg-[#E7EFE0]">
                        <div className="barre-pousse h-full rounded-full bg-[#4C7953] transition-[width] duration-700" style={{ width: `${Math.min(100, (p.growth / info.ripe) * 100)}%` }} />
                      </div>
                      {ripe && (
                        <button
                          onClick={async () => {
                            // les étoiles qui jaillissent de la parcelle le disent : pas de bandeau en haut
                            const ok = await run((a) => a.harvest(family.id, n))
                            if (ok) {
                              success()
                              jouer('etoiles')
                              setCheer({ plot: n, n: Date.now(), gain: info.reward })
                            }
                          }}
                          className="presse bouton-brille mt-2.5 flex min-h-11 items-center gap-1.5 rounded-full bg-vert px-4 text-sous font-semibold text-white"
                        >
                          Récolter · +{info.reward} <Art name="picto-etoile" size={16} />
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-corps font-semibold">Parcelle {n + 1}</p>
                      <p className="text-note text-brume">Prête à semer</p>
                      <button
                        onClick={() => {
                          tap()
                          setSow(n)
                        }}
                        className="presse mt-2.5 flex min-h-11 items-center gap-1.5 rounded-full bg-teinte px-4 text-sous font-semibold text-white"
                      >
                        <Sprout size={16} strokeWidth={2.4} /> Semer
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        {!soinsEnPremier && <div className="mt-5">{soins}</div>}

        <Collection recoltes={recoltes} total={total} />
      </div>

      {sow !== null && <SowSheet plot={sow} onClose={() => setSow(null)} onShop={onShop} />}
    </Page>
  )
}

/** Les trois parcelles du futur potager, et ce qui y poussera. */
const FUTUR = ['carotte', 'salade', 'tournesol']

const DECOUVRIR: { icone: ReactNode; label: string }[] = [
  { icone: <Art name="plant-pousse" size={52} />, label: 'Planter' },
  { icone: <Arrosoir size={50} />, label: 'Arroser' },
  { icone: <Art name="carotte" size={52} />, label: 'Récolter' },
]

/** L'arrosoir (Elisa, 3 déc. : « l'arrosoir bleu en 2D dénote ») : vert sauge, en volume, comme les autres dessins.
 *  En attendant son dessin en feutrine (public/art/arrosoir.webp), un arrosoir dessiné avec ses ombres et ses reflets. */
function Arrosoir({ size }: { size: number }) {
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

/** Notre collection (Elisa, 3 déc.) : les légumes déjà cultivés en couleur, les autres en attente ; certains s'ouvrent
 *  au fil des récoltes de la maison. */
function Collection({ recoltes, total }: { recoltes: Record<string, number>; total: number }) {
  const cultives = PLANTS.filter((p) => recoltes[p.key]).length
  const suite = prochaineVariete(total)
  return (
    <section className="mt-6" aria-labelledby="potager-collection">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h2 id="potager-collection" className="font-rond text-titre3">Notre collection</h2>
        <span className="shrink-0 text-note font-semibold tabular-nums text-brume">
          {cultives}/{PLANTS.length} légumes
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-2.5">
        {PLANTS.map((p) => {
          const n = recoltes[p.key] ?? 0
          const encore = encorePour(p, total)
          return (
            <li key={p.key} className={`relative flex flex-col items-center rounded-[18px] px-1 pb-2.5 pt-2 text-center ${n ? 'bg-carte shadow-carte' : 'bg-neutre'}`}>
              <span className="relative block">
                <Art name={p.key} size={52} className={n ? '' : 'opacity-45 grayscale'} />
                {!n && encore > 0 && (
                  <span className="absolute -bottom-0.5 -right-1 grid h-5 w-5 place-items-center rounded-full bg-white text-brume shadow-[0_1px_3px_rgba(29,26,43,0.2)]" aria-hidden="true">
                    <Lock size={11} strokeWidth={2.8} />
                  </span>
                )}
              </span>
              <span className={`mt-1 text-note font-semibold leading-tight ${n ? 'text-encre' : 'text-encre/70'}`}>{p.name}</span>
              <span className={`mt-0.5 text-mini leading-tight ${n ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>
                {n ? `Récolté ×${n}` : encore > 0 ? `Après ${p.apres} récolte${p.apres > 1 ? 's' : ''}` : 'À cultiver'}
              </span>
            </li>
          )
        })}
      </ul>
      {suite && (
        <p className="mt-2.5 px-1 text-note text-brume">
          Encore {suite.encore} récolte{suite.encore > 1 ? 's' : ''} et la famille pourra semer : {suite.plante.name.toLowerCase()}.
        </p>
      )}
    </section>
  )
}

/** Choisir quoi semer : ce qu'on a dans le placard, ou l'acheter et le semer d'un coup. */
function SowSheet({ plot, onClose, onShop }: { plot: number; onClose: () => void; onShop: (shop: Shop) => void }) {
  const { state, run } = useHome()
  const { family, stock } = state
  const total = totalRecoltes(state.recoltes)
  const [enCours, setEnCours] = useState(false)
  const verrou = useRef(false)
  return (
    <Sheet title={`Semer dans la parcelle ${plot + 1}`} onClose={() => { if (!verrou.current) onClose() }} tall>
      <p className="mb-3 px-1 text-note text-brume">Utilise les graines du placard ou achète celles que tu veux semer.</p>
      <div className="groupe">
        {PLANTS.map((p, i) => {
          const key = `graines:${p.key}`
          const article = shopItem(key)
          if (!article) return null
          const have = stock[key] ?? 0
          const cost = article.cost
          const manque = Math.max(0, cost - family.stars)
          // une variété pas encore ouverte (sauf s'il en reste au placard) : on sait combien de récoltes il faut
          const encore = have ? 0 : encorePour(p, total)
          const libelle = encore
            ? `Après ${p.apres} récolte${p.apres > 1 ? 's' : ''} · encore ${encore}`
            : have ? `Semer · ${have} en stock` : manque ? `Encore ${manque} ★ à gagner` : `Acheter et semer · ${cost} ★`
          return (
            <button
              key={p.key}
              disabled={enCours || encore > 0 || (!have && manque > 0)}
              onClick={async () => {
                if (verrou.current) return
                verrou.current = true
                try {
                  // (la question d'abord : la liste ne pâlit pas derrière la fenêtre)
                  if (!have) {
                    const ok = await confirmer({
                      title: `Semer : ${p.name}`,
                      message: `L’achat coûte ${cost} étoiles de la famille. Les graines seront semées dans la parcelle ${plot + 1}.`,
                      confirm: 'Acheter et semer',
                    })
                    if (!ok) return
                    setEnCours(true)
                    if (!(await run((a) => a.buyItem(family.id, key)))) return
                  }
                  setEnCours(true)
                  if (await run((a) => a.plant(family.id, plot, p.key))) {
                    success()
                    onClose()
                  }
                } finally {
                  verrou.current = false
                  setEnCours(false)
                }
              }}
              className="presse-ligne flex w-full items-center gap-3 pl-3 text-left disabled:opacity-50"
            >
              <span className="relative shrink-0">
                <Art name={p.key} size={54} className={encore ? 'grayscale' : ''} />
                {encore > 0 && (
                  <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-white text-brume shadow-[0_1px_3px_rgba(29,26,43,0.2)]" aria-hidden="true">
                    <Lock size={11} strokeWidth={2.8} />
                  </span>
                )}
              </span>
              <span className={`flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3.5 ${i < PLANTS.length - 1 ? 'border-b border-trait' : ''}`}>
                <span className="min-w-0 flex-1">
                  <span className="block text-corps font-semibold">{p.name}</span>
                  <span className="block text-note leading-snug text-brume">Prêt en {p.ripe} jours d’arrosage · +{p.reward} ★ pour la famille</span>
                  <span className={`mt-1 block text-note font-bold leading-snug ${encore ? 'text-brume' : 'text-teinte-fonce'}`}>{libelle}</span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
      <Btn kind="gris" className="mt-3" disabled={enCours} onClick={() => (onClose(), onShop('superette'))}>
        Voir la supérette
      </Btn>
    </Sheet>
  )
}
