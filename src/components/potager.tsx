// Le potager (Elisa, 3 déc., puis sa maquette du 15 déc. : un petit jardin vivant). Trois carrés : on sème des graines de
// la supérette ; chaque jour où on arrose (et chaque engrais), tout ce qui est planté pousse d'un cran, deux si toute la
// famille a arrosé. Une fois mûr, on récolte : le carré se libère et la maison gagne des étoiles. Un seul geste :
// toucher le carré. Le compagnon commente ; en bas, les outils (graines, arrosoir, panier, astuces).
import { ChevronRight, Droplet, Lock } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DECOS, GAIN_PANIER, PANIER_ACTIF, PLANTS, plantOf, plantStage, shopItem, type PlantInfo, type Shop } from '../lib/data'
import { demanderOrganiser } from '../lib/demandes'
import { confettis, petille } from '../lib/fete'
import { choc, success, tap } from '../lib/haptic'
import { arrosageDuJour, CARRES, encorePour, lePanier, prochaineVariete, totalRecoltes } from '../lib/potager'
import { ecrireArticle, lireArticle, memeArticle } from '../lib/courses'
import type { Recette } from '../lib/recettes'
import { jouer, sonCompagnon } from '../lib/sons'
import { useHome } from '../lib/store'
import { useCare } from './care'
import type { AchatCible } from './centre'
import { StarsPill } from './compagnon'
import { useNuit } from './compagnonVie'
import { Arrosoir, Carre, CarnetIcon, CarreFerme, Fait, Jardin, Massif, Outil, PanierIcon } from './potagerJardin'
import { RecetteSheet, RecettesPage } from './recettes'
import { StarsSheet } from './stars'
import { Art, Avatar, Btn, confirmer, Nombre, Page, Sheet } from './ui'
import { Pictos } from './gains'

const N = ' '
type Feuille = { k: 'graines'; carre: number | null } | { k: 'panier' } | { k: 'astuces' } | { k: 'etoiles' }

