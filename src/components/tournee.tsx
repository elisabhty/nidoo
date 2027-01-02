// « Qui veut quoi ? » : chacun choisit dans le fil, et on voit ce qu'il faut préparer. Le cadre de la page Repas (Elisa, 2 janv. : « améliorer
// le cadre, pouvoir mettre le nom des recettes, petit-déj cappuccino, expresso, goûter cookie, LU »), et la feuille où l'on compose : les
// propositions de Nidoo, les repas déjà prévus, toutes les recettes, ou ce qu'on écrit soi-même.
import { useMemo, useRef, useState } from 'react'
import { BookOpen, Check, ChevronLeft, ChevronRight, MessageCircle, Plus, Search, X } from 'lucide-react'
import { exact, useLangue } from '../langues'
import { allerALaPublication } from '../lib/demandes'
import { cle } from '../lib/courses'
import { select, tap } from '../lib/haptic'
import { chercherRecettes, ideesDuSoir, type Recette } from '../lib/recettes'
import { useRecettesAjoutees } from '../lib/recettesAjoutees'
import { useHome } from '../lib/store'
import { reponsesDe } from '../lib/types'
import { comptes, ideeDeRecette, lireIdee, lireTournee, pageTournee, sansEmoji, tournee, type Idee } from '../lib/tournee'
import { Sondage, Votants } from '../screens/Moments'
import { ImageIdee } from './imageIdee'
import { RecettesPage } from './recettes'
import { surEcran } from './surEcran'
import { Avatar, Btn, Sheet, clavierRange } from './ui'

const MAX = 6
/** le petit-déj d'abord : la journée dans l'ordre (les rangs, eux, ne bougent pas : lib/tournee.ts) */
const ORDRE = [3, 0, 2, 1]

