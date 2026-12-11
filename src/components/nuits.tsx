// Les nuits d'un bébé, à deux (Elisa, 9 déc.) : « Comment faire ça de manière vraiment intelligente ? ». Pas les
// réveils partagés à 50/50 : la nuit coupée en deux gardes, pour que chacun ait un vrai bloc de sommeil d'affilée.
// Une feuille de nuit, tamisée (rien de blanc qui éblouisse à 3 h) : qui est de garde, noter un réveil d'un toucher,
// et ce que celui qui prend le relais doit savoir, sans réveiller l'autre. Zéro notification, zéro bandeau.
import { ArrowLeftRight, Check, ChevronRight, Droplet, Heart, Milk, Minus, Moon, Plus, SlidersHorizontal, Sparkles, UserRoundPlus, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { lookOf } from '../lib/look'
import { nearest } from '../lib/persos'
import {
  BLOC_CONSEILLE, DEBUTS, FINS, ajuster, blocs, compterReveils, duree, echanger, etatNuit, genresPour, heure, heureDe, ilYA, journalDe,
  longueur, nomCote, nuitDerniere, pourLaReleve, premiereGarde, reglageDeDepart, relevesPossibles,
  type Cote, type EtatNuit, type GenreReveil, type Nuits, type ReglageNuits, type Repas, type Reveil,
} from '../lib/nuits'
import { select, success, tap, warn } from '../lib/haptic'
import { useHome } from '../lib/store'
import type { Backend, Member } from '../lib/types'
import { uid } from '../lib/util'
import { Avatar, Sheet } from './ui'

// ───── Qui est qui ─────

/** Un bébé de la maison : un proche sans téléphone, avec un personnage de bébé. */
export const estBebe = (m: Member) => m.user_id === null && !!m.avatar?.startsWith('perso:') && lookOf(m.avatar).a === 3
/** Un adulte avec son téléphone : il peut prendre une garde. */
export const estAdulte = (m: Member) => m.user_id !== null && lookOf(m.avatar, m.user_id).a === 0
/** « Lou » plutôt que « Bébé Lou ». */
export const prenomBebe = (m: Pick<Member, 'display_name'>) => m.display_name.replace(/^b[ée]b[ée]\s+/i, '').trim() || m.display_name
/** « de Lou », « d’Emma ». */
export const de = (nom: string) => (/^[aeiouyhàâéèêëîïôöûü]/i.test(nom) ? `d’${nom}` : `de ${nom}`)
const prenom = (m: Pick<Member, 'display_name'> | undefined) => m?.display_name.split(' ')[0] ?? 'l’autre'

// ───── Les nuits de la maison, partagées entre la ligne de l'accueil et la feuille ─────

type Entree = { data: Nuits | null | undefined; abonnes: Set<() => void>; arret?: () => void; version: number }
const entrees = new Map<string, Entree>()
const COPIE = (fid: string) => `nidoo.nuits.${fid}`
function entree(fid: string): Entree {
  let e = entrees.get(fid)
  if (!e) {
    // ce qu'on a vu la dernière fois : la feuille s'ouvre tout de suite, même sans réseau à 3 h du matin
    let data: Nuits | undefined
    try {
      const v = JSON.parse(localStorage.getItem(COPIE(fid)) ?? 'null') as Nuits | null
      if (v && Array.isArray(v.reglages) && Array.isArray(v.reveils)) data = v
    } catch {
      /* pas de copie */
    }
    e = { data, abonnes: new Set(), version: 0 }
    entrees.set(fid, e)
  }
  return e
}
function poser(fid: string, e: Entree, data: Nuits | null) {
  e.data = data
  try {
    if (data) localStorage.setItem(COPIE(fid), JSON.stringify(data))
    else localStorage.removeItem(COPIE(fid))
  } catch {
    /* stockage plein : tant pis pour la copie */
  }
  e.abonnes.forEach((f) => f())
}
async function charger(api: Backend, fid: string) {
  const e = entree(fid)
  const v = e.version
  try {
    const d = await api.nuits(fid)
    // un réveil noté pendant la lecture : on ne remontre pas l'ancien état
    if (v === e.version) poser(fid, e, d)
  } catch {
    /* pas de réseau : on garde ce qu'on a */
  }
}

export function useNuits() {
  const { api, state } = useHome()
  const fid = state.family.id
  const e = entree(fid)
  const [, maj] = useState(0)
  useEffect(() => {
    const f = () => maj((x) => x + 1)
    e.abonnes.add(f)
    if (e.abonnes.size === 1) {
      void charger(api, fid)
      const stop = api.ecouterNuits(fid, () => void charger(api, fid))
      const revient = () => document.visibilityState === 'visible' && void charger(api, fid)
      document.addEventListener('visibilitychange', revient)
      const t = window.setInterval(() => void charger(api, fid), 4 * 60000)
      e.arret = () => (stop(), document.removeEventListener('visibilitychange', revient), window.clearInterval(t))
    }
    return () => {
      e.abonnes.delete(f)
      if (!e.abonnes.size) (e.arret?.(), (e.arret = undefined))
    }
  }, [api, fid, e])
  /** Montré tout de suite, puis envoyé ; revient en arrière si l'envoi échoue. */
  const ecrire = async (local: (n: Nuits) => Nuits, distant: () => Promise<void>) => {
    const avant = e.data ?? { reglages: [], reveils: [] }
    e.version++
    poser(fid, e, local(avant))
    try {
      await distant()
      void charger(api, fid)
      return true
    } catch {
      e.version++
      poser(fid, e, avant)
      return false
    }
  }
  return { nuits: e.data, api, fid, ecrire }
}

/** L'heure, revue toutes les 30 s (qui est de garde, « il y a 20 min »). */
export function useMaintenant() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

/** Ce que dit la ligne de l'accueil. */
export function resumeNuits(r: ReglageNuits | undefined, reveils: Reveil[], me: Member, members: Member[], now: Date): { detail: string; accent: boolean; nuit: boolean } {
  if (!r) return { detail: 'Se partager les nuits à deux', accent: true, nuit: false }
  const qui = (id: string) => (id === me.id ? 'toi' : prenom(members.find((m) => m.id === id)))
  const e = etatNuit(r, now)
  if (e.enCours && e.garde) {
    const rel = pourLaReleve(reveils, r.bebe_id, now)
    const repas = rel.repas ? ` · ${rel.repas.kind === 'tetee' ? 'tétée' : 'biberon'} à ${heureDe(new Date(rel.repas.at))}` : ''
    if (e.garde === me.id) return { detail: `C’est ta garde jusqu’à ${heureDe(e.jusqua!)}${repas}`, accent: false, nuit: true }
    if (r.parents.includes(me.id)) return { detail: `${qui(e.garde)} est de garde jusqu’à ${heureDe(e.jusqua!)} : dors bien`, accent: false, nuit: true }
    return { detail: `${qui(e.garde)} est de garde jusqu’à ${heureDe(e.jusqua!)}`, accent: false, nuit: true }
  }
  const ce = `Ce soir : ${qui(e.premier)} jusqu’à ${heureDe(e.releve)}, puis ${qui(e.second)}`
  // le matin : la nuit d'avant, en un mot
  if (now.getHours() < 12) {
    const n = compterReveils(journalDe(reveils, r, nuitDerniere(r, now), now))
    if (n) return { detail: `Cette nuit : ${n} réveil${n > 1 ? 's' : ''} · ${ce.charAt(0).toLowerCase()}${ce.slice(1)}`, accent: false, nuit: false }
  }
  return { detail: ce, accent: false, nuit: false }
}

// ───── La feuille ─────

const NOMS: Record<GenreReveil, string> = { tetee: 'Tétée', biberon: 'Biberon', couche: 'Couche', calin: 'Câlin' }
const ICONES: Record<GenreReveil, typeof Droplet> = { tetee: Droplet, biberon: Milk, couche: Sparkles, calin: Heart }

export function NuitsSheet({ bebeId, onClose, onInviter }: { bebeId: string; onClose: () => void; onInviter: () => void }) {
  const { state } = useHome()
  const { me, members } = state
  const { nuits, api, fid, ecrire } = useNuits()
  const now = useMaintenant()
  const bebe = members.find((m) => m.id === bebeId)
  const r = nuits?.reglages.find((x) => x.bebe_id === bebeId)
  // les réglages en cours de changement (null : on regarde la nuit) ; sans réglages, on règle la première fois
  const [brouillon, setBrouillon] = useState<ReglageNuits | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [souci, setSouci] = useState(0)
  const nom = bebe ? prenomBebe(bebe) : 'bébé'
  const peutRegler = !r || r.parents.includes(me.id) || bebe?.managed_by === me.id
  const adultes = useMemo(() => members.filter((m) => m.id !== me.id && m.id !== bebeId && estAdulte(m)), [members, me.id, bebeId])
  // la première fois : moi et l'autre parent (celui qui a ajouté le bébé, sinon le premier adulte) ; qui allaite : la
  // maman, si on la reconnaît à son personnage (on peut toujours changer)
  const depart = useMemo(() => {
    if (r || !bebe) return null
    const partenaire = bebe.managed_by && bebe.managed_by !== me.id && adultes.some((m) => m.id === bebe.managed_by) ? bebe.managed_by : adultes[0]?.id
    if (!partenaire) return null
    const parents = [me.id, partenaire]
    const femmes = parents.filter((id) => {
      const m = members.find((x) => x.id === id)
      return !!m?.avatar?.startsWith('perso:') && nearest(lookOf(m.avatar)).g === 'femme'
    })
    return reglageDeDepart({ family_id: fid, bebe_id: bebeId, parents, repas: 'sein', allaite: femmes.length === 1 ? femmes[0] : null, now })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, bebe, adultes, me.id, fid, bebeId])
  const regle = !r || brouillon !== null
  const b = brouillon ?? (r ? null : depart)
  // changer de vue : on repart du haut de la feuille
  const haut = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = haut.current?.closest('.nidoo-sheet-scroll')
    if (box) box.scrollTop = 0
  }, [regle])

  if (!bebe) return null
  const titre = `Les nuits ${de(nom)}`
  const enregistrer = async (n: ReglageNuits) => {
    const ok = await ecrire((x) => ({ ...x, reglages: [...x.reglages.filter((y) => y.bebe_id !== n.bebe_id), n] }), () => api.reglerNuits(fid, n))
    if (ok) success()
    else warn()
    return ok
  }
  const valider = async () => {
    if (!b || envoi || (b.repas !== 'biberon' && !b.allaite)) return
    setEnvoi(true)
    const ok = await enregistrer(b)
    setEnvoi(false)
    if (ok) setBrouillon(null)
    else setSouci((x) => x + 1)
  }
  const pret = !!b && (b.repas === 'biberon' || !!b.allaite)

  return (
    <Sheet
      title={regle && r ? 'Les gardes et les heures' : titre}
      onClose={onClose}
      sombre
      tall
      sansFilet
      retour={r && brouillon ? () => setBrouillon(null) : undefined}
      footer={
        regle && b ? (
          <div>
            {souci > 0 && (
              <p key={souci} className="secoue mb-2 text-center text-note font-semibold nuit-ambre" role="status">
                Pas de réseau : réessaie dans un instant.
              </p>
            )}
            <button type="button" onClick={() => void valider()} disabled={!pret || envoi} aria-busy={envoi} className="nuit-bouton presse btn-fondu flex h-[54px] w-full items-center justify-center gap-2 rounded-full text-corps font-bold">
              {envoi && <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true" />}
              {!pret ? 'Dis qui allaite' : r ? 'Enregistrer' : 'C’est parti'}
            </button>
          </div>
        ) : undefined
      }
    >
      <div ref={haut} key={regle ? 'reglages' : 'nuit'} className="anim-fondu">
        {nuits === null ? (
          <p className="py-10 text-center text-sous nuit-doux">Les nuits arrivent bientôt dans ta maison.</p>
        ) : nuits === undefined && !r ? (
          <div className="grid place-items-center py-16" role="status" aria-label="Chargement">
            <span className="nuit-lune motion-safe:animate-pulse" aria-hidden="true"><Moon size={30} strokeWidth={2} /></span>
          </div>
        ) : regle ? (
          b ? (
            <Reglages depart={!r} b={b} nom={nom} me={me} members={members} adultes={adultes} now={now} onChange={(x) => (select(), setBrouillon(ajuster(x)))} />
          ) : (
            <>
              <Accroche nom={nom} />
              <div className="nuit-carte mt-5 px-4 py-5 text-center">
                <p className="text-sous font-bold">Il faut être deux</p>
                <p className="mt-1 text-note nuit-doux">Invite l’autre parent dans la maison : vous pourrez vous partager les nuits {de(nom)}.</p>
                <button type="button" onClick={() => (tap(), onInviter())} className="nuit-bouton presse mt-4 inline-flex h-[50px] items-center gap-2 rounded-full px-6 text-corps font-bold">
                  <UserRoundPlus size={19} aria-hidden="true" />
                  Inviter un proche
                </button>
              </div>
            </>
          )
        ) : (
          <>
            <CetteNuit r={r!} nom={nom} now={now} peutRegler={peutRegler} onEchanger={(cle) => void enregistrer(echanger(r!, cle))} />
            <Noter r={r!} nom={nom} now={now} reveils={nuits?.reveils ?? []} ecrire={ecrire} />
            <Releve r={r!} now={now} reveils={nuits?.reveils ?? []} />
            <Journal r={r!} now={now} reveils={nuits?.reveils ?? []} ecrire={ecrire} />
            {peutRegler && (
              <button type="button" onClick={() => (tap(), setBrouillon({ ...r!, parents: [...r!.parents] }))} className="nuit-ligne presse mt-5 flex min-h-[56px] w-full items-center gap-3 rounded-groupe px-4 text-left">
                <SlidersHorizontal size={19} className="nuit-doux shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sous font-bold">Les gardes et les heures</span>
                <ChevronRight size={17} className="nuit-doux shrink-0" aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </div>
    </Sheet>
  )
}

/** Qui est de garde, la nuit en frise, et « Échanger ce soir ». */
function CetteNuit({ r, nom, now, peutRegler, onEchanger }: { r: ReglageNuits; nom: string; now: Date; peutRegler: boolean; onEchanger: (cle: string) => void }) {
  const { state } = useHome()
  const { me, members } = state
  const e = etatNuit(r, now)
  const qui = (id: string) => members.find((m) => m.id === id)
  const nomDe = (id: string) => (id === me.id ? 'toi' : prenom(qui(id)))
  const Nom = (id: string) => (id === me.id ? 'Toi' : prenom(qui(id)))
  const parent = r.parents.includes(me.id)
  let titre: string, sous: string
  if (e.enCours && e.garde) {
    const autre = e.garde === e.premier ? e.second : e.premier
    if (e.garde === me.id) {
      titre = 'C’est ta garde'
      sous = e.avantReleve
        ? `Jusqu’à ${heureDe(e.releve)}, puis ${prenom(qui(autre))} prend le relais.`
        : `Jusqu’à ${heureDe(e.fin)}.${e.fin.getTime() - now.getTime() <= 90 * 60000 ? ' Le jour arrive bientôt.' : ''}`
    } else {
      titre = `${prenom(qui(e.garde))} est de garde`
      sous = !parent ? `Jusqu’à ${heureDe(e.jusqua!)}.` : e.avantReleve ? `Rendors-toi : tu prends le relais à ${heureDe(e.releve)}.` : `Dors bien, jusqu’à ${heureDe(e.fin)}.`
    }
  } else {
    titre = e.premier === me.id ? 'Ce soir, tu commences' : `Ce soir, ${prenom(qui(e.premier))} commence`
    sous = `${Nom(e.premier)} de ${heureDe(e.debut)} à ${heureDe(e.releve)}, puis ${nomDe(e.second)} jusqu’à ${heureDe(e.fin)}.`
  }
  // au sein : le parent qui n'allaite pas fait tout, sauf la tétée
  const allaitante = r.repas !== 'biberon' && r.allaite ? qui(r.allaite) : undefined
  const conseil =
    parent && allaitante && allaitante.id !== me.id
      ? `Pendant ta garde, tu fais tout sauf la tétée : tu apportes ${nom} à ${prenom(allaitante)}, puis tu recouches ${nom}.${r.repas === 'mixte' ? ` Ou un biberon de lait tiré : ${prenom(allaitante)} garde son bloc.` : ''}`
      : null
  const peutEchanger = peutRegler && (!e.enCours || e.avantReleve)
  return (
    <section className="nuit-carte mt-1 px-4 pb-4 pt-4" aria-label="Cette nuit">
      <p className="text-note font-bold nuit-doux">
        {e.enCours ? 'Cette nuit' : 'Les gardes'} · {heureDe(e.debut)} – {heureDe(e.fin)}
      </p>
      <h3 key={titre} className="anim-fondu mt-1 font-rond text-titre2">{titre}</h3>
      <p key={sous} className="anim-fondu mt-0.5 text-sous nuit-doux">{sous}</p>
      <Frise r={r} e={e} now={now} />
      {conseil && (
        <p className="mt-3 flex gap-2 text-note nuit-doux">
          <Droplet size={15} className="nuit-ambre mt-[3px] shrink-0" aria-hidden="true" />
          <span>{conseil}</span>
        </p>
      )}
      {peutEchanger && (
        <button type="button" onClick={() => (select(), onEchanger(e.cle))} className="nuit-pilule presse mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-note font-bold">
          <ArrowLeftRight size={16} aria-hidden="true" />
          {e.enCours ? 'Échanger cette nuit' : 'Échanger ce soir'}
        </button>
      )}
    </section>
  )
}

/** La nuit en frise : la garde de chacun, la relève, et maintenant. */
function Frise({ r, e, now }: { r: ReglageNuits; e: EtatNuit; now: Date }) {
  const { state } = useHome()
  const { me, members } = state
  const l = longueur(r)
  const p = premiereGarde(r) / l
  const ici = e.enCours ? Math.min(1, Math.max(0, (now.getTime() - e.debut.getTime()) / (l * 60000))) : null
  // la couleur suit la personne (ambre pour moi, ou pour le premier parent), pas la place dans la nuit
  const chaud = r.parents.includes(me.id) ? me.id : r.parents[0]
  const part = (id: string, largeur: number, debut: Date, fin: Date) => {
    const m = members.find((x) => x.id === id)
    return (
      <div className={`nuit-part ${id === chaud ? 'nuit-part-a' : 'nuit-part-b'}`} style={{ flexGrow: largeur }} aria-label={`${id === me.id ? 'Toi' : prenom(m)} : de ${heureDe(debut)} à ${heureDe(fin)}`} role="listitem">
        {m && <Avatar m={m} size={28} />}
        <span className="min-w-0 truncate text-note font-bold">{id === me.id ? 'Toi' : prenom(m)}</span>
      </div>
    )
  }
  return (
    <div className="mt-4">
      <div className="nuit-frise" role="list" aria-label="Les gardes">
        {part(e.premier, p, e.debut, e.releve)}
        {part(e.second, 1 - p, e.releve, e.fin)}
        {ici !== null && (
          <>
            <span className="nuit-passe" style={{ width: `${ici * 100}%` }} aria-hidden="true" />
            <span className="nuit-maintenant" style={{ left: `calc(${ici * 100}% - 1px)` }} aria-hidden="true" />
          </>
        )}
      </div>
      <div className="relative mt-1.5 h-4 text-legende tabular-nums nuit-doux" aria-hidden="true">
        <span className="absolute left-1">{heure(r.debut)}</span>
        <span className="absolute -translate-x-1/2 font-bold nuit-clair" style={{ left: `${p * 100}%` }}>{heure(r.releve)}</span>
        <span className="absolute right-1">{heure(r.fin)}</span>
      </div>
    </div>
  )
}

/** Noter un réveil : un toucher, la tuile répond, la ligne arrive dans le journal. */
function Noter({ r, nom, now, reveils, ecrire }: { r: ReglageNuits; nom: string; now: Date; reveils: Reveil[]; ecrire: ReturnType<typeof useNuits>['ecrire'] }) {
  const { state, api } = useHome()
  const fid = state.family.id
  const [fait, setFait] = useState<string | null>(null)
  const [souci, setSouci] = useState(0)
  const minuterie = useRef(0)
  useEffect(() => () => window.clearTimeout(minuterie.current), [])
  const rel = pourLaReleve(reveils, r.bebe_id, now)
  const noter = async (kind: GenreReveil, cote: Cote | null = null) => {
    success()
    const x: Reveil = { id: uid(), family_id: fid, bebe_id: r.bebe_id, member_id: state.me.id, kind, cote, at: new Date().toISOString() }
    const cle = kind + (cote ?? '')
    setFait(cle)
    window.clearTimeout(minuterie.current)
    minuterie.current = window.setTimeout(() => setFait(null), 1400)
    neufs.add(x.id)
    window.setTimeout(() => neufs.delete(x.id), 2500)
    const ok = await ecrire((n) => ({ ...n, reveils: [x, ...n.reveils] }), () => api.noterReveil(fid, x))
    if (!ok) {
      warn()
      setFait(null)
      setSouci((s) => s + 1)
    }
  }
  const genres = genresPour(r.repas)
  return (
    <section className="mt-5" aria-labelledby="nuit-noter">
      <h3 id="nuit-noter" className="mb-2 px-1 text-note font-bold nuit-doux">Noter un réveil</h3>
      <div className="grid grid-cols-2 gap-2.5">
        {genres.map((k) =>
          k === 'tetee' ? (
            <div key={k} className="nuit-tuile col-span-2 flex items-stretch gap-1 p-1.5" role="group" aria-label={`Tétée de ${nom}`}>
              {(['g', 'd'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void noter('tetee', c)}
                  data-fait={fait === 'tetee' + c}
                  className={`nuit-cote presse btn-fondu flex min-h-[76px] flex-1 flex-col items-center justify-center gap-1 rounded-[17px] ${rel.coteSuivant === c ? 'nuit-cote-conseille' : ''}`}
                  aria-label={`Tétée, côté ${nomCote(c)}${rel.coteSuivant === c ? ', c’est son tour' : ''}`}
                >
                  <Icone fait={fait === 'tetee' + c}>
                    <Droplet size={22} strokeWidth={2.2} />
                  </Icone>
                  <span className="text-sous font-extrabold">Tétée · {c === 'g' ? 'gauche' : 'droit'}</span>
                  <span className={`text-legende font-semibold ${rel.coteSuivant === c ? 'nuit-ambre' : 'nuit-doux'}`}>{rel.coteSuivant === c ? 'À son tour' : '\u00a0'}</span>
                </button>
              ))}
            </div>
          ) : (
            <button
              key={k}
              type="button"
              onClick={() => void noter(k)}
              data-fait={fait === k}
              className={`nuit-tuile presse btn-fondu flex items-center justify-center ${k === 'biberon' ? 'col-span-2 min-h-[76px] gap-2.5' : 'min-h-[84px] flex-col gap-1.5'}`}
              aria-label={NOMS[k]}
            >
              <Icone fait={fait === k}>
                {(() => {
                  const I = ICONES[k]
                  return <I size={22} strokeWidth={2.2} />
                })()}
              </Icone>
              <span className="text-sous font-extrabold">{NOMS[k]}</span>
            </button>
          ),
        )}
      </div>
      {souci > 0 && (
        <p key={souci} className="secoue mt-2 text-center text-note font-semibold nuit-ambre" role="status">
          Pas de réseau : ce réveil n’a pas été noté. Réessaie.
        </p>
      )}
    </section>
  )
}

/** L'icône d'une tuile, qui devient une coche le temps de dire « c'est noté ». */
function Icone({ fait, children }: { fait: boolean; children: ReactNode }) {
  return (
    <span className="bascule bascule-icone h-7 w-7" data-on={fait} aria-hidden="true">
      <span className="bascule-off grid place-items-center">{children}</span>
      <span className="bascule-on grid place-items-center nuit-ambre">
        <Check size={24} strokeWidth={3} />
      </span>
    </span>
  )
}

/** Les réveils notés à l'instant sur ce téléphone : leur ligne arrive dans le journal avec un reflet. */
const neufs = new Set<string>()

/** Pour la relève : la dernière tétée (et le côté suivant), la dernière couche. */
function Releve({ r, now, reveils }: { r: ReglageNuits; now: Date; reveils: Reveil[] }) {
  const rel = pourLaReleve(reveils, r.bebe_id, now)
  if (!rel.repas && !rel.couche) return null
  return (
    <section className="nuit-carte mt-5 px-4 py-3.5" aria-labelledby="nuit-releve">
      <h3 id="nuit-releve" className="text-note font-bold nuit-doux">Pour la relève</h3>
      <ul className="mt-2.5 space-y-3">
        {rel.repas && (
          <li className="flex items-start gap-3">
            <span className="nuit-pastille mt-0.5" aria-hidden="true">{rel.repas.kind === 'tetee' ? <Droplet size={17} /> : <Milk size={17} />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sous font-bold">{rel.repas.kind === 'tetee' ? 'Dernière tétée' : 'Dernier biberon'} à {heureDe(new Date(rel.repas.at))}</span>
              <span className="block text-note nuit-doux">
                {rel.repas.cote ? `Côté ${nomCote(rel.repas.cote)} · ` : ''}
                {ilYA(rel.repas.at, now)}
              </span>
              {rel.coteSuivant && <span className="mt-0.5 block text-note font-bold nuit-ambre">La prochaine : côté {nomCote(rel.coteSuivant)}</span>}
            </span>
          </li>
        )}
        {rel.couche && (
          <li className="flex items-start gap-3">
            <span className="nuit-pastille mt-0.5" aria-hidden="true"><Sparkles size={17} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sous font-bold">Couche changée à {heureDe(new Date(rel.couche.at))}</span>
              <span className="block text-note nuit-doux">{ilYA(rel.couche.at, now)}</span>
            </span>
          </li>
        )}
      </ul>
    </section>
  )
}

/** Le journal de la nuit (en cours, ou la dernière, le jour) : qui s'est levé, à quelle heure, pour quoi. */
function Journal({ r, now, reveils, ecrire }: { r: ReglageNuits; now: Date; reveils: Reveil[]; ecrire: ReturnType<typeof useNuits>['ecrire'] }) {
  const { state, api } = useHome()
  const fid = state.family.id
  const { me, members } = state
  const e = etatNuit(r, now)
  const cle = e.enCours ? e.cle : nuitDerniere(r, now)
  const liste = journalDe(reveils, r, cle, now)
  // la ligne qu'on retire glisse avant de partir
  const [partants, setPartants] = useState<string[]>([])
  const n = compterReveils(liste)
  const retirer = async (x: Reveil) => {
    tap()
    setPartants((p) => [...p, x.id])
    await new Promise((ok) => window.setTimeout(ok, 220))
    const ok = await ecrire((v) => ({ ...v, reveils: v.reveils.filter((y) => y.id !== x.id) }), () => api.retirerReveil(fid, x.id))
    setPartants((p) => p.filter((id) => id !== x.id))
    if (!ok) warn()
  }
  return (
    <section className="mt-5" aria-labelledby="nuit-journal">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h3 id="nuit-journal" className="text-note font-bold nuit-doux">{e.enCours ? 'Cette nuit' : 'La nuit dernière'}</h3>
        {n > 0 && <span className="text-note tabular-nums nuit-doux">{n} réveil{n > 1 ? 's' : ''}</span>}
      </div>
      {liste.length === 0 ? (
        <p className="nuit-carte px-4 py-4 text-center text-note nuit-doux">{e.enCours ? 'Rien de noté pour l’instant. Belle nuit !' : 'Rien de noté la nuit dernière.'}</p>
      ) : (
        <ul className="nuit-carte overflow-hidden py-1.5">
          {liste.map((x) => {
            const m = members.find((y) => y.id === x.member_id)
            const I = ICONES[x.kind]
            const neuf = neufs.has(x.id)
            return (
              <li key={x.id} className={`nuit-entree flex min-h-[52px] items-center gap-3 pl-4 pr-1 ${neuf ? 'nuit-arrive' : ''} ${partants.includes(x.id) ? 'nuit-part-retire' : ''}`}>
                <span className="w-[64px] shrink-0 whitespace-nowrap text-sous font-bold tabular-nums">{heureDe(new Date(x.at))}</span>
                <I size={17} className="nuit-ambre shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sous">
                  {NOMS[x.kind]}
                  {x.cote ? ` · ${nomCote(x.cote)}` : ''}
                </span>
                {m && (
                  <span className="flex shrink-0 items-center gap-1.5 text-note nuit-doux">
                    <Avatar m={m} size={22} />
                    <span className="max-w-[72px] truncate">{m.id === me.id ? 'Toi' : prenom(m)}</span>
                  </span>
                )}
                {x.member_id === me.id ? (
                  <button type="button" onClick={() => void retirer(x)} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full nuit-doux" aria-label={`Retirer : ${NOMS[x.kind]} à ${heureDe(new Date(x.at))}`}>
                    <X size={16} strokeWidth={2.6} />
                  </button>
                ) : (
                  <span className="w-3 shrink-0" aria-hidden="true" />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

// ───── Les réglages : avec qui, ce que boit le bébé, les heures, qui commence ─────

const REPAS: { k: Repas; label: string }[] = [
  { k: 'sein', label: 'Au sein' },
  { k: 'biberon', label: 'Au biberon' },
  { k: 'mixte', label: 'Les deux' },
]

function Reglages({ depart, b, nom, me, members, adultes, now, onChange }: { depart: boolean; b: ReglageNuits; nom: string; me: Member; members: Member[]; adultes: Member[]; now: Date; onChange: (r: ReglageNuits) => void }) {
  const changer = (patch: Partial<ReglageNuits>) => onChange({ ...b, ...patch })
  const partenaire = b.parents.find((p) => p !== me.id) ?? b.parents[1]
  const moiParent = b.parents.includes(me.id)
  const qui = (id: string) => members.find((m) => m.id === id)
  const nomDe = (id: string) => (id === me.id ? 'Toi' : prenom(qui(id)))
  const bl = blocs(b)
  const ce = etatNuit(b, now)
  const premiers = { a: ce.premier, b: ce.second }
  const court = bl.premier < BLOC_CONSEILLE ? premiers.a : bl.second < BLOC_CONSEILLE ? premiers.b : null
  const releves = relevesPossibles(b)
  const i = releves.indexOf(b.releve)
  return (
    <>
      {depart && <Accroche nom={nom} />}

      {moiParent && adultes.length > 1 && (
        <Bloc titre="Avec qui ?">
          <div className="flex flex-wrap gap-2">
            {adultes.map((m) => (
              <Choix key={m.id} actif={partenaire === m.id} onClick={() => changer({ parents: [me.id, m.id], premier: b.premier === partenaire ? m.id : b.premier, allaite: b.allaite === partenaire ? m.id : b.allaite })}>
                <Avatar m={m} size={26} />
                {m.display_name}
              </Choix>
            ))}
          </div>
        </Bloc>
      )}

      <Bloc titre={`${nom} boit…`}>
        <div className="grid grid-cols-3 gap-2">
          {REPAS.map((x) => (
            <Choix key={x.k} actif={b.repas === x.k} onClick={() => changer({ repas: x.k, allaite: x.k === 'biberon' ? null : b.allaite })} centre>
              {x.label}
            </Choix>
          ))}
        </div>
        {b.repas !== 'biberon' && (
          <div className="anim-fondu mt-3">
            <p className="mb-2 px-1 text-note nuit-doux">Qui allaite ?</p>
            <div className="grid grid-cols-2 gap-2">
              {b.parents.map((id) => (
                <Choix key={id} actif={b.allaite === id} onClick={() => changer({ allaite: id })} centre>
                  {qui(id) && <Avatar m={qui(id)!} size={26} />}
                  {nomDe(id)}
                </Choix>
              ))}
            </div>
          </div>
        )}
      </Bloc>

      <Bloc titre="Les heures">
        <div className="nuit-carte px-4">
          <Pas label="La nuit commence" valeur={heure(b.debut)} moins={b.debut > DEBUTS[0] ? () => changer({ debut: b.debut - 30 }) : undefined} plus={b.debut < DEBUTS[DEBUTS.length - 1] ? () => changer({ debut: b.debut + 30 }) : undefined} />
          <Pas label="La relève" valeur={heure(b.releve)} moins={i > 0 ? () => changer({ releve: releves[i - 1] }) : undefined} plus={i < releves.length - 1 ? () => changer({ releve: releves[i + 1] }) : undefined} fort />
          <Pas label="La nuit finit" valeur={heure(b.fin)} moins={b.fin > FINS[0] ? () => changer({ fin: b.fin - 30 }) : undefined} plus={b.fin < FINS[FINS.length - 1] ? () => changer({ fin: b.fin + 30 }) : undefined} />
        </div>
        <p key={`${bl.premier}-${bl.second}-${premiers.a}`} className={`anim-fondu mt-2.5 px-1 text-note ${court ? 'font-semibold nuit-ambre' : 'nuit-doux'}`}>
          {court
            ? `${court === me.id ? 'Tu ne dors' : `${nomDe(court)} ne dort`} que ${duree(court === premiers.a ? bl.premier : bl.second)} d’affilée : en dessous de 4 h, le sommeil répare mal. Déplace un peu la relève.`
            : bl.premier === bl.second
              ? `Chacun dort ${duree(bl.premier)} d’affilée.`
              : `${premiers.a === me.id ? 'Tu dors' : `${nomDe(premiers.a)} dort`} ${duree(bl.premier)} d’affilée, ${premiers.b === me.id ? 'toi' : nomDe(premiers.b)} ${duree(bl.second)}.`}
        </p>
      </Bloc>

      <Bloc titre={ce.enCours ? 'Qui commence cette nuit ?' : 'Qui commence ce soir ?'}>
        <div className="grid grid-cols-2 gap-2">
          {b.parents.map((id) => (
            <Choix key={id} actif={ce.premier === id} onClick={() => changer({ premier: id, ref: ce.cle })} centre>
              {qui(id) && <Avatar m={qui(id)!} size={26} />}
              {nomDe(id)}
            </Choix>
          ))}
        </div>
        <p className="mt-2.5 px-1 text-note nuit-doux">Ensuite, on alterne chaque soir : personne ne prend toujours la même garde.</p>
      </Bloc>
    </>
  )
}


/** Le début de la feuille, la première fois : la lune, et l'idée en une phrase. */
function Accroche({ nom }: { nom: string }) {
  return (
    <div className="flex flex-col items-center pb-1 pt-2 text-center">
      <span className="nuit-lune" aria-hidden="true">
        <Moon size={30} strokeWidth={2} />
      </span>
      <p className="mt-3 font-rond text-titre3">Chacun sa garde, chacun son vrai sommeil</p>
      <p className="mt-1.5 max-w-[320px] text-note nuit-doux">
        La nuit est coupée en deux. Pendant ta garde, tu t’occupes {de(nom)} ; pendant celle de l’autre, tu dors d’une traite.
      </p>
    </div>
  )
}

function Bloc({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="mb-2 px-1 text-note font-bold nuit-doux">{titre}</h3>
      {children}
    </section>
  )
}

function Choix({ actif, onClick, children, centre = false }: { actif: boolean; onClick: () => void; children: ReactNode; centre?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={actif} className={`nuit-choix presse btn-fondu flex min-h-[48px] items-center gap-2 rounded-[16px] px-3 text-sous font-bold ${centre ? 'justify-center' : 'pr-4'}`}>
      {children}
    </button>
  )
}

/** Une heure qu'on avance ou recule d'une demi-heure. */
function Pas({ label, valeur, moins, plus, fort = false }: { label: string; valeur: string; moins?: () => void; plus?: () => void; fort?: boolean }) {
  return (
    <div className="flex min-h-[60px] items-center gap-2">
      <span className={`min-w-0 flex-1 text-sous ${fort ? 'font-extrabold' : 'font-semibold'}`}>{label}</span>
      <button type="button" onClick={moins} disabled={!moins} className="nuit-rond presse grid h-11 w-11 place-items-center rounded-full disabled:opacity-30" aria-label={`${label} : une demi-heure plus tôt`}>
        <Minus size={17} strokeWidth={2.6} />
      </button>
      <span key={valeur} className={`anim-fondu w-[72px] text-center text-corps font-extrabold tabular-nums ${fort ? 'nuit-ambre' : ''}`} aria-live="polite">{valeur}</span>
      <button type="button" onClick={plus} disabled={!plus} className="nuit-rond presse grid h-11 w-11 place-items-center rounded-full disabled:opacity-30" aria-label={`${label} : une demi-heure plus tard`}>
        <Plus size={17} strokeWidth={2.6} />
      </button>
    </div>
  )
}
