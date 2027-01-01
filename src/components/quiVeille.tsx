// « Qui veille cette nuit ? » (Elisa, 31 déc. : « si mamie est à la maison ») : pour une nuit, et elle seule. On choisit une personne pour
// toute la nuit, ou deux tours ; quelqu'un de la maison, ou un prénom (mamie n'a pas besoin de Nidoo). Le lendemain, le planning
// habituel reprend tout seul. Les règles : src/lib/nuits.ts (`apart`).
import { Check, ChevronRight, Moon, Pencil, UserRoundPlus } from 'lucide-react'
import { useState } from 'react'
import { select, tap } from '../lib/haptic'
import { lookOf } from '../lib/look'
import { cleDuNom, etatNuit, heureDe, nomLibre, prenomsDejaVenus, type EtatNuit, type ReglageNuits } from '../lib/nuits'
import { estBebe } from '../lib/personnes'
import type { Member } from '../lib/types'
import { Avatar } from './ui'

// ───── Quelqu'un, dans la maison ou non ─────

const GRANDS: [RegExp, string][] = [
  [/^(mamie|mamy|mami|m[ée]m[ée]|grand-?m[èe]re|nonna|grandma|granny|abuela|av[óo]|oma)/i, 'perso:f0.l0.a0.v0.k20'],
  [/^(papi|papy|papou|p[ée]p[ée]|grand-?p[èe]re|nonno|grandpa|abuelo|av[ôo]|opa)/i, 'perso:f0.l0.a0.v0.k92'],
]
type Personne = { id: string; nom: string; membre?: Member; /** un personnage qu'on reconnaît : mamie, papi */ avatar?: string }
export function personneDe(members: readonly Member[], id: string): Personne {
  const libre = nomLibre(id)
  if (libre) return { id, nom: libre, avatar: GRANDS.find(([mot]) => mot.test(libre))?.[1] }
  const membre = members.find((m) => m.id === id)
  return { id, nom: membre?.display_name.split(' ')[0] ?? 'l’autre', membre }
}
/** Sa tête ; quelqu'un qui n'est pas dans la maison : mamie et papi ont la leur, les autres leur initiale. */
export function Tete({ p, size }: { p: Personne; size: number }) {
  if (p.membre || p.avatar) return <Avatar m={p.membre ?? { id: p.id, avatar: p.avatar!, color: 'peche' }} size={size} />
  return <span className="nuit-initiale grid shrink-0 place-items-center rounded-full font-bold" style={{ width: size, height: size, fontSize: size * 0.46 }} aria-hidden="true">{p.nom.charAt(0).toUpperCase()}</span>
}

// ───── En haut de « Nos nuits » ─────

export function LigneQuiVeille({ e, me, members, onOuvrir }: { e: EtatNuit; me: Member; members: Member[]; onOuvrir: () => void }) {
  const l = [...new Set([e.premier, e.second])].map((id) => personneDe(members, id))
  const nom = (p: Personne) => (p.id === me.id ? 'toi' : p.nom)
  const actif = e.garde && personneDe(members, e.garde)
  const titre = actif
    ? actif.id === me.id ? 'Ton tour' : `Au tour de ${actif.nom}`
    : 'Ce soir'
  const dit = actif && e.jusqua
    ? e.avantReleve ? l[1].id === me.id ? `Tu prends le relais à ${heureDe(e.jusqua)}` : `${l[1].nom} prend le relais à ${heureDe(e.jusqua)}` : `Jusqu’à ${heureDe(e.fin)}`
    : l.length === 1 ? `${nom(l[0])}, toute la nuit` : `${nom(l[0])}, puis ${nom(l[1])} à ${heureDe(e.releve)}`
  return (
    <button type="button" onClick={() => (tap(), onOuvrir())} className="nuit-ligne presse mb-3 mt-1 flex min-h-[68px] w-full items-center gap-3 rounded-groupe px-3.5 py-2.5 text-left">
      <span className="flex shrink-0 -space-x-2.5">{l.map((p) => <span key={p.id} className="nuit-tete rounded-full"><Tete p={p} size={36} /></span>)}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sous font-bold">{titre}</span>
        <span className="block text-note nuit-doux first-letter:uppercase">{dit}</span>
      </span>
      <span className="nuit-ambre flex shrink-0 items-center gap-0.5 text-note font-bold">Modifier<ChevronRight size={16} aria-hidden="true" /></span>
    </button>
  )
}

// ───── Le choix ─────