export function PotagerPage({ onClose, onShop, versCourses }: { onClose: () => void; onShop: (shop: Shop, achat?: AchatCible) => void; /** la liste de courses, depuis une recette */ versCourses?: () => void }) {
  const { state, run } = useHome()
  const { family, houseItems, plots, stock, members, me, pet } = state
  const ouvert = houseItems.includes('potager')
  const palier = DECOS.find((d) => d.key === 'potager')!.cost
  const manque = Math.max(0, palier - family.stars)
  const nuit = useNuit()
  const care = useCare()
  const [feuille, setFeuille] = useState<Feuille | null>(null)
  const [cherche, setCherche] = useState<string | null>(null)
  const [recette, setRecette] = useState<Recette | null>(null)
  const [verse, setVerse] = useState(0)
  const [gain, setGain] = useState<{ carre: number; n: number; etoiles: number } | null>(null)
  const [saute, setSaute] = useState(0)
  const [secoue, setSecoue] = useState<{ carre: number; n: number } | null>(null)
  const occupe = useRef(false)
  /** le dernier geste réussi : un deuxième toucher dans la foulée ne fait rien de plus */
  const fini = useRef(0)
  const [enCours, setEnCours] = useState(false)

  // l'arrosage du jour : chacun peut arroser (ceux qui ont l'appli) ; quand tous l'ont fait, ça pousse deux fois plus
  const peuvent = members.filter((m) => m.user_id)
  const arroseurs = state.arroseurs ?? []
  const chacun = !!state.arrosageFamille && peuvent.length >= 2
  const jour = arrosageDuJour(peuvent.map((m) => m.id), arroseurs)
  const aiArrose = chacun ? arroseurs.includes(me.id) : arroseurs.length > 0
  const pousse = plots.some((p) => p.growth < (plantOf(p.plant)?.ripe ?? 0))
  const murs = plots.filter((p) => plantStage(p.plant, p.growth) === 'mur')
  const vide = [0, 1, 2].find((n) => !plots.some((p) => p.plot === n))
  const recoltes = state.recoltes ?? {}
  const total = totalRecoltes(recoltes)
  const panier = lePanier(stock)
  const auPanier = PANIER_ACTIF ? panier.reduce((a, x) => a + x.n, 0) : total

  // ce que dit le compagnon : un mot après chaque geste, sinon où en est le jardin
  const [mot, setMot] = useState<string | null>(null)
  useEffect(() => {
    if (!mot) return
    const t = window.setTimeout(() => setMot(null), 4600)
    return () => window.clearTimeout(t)
  }, [mot])
  const dire = (t: string, joie = true) => {
    setMot(t)
    if (joie) setSaute(Date.now())
  }
  const attendus = peuvent.filter((m) => !arroseurs.includes(m.id)).map((m) => m.display_name)
  const dit = mot ?? (!ouvert
    ? manque ? `Encore ${manque} ★ et on ouvre notre potager${N}!` : `On a assez d’étoiles${N}: on l’ouvre${N}?`
    : murs.length ? `Oh${N}! ${murs.length > 1 ? `${murs.length} récoltes sont prêtes` : plantOf(murs[0].plant)?.mur}${N}!`
      : !plots.length ? `On sème nos premières graines${N}? Touche un carré.`
        : !aiArrose ? chacun ? `Arrosons tous aujourd’hui${N}: ça pousse deux fois plus${N}!` : `Nos plantes ont soif${N}!`
          : chacun && jour.tous ? `Tout le monde a arrosé${N}: ça pousse deux fois plus${N}!`
            : chacun && attendus.length === 1 ? `Plus que ${attendus[0]}, et ça pousse deux fois plus${N}!`
              : `Merci${N}! Nos plantes ont bien bu. À demain${N}!`)

  const trop = () => occupe.current || Date.now() - fini.current < 900
  /** Un geste à la fois : pas de double récolte ni de double arrosage. */
  const faire = async (geste: () => Promise<void>) => {
    if (trop()) return
    occupe.current = true
    setEnCours(true)
    try {
      await geste()
    } finally {
      occupe.current = false
      fini.current = Date.now()
      setEnCours(false)
    }
  }
  const ouvrir = (f: Feuille) => (tap(), setFeuille(f))
  const arroser = () => {
    if (trop()) return
    if (aiArrose) return choc(), dire(`Déjà arrosé aujourd’hui. À demain${N}!`, false)
    const dernier = chacun && jour.n + 1 >= jour.total
    void faire(async () => {
      setVerse(Date.now())
      if (await care('potager')) dire(dernier && pousse ? `Pousse ×2${N}! Tout a grandi d’un cran de plus.` : `Merci${N}! +1 ★ pour la maison.`)
    })
  }
  const recolter = (n: number) =>
    void faire(async () => {
      const p = plots.find((x) => x.plot === n)
      const info = p && plantOf(p.plant)
      if (!info || !(await run((a) => a.harvest(family.id, n)))) return
      success()
      jouer('etoiles')
      setGain({ carre: n, n: Date.now(), etoiles: info.reward })
      dire(`Bravo${N}! +${info.reward} ★${PANIER_ACTIF && info.pour ? ', et hop, au panier' : ' pour la maison'}${N}!`)
    })
  const toucher = (n: number) => {
    if (trop()) return
    const p = plots.find((x) => x.plot === n)
    if (!p) return ouvrir({ k: 'graines', carre: n })
    if (plantStage(p.plant, p.growth) === 'mur') return recolter(n)
    arroser()
  }
  const toucherFerme = (n: number) => {
    tap()
    setSecoue({ carre: n, n: Date.now() })
    dire(manque ? `Plus que ${manque} ★ pour ouvrir les trois carrés${N}!` : `On peut l’ouvrir${N}! C’est juste en dessous.`, false)
  }
  const debloquer = () =>
    void faire(async () => {
      if (!(await run((a) => a.unlock(family.id, 'potager')))) return
      success()
      confettis()
      dire(`C’est ouvert${N}! Touche un carré pour semer.`)
    })
  const caresser = () => {
    if (!pet) return
    tap()
    jouer(sonCompagnon(pet.species), 0.8)
    setSaute(Date.now())
  }

  return (
    <Page title="Notre potager" onClose={onClose} immersif pastille scrollKey={ouvert ? 'ouvert' : 'ferme'}
      trailing={<button type="button" onClick={() => ouvrir({ k: 'etoiles' })} className="presse rounded-full" aria-label={`${family.stars} étoiles. Comment en gagner`}><StarsPill /></button>}>
      <Jardin pet={pet} nuit={nuit} brume={!ouvert} dit={dit} saute={saute} onCompagnon={caresser} suite={<>
        <section aria-labelledby="potager-carte" className="jardin-carte relative z-20 mx-4 rounded-[26px] border border-white bg-white/95 p-4 shadow-[0_14px_34px_-14px_rgba(43,30,70,0.28)]">
          {ouvert ? (
            <>
              <Entete sur="Tous ensemble" couleur="#17629C" id="potager-carte" titre="L’arrosage du jour">
                <span key={String(jour.tous && chacun)} className={`anim-pop shrink-0 rounded-full px-3 py-1 text-mini font-bold tabular-nums ${(chacun ? jour.tous : aiArrose) ? 'bg-vert text-white' : 'bg-[#E4F3FF] text-[#17629C]'}`}>
                  {chacun ? jour.tous ? `Pousse ×2${N}!` : <><Nombre n={jour.n} />/{jour.total} pour ×2</> : aiArrose ? 'Arrosé' : <Pictos>+1 ★</Pictos>}
                </span>
              </Entete>
              <div className="mt-3 flex items-center gap-3 rounded-[18px] bg-doux p-2.5 pr-3.5">
                <ul className="flex shrink-0 flex-wrap gap-2" aria-label="Qui a arrosé aujourd’hui">
                  {(chacun ? peuvent : peuvent.filter((m) => (arroseurs[0] ? m.id === arroseurs[0] : m.id === me.id))).slice(0, 5).map((m) => {
                    const fait = arroseurs.includes(m.id)
                    return (
                      <li key={m.id} className="relative" role="img" aria-label={`${m.display_name} : ${fait ? 'a arrosé' : 'pas encore'}`}>
                        <span className={`block rounded-full transition-[box-shadow,opacity,filter] duration-500 ${fait ? 'shadow-[0_0_0_2px_#4AA3E8]' : 'opacity-60 grayscale-[0.6]'}`}><Avatar m={m} size={38} /></span>
                        {fait && <span className="anim-pop absolute -bottom-1 -right-1 grid h-[19px] w-[19px] place-items-center rounded-full bg-[#4AA3E8] text-white ring-2 ring-white" aria-hidden="true"><Droplet size={10} fill="currentColor" strokeWidth={0} /></span>}
                      </li>
                    )
                  })}
                </ul>
                <p className="min-w-0 flex-1 text-right text-note leading-snug text-brume">
                  {chacun
                    ? jour.tous ? `Bravo${N}! Vos plantes poussent deux fois plus.` : aiArrose ? `Encore ${jour.total - jour.n} pour la pousse ×2` : `Arrosez tous pour la pousse ×2${N}!`
                    : aiArrose ? `C’est fait. À demain${N}!` : 'Un arrosage, et tout pousse d’un cran.'}
                </p>
              </div>
            </>
          ) : (
            <>
              <Entete sur="Objectif familial" couleur="#36703F" id="potager-carte" titre="Potager à débloquer">
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#FFF4DD] py-1 pl-3 pr-2 text-sous font-bold tabular-nums">{Math.min(family.stars, palier)}{' '}/{' '}{palier} <Art name="picto-etoile" size={17} /></span>
              </Entete>
              <div role="progressbar" aria-label="Étoiles de la famille pour débloquer le potager" aria-valuemin={0} aria-valuemax={palier} aria-valuenow={Math.min(family.stars, palier)} className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#E1F2E6]">
                <div className="barre-pousse h-full min-w-2.5 rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, (family.stars / palier) * 100)}%`, background: 'linear-gradient(90deg, #36703F, #59A068 55%, #F5B82E)' }} />
              </div>
              {manque > 0 ? (
                <Btn className="mt-4" onClick={() => ouvrir({ k: 'etoiles' })}>Gagner des étoiles</Btn>
              ) : (
                <Btn className="mt-4" disabled={enCours} onClick={debloquer}>Ouvrir le potager · {palier} <Art name="picto-etoile" size={20} /></Btn>
              )}
            </>
          )}
        </section>

        <Massif nuit={nuit} />
        <nav aria-label="Outils du jardinier" className="jardin-outils z-20 mx-4 pt-3">
          <div className="grid grid-cols-4 gap-1 rounded-[26px] bg-white p-1.5 shadow-[0_0_0_1px_rgba(60,56,82,0.06),0_14px_30px_-10px_rgba(43,30,70,0.3)]">
            <Outil nom="Graines" fond="#E1F2E6" icone={<Art name="plant-pousse" size={34} />} onClick={() => ouvrir({ k: 'graines', carre: vide ?? null })} />
            <Outil nom="Arrosoir" fond="#E4F3FF" icone={<Arrosoir size={34} />} dit={aiArrose ? 'Déjà arrosé aujourd’hui' : 'Une étoile à gagner'}
              onClick={() => (ouvert ? arroser() : toucherFerme(0))} badge={!ouvert ? undefined : aiArrose ? <Fait /> : <span className="block whitespace-nowrap rounded-full bg-[#FFE9B0] px-1.5 py-px text-[11.5px] font-extrabold text-[#6B4700] ring-2 ring-white"><Pictos taille={13}>+1 ★</Pictos></span>} />
            <Outil nom="Panier" fond="#FFF4DD" icone={<PanierIcon size={34} plein={auPanier > 0} />} dit={`${auPanier} récolte${auPanier > 1 ? 's' : ''}`} onClick={() => ouvrir({ k: 'panier' })}
              badge={auPanier ? <span key={auPanier} className="anim-pop mr-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-teinte px-1 text-[11.5px] font-extrabold tabular-nums text-white ring-2 ring-white">{auPanier}</span> : undefined} />
            <Outil nom="Astuces" fond="#EFE8FC" icone={<CarnetIcon size={32} />} onClick={() => ouvrir({ k: 'astuces' })} />
          </div>
        </nav>
      </>}>
          {[0, 1, 2].map((n) => ouvert ? (
            <Carre key={n} n={n} p={plots.find((x) => x.plot === n)} humide={aiArrose} verse={verse} gain={gain?.carre === n ? gain : null} enCours={enCours} onClick={() => toucher(n)} />
          ) : (
            <CarreFerme key={n} n={n} palier={palier} secoue={secoue?.carre === n ? secoue.n : 0} onClick={() => toucherFerme(n)} />
          ))}
      </Jardin>

      {feuille?.k === 'etoiles' && <StarsSheet onClose={() => setFeuille(null)} />}
      {feuille?.k === 'graines' && (
        <SachetSheet carre={feuille.carre} ouvert={ouvert} palier={palier} pousse={pousse} onClose={() => setFeuille(null)} onShop={onShop}
          onPlante={(p) => dire(`${p.surnom}${N}: c’est semé${N}!`)} onEngrais={() => dire(`Un coup d’engrais${N}: tout grandit d’un cran${N}!`)} />
      )}
      {feuille?.k === 'panier' && (
        <PanierSheet recoltes={recoltes} total={total} onClose={() => setFeuille(null)} onRecettes={versCourses && ((p) => (setFeuille(null), setCherche(CHERCHE[p.key] ?? p.name)))}
          onOffert={(p) => dire(`Miam, ${p.surnom.toLowerCase()}${N}! +${GAIN_PANIER.amour} ♥`)} />
      )}
      {feuille?.k === 'astuces' && <AstucesSheet nom={pet?.name ?? null} palier={ouvert ? 0 : palier} onClose={() => setFeuille(null)} />}

      {/* les recettes d'un légume du potager ; la liste reste là sous la recette ouverte */}
      {cherche && (
        <div className="contents" aria-hidden={recette ? true : undefined}>
          <RecettesPage recherche={cherche} retour="Potager" onClose={() => setCherche(null)} onChoisir={(r) => ((document.activeElement as HTMLElement | null)?.blur?.(), setRecette(r))} />
        </div>
      )}
      {recette && (
        <RecetteSheet key={recette.id} recette={recette} onClose={() => setRecette(null)}
          dejaDansLaListe={(nom) => state.items.some((i) => i.kind === 'course' && !i.done && memeArticle(lireArticle(i.title).nom, nom))}
          onAjouter={(articles) => {
            demanderOrganiser({ seg: 'course', ajouter: { recette: recette.id, articles } })
            versCourses?.()
          }}
          onAjouterUn={(nom) => void run((api) => api.addItem(family.id, me.id, 'course', ecrireArticle({ nom, qte: '' }), null, null))} />
      )}
    </Page>
  )
}

