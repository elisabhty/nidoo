import { Check, Lock } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { FOOD, SHOP, shopItem, type Shop, type ShopItem } from '../lib/data'
import { success, tap } from '../lib/haptic'
import { enlever, encodeLook, lookOf, mettre, placeDe, portes, toutEnlever, type Look } from '../lib/look'
import { useHome } from '../lib/store'
import { BagIcon } from './care'
import { Character, prechargerHabits } from './Character'
import { StarsPill } from './compagnon'
import { PetFigure } from './pet'
import { StarsSheet } from './stars'
import { Art, Btn, confirmerAchat, Page, Segments, Nombre } from './ui'
import { Pictos } from './gains'

// Le centre commercial : la supérette (ce qui se mange et ce qui se sème), l'animalerie
// (le coin, les jeux et les vêtements du compagnon) et la boutique (les accessoires de la famille).
// Tout s'achète avec les étoiles gagnées ensemble.

export type AchatCible = {
  article: 'croquettes' | 'friandises' | 'engrais'
  retour: string
}

export function CentrePage({ onClose, start = 'superette', achat }: { onClose: () => void; start?: Shop; achat?: AchatCible }) {
  const [shop, setShop] = useState<Shop>(start)
  const [cible, setCible] = useState(achat)
  if (cible) return <ArticleSuperette achat={cible} onClose={onClose} onBrowse={() => setCible(undefined)} />
  return (
    <Page title="Les boutiques" onClose={onClose} trailing={<StarsPill />}>
      <div className="px-4">
        <div className="boutiques-intro">
          <img src="./art/centre-commercial.webp" alt="" width={112} height={68} className="boutiques-illustration object-contain" />
          <p className="min-w-0 text-note font-semibold leading-snug">Utilise les étoiles de la famille à la supérette, à l’animalerie ou pour habiller ton personnage.</p>
        </div>
        <div className="mt-4">
          <Segments passage
            value={shop}
            onChange={(v) => {
              tap()
              setShop(v)
            }}
            options={[
              { key: 'superette', label: 'Supérette' },
              { key: 'animalerie', label: 'Animalerie' },
              { key: 'boutique', label: 'Vêtements' },
            ]}
          />
        </div>
        {shop === 'superette' ? <Superette /> : shop === 'animalerie' ? <Animalerie /> : <Boutique />}
      </div>
    </Page>
  )
}

function useBuy() {
  const { state, run } = useHome()
  return async (it: ShopItem, nom = it.name.toLowerCase()) => {
    if (!(await confirmerAchat(nom, it.cost))) return false
    // pas de bannière en haut (Elisa) : le placard qui se remplit, l'article qui rebondit et les étoiles qui se comptent
    // le disent sur place
    const ok = !!(await run((a) => a.buyItem(state.family.id, it.key)))
    if (ok) success()
    return ok
  }
}

function useBuyFood() {
  const { state, run } = useHome()
  return async () => {
    if (!(await confirmerAchat('un sac de croquettes', FOOD.cost))) return false
    const ok = !!(await run((a) => a.buyFood(state.family.id)))
    if (ok) success()
    return ok
  }
}