/** `prevus` : les recettes et les plats déjà au menu, à partir d'aujourd'hui ; `va` : ce qui convient à la maison (allergies, régimes). */
export function Tournee({ prevus = [], va = () => true }: { prevus?: (Recette | string)[]; va?: (r: Recette) => boolean }) {
  const { state, api, run } = useHome()
  const lang = useLangue()
  const { titre, types } = tournee(lang)
  const [vue, ouvrir] = useState<'liste' | 'creer' | null>(null)
  const [k, categorie] = useState(ORDRE[0])
  const [demandeId, choisirDemande] = useState<string | null>(null)
  const [brouillons, garder] = useState<Record<number, string[]>>({})
  const [envoi, attendre] = useState(false)
  const [q, chercher] = useState('')
  const [recettes, voirRecettes] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  const notres = useRecettesAjoutees(api, state.family.id).recettes

  const recents = state.moments.filter((m) => m.poll_options?.length && !m.deleted_at && !m.reply_to && !m.hors_fil && lireTournee(m.body, lang))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
  const { index, actuelle, recente, ancienne } = pageTournee(recents, demandeId)
  const typeActuel = actuelle ? lireTournee(actuelle.body, lang) : null
  const auteur = actuelle && state.members.find((m) => m.id === actuelle.member_id)
  // la demande du jour, dans le cadre : ce qu'il y a à préparer, sans rien ouvrir
  const jour = recents[0] && Date.now() - Date.parse(recents[0].created_at) < 18 * 3600_000 ? recents[0] : null
  const typeJour = jour ? lireTournee(jour.body, lang) : null
  const votesJour = jour ? state.pollVotes.filter((v) => v.moment_id === jour.id && reponsesDe(v).length) : []
  const aPreparer = jour ? comptes(jour.poll_options!, votesJour, lang) : []

  const choix = brouillons[k] ?? []
  const nom = (d: string) => cle(sansEmoji(d))
  const pris = (d: string) => choix.some((c) => nom(c) === nom(d))
  const plein = choix.length >= MAX
  const mettre = (d: string) => {
    if (pris(d)) { tap(); return garder((b) => ({ ...b, [k]: choix.filter((c) => nom(c) !== nom(d)) })) }
    if (plein) return
    select()
    garder((b) => ({ ...b, [k]: [...choix, d] }))
  }

  const deRecette = (r: Recette) => ideeDeRecette(r, exact)
  const groupes = useMemo(() => {
    const g = types[k].groupes
    if (k !== 0) return g
    // un repas : ce qui est déjà prévu, puis des idées de la saison, puis le plus simple
    const vus = new Set<string>(), neuf = (i: Idee) => { const c = cle(i.nom); return !vus.has(c) && !!vus.add(c) }
    const menu = prevus.map((p) => (typeof p === 'string' ? { emoji: '🍽️', nom: p, image: null, dit: `🍽️ ${p}`.slice(0, 80) } : deRecette(p))).filter(neuf).slice(0, 6)
    const nous = notres.filter((r) => r.cat !== 'dessert' && r.cat !== 'entree').slice(0, 6).map(deRecette).filter(neuf)
    const idees = ideesDuSoir().filter(va).slice(0, 12).map(deRecette).filter(neuf).slice(0, menu.length ? 6 : 9)
    return [{ titre: 'Au menu', l: menu }, { titre: 'Vos recettes', l: nous }, { titre: 'Des idées', l: idees }, ...g].filter((x) => x.l.length)
  }, [k, lang, prevus, notres]) // eslint-disable-line react-hooks/exhaustive-deps
  // en cherchant : les propositions de cette page d'abord, puis les nôtres, puis toutes les recettes, puis le reste
  const trouvees = useMemo(() => {
    const c = cle(q)
    if (!c) return []
    const vus = new Set<string>(), la = (i: Idee) => cle(i.nom).includes(c), neuf = (i: Idee) => { const n = cle(i.nom); return !vus.has(n) && !!vus.add(n) }
    const toutes = (l: typeof types) => l.flatMap((t) => t.groupes.flatMap((g) => g.l))
    return [...toutes([types[k]]).filter(la), ...notres.map(deRecette).filter(la), ...toutes(types).filter(la), ...chercherRecettes(q).filter((r) => r.cat !== 'liste' && r.cat !== 'bebe').map(deRecette)].filter(neuf).slice(0, 12)
  }, [q, k, lang, notres]) // eslint-disable-line react-hooks/exhaustive-deps
  const ecrit = q.trim().replace(/\s+/g, ' ').slice(0, 80)
  const dejaLa = trouvees.some((i) => cle(i.nom) === cle(ecrit))
  const ajouterEcrit = () => {
    if (!ecrit || plein) return
    const connu = trouvees.find((i) => cle(i.nom) === cle(ecrit))
    if (!pris(ecrit)) mettre(connu?.dit ?? ecrit)
    chercher('')
  }

  const creer = (n?: number) => { tap(); if (n !== undefined) categorie(n); chercher(''); ouvrir('creer') }
  async function partager() {
    if (envoi || choix.length < 2) return
    attendre(true)
    await clavierRange()
    const ok = await run((a) => a.postMoment(state.family.id, state.me.id, { body: types[k].question, pollOptions: choix }), 'Publié dans le fil familial')
    attendre(false)
    if (ok) { garder({}); chercher(''); ouvrir(null) }
  }

  const carte = (i: Idee) => {
    const on = pris(i.dit)
    return (
      <button key={i.dit} type="button" aria-pressed={on} disabled={!on && plein} onClick={() => mettre(i.dit)} className={`presse relative flex min-w-0 flex-col items-center rounded-[18px] px-1 pb-2 pt-1.5 transition-[background-color,box-shadow,opacity] duration-150 disabled:opacity-40 motion-reduce:transition-none ${on ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'bg-carte'}`}>
        <ImageIdee idee={i} taille={62} />
        <span className="mt-1 line-clamp-3 w-full text-balance text-center text-[13px] font-semibold leading-[1.2] text-encre">{i.nom}</span>
        {on && <span className="anim-pop absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-teinte text-white" aria-hidden="true"><Check size={13} strokeWidth={3.2} /></span>}
      </button>
    )
  }
  const grille = 'grid grid-cols-3 gap-2'

  return <>
    <section aria-label={titre} className="mt-3 rounded-[24px] bg-teinte-doux p-3 text-teinte-fonce">
      <button type="button" className="presse flex w-full items-center gap-3 text-left" onClick={() => { tap(); choisirDemande(null); chercher(''); ouvrir(recents.length ? 'liste' : 'creer') }}>
        <img src="./art/mochi/serveur.webp" alt="" width={62} height={62} draggable={false} className="-my-1 size-[62px] shrink-0 select-none object-contain" />
        <span className="min-w-0 flex-1"><strong className="block font-rond text-titre3 leading-tight">{titre}</strong><span className="block text-note leading-snug">Chacun choisit, tu sais quoi préparer.</span></span>
        <ChevronRight size={18} aria-hidden="true" className="shrink-0" />
      </button>
      {jour && typeJour && (
        <button type="button" onClick={() => { tap(); choisirDemande(jour.id); ouvrir('liste') }} className="presse anim-entre mt-2.5 block w-full rounded-[18px] bg-carte p-2.5 text-left text-encre">
          <span className="flex items-center gap-2">
            <img src={typeJour.art} alt="" width={34} height={34} draggable={false} className="size-[34px] shrink-0 select-none object-contain" />
            {/* (le compte passe sous le nom quand les deux ne tiennent pas : « Frühstück, 2 haben geantwortet ») */}
            <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2">
              <span className="max-w-full truncate text-sous font-bold">{typeJour.nom}</span>
              <span className="text-note font-semibold text-brume">{votesJour.length > 1 ? `${votesJour.length} ont répondu` : votesJour.length ? '1 a répondu' : 'Pas encore de réponse'}</span>
            </span>
          </span>
          {aPreparer.length > 0 && (
            <span className="mt-1.5 block space-y-0.5">
              {aPreparer.map(({ idee, n, qui }) => {
                const gens = qui.flatMap((id) => state.members.find((m) => m.id === id) ?? [])
                return (
                  <span key={idee.dit} className="flex min-h-9 items-center gap-1.5 text-sous font-semibold">
                    <ImageIdee idee={idee} taille={32} /><span className="shrink-0 font-bold tabular-nums text-teinte-fonce">{`${n} ×`}</span><span className="min-w-0 flex-1 truncate">{idee.nom}</span>
                    <Votants qui={gens} mine={false} max={Math.max(1, Math.min(gens.length, window.innerWidth < 360 ? 3 : 5))} />
                    <span className="sr-only">{gens.map((m) => m.display_name).join(', ')}</span>
                  </span>
                )
              })}
            </span>
          )}
        </button>
      )}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {ORDRE.map((n) => (
          <button key={n} type="button" aria-label={`${titre} ${types[n].nom}`} onClick={() => creer(n)} className="presse flex min-w-0 flex-col items-center rounded-[16px] bg-carte px-0.5 pb-1.5 pt-1">
            <img src={types[n].art} alt="" width={46} height={46} draggable={false} className="size-[46px] select-none object-contain" />
            <span className="max-w-full truncate text-[12.5px] font-bold text-encre max-[359px]:text-[11px]">{types[n].court}</span>
          </button>
        ))}
      </div>
    </section>

    {vue && surEcran(<Sheet title={titre} onClose={() => { if (!envoi) ouvrir(null) }}
      retour={vue === 'creer' && recents.length ? () => { if (!envoi) ouvrir('liste') } : undefined}
      footer={vue === 'liste' ? <Btn onClick={() => creer()}><Plus size={18} />Nouvelle demande</Btn> :
        <Btn disabled={envoi || choix.length < 2} onClick={() => void partager()}>{envoi ? '…' : choix.length < 2 ? 'Choisis au moins 2 propositions' : 'Partager dans le fil familial'}</Btn>}>
      {vue === 'liste' ? actuelle && typeActuel ? <section className="rounded-[22px] bg-carte p-3.5">
        <div className="mb-3 grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-1">
          <button type="button" aria-label="Demande plus récente" disabled={!recente} onClick={() => { if (recente) { tap(); choisirDemande(recente.id) } }} className="presse grid size-11 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-30"><ChevronLeft size={22} strokeWidth={2.5} aria-hidden /></button>
          <div className="min-w-0 text-center" aria-live="polite">
            <h3 className="flex items-center justify-center gap-1.5 font-rond text-titre3 text-encre"><img src={typeActuel.art} alt="" width={40} height={40} className="size-10 shrink-0 object-contain" /><span className="min-w-0 wrap-break-word">{typeActuel.nom}</span></h3>
            {recents.length > 1 && <span className="text-mini tabular-nums text-brume">{index + 1} / {recents.length}</span>}
          </div>
          <button type="button" aria-label="Demande plus ancienne" disabled={!ancienne} onClick={() => { if (ancienne) { tap(); choisirDemande(ancienne.id) } }} className="presse grid size-11 place-items-center rounded-full bg-teinte-doux text-teinte-fonce disabled:opacity-30"><ChevronRight size={22} strokeWidth={2.5} aria-hidden /></button>
        </div>
        <div className="mb-3 flex items-center gap-2 rounded-[14px] bg-remplissage px-2.5 py-2">
          {auteur && <Avatar m={auteur} size={29} />}
          <div className="min-w-0 flex-1">
            {auteur && <p className="truncate text-sous font-semibold text-encre">{auteur.display_name}</p>}
            <time className="block text-mini text-brume" dateTime={actuelle.created_at}>{new Date(actuelle.created_at).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })}</time>
          </div>
        </div>
        <Sondage key={actuelle.id} mo={actuelle} mine={false} pleine sansQuestion detaille />
        <button type="button" onClick={() => { tap(); ouvrir(null); allerALaPublication(actuelle.id) }} className="presse mt-3 flex min-h-11 w-full items-center gap-2 border-t border-teinte/12 pt-2 text-left text-note font-bold text-teinte-fonce"><MessageCircle size={17} strokeWidth={2.3} aria-hidden /><span className="flex-1">Voir dans le fil</span><ChevronRight size={17} strokeWidth={2.5} aria-hidden /></button>
      </section> : <p className="rounded-[20px] bg-carte p-4 text-center text-sous text-brume">Aucune demande pour le moment.</p> : <fieldset disabled={envoi} className="min-w-0">
        <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label={titre}>
          {ORDRE.map((n) => (
            <button key={n} type="button" role="radio" aria-checked={k === n} aria-label={types[n].nom} onClick={() => { if (k !== n) { select(); categorie(n); chercher('') } }}
              className={`presse flex min-w-0 flex-col items-center rounded-[18px] px-0.5 pb-1.5 pt-1 transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none ${k === n ? 'bg-teinte-doux shadow-[inset_0_0_0_2px_var(--color-teinte)]' : 'bg-carte'}`}>
              <img src={types[n].art} alt="" width={52} height={52} draggable={false} className={`size-[52px] select-none object-contain ${k === n ? 'anim-pop' : ''}`} />
              <span className={`max-w-full truncate text-[12.5px] font-bold max-[359px]:text-[11px] ${k === n ? 'text-teinte-fonce' : 'text-encre'}`}>{types[n].court}</span>
            </button>
          ))}
        </div>

        {/* ce qu'on a choisi, toujours en haut : un toucher l'enlève */}
        <div className="mt-3 flex items-baseline justify-between px-1"><p className="text-sous font-bold text-encre">Tes propositions</p><p className={`text-note font-semibold tabular-nums ${plein ? 'text-teinte-fonce' : 'text-brume'}`}>{`${choix.length} / ${MAX}`}</p></div>
        {choix.length ? (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {choix.map((d) => { const i = lireIdee(d, lang); return (
              <button key={d} type="button" aria-label={`Retirer ${i.nom}`} onClick={() => mettre(d)} className="presse anim-pop flex min-h-10 min-w-0 max-w-full items-center gap-1.5 rounded-full bg-teinte-doux py-1 pl-1.5 pr-2.5 text-sous font-semibold text-teinte-fonce">
                <ImageIdee idee={i} taille={30} /><span className="truncate">{i.nom}</span><X size={15} strokeWidth={2.6} className="shrink-0 opacity-70" aria-hidden="true" />
              </button>
            ) })}
          </div>
        ) : <p className="mt-1 px-1 text-note text-brume">Touche ce que tu proposes, ou écris-le.</p>}

        <div className="mt-3 flex items-center gap-2 rounded-[18px] bg-carte pl-3.5 pr-1.5 ring-1 ring-trait focus-within:ring-2 focus-within:ring-teinte/40">
          <Search size={18} strokeWidth={2.4} className="shrink-0 text-brume" aria-hidden="true" />
          <input ref={champ} value={q} onChange={(e) => chercher(e.target.value)} enterKeyHint="done" maxLength={80} autoComplete="off"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); if (ecrit) ajouterEcrit(); else e.currentTarget.blur() } }}
            placeholder={k === 0 ? 'Une recette, ou ton plat' : 'Chercher ou écrire'} aria-label="Chercher une recette ou écrire une proposition" className="h-12 min-w-0 flex-1 bg-transparent text-[16px] text-encre outline-hidden" />
          {q && <button type="button" aria-label="Effacer" onClick={() => { tap(); chercher(''); champ.current?.focus({ preventScroll: true }) }} className="presse grid size-11 shrink-0 place-items-center text-brume"><X size={17} strokeWidth={2.4} aria-hidden="true" /></button>}
        </div>

        {ecrit ? (
          <div className="mt-2.5 space-y-2">
            {!dejaLa && <button type="button" disabled={plein} onClick={ajouterEcrit} className="presse flex min-h-12 w-full items-center gap-2 rounded-[18px] bg-teinte-doux px-3.5 text-left text-sous font-bold text-teinte-fonce disabled:opacity-40"><Plus size={18} strokeWidth={2.6} className="shrink-0" aria-hidden="true" /><span className="min-w-0 truncate">{`Ajouter « ${ecrit} »`}</span></button>}
            {trouvees.length > 0 && <div className={grille}>{trouvees.map(carte)}</div>}
          </div>
        ) : (
          <div key={k} className="anim-fondu">
            {groupes.map((g) => <div key={g.titre}><p className="px-1 pb-1.5 pt-3.5 text-note font-bold text-brume">{g.titre}</p><div className={grille}>{g.l.map(carte)}</div></div>)}
            <button type="button" disabled={plein} onClick={() => { tap(); voirRecettes(true) }} className="presse mt-3.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-[18px] border-[1.5px] border-dashed border-[#CFC4EC] text-sous font-bold text-teinte-fonce disabled:opacity-40"><BookOpen size={18} strokeWidth={2.3} aria-hidden="true" />Voir toutes les recettes</button>
          </div>
        )}
      </fieldset>}
    </Sheet>)}
    {recettes && surEcran(<RecettesPage choix titre="Recettes" retour="Retour" onClose={() => voirRecettes(false)} onChoisir={(r) => { const i = deRecette(r); if (!pris(i.dit)) mettre(i.dit); voirRecettes(false) }} />)}
  </>
}