export type Choisis = [string, string]
export function QuiVeille({ r, now, t, me, members, habituel, onChange, onHabituel }: {
  r: ReglageNuits; now: Date; t: Choisis; me: Member; members: Member[]
  /** la nuit suit le planning (rien à annuler) */ habituel: boolean; onChange: (t: Choisis) => void; onHabituel: () => void
}) {
  const e = etatNuit(r, now)
  const entiere = t[0] === t[1]
  // le relais est passé : le premier tour est fait, il ne reste que le second à donner
  const apres = e.enCours && now >= e.releve
  const [ajoutes, ajouter] = useState<string[]>(() => t.filter((id) => nomLibre(id)))
  const [saisie, saisir] = useState<string | null>(null)
  const autres = members.filter((m) => m.id !== me.id && !estBebe(m) && lookOf(m.avatar, m.user_id ?? m.id).a === 0)
  const connu = (nom: string) => members.some((m) => m.display_name.toLowerCase().startsWith(nom.toLowerCase()))
  const noms = [...new Set([...ajoutes, ...prenomsDejaVenus(r).map(cleDuNom), ...['Mamie', 'Papi'].filter((n) => !connu(n)).map(cleDuNom)])]
  const tous = [me.id, ...autres.map((m) => m.id), ...noms].map((id) => personneDe(members, id))
  const poser = (quoi: 'tout' | 0 | 1, id: string) => {
    select()
    if (quoi === 'tout') return onChange([id, id])
    const n: Choisis = [...t]
    n[quoi] = id
    // la même personne aux deux tours : on échange (sauf quand il ne reste que la fin de la nuit)
    if (n[0] === n[1] && !apres) n[1 - quoi] = t[quoi]
    onChange(n)
  }
  const [cible, viser] = useState<'tout' | 0 | 1>('tout')
  const valider = () => {
    const nom = (saisie ?? '').trim()
    if (!nom) return saisir(null)
    const deja = members.find((m) => m.id !== r.bebe_id && m.display_name.toLowerCase() === nom.toLowerCase())
    const id = deja?.id ?? cleDuNom(nom)
    if (!deja) ajouter((l) => [...new Set([id, ...l])])
    poser(cible, id)
    saisir(null)
  }
  const groupe = (quoi: 'tout' | 0 | 1, titre: string) => (
    <section className="mt-5" aria-label={titre}>
      <h3 className="mb-2 px-1 text-note font-bold nuit-doux">{titre}</h3>
      <div className="flex flex-wrap gap-2">
        {tous.map((p) => (
          <button key={p.id} type="button" aria-pressed={(quoi === 'tout' ? t[0] : t[quoi]) === p.id} onClick={() => poser(quoi, p.id)} className="nuit-choix presse btn-fondu flex min-h-[52px] items-center gap-2 rounded-[17px] pl-2.5 pr-4 text-sous font-bold">
            <Tete p={p} size={32} />
            {p.id === me.id ? 'Moi' : p.nom}
          </button>
        ))}
        {saisie !== null && cible === quoi ? (
          <form onSubmit={(ev) => (ev.preventDefault(), valider())} className="nuit-saisie flex min-h-[52px] min-w-[200px] flex-1 items-center gap-1 rounded-[17px] pl-4 pr-1.5">
            <input autoFocus value={saisie} maxLength={24} onChange={(ev) => saisir(ev.target.value)} onBlur={valider} placeholder="Son prénom" aria-label="Son prénom" autoComplete="off" autoCapitalize="words" enterKeyHint="done" className="min-w-0 flex-1 bg-transparent text-corps font-semibold outline-none" />
            <button type="submit" onPointerDown={(ev) => ev.preventDefault()} aria-label="Ajouter ce prénom" className="nuit-bouton presse grid size-10 place-items-center rounded-full"><Check size={18} strokeWidth={3} /></button>
          </form>
        ) : (
          <button type="button" onClick={() => (tap(), viser(quoi), saisir(''))} className="nuit-choix presse flex min-h-[52px] items-center gap-2 rounded-[17px] px-4 text-sous font-bold"><UserRoundPlus size={18} aria-hidden="true" />Quelqu’un d’autre</button>
        )}
      </div>
    </section>
  )
  const aDeux = () => {
    select()
    // l'autre tour : moi, sinon l'autre parent, sinon le premier de la liste
    const autre = t[0] !== me.id ? me.id : r.parents.find((p) => p !== me.id) ?? tous.find((p) => p.id !== me.id)!.id
    onChange([t[0], autre])
  }
  const choisis = [...new Set(apres ? [t[1]] : t)].map((id) => personneDe(members, id))
  const sans = choisis.filter((p) => p.id !== me.id && !r.parents.includes(p.id))
  const dedans = sans.filter((p) => p.membre?.user_id)
  return (
    <div className="pb-2">
      <p className="mt-1 text-center text-sous nuit-doux">Juste cette nuit. Ton planning ne change pas.</p>
      {apres ? groupe(1, `Maintenant, jusqu’à ${heureDe(e.fin)}`) : (
        <>
          <div className="nuit-deux mt-4 grid grid-cols-2 gap-1 rounded-full p-1" role="group" aria-label="Une ou deux personnes">
            <button type="button" aria-pressed={entiere} onClick={() => !entiere && poser('tout', t[0])} className="presse btn-fondu min-h-11 rounded-full text-sous font-bold">Toute la nuit</button>
            <button type="button" aria-pressed={!entiere} onClick={() => entiere && aDeux()} className="presse btn-fondu min-h-11 rounded-full text-sous font-bold">Deux tours</button>
          </div>
          {entiere ? groupe('tout', `De ${heureDe(e.debut)} à ${heureDe(e.fin)}`) : <>{groupe(0, `De ${heureDe(e.debut)} à ${heureDe(e.releve)}`)}{groupe(1, `De ${heureDe(e.releve)} à ${heureDe(e.fin)}`)}</>}
        </>
      )}
      {sans.length > 0 && (
        <p key={sans.map((p) => p.id).join()} className="nuit-carte anim-fondu mt-5 flex gap-2.5 px-4 py-3 text-note nuit-doux">
          {dedans.length ? <Moon size={16} className="nuit-ambre mt-[2px] shrink-0" aria-hidden="true" /> : <Pencil size={16} className="nuit-ambre mt-[2px] shrink-0" aria-hidden="true" />}
          <span>{dedans.length ? `Pense à prévenir ${dedans[0].nom} : vos nuits restent privées, son Nidoo ne les montre pas.` : sans.length > 1 ? 'Pas besoin de Nidoo : c’est toi qui notes pour eux, si tu veux.' : `${sans[0].nom} n’a pas besoin de Nidoo : c’est toi qui notes les réveils, si tu veux.`}</span>
        </p>
      )}
      {!habituel && <button type="button" onClick={() => (tap(), onHabituel())} className="presse mx-auto mt-4 flex min-h-11 items-center rounded-full px-4 text-note font-bold nuit-clair">Revenir au planning habituel</button>}
    </div>
  )
}