function ArticleSuperette({ achat, onClose, onBrowse }: { achat: AchatCible; onClose: () => void; onBrowse: () => void }) {
  const { state: { family, stock } } = useHome()
  const acheter = useBuy()
  const acheterCroquettes = useBuyFood()
  const [enCours, setEnCours] = useState(false)
  const [voirEtoiles, setVoirEtoiles] = useState(false)
  const verrou = useRef(false)
  const croquettes = achat.article === 'croquettes'
  const produit = croquettes ? undefined : shopItem(achat.article)
  const cout = produit?.cost ?? FOOD.cost
  const nom = produit?.name ?? 'Sac de croquettes'
  const reserve = croquettes ? family.food : stock[achat.article] ?? 0
  const manque = Math.max(0, cout - family.stars)

  async function commander() {
    if (verrou.current || reserve || manque) return
    verrou.current = true
    setEnCours(true)
    try {
      if (produit) await acheter(produit, achat.article === 'engrais' ? 'de l’engrais' : 'des friandises')
      else await acheterCroquettes()
    } finally {
      verrou.current = false
      setEnCours(false)
    }
  }

  return (
    <Page title="La supérette" onClose={() => { if (!verrou.current) onClose() }} trailing={<StarsPill />}>
      <div className="px-4">
        <section className="groupe border border-trait bg-carte p-4" aria-labelledby="article-superette">
          <div className="flex items-center gap-3">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-groupe bg-[#f9ece0]">
              {produit ? <Art name={produit.art} size={48} /> : <BagIcon size={52} />}
            </span>
            <div className="min-w-0">
              <h2 id="article-superette" className="font-rond text-titre3">{nom}</h2>
              <p className="mt-0.5 text-note text-brume"><Pictos>{produit?.text ?? `${FOOD.meals} repas pour le compagnon et les oiseaux`}</Pictos></p>
            </div>
          </div>
          {reserve > 0 ? (
            <div className="mt-4">
              <p role="status" className="mb-2 flex items-center gap-2 text-sous font-bold text-vert-fonce">
                <Check size={18} aria-hidden="true" /> {croquettes ? <span><Nombre n={reserve} /> repas dans le placard</span> : 'Disponible dans le placard'}
              </p>
              <Btn onClick={onClose}>{achat.retour}</Btn>
            </div>
          ) : manque ? (
            <div className="mt-4">
              <p className="text-sous font-semibold">{cout} étoiles · Il manque {manque} étoile{manque > 1 ? 's' : ''}.</p>
              <Btn kind="gris" className="mt-2" onClick={() => setVoirEtoiles(true)}>Comment gagner des étoiles ?</Btn>
            </div>
          ) : (
            <Btn className="mt-4" onClick={() => void commander()} disabled={enCours}>
              {enCours ? 'Achat en cours…' : `Acheter · ${cout} étoiles`}
            </Btn>
          )}
        </section>
        <Btn kind="gris" className="mt-3" onClick={onBrowse} disabled={enCours}>Voir toute la supérette</Btn>
        {!reserve && <Btn kind="gris" className="mt-2" onClick={onClose} disabled={enCours}>{achat.retour}</Btn>}
      </div>
      {voirEtoiles && <StarsSheet onClose={() => setVoirEtoiles(false)} />}
    </Page>
  )
}

/** Le prix, qui achète : une fois l'achat fait, « −15 ★ » monte du bouton (les étoiles qu'on vient de dépenser). */
function Price({ cost, can, onClick, label }: { cost: number; can: boolean; onClick: () => unknown; label: string }) {
  const [depense, setDepense] = useState(0)
  return (
    <span className="relative shrink-0">
      <button
        disabled={!can}
        onClick={async () => {
          if ((await onClick()) === true) setDepense(Date.now())
        }}
        aria-label={label}
        className={`presse flex min-h-11 items-center gap-1 rounded-full px-3 text-sous font-semibold disabled:opacity-100 ${can ? 'bg-teinte text-white' : 'bg-remplissage text-brume'}`}
      >
        {can ? <Art name="picto-etoile" size={16} /> : <Lock size={12} strokeWidth={2.6} />} {cost}
      </button>
      {depense > 0 && (
        <span key={depense} className="gain-monte flex items-center gap-0.5 rounded-full bg-carte/95 px-1.5 font-rond text-sous font-bold text-teinte-fonce" style={{ bottom: 'auto', top: '8%' }} aria-hidden="true">
          −{cost} <Art name="picto-etoile" size={14} />
        </span>
      )}
    </span>
  )
}

// ───────── La supérette ─────────

function Superette() {
  const { state } = useHome()
  const { family, stock } = state
  const buy = useBuy()
  const buyFood = useBuyFood()
  const groups = [...new Set(SHOP.filter((i) => i.shop === 'superette').map((i) => i.group))]
  const canFood = family.stars >= FOOD.cost && family.food <= FOOD.max - FOOD.meals
  return (
    <>
      <p className="entete mt-5 px-1!">Pour les animaux</p>
      <div className="groupe boutique-liste">
        <Line
          art={<BagIcon size={46} empty={family.food === 0} />}
          name="Sac de croquettes"
          text={`${FOOD.meals} repas · pour le compagnon et les oiseaux`}
          have={family.food ? <>Il en reste <Nombre n={family.food} /></> : 'Le placard est vide'}
          n={family.food}
          price={
            <Price
              cost={FOOD.cost}
              can={canFood}
              label={`Acheter un sac de croquettes : ${FOOD.cost} étoiles`}
              onClick={() => buyFood()}
            />
          }
        />
        {SHOP.filter((i) => i.group === 'Pour le compagnon').map((it) => (
          <Line key={it.key} art={<Art name={it.art} size={48} />} name={it.name} text={it.text ?? ''} have={stock[it.key] ? <>Dans le placard : <Nombre n={stock[it.key]} /></> : undefined} n={stock[it.key] ?? 0} price={<Price cost={it.cost} can={family.stars >= it.cost} label={`Acheter ${it.name} : ${it.cost} étoiles`} onClick={() => buy(it)} />} last />
        ))}
      </div>
      {groups
        .filter((g) => g !== 'Pour le compagnon')
        .map((g) => (
          <div key={g}>
            <p className="entete mt-5 px-1!">{g}</p>
            <div className="groupe boutique-liste">
              {SHOP.filter((i) => i.group === g).map((it, n, list) => (
                <Line
                  key={it.key}
                  art={<Art name={it.art} size={48} />}
                  name={it.name}
                  text={it.text ?? ''}
                  have={stock[it.key] ? <>Dans le placard : <Nombre n={stock[it.key]} /></> : undefined}
                  n={stock[it.key] ?? 0}
                  price={<Price cost={it.cost} can={family.stars >= it.cost} label={`Acheter ${it.name} : ${it.cost} étoiles`} onClick={() => buy(it)} />}
                  last={n === list.length - 1}
                />
              ))}
            </div>
          </div>
        ))}
    </>
  )
}

function Line({ art, name, text, have, n, price, last }: { art: React.ReactNode; name: string; text: string; have?: React.ReactNode; /** combien on en a : l'article rebondit quand ça change */ n?: number; price: React.ReactNode; last?: boolean }) {
  const ouverture = useRef(n)
  return (
    <div className="flex items-center gap-3 pl-3">
      <span key={n} className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center ${n !== ouverture.current ? 'anim-essai' : ''}`}>{art}</span>
      <div className={`flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3 ${last ? '' : 'border-b border-trait'}`}>
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word text-corps font-bold leading-tight">{name}</p>
          <p className="mt-0.5 wrap-break-word text-note leading-snug text-brume"><Pictos>{text}</Pictos></p>
          {have && <p className="text-legende font-semibold text-vert-fonce">{have}</p>}
        </div>
        {price}
      </div>
    </div>
  )
}

// ───────── L'animalerie ─────────

/** Ce qui se voit sur lui ou à côté de lui, et s'essaie donc dans la cabine : ses habits, son coin, sa gamelle. */
const sEssaie = (key: string) => key.startsWith('habit:') || key.startsWith('lit:') || key.startsWith('gamelle:')

function Animalerie() {
  const { state, run } = useHome()
  const { family, owned, pet } = state
  const buy = useBuy()
  const groups = [...new Set(SHOP.filter((i) => i.shop === 'animalerie').map((i) => i.group))]
  // la cabine, comme pour les vêtements (Elisa, 4 déc. : « pareil pour les habits des animaux ») : ce qu'on essaie
  // sans l'avoir, montré sur lui avant de dépenser les étoiles de la famille
  const [essai, setEssai] = useState<string | null>(null)
  const essaye = pet && essai && !owned.includes(essai) ? SHOP.find((i) => i.key === essai) ?? null : null
  const habiller = (outfit: string | null, bed: string | null) => {
    if (!pet) return Promise.resolve(false)
    return run(
      (a) => a.dressPet(family.id, { outfit, bed, name: pet.name }),
      undefined,
      (s) => (s.pet ? { ...s, pet: { ...s.pet, outfit, bed } } : s),
    )
  }
  const wear = (it: ShopItem) => {
    if (!pet) return
    tap()
    setEssai(null)
    const outfit = it.key.startsWith('habit:') ? (pet.outfit === it.key ? null : it.key) : pet.outfit
    const bed = it.key.startsWith('lit:') ? (pet.bed === it.key ? null : it.key) : pet.bed
    void habiller(outfit, bed)
  }
  const acheter = async (it: ShopItem) => {
    if (!pet) return
    if (!(await confirmerAchat(it.name.toLowerCase(), it.cost))) return
    // acheté : il le garde (l'habit sur lui, le coin installé) ; la cabine le montre, pas besoin d'une bannière
    const outfit = it.key.startsWith('habit:') ? it.key : pet.outfit
    const bed = it.key.startsWith('lit:') ? it.key : pet.bed
    const fait = await run(
      async (a) => {
        await a.buyItem(family.id, it.key)
        if (outfit !== pet.outfit || bed !== pet.bed) await a.dressPet(family.id, { outfit, bed, name: pet.name })
      },
      undefined,
    )
    if (!fait) return
    success()
    setEssai(null)
  }
  // les images des habits et des coins arrivent d'avance, pour que l'essai s'affiche tout de suite
  useEffect(() => {
    const t = window.setTimeout(() => {
      for (const it of SHOP) if (it.shop === 'animalerie' && sEssaie(it.key) && !it.key.startsWith('gamelle:')) new Image().src = `./art/${it.key.replace(':', '-')}.webp`
    }, 400)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <>
      {pet ? (
        <CabineAnimal
          pet={pet}
          essaye={essaye}
          gold={owned.includes('gamelle:or')}
          etoiles={family.stars}
          onBuy={(it) => void acheter(it)}
          onStop={() => {
            tap()
            setEssai(null)
          }}
          onUndress={() => {
            tap()
            void habiller(null, pet.bed)
          }}
        />
      ) : (
        <p className="mt-4 px-1 text-sous text-brume">Vous n’avez pas encore de compagnon : tout ce que vous achetez ici l’attendra.</p>
      )}
      {groups.map((g) => (
        <div key={g}>
          <p className={`entete px-1! ${pet ? 'mt-3' : 'mt-5'}`}>{g}</p>
          <div className="grid grid-cols-3 gap-2.5">
            {SHOP.filter((i) => i.group === g).map((it) => {
              const mine = owned.includes(it.key)
              const worn = !!pet && (pet.outfit === it.key || pet.bed === it.key)
              const wearable = it.key.startsWith('habit:') || it.key.startsWith('lit:')
              const alEssai = essaye?.key === it.key
              // toucher l'image : le lui mettre (si on l'a) ou l'essayer dans la cabine (sinon)
              const essayable = !!pet && sEssaie(it.key) && (!mine || wearable)
              const image = <Art name={it.art} size={58} className={!mine && family.stars < it.cost ? 'opacity-55' : ''} />
              return (
                <div key={it.key} className={`groupe flex flex-col items-center px-1.5 pb-2.5 pt-3 text-center shadow-carte ${worn || alEssai ? 'ring-2 ring-teinte' : ''}`}>
                  {essayable ? (
                    <button
                      onClick={() => {
                        if (mine) return wear(it)
                        tap()
                        setEssai(alEssai ? null : it.key)
                      }}
                      className="presse block"
                      aria-label={
                        mine
                          ? worn
                            ? it.key.startsWith('lit:')
                              ? `Ranger ${it.name}`
                              : `Enlever ${it.name} à ${pet!.name}`
                            : it.key.startsWith('lit:')
                              ? `Installer ${it.name}`
                              : `Mettre ${it.name} à ${pet!.name}`
                          : alEssai
                            ? `Ne plus essayer ${it.name}`
                            : `Essayer ${it.name} sur ${pet!.name}`
                      }
                    >
                      {image}
                    </button>
                  ) : (
                    image
                  )}
                  <span className="mt-1.5 line-clamp-2 flex min-h-[32px] items-center text-legende font-medium">{it.name}</span>
                  {mine ? (
                    wearable && pet ? (
                      <button onClick={() => wear(it)} className={`presse mt-1.5 flex h-[26px] items-center gap-1 rounded-full px-2.5 text-legende font-semibold ${worn ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>
                        {worn ? (
                          <>
                            <Check size={13} strokeWidth={3} /> {it.key.startsWith('lit:') ? 'Son coin' : 'Porté'}
                          </>
                        ) : it.key.startsWith('lit:') ? (
                          'Installer'
                        ) : (
                          'Lui mettre'
                        )}
                      </button>
                    ) : (
                      <span className="mt-1.5 flex h-[26px] items-center gap-1 rounded-full bg-remplissage px-2.5 text-legende font-semibold text-brume">
                        <Check size={13} strokeWidth={3} /> À vous
                      </span>
                    )
                  ) : (
                    <button
                      disabled={family.stars < it.cost}
                      onClick={() => void (pet && sEssaie(it.key) ? acheter(it) : buy(it))}
                      className={`presse mt-1.5 flex h-[26px] items-center gap-1 rounded-full px-2.5 text-legende font-semibold disabled:opacity-100 ${family.stars >= it.cost ? 'bg-teinte text-white' : 'bg-remplissage text-brume'}`}
                      aria-label={`${it.name} : ${it.cost} étoiles`}
                    >
                      {family.stars >= it.cost ? <Art name="picto-etoile" size={15} /> : <Lock size={11} strokeWidth={2.6} />} {it.cost}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </>
  )
}

/** La cabine de l'animalerie : le compagnon dans son coin, avec ce qu'on essaie sur lui (l'habit, le coin ou la gamelle
 *  dorée), et qui reste en haut pendant qu'on parcourt les rayons. Même carte que celle des vêtements, même hauteur. */
function CabineAnimal({ pet, essaye, gold, etoiles, onBuy, onStop, onUndress }: {
  pet: NonNullable<ReturnType<typeof useHome>['state']['pet']>
  essaye: ShopItem | null
  gold: boolean
  etoiles: number
  onBuy: (it: ShopItem) => void
  onStop: () => void
  onUndress: () => void
}) {
  const outfit = essaye?.key.startsWith('habit:') ? essaye.key : pet.outfit
  const bed = essaye?.key.startsWith('lit:') ? essaye.key : pet.bed
  const gamelle = gold || !!essaye?.key.startsWith('gamelle:')
  const habit = pet.outfit ? shopItem(pet.outfit) : null
  const grand = bed === 'lit:arbre' || bed === 'lit:niche'
  // dans son coussin ou son panier, il s'y assoit ; la niche et l'arbre à grimper se posent à côté de lui
  const dedans = bed === 'lit:coussin' || bed === 'lit:panier'
  return (
    <div className="sticky top-0 z-10 -mx-1 mt-2 px-1 pb-2 pt-2" style={{ background: 'linear-gradient(to bottom, #EFEDF5 86%, rgba(239, 237, 245, 0))' }}>
      <div className="flex h-[176px] items-stretch gap-3 overflow-hidden rounded-[24px] px-3 shadow-carte" style={{ background: 'linear-gradient(160deg, #EFE9FF 0%, #FFF4EC 100%)' }}>
        <span className="relative block w-[148px] shrink-0" aria-label={essaye ? `${pet.name} essaie : ${essaye.name}` : `${pet.name}${habit ? `, avec ${habit.name}` : ''}`} role="img">
          {bed && (
            <img
              key={bed}
              src={`./art/${bed.replace(':', '-')}.webp`}
              alt=""
              className="anim-pop absolute block"
              style={dedans ? { width: 120, left: 34, bottom: 2 } : { width: grand ? 76 : 68, left: 0, bottom: 12 }}
              draggable={false}
            />
          )}
          {!dedans && <span className="absolute bottom-3 right-1 block h-3 w-[78px] rounded-[50%] bg-black/10 blur-[3px]" aria-hidden="true" />}
          <span className="absolute right-0 block w-[104px] transition-[bottom] duration-300" style={{ bottom: dedans ? 22 : 14 }}>
            <span key={outfit ?? 'sans'} className={`block ${outfit !== pet.outfit || essaye ? 'anim-essai' : ''}`}>
              <PetFigure pet={{ species: pet.species, outfit }} yeux="cligne" className="w-full" />
            </span>
          </span>
          {gamelle && <img src="./art/shop-gamelle.webp" alt="" className="anim-pop absolute bottom-2 right-0 block w-[30px]" draggable={false} />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col justify-center py-3">
          <p className="text-legende font-semibold uppercase tracking-wide text-brume">Cabine d’essayage</p>
          {essaye ? (
            <>
              <p className="mt-1 line-clamp-2 text-appel font-semibold">{essaye.name}</p>
              <p className="mt-0.5 text-legende text-brume">À l’essai : pas encore à {pet.name}.</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  disabled={etoiles < essaye.cost}
                  onClick={() => onBuy(essaye)}
                  className={`presse flex h-9 items-center gap-1 rounded-full px-3.5 text-sous font-semibold disabled:opacity-100 ${etoiles >= essaye.cost ? 'bg-teinte text-white' : 'bg-remplissage text-brume'}`}
                  aria-label={`Acheter ${essaye.name} : ${essaye.cost} étoiles`}
                >
                  {etoiles >= essaye.cost ? <Art name="picto-etoile" size={16} /> : <Lock size={12} strokeWidth={2.6} />} {essaye.cost}
                </button>
                <button onClick={onStop} className="presse h-9 rounded-full bg-white/70 px-3.5 text-sous font-semibold text-brume">
                  Retirer
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-1 line-clamp-3 text-sous">{/* ses habits sont tous au masculin (nœud papillon, bandana, bonnet, petit pull) */}
                {habit ? `${pet.name} porte son ${habit.name.toLowerCase()}. Touche un article pour essayer autre chose.` : `Touche un habit ou un coin pour l’essayer sur ${pet.name}, même avant de l’acheter.`}</p>
              <div className="mt-2">
                <button onClick={onUndress} disabled={!pet.outfit} className="presse h-9 rounded-full bg-white/70 px-3.5 text-sous font-semibold text-brume disabled:opacity-40">
                  Enlever l’habit
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ───────── La boutique (pour la famille) ─────────

function Boutique() {
  const { state, run } = useHome()
  const { family, owned, me } = state
  const articles = SHOP.filter((i) => i.shop === 'boutique')
  const groups = [...new Set(articles.map((i) => i.group))]
  // La tenue change tout de suite à l'écran ; elle est enregistrée un instant plus tard, une seule fois pour
  // plusieurs gestes d'affilée (sinon chaque réponse du serveur ferait clignoter la figurine).
  const [locale, setLocale] = useState<Look | null>(null)
  const look = locale ?? lookOf(me.avatar, me.user_id ?? me.id)
  const dernier = useRef<Look | null>(null)
  const minuterie = useRef<number | undefined>(undefined)
  const envoyer = useRef(async () => {})
  envoyer.current = async () => {
    const l = dernier.current
    if (!l) return
    const avatar = encodeLook(l)
    await run(
      (api) => api.updateMember(me.id, { avatar }),
      undefined,
      (s) => ({ ...s, me: { ...s.me, avatar }, members: s.members.map((m) => (m.id === s.me.id ? { ...m, avatar } : m)) }),
    )
    if (dernier.current === l) {
      dernier.current = null
      setLocale(null)
    }
  }
  const porter = (l: Look) => {
    dernier.current = l
    setLocale(l)
    window.clearTimeout(minuterie.current)
    minuterie.current = window.setTimeout(() => void envoyer.current(), 450)
  }
  // en quittant la boutique, ce qui n'est pas encore enregistré part tout de suite
  useEffect(
    () => () => {
      window.clearTimeout(minuterie.current)
      void envoyer.current()
    },
    [],
  )
  // les images des habits arrivent d'avance : d'abord ceux qu'on a, puis le reste (pour l'essayage)
  const figurine = look.k
  useEffect(() => {
    const nom = (i: ShopItem) => i.key.slice('mode:'.length)
    prechargerHabits(look, articles.filter((i) => owned.includes(i.key)).map(nom))
    const t = window.setTimeout(() => prechargerHabits(look, articles.map(nom)), 1200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figurine, owned.length])
  // chaque chose a sa place (tête, haut, veste, bas, chaussures…) : on peut en porter plusieurs à la fois
  const worn = portes(look).map((a) => `mode:${a}`)
  // la cabine : ce qu'on essaie sans l'avoir (pas encore acheté), montré sur soi avant de dépenser ses étoiles
  const [essai, setEssai] = useState<string | null>(null)
  const essaye = essai && !owned.includes(essai) ? articles.find((i) => i.key === essai) ?? null : null
  const vu = essaye ? mettre(look, essaye.key.slice('mode:'.length)) : look
  // la figurine rebondit un peu quand sa tenue change (pas à l'ouverture)
  const tenue = JSON.stringify(vu)
  const tenueOuverture = useRef(tenue)
  const put = (key: string, on: boolean) => {
    tap()
    setEssai(null)
    const a = key.slice('mode:'.length)
    porter(on ? mettre(look, a) : enlever(look, a))
  }
  const toutRetirer = () => {
    tap()
    setEssai(null)
    porter(toutEnlever(look))
  }
  const acheter = async (it: ShopItem) => {
    if (!(await confirmerAchat(it.name.toLowerCase(), it.cost))) return
    // la cabine le montre (on le garde sur soi) : pas besoin d'une bannière en haut
    if (!(await run((a) => a.buyItem(family.id, it.key)))) return
    success()
    // acheté : on le garde sur soi
    setEssai(null)
    porter(mettre(look, it.key.slice('mode:'.length)))
  }
  return (
    <>
      {/* La cabine d'essayage : sa figurine en pied, bien visible, qui reste en haut pendant qu'on parcourt les rayons.
          Sa hauteur ne change jamais (rien ne saute quand on met ou enlève quelque chose). */}
      <div className="sticky top-0 z-10 -mx-1 mt-2 px-1 pb-2 pt-2" style={{ background: 'linear-gradient(to bottom, #EFEDF5 86%, rgba(239, 237, 245, 0))' }}>
        <div className="flex h-[176px] items-stretch gap-3 overflow-hidden rounded-[24px] px-3 shadow-carte" style={{ background: 'linear-gradient(160deg, #EFE9FF 0%, #FFF4EC 100%)' }}>
          {/* la figurine fait 142 px de haut dans une carte de 176 : il reste la place d'un chapeau au-dessus (il ne
              dépasse jamais de plus de 0,11 de sa hauteur, voir accPlace) et un peu d'air sous ses pieds — rien ne sort
              plus du cadre, et sa taille ne change pas quand on met ou enlève quelque chose */}
          <span className="relative block w-[108px] shrink-0 self-end pb-2.5" aria-label={essaye ? `Tu essaies : ${essaye.name}` : 'Ta tenue'}>
            <span className="absolute inset-x-3 bottom-2 block h-3 rounded-[50%] bg-black/10 blur-[3px]" />
            <span key={tenue} className={`relative mx-auto block w-[97px] ${tenue !== tenueOuverture.current ? 'anim-essai' : ''}`}>
              <Character look={vu} className="block w-full" />
            </span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col justify-center py-3">
            <p className="text-legende font-semibold uppercase tracking-wide text-brume">Cabine d’essayage</p>
            {essaye ? (
              <>
                <p className="mt-1 line-clamp-2 text-appel font-semibold">{essaye.name}</p>
                <p className="mt-0.5 text-legende text-brume">À l’essai : pas encore à toi.</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    disabled={family.stars < essaye.cost}
                    onClick={() => void acheter(essaye)}
                    className={`presse flex h-9 items-center gap-1 rounded-full px-3.5 text-sous font-semibold disabled:opacity-100 ${family.stars >= essaye.cost ? 'bg-teinte text-white' : 'bg-remplissage text-brume'}`}
                    aria-label={`Acheter ${essaye.name} : ${essaye.cost} étoiles`}
                  >
                    {family.stars >= essaye.cost ? <Art name="picto-etoile" size={16} /> : <Lock size={12} strokeWidth={2.6} />} {essaye.cost}
                  </button>
                  <button
                    onClick={() => {
                      tap()
                      setEssai(null)
                    }}
                    className="presse h-9 rounded-full bg-white/70 px-3.5 text-sous font-semibold text-brume"
                  >
                    Retirer
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 line-clamp-3 text-sous">{worn.length ? `Tu portes ${worn.length} chose${worn.length > 1 ? 's' : ''}. Tout se porte ensemble.` : 'Touche un habit pour l’essayer sur toi, même avant de l’acheter.'}</p>
                <div className="mt-2">
                  <button onClick={toutRetirer} disabled={!worn.length} className="presse h-9 rounded-full bg-white/70 px-3.5 text-sous font-semibold text-brume disabled:opacity-40">
                    Tout enlever
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {groups.map((g) => (
        <div key={g}>
          <p className="entete mt-3 px-1!">{g}</p>
          <div className="grid grid-cols-3 gap-2.5">
            {articles
              .filter((i) => i.group === g)
              .map((it) => {
                const mine = owned.includes(it.key)
                const porte = worn.includes(it.key)
                const alEssai = essaye?.key === it.key
                return (
                  <div key={it.key} className={`groupe flex flex-col items-center px-1.5 pb-2.5 pt-3 text-center shadow-carte ${porte || alEssai ? 'ring-2 ring-teinte' : ''}`}>
                    {/* toucher l'image : la mettre (si on l'a) ou l'essayer dans la cabine (sinon) */}
                    <button
                      onClick={() => {
                        if (mine) return put(it.key, !porte)
                        tap()
                        setEssai(alEssai ? null : it.key)
                      }}
                      className="presse block"
                      aria-label={mine ? (porte ? `Enlever ${it.name}` : `Porter ${it.name}`) : alEssai ? `Ne plus essayer ${it.name}` : `Essayer ${it.name}`}
                    >
                      {/* ce qui se porte sur la tête ou le visage : en aperçu sur son personnage ; le reste se voit dans la cabine */}
                      {mine && ['T', 'Y', 'O', 'C'].includes(placeDe(it.key.slice('mode:'.length)) ?? '') ? (
                        <span className="block h-[58px] w-[58px] overflow-hidden rounded-[16px] bg-remplissage">
                          <Character look={mettre(look, it.key.slice('mode:'.length))} bust still className="block h-full w-full" />
                        </span>
                      ) : (
                        <Art name={it.art} size={58} className={!mine && family.stars < it.cost ? 'opacity-55' : ''} />
                      )}
                    </button>
                    <span className="mt-1.5 line-clamp-2 flex min-h-[32px] items-center text-legende font-medium">{it.name}</span>
                    {mine ? (
                      <button onClick={() => put(it.key, !porte)} className={`presse mt-1.5 flex h-[26px] items-center gap-1 rounded-full px-2.5 text-legende font-semibold ${porte ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>
                        {porte ? (
                          <>
                            <Check size={13} strokeWidth={3} /> Porté
                          </>
                        ) : (
                          'Porter'
                        )}
                      </button>
                    ) : (
                      <button
                        disabled={family.stars < it.cost}
                        onClick={() => void acheter(it)}
                        className={`presse mt-1.5 flex h-[26px] items-center gap-1 rounded-full px-2.5 text-legende font-semibold disabled:opacity-100 ${family.stars >= it.cost ? 'bg-teinte text-white' : 'bg-remplissage text-brume'}`}
                        aria-label={`${it.name} : ${it.cost} étoiles`}
                      >
                        {family.stars >= it.cost ? <Art name="picto-etoile" size={15} /> : <Lock size={11} strokeWidth={2.6} />} {it.cost}
                      </button>
                    )}
                  </div>
                )
              })}
          </div>
        </div>
      ))}
    </>
  )
}
