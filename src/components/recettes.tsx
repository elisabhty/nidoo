import { Bookmark, Check, CheckCheck, ChevronRight, Minus, Plus, Search, Timer, UserPlus, Users, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { choc, select, success, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { qteLisible } from '../lib/courses'
import { CATEGORIES, chercherRecettes, estRapide, OCCASIONS, LES_RECETTES, PAYS, preparons, recettesDuMonde, recettesRapides, REGIONS, lignesDe, occasionsAVenir, portionsFamille, recettesDe, recettesDuMoment, service, type Categorie, type Ligne, type Occasion, type Recette } from '../lib/recettes'
import { useSauvegardees } from '../lib/recettesSauvegardees'
import { useHome } from '../lib/store'
import { Avatar, Btn, Sheet } from './ui'

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const saisonDe = (r: Recette) => (r.mois.length >= 12 ? '' : r.mois.length === 1 ? `en ${MOIS[r.mois[0] - 1]}` : `de ${MOIS[r.mois[0] - 1]} à ${MOIS[r.mois[r.mois.length - 1] - 1]}`)

/** La famille, avec l'âge de chacun (pour la taille des parts). */
export function useConvives() {
  const { state } = useHome()
  return useMemo(() => state.members.map((m) => ({ m, age: lookOf(m.avatar, m.user_id ?? m.id).a })), [state.members])
}

/** Une recette : pour combien de personnes (la famille d'office, modifiable), et tout ce qu'il faut acheter,
 *  aux bonnes quantités, dans les formats du magasin. Ce qu'on a sûrement (sel, huile, un peu de beurre) est à part. */
export function RecetteSheet({ recette, onClose, onAjouter, dejaDansLaListe }: { recette: Recette; onClose: () => void; onAjouter: (articles: { nom: string; qte: string }[]) => void; dejaDansLaListe: (nom: string) => boolean }) {
  // pour qui : toute la famille d'office ; on retire ou on remet quelqu'un, et on ajoute des invités (pour cette recette)
  const convives = useConvives()
  const { state } = useHome()
  const sauvees = useSauvegardees(state.family.id)
  const sauvee = sauvees.ids.includes(recette.id)
  const [absents, setAbsents] = useState<string[]>([])
  const [invites, setInvites] = useState(0)
  const presents = convives.filter((c) => !absents.includes(c.m.id))
  const portions = portionsFamille([...presents.map((c) => c.age), ...Array(invites).fill(0)])
  const personnes = portions.personnes
  const ratio = portions.parts / portions.personnes
  const { lignes, plats } = lignesDe(recette, personnes, ratio)
  const [bascules, setBascules] = useState<Record<string, boolean>>({})
  const coche = (l: Ligne) => bascules[l.nom] ?? (l.coche && !dejaDansLaListe(l.nom))
  const achats = lignes.filter((l) => !l.placard)
  const placard = lignes.filter((l) => l.placard)
  const choisies = lignes.filter(coche)
  const enfants = presents.some((c) => c.age > 0)
  // « Tout sélectionner » : les ronds se cochent l'un après l'autre, en vague (Elisa, 21 novembre)
  const toutCoche = lignes.every(coche)
  const [vague, setVague] = useState<{ n: number; on: boolean }>({ n: 0, on: true })
  const [touches, setTouches] = useState<string[]>([])
  const toutBasculer = () => {
    const on = !toutCoche
    if (on) success()
    else select()
    setBascules(Object.fromEntries(lignes.map((l) => [l.nom, on])))
    setVague((v) => ({ n: v.n + 1, on }))
  }

  const ligne = (l: Ligne, dernier: boolean, rang: number) => {
    const on = coche(l)
    const deja = dejaDansLaListe(l.nom)
    return (
      <button
        key={l.nom}
        type="button"
        aria-pressed={on}
        onClick={() => {
          // cocher : un petit toc ; décocher : un toc plus marqué
          if (on) choc()
          else tap()
          setBascules((b) => ({ ...b, [l.nom]: !on }))
          setTouches((t) => (t.includes(l.nom) ? t : [...t, l.nom]))
        }}
        className={`presse-ligne flex w-full items-center gap-3 pl-4 text-left transition-colors duration-300 ${on ? '' : 'bg-fond/40'}`}
      >
        <span
          key={`${vague.n}-${on}`}
          className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full transition-colors ${on ? 'coche-saut bg-teinte text-white' : `${touches.includes(l.nom) || vague.n ? 'coche-retire' : ''} ring-2 ring-inset ring-[rgba(60,56,82,0.25)]`}`}
          style={{ animationDelay: vague.n && vague.on === on ? `${rang * 40}ms` : undefined }}
        >
          {on && <Check size={13} strokeWidth={3.2} />}
        </span>
        <span className={`flex min-h-[54px] min-w-0 flex-1 items-center gap-2 py-2 pr-4 ${dernier ? '' : 'border-b border-trait'}`}>
          <span className="min-w-0 flex-1">
            <span className={`block text-corps ${on ? 'text-encre' : 'text-brume'}`}>{l.nom}</span>
            {(l.besoin || deja) && (
              <span className="block text-note text-brume">
                {l.besoin && `Recette : ${l.besoin}`}
                {deja && `${l.besoin ? ' · ' : ''}déjà dans la liste`}
              </span>
            )}
          </span>
          {l.achat && <span key={l.achat} className={`anim-pop shrink-0 rounded-full px-2.5 py-1 text-note font-bold transition-colors ${on ? 'bg-teinte-doux text-teinte-fonce' : 'bg-remplissage text-brume'}`}>{qteLisible(l.achat)}</span>}
        </span>
      </button>
    )
  }

  return (
    <Sheet
      title="Recette"
      tall
      onClose={onClose}
      footer={
        <Btn onClick={() => onAjouter(choisies.map((l) => ({ nom: l.nom, qte: l.qte })))} disabled={!choisies.length}>
          <Plus size={18} strokeWidth={2.8} /> {choisies.length ? <span>Ajouter <span key={choisies.length} className="anim-pop inline-block">{choisies.length}</span> article{choisies.length > 1 ? 's' : ''} à la liste</span> : 'Rien à ajouter'}
        </Btn>
      }
    >
      <div className="flex items-center gap-3.5 pt-1">
        <span className="anim-pop flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[22px] bg-peche-doux text-[38px]" aria-hidden="true">{recette.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="font-rond text-titre2 leading-tight">{recette.nom}</p>
          <p className="mt-0.5 text-note text-brume">
            {recette.pays[0] && PAYS[recette.pays[0]] && `${PAYS[recette.pays[0]].drapeau} ${PAYS[recette.pays[0]].label} · `}
            {CATEGORIES.find((c) => c.key === recette.cat)?.label}
            {estRapide(recette) && ' · prête en 30 min'}
            {recette.occasions.length > 0 ? ` · ${recette.occasions.map((o) => { const x = OCCASIONS.find((y) => y.key === o)!; return `${x.emoji} ${x.label}` }).join(', ')}` : saisonDe(recette) && ` · ${saisonDe(recette)}`}
          </p>
        </div>
        {/* la sauvegarder (Elisa, 30 nov.) : le marque-page se remplit d'un petit bond, elle se range dans « Sauvegardées » */}
        <button
          type="button"
          onClick={() => {
            if (sauvees.basculer(recette.id)) success()
            else tap()
          }}
          aria-pressed={sauvee}
          aria-label={sauvee ? 'Retirer des recettes sauvegardées' : 'Sauvegarder la recette'}
          className={`presse flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${sauvee ? 'bg-teinte text-white' : 'bg-teinte-doux text-teinte-fonce'}`}
        >
          <Bookmark key={String(sauvee)} size={20} strokeWidth={2.4} fill={sauvee ? 'currentColor' : 'none'} className={sauvee ? 'anim-pop' : ''} />
        </button>
      </div>

      {/* pour qui : la famille (tout le monde compte), qu'on peut retirer ou remettre, et des invités */}
      <div className="mt-4 rounded-[20px] bg-carte p-3.5 shadow-carte">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teinte-doux text-teinte-fonce">
            <Users size={18} strokeWidth={2.4} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sous font-bold">
              {absents.length || invites ? 'Pour ' : 'Pour la famille · '}
              <span key={personnes} className="anim-pop inline-block">{personnes}</span> personne{personnes > 1 ? 's' : ''}
            </p>
            <p className="text-note text-brume">{plats ? `${plats} plat${plats > 1 ? 's' : ''} de ${recette.parts} parts` : enfants ? 'Les enfants ont de plus petites parts' : 'Touche un prénom pour le retirer'}</p>
          </div>
        </div>
        {/* de la place au-dessus et au-dessous : le cercle autour de l’avatar n’est plus coupé par la bande qui défile */}
        <div className="no-bar -mx-3.5 mt-2 flex gap-2 overflow-x-auto px-3.5 py-1.5" role="group" aria-label="Qui mange">
          {convives.map(({ m }) => {
            const la = !absents.includes(m.id)
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={la}
                onClick={() => {
                  if (la && presents.length + invites <= 1) return choc()
                  select()
                  setAbsents((x) => (la ? [...x, m.id] : x.filter((y) => y !== m.id)))
                }}
                className={`presse flex w-[62px] shrink-0 flex-col items-center gap-1 transition-opacity duration-200 ${la ? '' : 'opacity-45'}`}
              >
                <span className="relative">
                  <Avatar m={m} size={44} ring={la} />
                  <span className={`absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full ring-2 ring-white ${la ? 'bg-teinte text-white' : 'bg-pale text-white'}`}>
                    {la ? <Check size={11} strokeWidth={3.4} /> : <Minus size={11} strokeWidth={3.4} />}
                  </span>
                </span>
                <span className={`w-full truncate text-center text-mini font-semibold ${la ? 'text-encre' : 'text-brume line-through'}`}>{m.id === state.me.id ? 'Moi' : m.display_name}</span>
              </button>
            )
          })}
          {/* des invités en plus */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            <span className="flex h-[44px] items-center rounded-full bg-remplissage p-0.5" role="group" aria-label="Invités">
              <button type="button" onClick={() => (select(), setInvites((n) => Math.max(0, n - 1)))} disabled={!invites} aria-label="Un invité de moins" className="presse flex h-10 w-9 items-center justify-center rounded-full text-teinte-fonce disabled:opacity-30">
                <Minus size={15} strokeWidth={3} />
              </button>
              <span key={invites} className="anim-pop min-w-[20px] text-center text-sous font-extrabold">{invites}</span>
              <button type="button" onClick={() => (select(), setInvites((n) => Math.min(30, n + 1)))} aria-label="Un invité de plus" className="presse flex h-10 w-9 items-center justify-center rounded-full bg-carte text-teinte-fonce shadow-[0_1px_2px_rgba(29,26,43,0.08)]">
                <UserPlus size={15} strokeWidth={2.6} />
              </button>
            </span>
            <span className="text-mini font-semibold text-brume">Invités</span>
          </div>
        </div>
      </div>

      <div className="mb-2 mt-5 flex items-center justify-between px-1">
        <p className="text-sous font-bold">Ingrédients à acheter</p>
        <button type="button" onClick={toutBasculer} className="presse flex min-h-9 items-center gap-1.5 rounded-full bg-teinte-doux px-3 text-note font-bold text-teinte-fonce">
          <span key={String(toutCoche)} className="anim-pop flex">{toutCoche ? <X size={14} strokeWidth={3} /> : <CheckCheck size={15} strokeWidth={2.8} />}</span>
          {toutCoche ? 'Tout désélectionner' : 'Tout sélectionner'}
        </button>
      </div>
      <div className="groupe overflow-hidden shadow-carte">{achats.map((l, i) => ligne(l, i === achats.length - 1, i))}</div>
      {placard.length > 0 && (
        <>
          <p className="mb-1 mt-5 px-1 text-sous font-bold">Sûrement dans tes placards</p>
          <p className="mb-2 px-1 text-note text-brume">Touche ce qui manque pour l’ajouter aussi.</p>
          <div className="groupe overflow-hidden shadow-carte">{placard.map((l, i) => ligne(l, i === placard.length - 1, achats.length + i))}</div>
        </>
      )}
      <p className="mt-3 px-1 text-mini text-brume">Quantités arrondies aux formats du magasin (paquets, pots, barquettes).</p>
    </Sheet>
  )
}

const dansTexte = (n: number | null) => (n === null ? '' : n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : `dans ${n} jours`)

/** Toutes les recettes : de saison, rapides, par occasion (Noël, Nouvel An, Épiphanie…), sauvegardées, du monde,
 *  par genre, ou en cherchant (la revue des recettes, 30 nov. : « De saison · Rapide · Occasions », et les recettes
 *  sauvegardées). */
type Onglet = Categorie | 'saison' | 'rapide' | 'occasion' | 'sauvegardees' | 'monde'
/** Où l'on en était (Elisa, 21 novembre : « quand on regarde une recette et qu'on la quitte, ça retourne à saison ») :
 *  l'onglet, l'occasion, la région et la recherche sont gardés le temps de la session. */
const vue: { cat: Onglet; occasion: Occasion | null; region: string; q: string } = { cat: 'saison', occasion: null, region: 'maghreb', q: '' }

export function RecettesSheet({ onClose, onChoisir, occasion: occasionDepart }: { onClose: () => void; onChoisir: (r: Recette) => void; occasion?: Occasion }) {
  const [q, setQ] = useState(occasionDepart ? '' : vue.q)
  const [cat, setCat] = useState<Onglet>(occasionDepart ? 'occasion' : vue.cat)
  const occasions = useMemo(() => occasionsAVenir(), [])
  const [occasion, setOccasion] = useState<Occasion>(occasionDepart ?? vue.occasion ?? occasions[0].key)
  const [region, setRegion] = useState(vue.region)
  const { state } = useHome()
  const sauvees = useSauvegardees(state.family.id)
  const lesSauvees = sauvees.ids.map((id) => LES_RECETTES.find((r) => r.id === id)).filter((r): r is Recette => !!r)
  useEffect(() => {
    Object.assign(vue, { cat, occasion, region, q })
  }, [cat, occasion, region, q])
  // La liste reste ouverte (cachée) sous la recette qu'on regarde : en revenant, elle est exactement là où on l'avait
  // laissée, sans rien recharger ni remettre en place (Elisa, 21 novembre : « on retourne en arrière, la liste saute »).
  const haut = useRef<HTMLDivElement>(null)
  const recherche = useRef<HTMLInputElement>(null)
  const changerOnglet = (o: Onglet) => {
    select()
    setCat(o)
    const box = haut.current?.closest<HTMLElement>('.overflow-y-auto')
    if (box) box.scrollTop = 0
  }
  const proche = occasions.find((o) => o.dans !== null && o.dans <= 45)
  const choisie = occasions.find((o) => o.key === occasion)!
  const menu = useMemo(() => recettesDe(occasion), [occasion])
  const monde = useMemo(() => recettesDuMonde(region), [region])
  const liste = q.trim()
    ? chercherRecettes(q).filter((r) => r.cat !== 'liste')
    : cat === 'saison'
      ? recettesDuMoment(new Date(), 10)
      : cat === 'rapide'
        ? recettesRapides()
        : cat === 'sauvegardees'
          ? lesSauvees
          : cat === 'occasion'
            ? menu
            : cat === 'monde'
              ? monde.flatMap((g) => g.recettes)
              : LES_RECETTES.filter((r) => r.cat === cat)
  const onglets: { key: Onglet; label: string; n?: number }[] = [
    { key: 'saison', label: 'De saison' },
    { key: 'rapide', label: 'Rapide' },
    { key: 'occasion', label: 'Occasions' },
    { key: 'sauvegardees', label: 'Sauvegardées', n: lesSauvees.length },
    { key: 'monde', label: 'Du monde' },
    ...CATEGORIES,
  ]
  const voirOccasion = (o: Occasion) => {
    select()
    setOccasion(o)
    setCat('occasion')
  }

  // chaque ligne : la recette (la toucher l'ouvre) et son marque-page, pour la sauvegarder sans l'ouvrir (Elisa, 30 nov.)
  const ligne = (r: Recette, dernier: boolean) => {
    const sauvee = sauvees.ids.includes(r.id)
    const trait = dernier ? '' : 'border-b border-trait'
    return (
      <div key={r.id} className="flex w-full items-stretch pl-3">
        <button type="button" onClick={() => (select(), onChoisir(r))} className="presse-ligne flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-peche-doux text-[24px]" aria-hidden="true">{r.emoji}</span>
          <span className={`flex min-h-[60px] min-w-0 flex-1 items-center py-2 pr-1 ${trait}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">{r.nom}</span>
              <span className="block text-note text-brume">
                {cat !== 'monde' && r.pays[0] && PAYS[r.pays[0]] ? `${PAYS[r.pays[0]].drapeau} ` : ''}
                {r.ingredients.filter((x) => !x.placard).length} ingrédients{r.parts ? ` · un plat de ${r.parts} parts` : ''}
                {cat !== 'rapide' && estRapide(r) && ' · 30 min'}
                {cat !== 'occasion' && saisonDe(r) && ` · ${saisonDe(r)}`}
              </span>
            </span>
          </span>
        </button>
        <span className={`flex items-center pr-1.5 ${trait}`}>
          <button
            type="button"
            onClick={() => {
              if (sauvees.basculer(r.id)) success()
              else tap()
            }}
            aria-pressed={sauvee}
            aria-label={sauvee ? `Retirer ${r.nom} des recettes sauvegardées` : `Sauvegarder ${r.nom}`}
            className="presse flex h-11 w-11 items-center justify-center rounded-full"
          >
            <Bookmark key={String(sauvee)} size={20} strokeWidth={2.3} fill={sauvee ? 'currentColor' : 'none'} className={sauvee ? 'anim-pop text-teinte' : 'text-pale'} />
          </button>
        </span>
      </div>
    )
  }
  // le menu d'une occasion, rangé comme un repas : entrées et apéros, plats, desserts
  const services = cat === 'occasion' && !q.trim() ? [...new Set(menu.map(service))].map((titre) => ({ titre, recettes: menu.filter((r) => service(r) === titre) })) : null

  return (
    <Sheet title="Recettes" tall onClose={onClose}>
      <div ref={haut} />
      {/* une seule croix sur la fiche, celle qui la ferme (Elisa, 26 novembre : « trop de croix ») : on vide la
          recherche d'un mot, « Effacer » */}
      <div className="flex h-11 items-center gap-2 rounded-[14px] bg-carte pl-3.5 pr-1 shadow-carte">
        <Search size={17} className="shrink-0 text-brume" aria-hidden="true" />
        <input ref={recherche} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une recette ou un ingrédient" aria-label="Rechercher une recette" enterKeyHint="search" autoCorrect="off" spellCheck={false} className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-brume" />
        {q && (
          <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => (tap(), setQ(''), recherche.current?.focus())} className="presse anim-pop h-9 shrink-0 rounded-full px-2.5 text-note font-bold text-teinte-fonce">
            Effacer
          </button>
        )}
      </div>
      {!q.trim() && (
        <div className="no-bar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1" role="group" aria-label="Genres de recettes">
          {onglets.map((o) => (
            <button key={o.key} type="button" aria-pressed={cat === o.key} onClick={() => changerOnglet(o.key)} className={`presse choix-pop flex min-h-[38px] shrink-0 items-center gap-1 rounded-full px-3.5 text-note font-bold ${cat === o.key ? 'bg-teinte text-white' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
              {o.key === 'rapide' && <Timer size={14} strokeWidth={2.6} aria-hidden="true" />}
              {o.key === 'sauvegardees' && <Bookmark size={13} strokeWidth={2.6} fill={cat === o.key ? 'currentColor' : 'none'} aria-hidden="true" />}
              {o.label}
              {!!o.n && <span className={`rounded-full px-1.5 text-[11px] ${cat === o.key ? 'bg-white/25' : 'bg-teinte-doux text-teinte-fonce'}`}>{o.n}</span>}
            </button>
          ))}
        </div>
      )}

      {/* la fête qui approche : « Préparons Noël », son menu en un geste */}
      {!q.trim() && cat === 'saison' && proche && (
        <button type="button" onClick={() => voirOccasion(proche.key)} className="presse anim-entre mt-3 flex w-full items-center gap-3 rounded-[20px] bg-[#FFF5EF] p-3 pr-3.5 text-left">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-carte text-[28px]" aria-hidden="true">{proche.emoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-bold text-encre">{preparons(proche)}</span>
            <span className="block text-note text-peche-fonce">{proche.dans === 0 ? 'C’est aujourd’hui' : `${dansTexte(proche.dans).charAt(0).toUpperCase()}${dansTexte(proche.dans).slice(1)}`} · {recettesDe(proche.key).length} recettes : entrées, plats, desserts</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-peche-fonce" />
        </button>
      )}
      {/* les recettes sauvegardées, à portée de main */}
      {!q.trim() && cat === 'saison' && lesSauvees.length > 0 && (
        <button type="button" onClick={() => changerOnglet('sauvegardees')} className="presse anim-entre mt-2 flex w-full items-center gap-3 rounded-[20px] bg-teinte-doux p-3 pr-3.5 text-left">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-carte text-teinte" aria-hidden="true"><Bookmark size={24} strokeWidth={2.4} fill="currentColor" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-corps font-bold text-encre">Recettes sauvegardées</span>
            <span className="block truncate text-note text-teinte-fonce">{lesSauvees.length} recette{lesSauvees.length > 1 ? 's' : ''} · {lesSauvees.slice(0, 3).map((r) => r.nom).join(', ')}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-teinte-fonce" />
        </button>
      )}
      {!q.trim() && cat === 'rapide' && <p className="mt-3 px-1 text-note text-brume">Prêtes en 30 minutes environ, pour les soirs pressés.</p>}

      {/* les occasions, de la plus proche à la plus lointaine */}
      {!q.trim() && cat === 'occasion' && (
        <>
          <div className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Occasions">
            {occasions.map((o) => (
              <button key={o.key} type="button" aria-pressed={occasion === o.key} onClick={() => (select(), setOccasion(o.key))} className={`presse choix-pop flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[14px] pl-2 pr-3 text-note font-bold ${occasion === o.key ? 'bg-peche-doux text-encre ring-2 ring-inset ring-[#F3B79A]' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
                <span className="text-[20px] leading-none" aria-hidden="true">{o.emoji}</span>
                {o.label}
              </button>
            ))}
          </div>
          <p key={occasion} className="anim-entre mt-3 px-1 text-note text-brume">
            <span className="font-bold text-encre">{choisie.label}</span>
            {choisie.dans !== null && ` · ${dansTexte(choisie.dans)}`} · {menu.length} recettes
          </p>
        </>
      )}

      {/* le monde : une région, puis ses pays */}
      {!q.trim() && cat === 'monde' && (
        <div className="no-bar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 pb-1" role="group" aria-label="Régions du monde">
          {REGIONS.map((r) => (
            <button key={r.key} type="button" aria-pressed={region === r.key} onClick={() => { select(); setRegion(r.key) }} className={`presse choix-pop flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[14px] pl-2 pr-3 text-note font-bold ${region === r.key ? 'bg-peche-doux text-encre ring-2 ring-inset ring-[#F3B79A]' : 'bg-carte text-encre ring-1 ring-inset ring-trait'}`}>
              <span className="text-[20px] leading-none" aria-hidden="true">{r.emoji}</span>
              {r.label}
            </button>
          ))}
        </div>
      )}
      {!q.trim() && cat === 'monde' ? (
        monde.map((g) => (
          <div key={`${region}-${g.pays}`} className="anim-entre">
            <p className="mb-1.5 mt-4 flex items-center gap-2 px-1 text-sous font-bold">
              <span className="text-[18px] leading-none" aria-hidden="true">{PAYS[g.pays].drapeau}</span>
              {PAYS[g.pays].label}
            </p>
            <div className="groupe overflow-hidden shadow-carte">{g.recettes.map((r, i) => ligne(r, i === g.recettes.length - 1))}</div>
          </div>
        ))
      ) : services ? (
        services.map((g) => (
          <div key={`${occasion}-${g.titre}`} className="anim-entre">
            <p className="mb-1.5 mt-4 px-1 text-sous font-bold">{g.titre}</p>
            <div className="groupe overflow-hidden shadow-carte">{g.recettes.map((r, i) => ligne(r, i === g.recettes.length - 1))}</div>
          </div>
        ))
      ) : (
        !q.trim() && cat === 'sauvegardees' && !liste.length ? (
          <div className="anim-entre flex flex-col items-center px-6 pt-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-teinte-doux text-teinte" aria-hidden="true"><Bookmark size={30} strokeWidth={2.2} /></span>
            <p className="mt-3 font-rond text-titre3">Aucune recette sauvegardée</p>
            <p className="mt-1 max-w-[280px] text-sous text-brume">Touche le marque-page d’une recette pour la retrouver ici.</p>
          </div>
        ) : (
          <div className="groupe mt-3 overflow-hidden shadow-carte">
            {liste.map((r, i) => ligne(r, i === liste.length - 1))}
            {!liste.length && <p className="px-4 py-6 text-center text-sous text-brume">Aucune recette pour « {q} ».</p>}
          </div>
        )
      )}
    </Sheet>
  )
}