/** Le mot à chercher dans les recettes, pour les légumes du potager. */
const CHERCHE: Record<string, string> = { carotte: 'carotte', salade: 'salade', tomate: 'tomate', citrouille: 'potiron', fraise: 'fraise' }

function Entete({ sur, couleur, id, titre, children }: { sur: string; couleur: string; id: string; titre: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[11.5px] font-bold uppercase leading-tight tracking-[0.07em]" style={{ color: couleur }}>{sur}</p>
        <h2 id={id} className="font-rond text-titre3 leading-tight">{titre}</h2>
      </div>
      {children}
    </div>
  )
}

/** Le sachet de graines : ce qu'on a dans le placard, ou l'acheter et le semer d'un coup. L'engrais est ici aussi. */
function SachetSheet({ carre, ouvert, palier, pousse, onClose, onShop, onPlante, onEngrais }: {
  /** le carré à semer ; null : les trois sont plantés */ carre: number | null; ouvert: boolean; palier: number; pousse: boolean; onClose: () => void
  onShop: (shop: Shop, achat?: AchatCible) => void; onPlante: (p: PlantInfo) => void; onEngrais: () => void
}) {
  const { state, run } = useHome()
  const { family, stock } = state
  const total = totalRecoltes(state.recoltes)
  const [enCours, setEnCours] = useState(false)
  const verrou = useRef(false)
  const peut = ouvert && carre !== null
  const engrais = stock.engrais ?? 0
  const seul = async (geste: () => Promise<void>) => {
    if (verrou.current) return
    verrou.current = true
    try {
      await geste()
    } finally {
      verrou.current = false
      setEnCours(false)
    }
  }
  const semer = (p: PlantInfo, have: number, cost: number) =>
    void seul(async () => {
      if (carre === null) return
      const cle = `graines:${p.key}`
      if (!have) {
        // (la question d'abord : la liste ne pâlit pas derrière la fenêtre)
        if (!(await confirmer({ title: `Semer${N}: ${p.surnom.toLowerCase()}`, message: `L’achat coûte ${cost} étoiles de la famille. Les graines seront semées dans le ${CARRES[carre].nom}.`, confirm: 'Acheter et semer' }))) return
        setEnCours(true)
        if (!(await run((a) => a.buyItem(family.id, cle)))) return
      }
      setEnCours(true)
      if (!(await run((a) => a.plant(family.id, carre, p.key)))) return
      success()
      onClose()
      onPlante(p)
    })
  return (
    <Sheet title="Sachet de graines" onClose={() => { if (!verrou.current) onClose() }} tall>
      <p className="mb-3 pt-1 text-center text-note text-brume">
        {!ouvert ? `Le potager s’ouvre à ${palier} étoiles. Voici ce qu’on y sèmera.` : carre === null ? 'Les trois carrés sont plantés. Une récolte, et on sème à nouveau.' : `À semer dans le ${CARRES[carre].nom}`}
      </p>
      {ouvert && pousse && (
        <button type="button" disabled={enCours}
          onClick={() => {
            if (!engrais) return onShop('superette', { article: 'engrais', retour: 'Retour au potager' })
            void seul(async () => {
              setEnCours(true)
              if (!(await run((a) => a.fertilize(family.id)))) return
              success()
              onClose()
              onEngrais()
            })
          }}
          className="presse mb-3 flex w-full items-center gap-3 rounded-[20px] bg-[#E1F2E6] p-2.5 pr-3 text-left">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-white"><Art name="shop-engrais" size={42} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sous font-bold leading-tight">Engrais{engrais ? <span className="font-semibold text-vert-fonce"> · {engrais} en stock</span> : null}</span>
            <span className="mt-0.5 block text-note leading-snug text-brume">Tout grandit d’un cran, tout de suite</span>
          </span>
          <span className="shrink-0 rounded-full bg-white px-3.5 py-2 text-note font-bold text-vert-fonce">{engrais ? 'Utiliser' : 'Acheter'}</span>
        </button>
      )}
      <ul className="space-y-2.5 pb-1">
        {PLANTS.map((p) => {
          const article = shopItem(`graines:${p.key}`)
          if (!article) return null
          const have = stock[`graines:${p.key}`] ?? 0
          const cost = article.cost
          const court = Math.max(0, cost - family.stars)
          // une variété pas encore ouverte (sauf s'il en reste au placard) : on sait combien de récoltes il faut
          const encore = have ? 0 : encorePour(p, total)
          const gris = encore > 0
          return (
            <li key={p.key} className={`flex items-center gap-3 rounded-[20px] p-2.5 pr-3 ${gris ? 'bg-neutre' : 'bg-carte shadow-carte'}`}>
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-doux">
                <Art name={p.key} size={46} className={gris ? 'opacity-50 grayscale' : ''} />
                {gris && <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-white text-brume shadow-[0_1px_3px_rgba(29,26,43,0.2)]" aria-hidden="true"><Lock size={11} strokeWidth={2.8} /></span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sous font-bold leading-tight">{p.surnom}</span>
                <span className="mt-0.5 block text-note leading-snug text-brume">{gris ? `S’ouvre dans ${encore} récolte${encore > 1 ? 's' : ''}` : `${p.ripe} arrosages${have ? ` · ${have} en stock` : ''}`}</span>
                {!gris && <span className="mt-1 inline-block rounded-full bg-[#E1F2E6] px-2 py-px text-mini font-bold text-vert-fonce"><Pictos taille={14}>{PANIER_ACTIF && p.pour ? `+${p.reward} ★ · à ${p.pour === 'compagnon' ? 'offrir' : 'cuisiner'}` : `Récolte${N}: +${p.reward} ★`}</Pictos></span>}
              </span>
              {peut && !gris && (court && !have ? (
                <span className="shrink-0 text-right text-mini font-bold leading-tight text-brume">Encore<br /><Pictos taille={14}>{`${court} ★`}</Pictos></span>
              ) : (
                <button type="button" disabled={enCours} onClick={() => semer(p, have, cost)} aria-label={have ? `Planter ${p.surnom}` : `Acheter et planter ${p.surnom} : ${cost} étoiles`}
                  className="presse flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-vert-fonce px-3.5 text-note font-bold text-white disabled:opacity-60">
                  Planter{!have && <span className="flex items-center gap-0.5 tabular-nums"> · {cost} <Art name="picto-etoile" size={14} /></span>}
                </button>
              ))}
            </li>
          )
        })}
      </ul>
      <button type="button" disabled={enCours} onClick={() => (onClose(), onShop('superette'))} className="presse mx-auto mt-2 block min-h-11 px-3 text-note font-bold text-teinte-fonce">Voir la supérette</button>
    </Sheet>
  )
}

/** Le panier : ce qu'on a récolté ; des idées de recettes avec ; et la collection (Elisa, 3 déc.), qui s'ouvre au fil
 *  des récoltes. */
function PanierSheet({ recoltes, total, onClose, onRecettes, onOffert }: { recoltes: Record<string, number>; total: number; onClose: () => void; onRecettes?: (p: PlantInfo) => void; onOffert: (p: PlantInfo) => void }) {
  const { state, run } = useHome()
  const { pet, family, stock } = state
  const [enCours, setEnCours] = useState<string | null>(null)
  const panier = lePanier(stock)
  const suite = prochaineVariete(total)
  const cultives = PLANTS.filter((p) => recoltes[p.key]).length
  const cuisinables = PLANTS.filter((p) => recoltes[p.key] && CHERCHE[p.key])
  // la ligne disparaît avec son dernier légume : un deuxième toucher ne doit pas tomber sur celle d'en dessous
  const fini = useRef(0)
  const utiliser = async (p: PlantInfo, ou: DOMRect) => {
    if (enCours || Date.now() - fini.current < 900) return
    setEnCours(p.key)
    try {
      if (!(await run((a) => a.utiliserRecolte(family.id, p.key)))) return
      fini.current = Date.now()
      success()
      petille(ou)
      if (p.pour === 'compagnon') {
        if (pet) jouer(sonCompagnon(pet.species), 0.8)
        onOffert(p)
      } else jouer('etoiles')
    } finally {
      setEnCours(null)
    }
  }
  return (
    <Sheet title="Notre panier" onClose={onClose} tall={total > 0}>
      {PANIER_ACTIF && panier.length > 0 && (
        <ul className="mb-5 space-y-2.5">
          {panier.map(({ plante: p, n }) => (
            <li key={p.key} className="flex items-center gap-3 rounded-[20px] bg-carte p-2.5 pr-3 shadow-carte">
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-doux"><Art name={p.key} size={46} /><span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-teinte px-1 text-[11.5px] font-extrabold text-white"><Nombre n={n} /></span></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sous font-bold leading-tight">{p.surnom}</span>
                <span className="mt-0.5 block text-note text-vert-fonce"><Pictos>{p.pour === 'cuisine' ? `+${GAIN_PANIER.etoiles} ★ pour la maison` : pet ? `+${GAIN_PANIER.amour} ♥ pour ${pet.name}` : 'Pour votre futur compagnon'}</Pictos></span>
              </span>
              {(p.pour === 'cuisine' || pet) && (
                <button type="button" disabled={!!enCours} onClick={(e) => void utiliser(p, e.currentTarget.getBoundingClientRect())} className={`presse min-h-11 shrink-0 rounded-full px-3.5 text-note font-bold disabled:opacity-60 ${p.pour === 'compagnon' ? 'bg-[#FDE8EF] text-[#B23368]' : 'bg-teinte-doux text-teinte-fonce'}`}>{p.pour === 'compagnon' ? 'Offrir' : 'Cuisiner'}</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!total ? (
        <div className="flex flex-col items-center pb-2 text-center">
          <PanierIcon size={92} />
          <p className="mt-1 font-rond text-titre3">Il attend sa première récolte</p>
          <p className="mt-1 max-w-[280px] text-note text-brume">Semez, arrosez chaque jour, et récoltez quand c’est mûr.</p>
        </div>
      ) : (
        <>
          {onRecettes && cuisinables.length > 0 && (
            <section aria-labelledby="panier-recettes" className="mb-5">
              <h3 id="panier-recettes" className="mb-2 px-1 font-rond text-titre3">Des recettes avec</h3>
              <div className="flex flex-wrap gap-2">
                {cuisinables.map((p) => (
                  <button key={p.key} type="button" onClick={() => (tap(), onRecettes(p))} className="presse flex min-h-11 items-center gap-1.5 rounded-full bg-carte pl-2 pr-3 text-note font-bold shadow-carte">
                    <Art name={p.key} size={28} /> {p.name} <ChevronRight size={15} strokeWidth={2.6} className="text-pale" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          )}
          <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
            <h3 className="font-rond text-titre3">Notre collection</h3>
            <span className="shrink-0 text-note font-semibold tabular-nums text-brume">{cultives}/{PLANTS.length}</span>
          </div>
          <ul className="grid grid-cols-3 gap-2.5">
            {PLANTS.map((p) => {
              const n = recoltes[p.key] ?? 0
              const encore = encorePour(p, total)
              return (
                <li key={p.key} className={`relative flex flex-col items-center rounded-[18px] px-1 pb-2.5 pt-2 text-center ${n ? 'bg-carte shadow-carte' : 'bg-neutre'}`}>
                  <span className="relative block">
                    <Art name={p.key} size={52} className={n ? '' : 'opacity-45 grayscale'} />
                    {!n && encore > 0 && <span className="absolute -bottom-0.5 -right-1 grid h-5 w-5 place-items-center rounded-full bg-white text-brume shadow-[0_1px_3px_rgba(29,26,43,0.2)]" aria-hidden="true"><Lock size={11} strokeWidth={2.8} /></span>}
                  </span>
                  <span className={`mt-1 text-note font-semibold leading-tight ${n ? 'text-encre' : 'text-encre/70'}`}>{p.name}</span>
                  <span className={`mt-0.5 text-mini leading-tight ${n ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>{n ? `Récolté ×${n}` : encore > 0 ? `Dans ${encore} récolte${encore > 1 ? 's' : ''}` : 'À cultiver'}</span>
                </li>
              )
            })}
          </ul>
          {suite && <p className="mt-2.5 px-1 text-note text-brume">Encore {suite.encore} récolte{suite.encore > 1 ? 's' : ''} pour semer{N}: {suite.plante.surnom.toLowerCase()}.</p>}
        </>
      )}
    </Sheet>
  )
}

/** Comment ça marche : les règles, en quelques lignes. */
function AstucesSheet({ nom, palier, onClose }: { nom: string | null; /** pas encore ouvert */ palier: number; onClose: () => void }) {
  const astuces: { icone: ReactNode; titre: string; texte: string; fond: string }[] = [
    ...(palier ? [{ icone: <Art name="picto-etoile" size={34} />, titre: `À ${palier} étoiles, il s’ouvre`, texte: 'Les étoiles se gagnent en famille. Les trois carrés s’ouvrent d’un coup.', fond: '#FFF4DD' }] : []),
    { icone: <Arrosoir size={36} />, titre: 'Un arrosage par jour, chacun', texte: 'Il profite aux trois carrés, et rapporte 1 étoile à la maison.', fond: '#E4F3FF' },
    { icone: <Art name="plant-pousse" size={36} />, titre: 'Tous ensemble : pousse ×2', texte: 'Le jour où toute la famille arrose, tout grandit deux fois plus.', fond: '#E1F2E6' },
    { icone: <Art name="carotte" size={36} />, titre: 'C’est mûr ? Récoltez', texte: 'De 8 à 22 étoiles selon la plante. Et chaque récolte rapproche d’une nouvelle variété.', fond: '#FFEBDD' },
    ...(PANIER_ACTIF ? [{ icone: <PanierIcon size={36} plein />, titre: 'Le panier', texte: `Offrez carottes et fraises à ${nom ?? 'votre compagnon'} (+${GAIN_PANIER.amour} ♥), cuisinez le reste (+${GAIN_PANIER.etoiles} ★).`, fond: '#FDE8EF' }] : []),
    { icone: <Art name="shop-engrais" size={34} />, titre: 'Pressés ?', texte: 'Un peu d’engrais, dans « Graines », et tout grandit d’un cran.', fond: '#EFE8FC' },
  ]
  return (
    <Sheet title="Les astuces du jardinier" onClose={onClose}>
      <ul className="space-y-2.5 pb-1">
        {astuces.map((x) => (
          <li key={x.titre} className="flex items-center gap-3 rounded-[20px] bg-carte p-3 shadow-carte">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[15px]" style={{ background: x.fond }} aria-hidden="true">{x.icone}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sous font-bold leading-tight">{x.titre.replace(/ ([?:])/g, ' $1')}</span>
              <span className="mt-0.5 block text-note leading-snug text-brume"><Pictos>{x.texte}</Pictos></span>
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
