import { sens } from '../langues/parole'
import { Check, Lock, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { looksPour, SHOP, type LookBoutique, type ShopItem } from '../lib/data'
import { success, tap } from '../lib/haptic'
import { enlever, encodeLook, lookOf, mettre, mettreTenue, placeDe, portes, toutEnlever, type Look } from '../lib/look'
import { persoOf } from '../lib/persos'
import { rebond } from '../lib/rebond'
import { useHome } from '../lib/store'
import type { NomGeste } from '../lib/gestesPersos'
import { Character, prechargerHabits } from './Character'
import { PersoVivant } from './PersoVivant'
import { Art, confirmerAchat } from './ui'
import './boutique.css'

// La boutique de la famille (22 déc. 2026, Elisa : « partie mode »).
//   • la cabine, en haut, montre son personnage en pied : on y essaie une pièce, plusieurs, ou un look entier ;
//   • la Collection 2026 : des tenues complètes, portées par SON personnage ;
//   • puis les rayons, avec un filtre.
// Rien ne s'achète sans l'avoir vu sur soi, et on n'achète jamais deux fois une pièce qu'on a déjà.

const nomDe = (i: ShopItem) => i.key.slice('mode:'.length)
const ARTICLES = SHOP.filter((i) => i.shop === 'boutique')
const article = (acc: string) => ARTICLES.find((i) => nomDe(i) === acc)

const RAYONS: { k: string; label: string; groupe?: string }[] = [
  { k: 'tout', label: 'Tout' },
  { k: 'vestes', label: 'Vestes', groupe: 'Manteaux et vestes' },
  { k: 'hauts', label: 'Hauts', groupe: 'Hauts' },
  { k: 'bas', label: 'Bas', groupe: 'Bas' },
  { k: 'robes', label: 'Robes', groupe: 'Robes et salopettes' },
  { k: 'chaussures', label: 'Chaussures', groupe: 'Chaussures' },
  { k: 'chapeaux', label: 'Chapeaux', groupe: 'Chapeaux' },
  { k: 'accessoires', label: 'Accessoires', groupe: 'Accessoires' },
  { k: 'amoi', label: 'À moi' },
]
const GROUPES = RAYONS.flatMap((r) => (r.groupe ? [r.groupe] : []))

const etoilesDe = (n: number) => `${n} étoile${n > 1 ? 's' : ''}`

/** Devant la glace, il essaie sa tenue (sans sauter : son chapeau sortirait du miroir). */
const DEVANT_LA_GLACE: NomGeste[] = ['danse', 'regarde', 'coucou', 'applaudit']

export function BoutiqueMode() {
  const { state, run } = useHome()
  const { family, owned, me } = state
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
    prechargerHabits(look, ARTICLES.filter((i) => owned.includes(i.key)).map(nomDe))
    const t = window.setTimeout(() => prechargerHabits(look, ARTICLES.map(nomDe)), 1200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [figurine, owned.length])

  // ── la cabine ──
  // l'essai est une tenue entière : ce qu'on porte, plus ce qu'on essaie sans l'avoir. Vide : on voit ce qu'on porte.
  const [essai, setEssai] = useState<{ look: Look; nom?: string } | null>(null)
  const surSoi = portes(look)
  const aMoi = (acc: string) => owned.includes(`mode:${acc}`) || surSoi.includes(acc)
  const vu = essai?.look ?? look
  const manque = portes(vu).filter((a) => !aMoi(a)).map(article).filter((i): i is ShopItem => !!i)
  const total = manque.reduce((n, i) => n + i.cost, 0)
  const assez = family.stars >= total
  /** Une nouvelle tenue dans la cabine : si tout est déjà à soi, on la porte ; sinon elle reste à l'essai. */
  const essayer = (l: Look, nom?: string) => {
    if (portes(l).every(aMoi)) {
      setEssai(null)
      porter(l)
    } else setEssai({ look: l, nom })
  }
  const toucher = (acc: string) => {
    tap()
    const porte = portes(vu).includes(acc)
    // une pièce à soi se met pour de bon, même pendant un essai
    if (aMoi(acc)) porter(porte ? enlever(look, acc) : mettre(look, acc))
    if (!aMoi(acc) || essai) essayerSuite(porte ? enlever(vu, acc) : mettre(vu, acc))
  }
  const essayerSuite = (l: Look) => setEssai(portes(l).every(aMoi) ? null : { look: l })
  const occupe = useRef(false)
  const toutPrendre = async () => {
    if (!manque.length || occupe.current) return
    // (deux appuis d'affilée demandaient deux fois, et la deuxième disait « déjà acheté »)
    occupe.current = true
    try { await prendre() } finally { occupe.current = false }
  }
  const prendre = async () => {
    const quoi = manque.length === 1 ? manque[0].name.toLowerCase() : essai?.nom ? `le look « ${essai.nom} »` : `ces ${manque.length} pièces`
    if (!(await confirmerAchat(quoi, total))) return
    // la cabine le montre (on le garde sur soi) : pas besoin d'une bannière en haut
    const cible = vu
    for (const it of manque) if (!(await run((a) => a.buyItem(family.id, it.key)))) return
    success()
    setEssai(null)
    porter(cible)
  }

  // le personnage rebondit quand sa nouvelle tenue est prête (pas à l'ouverture)
  const scene = useRef<HTMLSpanElement>(null)
  const premier = useRef(true)
  const pret = () => {
    if (premier.current) premier.current = false
    else rebond(scene.current, 0.45)
  }

  // ── les rayons ──
  const [rayon, setRayon] = useState('tout')
  const haut = useRef<HTMLDivElement>(null)
  const choisirRayon = (k: string, el: HTMLElement) => {
    tap()
    setRayon(k)
    el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
    // plus bas dans la page : on remonte au début du rayon (la cabine reste en place)
    if ((haut.current?.getBoundingClientRect().top ?? 0) < 0) haut.current?.scrollIntoView({ block: 'start' })
  }
  const groupe = RAYONS.find((r) => r.k === rayon)?.groupe
  const sections =
    rayon === 'amoi'
      ? [{ titre: 'À moi', liste: ARTICLES.filter((i) => owned.includes(i.key)) }]
      : GROUPES.filter((g) => !groupe || g === groupe).map((g) => ({ titre: g, liste: [...ARTICLES.filter((i) => i.group === g)].sort((a, b) => +!!b.neuf - +!!a.neuf) }))
  const looks = useMemo(() => looksPour(persoOf(look).g), [look.k]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div ref={haut} />
      {/* La cabine : son personnage en pied, qui reste en haut pendant qu'on parcourt les rayons. Sa hauteur ne change
          jamais (rien ne saute quand on met ou enlève quelque chose). */}
      <div className="bm-colle">
        <div className="bm-cabine">
          <span className="bm-miroir" aria-label={manque.length ? `En aperçu : ${manque.map((i) => i.name).join(', ')}` : 'Ta tenue'}>
            <span className="bm-sol" />
            <span ref={scene} className="bm-perso">
              {/* il danse dans ce qu'il essaie (Elisa, 25 déc. : « faire bouger les personnages ») */}
              <PersoVivant look={vu} className="block w-full" echelle={1} essayage onPret={pret} vit gestes={DEVANT_LA_GLACE} premier="danse" debut={250} />
            </span>
          </span>
          <div className="flex min-w-0 flex-1 flex-col justify-center">
            <p className="text-legende font-semibold uppercase tracking-wide text-brume">{manque.length ? 'En aperçu' : 'Cabine d’essayage'}</p>
            {manque.length ? (
              <>
                <p className="mt-0.5 line-clamp-2 text-appel font-semibold">{essai?.nom ?? (manque.length === 1 ? manque[0].name : `${manque.length} pièces`)}</p>
                <span className="mt-1.5 flex items-center gap-1" aria-hidden="true">
                  {manque.slice(0, 4).map((i) => (
                    <span key={i.key} className="bm-piece"><Art name={i.art} size={26} /></span>
                  ))}
                  {manque.length > 4 && <span className="text-legende font-semibold text-brume">+{manque.length - 4}</span>}
                </span>
                {!assez && <p className="mt-1.5 text-legende text-brume">Il manque {etoilesDe(total - family.stars)}.</p>}
                <div className="mt-2 flex items-center gap-2">
                  <button disabled={!assez} onClick={() => void toutPrendre()} className={`presse bm-acheter disabled:opacity-100 ${assez ? 'bg-teinte text-white' : 'bg-remplissage text-brume'}`} aria-label={`Acheter ${manque.map((i) => i.name).join(', ')} : ${etoilesDe(total)}`}>
                    Acheter {assez ? <Art name="picto-etoile" size={16} /> : <Lock size={12} strokeWidth={2.6} />} {total}
                  </button>
                  <button onClick={() => { tap(); setEssai(null) }} aria-label="Retirer l’aperçu" className="presse grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/75 text-brume">
                    <X size={18} strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 line-clamp-3 text-sous">{surSoi.length ? 'Ta tenue du jour. Touche une pièce ou un look pour le voir en aperçu.' : 'Touche une pièce ou un look pour le voir en aperçu sur toi, avant de l’acheter.'}</p>
                {surSoi.length > 0 && (
                  <div className="mt-2">
                    <button onClick={() => { tap(); porter(toutEnlever(look)) }} className="presse h-10 rounded-full bg-white/75 px-4 text-sous font-semibold text-brume">
                      Tout enlever
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        <div className="bm-rayons" role="group" aria-label="Rayons">
          {RAYONS.filter((r) => r.k !== 'amoi' || owned.some((k) => k.startsWith('mode:'))).map((r) => (
            <button key={r.k} aria-pressed={rayon === r.k} onClick={(e) => choisirRayon(r.k, e.currentTarget)} className="presse bm-rayon">
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {rayon === 'tout' && (
        <section className="bm-collection" aria-label="Collection 2026">
          <div className="bm-titre">
            <h2>Collection 2026</h2>
            <p>Des looks entiers, portés par toi</p>
          </div>
          <div className="bm-defile">
            {looks.map((l, i) => (
              <CarteLook key={l.nom} l={l} teinte={i % 5} base={look} aMoi={aMoi} actif={essai?.nom === l.nom || (!essai && l.pieces.every((p) => surSoi.includes(p)))} onChoisir={() => { tap(); essayer(mettreTenue(look, l.pieces), l.nom) }} />
            ))}
          </div>
        </section>
      )}

      {sections.map((s) => (
        <section key={s.titre}>
          <p className="entete mt-3 px-1!">{s.titre}</p>
          <div className="grid grid-cols-3 gap-2.5">
            {s.liste.map((it) => (
              <Article key={it.key} it={it} look={look} aLui={owned.includes(it.key)} porte={surSoi.includes(nomDe(it))} alEssai={!!essai && !aMoi(nomDe(it)) && portes(vu).includes(nomDe(it))} etoiles={family.stars} onToucher={() => toucher(nomDe(it))} />
            ))}
          </div>
        </section>
      ))}
    </>
  )
}

/** Un look de la collection, porté par son personnage. Dessiné seulement quand il approche de l'écran. */
function CarteLook({ l, teinte, base, aMoi, actif, onChoisir }: { l: LookBoutique; teinte: number; base: Look; aMoi: (acc: string) => boolean; actif: boolean; onChoisir: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [vue, setVue] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setVue(true), { rootMargin: '120px 220px' })
    if (ref.current) o.observe(ref.current)
    return () => o.disconnect()
  }, [])
  const cout = l.pieces.filter((p) => !aMoi(p)).reduce((n, p) => n + (article(p)?.cost ?? 0), 0)
  const noms = l.pieces.map((p) => article(p)?.name ?? '').join(', ')
  // le chapeau et l'écharpe du moment cacheraient le look : seulement ses lunettes et ses boucles
  const porte = mettreTenue({ ...base, T: 0, C: 0, P: 0 }, l.pieces)
  return (
    <button ref={ref} onClick={onChoisir} aria-pressed={actif} className={`presse bm-look bm-look-${teinte}`} aria-label={`Look ${l.nom} : ${noms}. ${cout ? etoilesDe(cout) : sens('À toi', 'boutique')}`}>
      <b>{l.nom}</b>
      <span className="bm-look-scene">
        <span className="bm-sol" />
        {vue && <Character look={porte} still className="block w-full" />}
      </span>
      <span className="bm-look-pied">
        <span>{l.pieces.length} pièces</span>
        {cout ? (
          <span className="bm-prix"><Art name="picto-etoile" size={14} /> {cout}</span>
        ) : (
          <span className="bm-prix"><Check size={12} strokeWidth={3} /> {sens('À toi', 'boutique')}</span>
        )}
      </span>
    </button>
  )
}

function Article({ it, look, aLui, porte, alEssai, etoiles, onToucher }: { it: ShopItem; look: Look; aLui: boolean; porte: boolean; alEssai: boolean; etoiles: number; onToucher: () => void }) {
  const acc = nomDe(it)
  // ce qui se porte sur la tête ou le visage : en aperçu sur son personnage ; le reste se voit dans la cabine
  const surTete = aLui && ['T', 'Y', 'O', 'C'].includes(placeDe(acc) ?? '')
  const libelle = aLui ? (porte ? `Enlever ${it.name}` : `Porter ${it.name}`) : alEssai ? `Retirer ${it.name} de l’aperçu` : `Voir ${it.name} en aperçu, ${etoilesDe(it.cost)}`
  return (
    <button onClick={onToucher} aria-label={libelle} aria-pressed={porte || alEssai} className={`presse groupe bm-article ${porte || alEssai ? 'ring-2 ring-teinte' : ''}`}>
      {it.neuf && !aLui && <span className="bm-neuf">Nouveau</span>}
      {surTete ? (
        <span className="block h-[72px] w-[72px] overflow-hidden rounded-[18px] bg-remplissage">
          <Character look={mettre(look, acc)} bust still className="block h-full w-full" />
        </span>
      ) : (
        <Art name={it.art} size={72} />
      )}
      <span className="mt-1.5 flex min-h-[32px] items-center text-legende font-medium"><span className="line-clamp-2">{it.name}</span></span>
      {aLui ? (
        <span className={`bm-etat ${porte ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}>{porte ? <><Check size={13} strokeWidth={3} /> Porté</> : 'Porter'}</span>
      ) : alEssai ? (
        <span className="bm-etat bg-teinte text-white"><Check size={13} strokeWidth={3} /> En aperçu</span>
      ) : (
        <span className="bm-etat bg-remplissage text-encre">{etoiles >= it.cost ? <Art name="picto-etoile" size={15} /> : <Lock size={11} strokeWidth={2.6} />} {it.cost}</span>
      )}
    </button>
  )
}
