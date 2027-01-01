// Les nuits d'un bébé, à deux (Elisa, 9 déc.) : « Comment faire ça de manière vraiment intelligente ? ». Pas les
// réveils partagés à 50/50 : la nuit coupée en deux gardes, pour que chacun ait un vrai bloc de sommeil d'affilée.
// Une feuille de nuit, tamisée (rien de blanc qui éblouisse à 3 h) : qui est de garde, noter un réveil d'un toucher,
// et ce que celui qui prend le relais doit savoir, sans réveiller l'autre. Zéro bandeau ; la nuit, rien ne sonne chez
// celui qui dort (les notifications des nuits viennent de la base : qui veille ce soir, un tour ou une heure qui change).
import { chiffresBiberon, mlEcrits, mlEnChangeant, quantiteDite, saisieBiberon, type UniteBiberon } from '../lib/biberons'
import { choisirUnite, useUniteBiberon } from '../lib/uniteBiberon'
import { premierJour, septJours } from '../lib/semainePays'
import { locale } from '../langues/parole'
import { instantA } from '../lib/fuseau'
import { CalendarDays, ChevronLeft, ArrowLeftRight, Check, ChevronRight, createLucideIcon, Droplet, Heart, History, Minus, Moon, Plus, SlidersHorizontal, Sparkles, UserRoundPlus, X } from 'lucide-react'
import { elideDe } from '../lib/elision'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { lookOf } from '../lib/look'
import { estBebe } from '../lib/personnes'
import { persoOf } from '../lib/persos'
import {
  preparerSemaine, type Rythme, bilanNuit, BLOC_CONSEILLE, DEBUTS, arranger, nuitApart, sansTour, toursDe, FINS, aLHeureDe, ajuster, blocs, cleDuJour, compterRepas, compterReveils, decaler, direChangement, duree, echanger, enSolo, etatNuit, fuseauDici, gardesDe, genresPour, heure, heureDe, ilYA, journalDe, journeeDe,
  longueur, nomCote, nuitDerniere, nuitPossible, parentsPartis, partager, pourLaReleve, pourMoi, premiereGarde, reglageDeDepart, reglageDeLaNuit, reglageDuMoment, relevesPossibles, remplacer, veillerSeul,
  type Changement, type Cote, type EtatNuit, type GenreReveil, type Nuits, type ReglageNuits, type Repas, type Reveil,
} from '../lib/nuits'
import { cleNuits } from '../lib/copieNuits'
import { fileEcrituresNuits } from '../lib/nuitsEcritures'
import { direNuits } from '../lib/nuitsDirect'
import { select, success, tap, warn } from '../lib/haptic'
import { gardeDe, heureDeux } from '../lib/deuxMaisons'
import { direJour, nuit as nuitChez, plus, ouEnEst } from '../lib/garde'
import { useHome } from '../lib/store'
import type { Backend, Member } from '../lib/types'
import { uid } from '../lib/util'
import { useDeux } from '../lib/useDeux'
import { LecteurSons, LigneSons, SonsDoux } from './sonsNuit'
import { useSonNuit } from '../lib/sonsNuit'
import { LigneQuiVeille, personneDe, QuiVeille, Tete, type Choisis } from './quiVeille'
import { Avatar, confirmer, Sheet } from './ui'

// ───── Qui est qui ─────

export { estBebe }
/** Un adulte avec son téléphone : il peut prendre une garde. */
export const estAdulte = (m: Member) => m.user_id !== null && lookOf(m.avatar, m.user_id).a === 0
/** Une grand-mère, un grand-père, d'après son personnage : on ne lui donne pas une moitié de nuit d'office. */
const estAncien = (m: Member) => !!persoOf(lookOf(m.avatar, m.user_id ?? m.id)).s
/** L'autre parent, s'il est déjà dans la maison : un adulte avec son téléphone, et celui qui a ajouté le bébé d'abord. */
export const autreParent = (bebe: Member, me: Member, members: Member[]) => {
  const l = members.filter((m) => m.id !== me.id && estAdulte(m) && !estAncien(m))
  return l.find((m) => m.id === bebe.managed_by) ?? l[0]
}
/** « Lou » plutôt que « Bébé Lou ». */
export const prenomBebe = (m: Pick<Member, 'display_name'>) => m.display_name.replace(/^b[ée]b[ée]\s+/i, '').trim() || m.display_name
/** « de Lou », « d’Emma ». */
export const de = elideDe
/** « Nos nuits » (Elisa, 25 déc. : « c'est pas une garde, c'est des parents qui échangent les nuits »), et avec qui quand il y a
 *  plusieurs bébés. On dit : tu veilles sur Lou, Papa prend le relais. Un parent seul : « Les nuits de Lou ». */
export const titreNuits = (bebe: Pick<Member, 'display_name'>, members: Member[], seul = false) => (seul ? `Les nuits ${de(prenomBebe(bebe))}` : members.filter(estBebe).length > 1 ? `Nos nuits avec ${prenomBebe(bebe)}` : 'Nos nuits')
/** Le dernier quart d'heure avant de se lever : « dans 12 min » (null : c'est plus tard, ou ce n'est pas mon relais). */
const relaisBientot = (e: EtatNuit, moi: string, now: Date) => {
  const min = Math.ceil((e.releve.getTime() - now.getTime()) / 60000)
  return e.avantReleve && e.second === moi && min > 0 && min <= 15 ? `dans ${min} min` : null
}
const prenom = (m: Pick<Member, 'display_name'> | undefined) => m?.display_name.split(' ')[0] ?? 'l’autre'

// ───── Les nuits de la maison, partagées entre la ligne de l'accueil et la feuille ─────

type Entree = { data: Nuits | null | undefined; erreur?: boolean; file?: ReturnType<typeof fileEcrituresNuits>; abonnes: Set<() => void>; arret?: () => void; version: number }
const entrees = new Map<string, Entree>()
function entree(cle: string): Entree {
  let e = entrees.get(cle)
  if (!e) {
    // ce qu'on a vu la dernière fois : la feuille s'ouvre tout de suite, même sans réseau à 3 h du matin
    let data: Nuits | undefined
    try {
      const v = JSON.parse(localStorage.getItem(cle) ?? 'null') as Nuits | null
      if (v && Array.isArray(v.reglages) && Array.isArray(v.reveils)) data = v
    } catch {
      /* pas de copie */
    }
    e = { data, abonnes: new Set(), version: 0 }
    entrees.set(cle, e)
  }
  return e
}
function poser(cle: string, e: Entree, data: Nuits | null) {
  e.data = data
  e.erreur = false
  try {
    if (data) localStorage.setItem(cle, JSON.stringify(data))
    else localStorage.removeItem(cle)
  } catch {
    /* stockage plein : tant pis pour la copie */
  }
  e.abonnes.forEach((f) => f())
}
async function charger(api: Backend, fid: string, moi: string) {
  const cle = cleNuits(fid, moi)
  const e = entree(cle)
  const v = e.version
  try {
    const d = await api.nuits(fid)
    // un réveil noté pendant la lecture : on ne remontre pas l'ancien état
    // (seulement les nuits que je partage : celles des autres ne se gardent pas, ne se montrent pas)
    if (v === e.version && !e.file?.active()) {
      const miennes = d && pourMoi(d, moi)
      poser(cle, e, miennes)
      direNuits(miennes)
    }
  } catch {
    // En l'absence de cache, proposer de réessayer au lieu d'attendre indéfiniment.
    if (v === e.version && !e.file?.active() && e.data === undefined) { e.erreur = true; e.abonnes.forEach(f => f()) }
  }
}

export function useNuits() {
  const { api, state } = useHome()
  const fid = state.family.id
  const moi = state.me.id
  const cle = cleNuits(fid, moi)
  const e = entree(cle)
  const [, maj] = useState(0)
  useEffect(() => {
    const f = () => maj((x) => x + 1)
    e.abonnes.add(f)
    if (e.abonnes.size === 1) {
      void charger(api, fid, moi)
      const stop = api.ecouterNuits(fid, () => void charger(api, fid, moi))
      const revient = () => document.visibilityState === 'visible' && void charger(api, fid, moi)
      document.addEventListener('visibilitychange', revient)
      const t = window.setInterval(() => void charger(api, fid, moi), 4 * 60000)
      e.arret = () => (stop(), document.removeEventListener('visibilitychange', revient), window.clearInterval(t))
    }
    return () => {
      e.abonnes.delete(f)
      if (!e.abonnes.size) (e.arret?.(), (e.arret = undefined))
    }
  }, [api, fid, moi, e])
  /** Montré tout de suite ; une erreur n'efface pas un autre soin noté entre-temps. */
  const ecrire = (local: (n: Nuits) => Nuits, distant: () => Promise<void>) => {
    e.file ??= fileEcrituresNuits(
      () => e.data ?? { reglages: [], reveils: [] },
      n => { e.version++; poser(cle, e, n) },
      () => void charger(api, fid, moi),
    )
    return e.file.ajouter(local, distant)
  }
  return { nuits: e.data, api, fid, ecrire, erreur: e.erreur, recharger: () => { e.erreur = false; e.abonnes.forEach(f => f()); return charger(api, fid, moi) } }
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

/** Les nuits d'un bébé, à l'heure de sa maison et avec les heures qui valent maintenant. */
export function lireNuit(nuits: Nuits | null | undefined, bebe: string, vrai: Date) {
  const base = nuits?.reglages.find((x) => x.bebe_id === bebe)
  const loin = !!base?.fuseau && base.fuseau !== fuseauDici()
  const ici = <T extends { at: string }>(l: T[]) => (loin ? l.map((x) => ({ ...x, atReel: x.at, at: aLHeureDe(new Date(x.at), base!.fuseau).toISOString() })) : l)
  const now = loin ? aLHeureDe(vrai, base!.fuseau) : vrai
  const changements = ici((nuits?.changements ?? []).filter((x) => x.bebe_id === bebe))
  return {
    /** tel qu'enregistré (ce qu'on modifie) */ base,
    /** avec les heures de la nuit en cours */ r: base && reglageDuMoment(base, changements, now),
    now, changements, reveils: ici(nuits?.reveils ?? []), ville: loin ? (base!.fuseau!.split('/').pop() ?? '').replace(/_/g, ' ') : null,
  }
}

/** Le bébé a deux maisons et passe la nuit `cle` dans l'autre : chez qui, et la prochaine nuit ici. Sinon null (25 déc. : on
 *  lisait « tu veilles sur Lou » un soir où Lou dormait chez son papa). */
export function useAilleurs(): (bebe: string, cle: string, maintenant?: Date) => { autre: string; retour: string | null } | null {
  const { liste } = useDeux()
  return (bebe, cle, maintenant) => {
    const x = liste.find((y) => y.enfant === bebe), g = x && gardeDe(x)
    if (!x || !g || (maintenant ? ouEnEst(g, heureDeux(x, maintenant)).ici : nuitChez(g, cle)) === x.cote) return null
    let retour: string | null = null
    for (let i = 1; i <= 60 && !retour; i++) if (nuitChez(g, plus(cle, i)) === x.cote) retour = plus(cle, i)
    return { autre: x.autre, retour }
  }
}

/** Ce que dit la ligne de l'accueil. */
export function resumeNuits(r: ReglageNuits | undefined, reveils: Reveil[], me: Member, members: Member[], now: Date, /** pas d'autre parent dans la maison */ seul = false): { detail: string; accent: boolean; nuit: boolean } {
  if (!r) return { detail: seul ? 'Note une tétée ou un biberon d’un toucher' : 'Organisez-vous pour que chacun puisse se reposer', accent: false, nuit: false }
  // Le parent réellement debout peut être différent de celui qui était prévu.
  const garde = etatNuit(r, now)
  if (garde.enCours && r.parents.includes(me.id)) {
    const actif = bilanNuit(journalDe(reveils, r, garde.cle, now)).enCours
    if (actif) {
      const qui = actif.member_id === me.id ? 'Tu t’en occupes' : prenom(members.find(m => m.id === actif.member_id)) + ' s’en occupe'
      return { detail: `${qui} depuis ${heureDe(new Date(actif.at))}`, accent: false, nuit: true }
    }
  }
  // un parent seul : pas de tour à dire, mais où on en est
  if (sansTour(r, etatNuit(r, now).cle)) {
    const { repas, coteSuivant } = pourLaReleve(reveils, r.bebe_id, now), nuit = etatNuit(r, now).enCours
    if (!repas) return { detail: 'Note une tétée ou un biberon d’un toucher', accent: false, nuit }
    return { detail: `${repas.kind === 'tetee' ? 'Tétée' : 'Biberon'} à ${heureDe(new Date(repas.at))}${coteSuivant ? ` · la prochaine : côté ${nomCote(coteSuivant)}` : ''}`, accent: false, nuit }
  }
  if (parentsPartis(r, members).length) return { detail: 'Choisir avec qui partager les nuits', accent: true, nuit: false }
  const qui = (id: string) => (id === me.id ? 'toi' : personneDe(members, id).nom)
  const e = etatNuit(r, now)
  const bebe = members.find((m) => m.id === r.bebe_id)
  const nom = bebe ? prenomBebe(bebe) : 'bébé'
  if (e.enCours && e.garde) {
    const bientot = relaisBientot(e, me.id, now)
    if (bientot) return { detail: `Tu prends le relais ${bientot}`, accent: false, nuit: true }
    const rel = pourLaReleve(reveils, r.bebe_id, now)
    const repas = rel.repas ? ` · ${rel.repas.kind === 'tetee' ? 'tétée' : 'biberon'} à ${heureDe(new Date(rel.repas.at))}` : ''
    if (e.garde === me.id) return { detail: `Tu veilles sur ${nom} jusqu’à ${heureDe(e.jusqua!)}${repas}`, accent: false, nuit: true }
    if (r.parents.includes(me.id)) return { detail: `${qui(e.garde)} veille sur ${nom} jusqu’à ${heureDe(e.jusqua!)} : dors bien`, accent: false, nuit: true }
    return { detail: `${qui(e.garde)} veille sur ${nom} jusqu’à ${heureDe(e.jusqua!)}`, accent: false, nuit: true }
  }
  const ce = e.entiere ? `Ce soir : ${qui(e.premier)}, toute la nuit` : `Ce soir : ${qui(e.premier)} jusqu’à ${heureDe(e.releve)}, puis ${qui(e.second)}`
  // le matin : la nuit d'avant, en un mot
  if (now.getHours() < 12) {
    const n = compterReveils(journalDe(reveils, r, nuitDerniere(r, now), now))
    if (n) return { detail: `Cette nuit : ${n} réveil${n > 1 ? 's' : ''} · ${ce.charAt(0).toLowerCase()}${ce.slice(1)}`, accent: false, nuit: false }
  }
  return { detail: ce, accent: false, nuit: false }
}

// ───── La feuille ─────

const NOMS: Record<GenreReveil, string> = { tetee: 'Tétée', biberon: 'Biberon', couche: 'Couche changée', calin: 'Câlin', rendormi: 'Rendormi', reveil: 'Réveil' }
/** Un vrai biberon, penché (celui de lucide est une bouteille de lait) : le même, plein, sur le widget (VuesNuits.swift). */
const PENCHE = 'rotate(28 12 12)'
const Biberon = createLucideIcon('Biberon', [
  ['path', { key: 'tetine', transform: PENCHE, fill: 'currentColor', stroke: 'none', d: 'M10.3 3.3v-.9a1.7 1.7 0 0 1 3.4 0v.9c0 .9.6 1.2 1.5 1.8 1.2.8 1.9 1.6 2 2.7H6.8c.1-1.1.8-1.9 2-2.7.9-.6 1.5-.9 1.5-1.8z' }],
  ['path', { key: 'bague', transform: PENCHE, d: 'M6 9.6h12' }],
  ['path', { key: 'corps', transform: PENCHE, d: 'M7.2 9.6v9.6a3 3 0 0 0 3 3h3.6a3 3 0 0 0 3-3V9.6' }],
  ['path', { key: 'traits', transform: PENCHE, d: 'M13.4 13.6h3.2M13.4 17.4h3.2' }],
])
const ICONES: Record<GenreReveil, typeof Droplet> = { tetee: Droplet, biberon: Biberon, couche: Sparkles, calin: Heart, rendormi: Moon, reveil: UserRoundPlus }

export function NuitsSheet({ bebeId, onClose, onInviter }: { bebeId: string; onClose: () => void; onInviter: () => void }) {
  const { state, run } = useHome()
  const { me, members } = state
  const { nuits, api, fid, ecrire, erreur, recharger } = useNuits()
  const vrai = useMaintenant()
  const ailleursDe = useAilleurs()
  const bebe = members.find((m) => m.id === bebeId)
  // (à l'heure de la maison du bébé, avec les heures qui valaient au début de la nuit : lib/nuits.ts)
  const { base, r, now, changements, reveils, ville } = lireNuit(nuits, bebeId, vrai)
  // les réglages en cours de changement (null : on regarde la nuit) ; sans réglages, on règle la première fois
  const [rythme, changerRythme] = useState<Rythme>('actuel')
  const [brouillon, setBrouillon] = useState<ReglageNuits | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [souci, setSouci] = useState(0)
  // la page des sons doux, dans la même feuille
  const [historique, setHistorique] = useState(false)
  const [sons, setSons] = useState(false)
  // « Qui veille cette nuit ? » : ce qu'on est en train de choisir, pour cette nuit seulement
  const [veilleurs, setVeilleurs] = useState<Choisis | null>(null)
  const joue = !!useSonNuit()
  const nom = bebe ? prenomBebe(bebe) : 'bébé'
  // tous ceux qui ont leur téléphone peuvent prendre une garde : les adultes d'abord, d'après leur personnage, mais un dessin
  // ne dit pas l'âge, et personne n'est écarté pour ça (Reglages les montre sous « Quelqu'un d'autre »)
  const proches = useMemo(() => members.filter((m) => m.id !== me.id && m.user_id !== null).sort((a, b) => Number(estAdulte(b)) - Number(estAdulte(a))), [members, me.id])
  // l'autre parent a quitté la maison : ses gardes ne tombent plus sur personne
  const parti = base ? parentsPartis(base, members)[0] : undefined
  // ce soir, il dort dans son autre maison : personne ne veille ici
  const ailleurs = r && !parti ? ailleursDe(bebeId, etatNuit(r, now).cle) : null
  // Il peut être encore ici cet après-midi, même s'il dort ailleurs ce soir.
  const estIci = !r || !ailleursDe(bebeId, etatNuit(r, now).cle, vrai)
  // la première fois : moi et l'autre parent (celui qui a ajouté le bébé, sinon le premier adulte) ; qui allaite : la
  // maman, si on la reconnaît à son personnage (on peut toujours changer). L'autre parent n'est pas dans Nidoo : juste moi,
  // et on note tout de suite (à 3 h du matin, on lisait « Il faut être deux » ; Elisa, 26 déc.)
  const depart = useMemo(() => {
    if (base || !bebe) return null
    const partenaire = autreParent(bebe, me, members)?.id
    const parents = partenaire ? [me.id, partenaire] : [me.id]
    const femmes = parents.filter((id) => {
      const m = members.find((x) => x.id === id)
      return !!m?.avatar?.startsWith('perso:') && persoOf(lookOf(m.avatar)).g === 'femme'
    })
    // (un papa seul : au biberon d'abord)
    const repas: Repas = !partenaire && me.avatar?.startsWith('perso:') && persoOf(lookOf(me.avatar)).g === 'homme' ? 'biberon' : 'sein'
    return { ...reglageDeDepart({ family_id: fid, bebe_id: bebeId, parents, repas, allaite: !partenaire ? me.id : femmes.length === 1 ? femmes[0] : null, now }), fuseau: fuseauDici() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, bebe, members, me, fid, bebeId])
  const regle = !base || brouillon !== null
  const b = brouillon ?? (base ? null : depart)
  // changer de vue : on repart du haut de la feuille
  const haut = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = haut.current?.closest('.nidoo-sheet-scroll')
    if (box) box.scrollTop = 0
  }, [regle, sons, historique, !!veilleurs])

  if (!bebe) return null
  const solo = !!base && enSolo(base)
  const aDeux = autreParent(bebe, me, members)
  const titre = titreNuits(bebe, members, base ? solo : !aDeux)
  const enregistrer = async (n: ReglageNuits) => {
    const ok = await ecrire((x) => ({ ...x, reglages: [...x.reglages.filter((y) => y.bebe_id !== n.bebe_id), n] }), () => api.reglerNuits(fid, n))
    if (ok) success()
    else warn()
    return ok
  }
  const ceSoir = r && etatNuit(r, now)
  /** ni tour ni relais cette nuit : je suis seul avec lui, et rien d'arrangé */
  const seule = !!r && sansTour(r, ceSoir!.cle)
  const jeVeille = !!r && !parti && !ailleurs && !seule && ceSoir!.garde === me.id
  const arrangerNuit = async (t: Choisis | null) => {
    if (!base || !ceSoir || envoi) return
    setEnvoi(true)
    const ok = await enregistrer(arranger(base, ceSoir.cle, t))
    setEnvoi(false)
    if (ok) setVeilleurs(null)
    else setSouci((x) => x + 1)
  }
  const semaine = b && !enSolo(b) && b.apart ? preparerSemaine(b, now, rythme) : null
  const pret = !!b && !semaine?.plein && (b.repas === 'biberon' || (!!b.allaite && b.parents.includes(b.allaite)))
  const valider = async () => {
    if (!b || envoi || !pret) return
    // on ne remplace pas l'autre parent dans son dos : on le confirme, et il reçoit un mot
    const ecarte = base && members.find((m) => base.parents.includes(m.id) && !b.parents.includes(m.id))
    const nouveau = members.find((m) => m.id !== me.id && b.parents.includes(m.id))
    const mot = !ecarte ? null : nouveau ? `Pour que tu le saches : les nuits ${de(nom)}, je les partage avec ${prenom(nouveau)} maintenant.` : `Pour que tu le saches : je m’occupe des nuits ${de(nom)} de mon côté maintenant.`
    if (ecarte && !(await confirmer({ title: nouveau ? `Continuer avec ${prenom(nouveau)} ?` : 'Continuer sans vous relayer ?', message: `${prenom(ecarte)} ne verra plus les nuits ${de(nom)}, et recevra ce mot de ta part : « ${mot} »`, confirm: 'Continuer', icone: <Moon size={24} strokeWidth={2.2} /> }))) return
    setEnvoi(true)
    const ok = await enregistrer(semaine?.planning ?? b)
    setEnvoi(false)
    if (!ok) return setSouci((x) => x + 1)
    if (ecarte && mot) void run((a) => a.sendThought(fid, me.id, ecarte.id, 'mot', mot))
    changerRythme('actuel')
    setBrouillon(null)
  }

  const matin = !!ceSoir && !ceSoir.enCours && now.getHours() < 12
  const derniereCle = base && matin ? nuitDerniere(base, now) : null
  const derniereNuit = base && derniereCle ? journalDe(reveils, reglageDeLaNuit(base, changements, derniereCle), derniereCle, now) : []
  const bilanMatin = derniereNuit.length > 0 && !bilanNuit(derniereNuit).enCours
  const binome = base?.parents.find(id => id !== me.id)
  const partageAvec = binome && members.find(m => m.id === binome)
  const ligneSons = <LigneSons nom={nom} onOuvrir={() => setSons(true)} />
  return (
    <Sheet
      title={veilleurs && ceSoir ? (ceSoir.enCours ? 'Qui veille cette nuit ?' : 'Qui veille ce soir ?') : historique ? 'Historique des nuits' : sons ? 'Les sons doux' : regle && base ? (enSolo(b ?? base) ? 'Tes réglages' : 'Planning habituel') : titre}
      onClose={onClose}
      sombre
      tall
      sansFilet
      retour={veilleurs ? () => setVeilleurs(null) : historique ? () => setHistorique(false) : sons ? () => setSons(false) : base && brouillon ? () => { changerRythme('actuel'); setBrouillon(null) } : undefined}
      footer={
        veilleurs ? (
          <div>
            {souci > 0 && <p key={souci} className="secoue mb-2 text-center text-note font-semibold nuit-ambre" role="status">Pas enregistré : vérifie ta connexion et réessaie.</p>}
            <button type="button" onClick={() => void arrangerNuit(veilleurs)} disabled={envoi} aria-busy={envoi} className="nuit-bouton presse btn-fondu flex h-[54px] w-full items-center justify-center gap-2 rounded-full text-corps font-bold">Enregistrer</button>
          </div>
        ) : sons ? (joue ? <LecteurSons /> : undefined) : regle && b && nuits != null && (base || !nuits.prises?.includes(bebeId)) ? (
          <div>
            {souci > 0 && (
              <p key={souci} className="secoue mb-2 text-center text-note font-semibold nuit-ambre" role="status">
                Pas enregistré : vérifie ta connexion et réessaie.
              </p>
            )}
            <button type="button" onClick={() => void valider()} disabled={!pret || envoi} aria-busy={envoi} className="nuit-bouton presse btn-fondu flex h-[54px] w-full items-center justify-center gap-2 rounded-full text-corps font-bold">
              {envoi && <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true" />}
              {semaine?.plein ? 'Trop de nuits personnalisées' : !pret ? 'Choisis qui allaite' : base ? 'Enregistrer' : 'Enregistrer les nuits'}
            </button>
          </div>
        ) : undefined
      }
    >
      <div ref={haut} key={veilleurs ? 'veilleurs' : historique ? 'historique' : sons ? 'sons' : regle ? 'reglages' : 'nuit'} className="anim-fondu">
        {veilleurs && r && base ? (
          <QuiVeille r={r} now={now} t={veilleurs} me={me} members={members} habituel={!nuitApart(base, ceSoir!.cle)} onChange={setVeilleurs} onHabituel={() => void arrangerNuit(null)} />
        ) : sons ? (
          <SonsDoux nom={nom} />
        ) : nuits === null ? (
          <p className="py-10 text-center text-sous nuit-doux">Les nuits arrivent bientôt dans ta maison.</p>
        ) : nuits === undefined && erreur ? (
          <div className="nuit-carte px-4 py-8 text-center" role="alert">
            <p className="text-sous font-bold nuit-clair">Impossible de charger les nuits.</p>
            <button type="button" onClick={() => void recharger()} className="nuit-bouton presse mt-4 min-h-11 rounded-full px-5 font-bold">Réessayer</button>
          </div>
        ) : nuits === undefined && !base ? (
          <div className="grid place-items-center py-16" role="status" aria-label="Chargement">
            <span className="nuit-lune motion-safe:animate-pulse" aria-hidden="true"><Moon size={30} strokeWidth={2} /></span>
          </div>
        ) : !base && nuits?.prises?.includes(bebeId) ? (
          <div className="flex flex-col items-center py-14 text-center">
            <span className="nuit-lune" aria-hidden="true"><Moon size={30} strokeWidth={2} /></span>
            <p className="mt-4 max-w-[280px] text-sous nuit-doux">Les nuits {de(nom)} sont déjà organisées. Le journal est réservé aux personnes du planning habituel.</p>
            {ligneSons}
          </div>
        ) : historique && base && r && nuits ? (
          <Historique key={fid + bebeId + me.id} base={base} r={r} now={now} nuits={nuits} ecrire={ecrire} ville={ville} />
        ) : regle ? (
          b && (
            <>
              <Reglages depart={!base} b={b} avant={base} nom={nom} me={me} members={members} proches={proches} now={now} trace={!!nuits?.trace} onInviter={onInviter} onChange={(x) => {
                if (b.parents.join() !== x.parents.join()) changerRythme('actuel')
                select()
                setBrouillon(ajuster(x))
              }} />
              {semaine && <Semaine semaine={semaine} rythme={rythme} choisir={changerRythme} me={me} members={members} />}
              {!base && ligneSons}
              <Traces liste={changements} tout now={now} />
            </>
          )
        ) : (
          <>
            {ville && <p className="mb-2 text-center text-note nuit-doux">Tu es loin : les heures sont celles de {ville}, là où dort {nom}.</p>}
            {bilanMatin && (
              <button type="button" className="nuit-carte presse mb-3 w-full px-3 pt-3 text-left" onClick={() => (tap(), setHistorique(true))}>
                <span className="mb-1 flex items-center justify-between px-1 font-bold">
                  La nuit dernière
                  <span className="nuit-ambre flex min-h-11 items-center gap-1 text-note">Détails <ChevronRight size={16} aria-hidden="true" /></span>
                </span>
                <ResumeNuit liste={derniereNuit} />
              </button>
            )}
            {!parti && !ailleurs && base?.apart && <LigneQuiVeille e={ceSoir!} me={me} members={members} onOuvrir={() => { setSouci(0); setVeilleurs(toursDe(r!, ceSoir!.cle)) }} />}
            {parti
              ? <Seul nom={nom} proches={proches} onInviter={onInviter} onChoisir={(id) => (select(), setBrouillon(ajuster(remplacer(base!, parti, id))))} onSeul={() => (select(), void enregistrer(veillerSeul(base!, me.id)))} />
              : ailleurs ? <Ailleurs nom={nom} {...ailleurs} />
              : base?.apart || jeVeille || seule ? null
              : <CetteNuit r={r!} nom={nom} now={now} onEchanger={(cle) => void enregistrer(echanger(base!, cle))} />}
            {estIci && <Noter key={bebeId} r={r!} nom={nom} now={now} reveils={reveils} ecrire={ecrire} />}
            {!parti && !ailleurs && !seule && (base?.apart || jeVeille) && (
              <details className="group mt-3">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-2 text-note font-bold nuit-doux [&::-webkit-details-marker]:hidden">
                  Horaires de la nuit
                  <ChevronRight className="transition-transform group-open:rotate-90" size={17} aria-hidden="true" />
                </summary>
                <CetteNuit suite r={r!} nom={nom} now={now} onEchanger={(cle) => void enregistrer(echanger(base!, cle))} />
              </details>
            )}
            {ligneSons}
            <Journal bilanMatin={bilanMatin} ouvrir={() => setHistorique(true)} r={r!} base={base!} changements={changements} now={now} reveils={reveils} bruts={nuits?.reveils ?? []} ecrire={ecrire} />
            {/* l'autre parent arrive quand il veut : les heures et tout ce qui est noté restent */}
            {solo && (
              <button type="button" onClick={() => (tap(), aDeux ? setBrouillon(partager(base!, me.id, aDeux.id, now)) : onInviter())} className="nuit-ligne presse mt-5 flex min-h-[64px] w-full items-center gap-3 rounded-groupe px-4 py-2.5 text-left">
                {aDeux ? <Avatar m={aDeux} size={30} /> : <UserRoundPlus size={19} className="nuit-doux shrink-0" aria-hidden="true" />}
                <span className="min-w-0 flex-1"><span className="block text-sous font-bold">Partager les tours de nuit ?</span><span className="block text-note nuit-doux">{aDeux ? `Avec ${prenom(aDeux)}, chacun son tour` : 'Invite l’autre parent, quand tu veux'}</span></span>
                <ChevronRight size={17} className="nuit-doux shrink-0" aria-hidden="true" />
              </button>
            )}
            {!parti && (
              <button type="button" onClick={() => (tap(), setBrouillon({ ...base!, parents: [...base!.parents] }))} className={`nuit-ligne presse flex min-h-[56px] w-full items-center gap-3 rounded-groupe px-4 text-left ${solo ? 'mt-2.5' : 'mt-5'}`}>
                <SlidersHorizontal size={19} className="nuit-doux shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 text-sous font-bold">{solo ? 'Tes réglages' : 'Planning habituel'}</span>
                <ChevronRight size={17} className="nuit-doux shrink-0" aria-hidden="true" />
              </button>
            )}
            <Traces liste={changements} now={now} />
            {!parti && <p className="mt-4 text-center text-legende nuit-doux">
              {partageAvec ? `Journal et commentaires visibles par toi et ${prenom(partageAvec)}.` : solo ? 'Ce journal est privé.' : 'Journal réservé aux parents du planning.'}
              {base?.apart && ' Un relais ponctuel ne donne pas accès au journal.'}
            </p>}
          </>
        )}
      </div>
    </Sheet>
  )
}

function Inviter({ titre, texte, onInviter }: { titre: string; texte: string; onInviter: () => void }) {
  return (
    <div className="nuit-carte mt-5 px-4 py-5 text-center">
      <p className="text-sous font-bold">{titre}</p>
      <p className="mt-1 text-note nuit-doux">{texte}</p>
      <button type="button" onClick={() => (tap(), onInviter())} className="nuit-bouton presse mt-4 inline-flex h-[50px] items-center gap-2 rounded-full px-6 text-corps font-bold">
        <UserRoundPlus size={19} aria-hidden="true" />
        Inviter un proche
      </button>
    </div>
  )
}

/** Ce soir, le bébé dort dans son autre maison : pas de tour, pas de frise, et le jour où vos nuits reprennent. */
const Ailleurs = ({ nom, autre, retour }: { nom: string; autre: string; retour: string | null }) => (
  <section className="nuit-carte mt-1 px-4 pb-4 pt-4" aria-label="Cette nuit">
    <h3 className="font-rond text-titre2">{nom} dort chez {autre}</h3>
    <p className="mt-0.5 text-sous nuit-doux">Pas de tour cette nuit.{retour ? ` Prochaine nuit avec ${nom} : ${direJour(retour)}.` : ''}</p>
  </section>
)

/** L'autre parent a quitté la maison : plus de garde donnée à quelqu'un qui n'est plus là. Les heures et le journal restent ;
 *  on choisit avec qui continuer, ou on continue seul à noter. Pas un mot de plus : on ne sait pas pourquoi il est parti. */
function Seul({ nom, proches, onChoisir, onSeul, onInviter }: { nom: string; proches: Member[]; onChoisir: (id: string) => void; /** juste moi */ onSeul: () => void; onInviter: () => void }) {
  // les adultes d'abord ; un personnage d'enfant ou d'ado, seulement si on le demande
  const [tous, montrerTous] = useState(false)
  const vus = proches.filter((m) => tous || estAdulte(m))
  if (!proches.length) return <Inviter titre="Pour l’instant, c’est toi" texte={`Tes heures et ton journal sont toujours là, et tu peux noter les réveils ${de(nom)}. Pour vous organiser à deux, invite un proche.`} onInviter={onInviter} />
  return (
    <section className="nuit-carte mt-1 px-4 pb-4 pt-4" aria-label="Avec qui partager les nuits">
      <h3 className="font-rond text-titre2">Avec qui partager les nuits ?</h3>
      <p className="mt-0.5 text-sous nuit-doux">Tu ne partages plus les nuits {de(nom)}. Tes horaires et ton journal sont conservés.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {vus.map((m) => (
          <Choix key={m.id} actif={false} onClick={() => onChoisir(m.id)}>
            <Avatar m={m} size={26} />
            {m.display_name}
          </Choix>
        ))}
        {vus.length < proches.length && <Choix actif={false} onClick={() => (select(), montrerTous(true))}>Quelqu’un d’autre</Choix>}
        <Choix actif={false} onClick={onSeul}>Juste moi</Choix>
      </div>
    </section>
  )
}

/** Ce qui a changé, et par qui : la dernière fois sous la nuit, les autres dans les réglages. Aucune notification. */
function Traces({ liste, tout = false, now }: { liste: Changement[]; tout?: boolean; now: Date }) {
  const { state } = useHome()
  const { me, members } = state
  const nom = (id: string | null) => (id === me.id ? 'toi' : prenom(members.find((m) => m.id === id)))
  const dits = [...liste].sort((a, b) => b.at.localeCompare(a.at)).map((c) => ({ c, quoi: direChangement(c, nom) })).filter((x) => x.quoi.length)
  const vus = tout ? dits.slice(0, 6) : dits.filter((x) => now.getTime() - Date.parse(x.c.at) < 7 * 86400000).slice(0, 1)
  if (!vus.length) return null
  const quand = (at: string) => {
    const d = new Date(at)
    const j = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000)
    return `${j <= 0 ? 'aujourd’hui' : j === 1 ? 'hier' : `le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`} à ${heureDe(d)}`
  }
  const lignes = vus.map(({ c, quoi }) => (
    <li key={c.id} className="flex gap-2.5 text-note nuit-doux">
      <History size={15} className="mt-[3px] shrink-0" aria-hidden="true" />
      <span><b className="nuit-clair">{c.par === me.id ? 'Toi' : c.par ? prenom(members.find((m) => m.id === c.par)) : 'Quelqu’un'}</b>, {quand(c.at)} : {quoi.join(', ')}</span>
    </li>
  ))
  if (!tout) return <ul className="mt-3 px-1">{lignes}</ul>
  return <Bloc titre="Ce qui a changé"><ul className="space-y-2 px-1">{lignes}</ul></Bloc>
}

/** Qui est de garde, la nuit en frise, et « Inverser les tours de ce soir ». */
function CetteNuit({ r, nom, now, suite = false, onEchanger }: { r: ReglageNuits; nom: string; now: Date; /** celui qui veille l'a déjà lu en haut : la frise et les tours seulement */ suite?: boolean; onEchanger: (cle: string) => void }) {
  const { state } = useHome()
  const { me, members } = state
  const e = etatNuit(r, now)
  const qui = (id: string) => members.find((m) => m.id === id)
  const appel = (id: string) => personneDe(members, id).nom
  const nomDe = (id: string) => (id === me.id ? 'toi' : appel(id))
  const Nom = (id: string) => (id === me.id ? 'Toi' : appel(id))
  const special = !!nuitApart(r, e.cle)
  const parent = r.parents.includes(me.id)
  let titre: string, sous: string
  if (e.enCours && e.garde) {
    const autre = e.garde === e.premier ? e.second : e.premier
    if (e.garde === me.id) {
      titre = `Tu veilles sur ${nom}`
      sous = e.avantReleve
        ? `Jusqu’à ${heureDe(e.releve)}, puis ${appel(autre)} prend le relais.`
        : `Jusqu’à ${heureDe(e.fin)}.${e.fin.getTime() - now.getTime() <= 90 * 60000 ? ' Le jour arrive bientôt.' : ''}`
    } else {
      const bientot = relaisBientot(e, me.id, now)
      titre = `${appel(e.garde)} veille sur ${nom}`
      sous = !parent ? `Jusqu’à ${heureDe(e.jusqua!)}.` : bientot ? `Tu prends le relais ${bientot}.` : e.avantReleve && e.second === me.id ? `Rendors-toi : tu prends le relais à ${heureDe(e.releve)}.` : e.avantReleve ? `Dors bien : ${appel(e.second)} prend le relais à ${heureDe(e.releve)}.` : `Dors bien, jusqu’à ${heureDe(e.fin)}.`
    }
  } else if (e.entiere) {
    titre = e.premier === me.id ? `Ce soir, tu veilles sur ${nom}` : `Ce soir, ${appel(e.premier)} veille sur ${nom}`
    sous = `Toute la nuit, jusqu’à ${heureDe(e.fin)}.`
  } else {
    titre = e.premier === me.id ? 'Ce soir, tu commences' : `Ce soir, ${appel(e.premier)} commence`
    sous = `${Nom(e.premier)} de ${heureDe(e.debut)} à ${heureDe(e.releve)}, puis ${nomDe(e.second)} jusqu’à ${heureDe(e.fin)}.`
  }
  // au sein : le parent qui n'allaite pas fait tout, sauf la tétée
  const allaitante = r.repas !== 'biberon' && r.allaite ? qui(r.allaite) : undefined
  const conseil =
    parent && allaitante && allaitante.id !== me.id && [e.premier, e.second].includes(me.id)
      ? `Quand tu veilles, tu fais tout sauf la tétée : tu apportes ${nom} à ${prenom(allaitante)}, puis tu recouches ${nom}.${r.repas === 'mixte' ? ` Ou un biberon de lait tiré : ${prenom(allaitante)} dort d’une traite.` : ''}`
      : null
  const peutEchanger = !e.entiere && (!e.enCours || e.avantReleve)
  // le tour d'après, dit en clair : échanger ce soir décale la suite (sinon le même prendrait trois premières gardes d'affilée)
  const [apres, finSuivante] = toursDe(r, plus(e.cle, 1))
  return (
    <section className="nuit-carte mt-1 px-4 pb-4 pt-4" aria-label="Cette nuit">
      <p className="text-note font-bold nuit-doux">
        {e.enCours ? 'Cette nuit' : 'La nuit'} · {heureDe(e.debut)} – {heureDe(e.fin)}
        {special && <span className="nuit-juste ml-2 inline-block rounded-full px-2 py-0.5 text-legende">Juste cette nuit</span>}
      </p>
      {!suite && <h3 key={titre} className="anim-fondu mt-1 font-rond text-titre2">{titre}</h3>}
      {!suite && <p key={sous} className="anim-fondu mt-0.5 text-sous nuit-doux">{sous}</p>}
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
          Inverser les tours
        </button>
      )}
      <p key={apres} className="anim-fondu mt-2.5 text-note nuit-doux">
        {e.enCours ? 'Nuit prochaine' : 'Demain soir'} · {Nom(apres)}{apres === finSuivante ? ' toute la nuit' : `, puis ${nomDe(finSuivante)}`}
      </p>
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
    const m = personneDe(members, id)
    return (
      <div className={`nuit-part ${id === chaud ? 'nuit-part-a' : 'nuit-part-b'}`} style={{ flexGrow: largeur }} aria-label={`${id === me.id ? 'Toi' : m.nom} : de ${heureDe(debut)} à ${heureDe(fin)}`} role="listitem">
        <Tete p={m} size={28} />
        <span className="min-w-0 truncate text-note font-bold">{id === me.id ? 'Toi' : m.nom}</span>
      </div>
    )
  }
  return (
    <div className="mt-4">
      <div className="nuit-frise" role="list" aria-label="Qui veille, et quand">
        {e.entiere ? part(e.premier, 1, e.debut, e.fin) : <>{part(e.premier, p, e.debut, e.releve)}{part(e.second, 1 - p, e.releve, e.fin)}</>}
        {ici !== null && (
          <>
            <span className="nuit-passe" style={{ width: `${ici * 100}%` }} aria-hidden="true" />
            <span className="nuit-maintenant" style={{ left: `calc(${ici * 100}% - 1px)` }} aria-hidden="true" />
          </>
        )}
      </div>
      <div className="relative mt-1.5 h-4 text-legende tabular-nums nuit-doux" aria-hidden="true">
        <span className="absolute left-1">{heure(r.debut)}</span>
        {!e.entiere && <span className="absolute -translate-x-1/2 font-bold nuit-clair" style={{ left: `${p * 100}%` }}>{heure(r.releve)}</span>}
        <span className="absolute right-1">{heure(r.fin)}</span>
      </div>
    </div>
  )
}

/** Noter un réveil : un toucher, la tuile répond, la ligne arrive dans le journal. */
function Commentaire({ valeur, changer, bloque = false }: { valeur: string; changer: (texte: string) => void; bloque?: boolean }) {
  return <textarea value={valeur} maxLength={500} rows={1} disabled={bloque}
    onChange={ev => changer(ev.currentTarget.value)}
    aria-label="Commentaire facultatif pour cette activité"
    placeholder="Commentaire (facultatif)"
    className="my-2 block min-h-11 w-full resize-none field-sizing-content max-h-32 rounded-2xl border-2 border-dashed border-white/30 bg-transparent px-3 py-2 text-[16px] nuit-clair placeholder:text-white/65 focus:border-amber-200" />
}

/** Le nombre, et son unité à côté : d'un toucher, des millilitres ou des onces (retenu sur ce téléphone). */
function Quantite({ ml, changer, place, bloque = false }: { ml: number | null; changer: (ml: number | null) => void; place?: string; bloque?: boolean }) {
  const unite = useUniteBiberon()
  // ce qu'on tape reste tel quel (« 3, »), tant que c'est la même quantité dans la même unité
  const [saisie, saisir] = useState<{ t: string; ml: number | null; u: UniteBiberon } | null>(null)
  const tape = saisie && saisie.ml === ml && saisie.u === unite ? saisie.t : null
  const texte = tape ?? (ml == null ? '' : chiffresBiberon(ml, unite))
  return (
    <div className="nuit-pilule flex min-h-11 shrink-0 items-center gap-1 rounded-full pl-2 pr-1 text-note focus-within:ring-2 focus-within:ring-amber-200/80">
      <input inputMode={unite === 'oz' ? 'decimal' : 'numeric'} enterKeyHint="done" disabled={bloque} placeholder={place} value={texte}
        aria-label={unite === 'oz' ? 'Quantité du biberon en onces (facultatif)' : 'Quantité du biberon en millilitres (facultatif)'}
        onChange={ev => {
          const t = saisieBiberon(ev.currentTarget.value, unite), n = mlEcrits(t, unite)
          saisir({ t, ml: n, u: unite })
          changer(n)
        }}
        // le nombre d'avant se remplace, il ne s'allonge pas (105 puis 150 donnait 1051)
        onFocus={ev => { const c = ev.currentTarget; requestAnimationFrame(() => c.select()) }}
        className="h-11 w-12 bg-transparent text-right text-[16px] tabular-nums outline-none placeholder:tracking-tighter" />
      <div className="nuit-deux flex rounded-full p-0.5" role="group" aria-label="Unité des biberons">
        {(['ml', 'oz'] as const).map(u => (
          <button key={u} type="button" disabled={bloque} aria-pressed={unite === u} aria-label={u === 'ml' ? 'Millilitres' : 'Onces'}
            onClick={() => {
              if (u === unite) return
              select()
              changer(tape === null ? ml : mlEnChangeant(tape, unite, u))
              choisirUnite(u)
            }}
            className="presse cible h-9 w-9 rounded-full text-note font-bold">{u}</button>
        ))}
      </div>
    </div>
  )
}

function DetailActivite({ x }: { x: Reveil }) {
  const unite = useUniteBiberon()
  return <>
    {x.ml != null && <span> · {quantiteDite(x.ml, unite)}</span>}
    {x.commentaire && <span translate="no" className="mt-1 block whitespace-pre-wrap text-note nuit-doux [overflow-wrap:anywhere]">{x.commentaire}</span>}
  </>
}

function ResumeNuit({ liste }: { liste: Reveil[] }) {
  const { nombre, temps, mesurees } = bilanNuit(liste)
  const couches = liste.filter(x => x.kind === 'couche').length
  const elements = [
    nombre ? `${nombre} réveil${nombre > 1 ? 's' : ''}` : null,
    mesurees ? `${temps < 60000 ? 'Moins de 1 min' : duree(temps / 60000)} d’éveil${mesurees < nombre ? ' (suivi partiel)' : ''}` : null,
    compterRepas(liste),
    couches ? `${couches} couche${couches > 1 ? 's' : ''} changée${couches > 1 ? 's' : ''}` : null,
  ].filter(Boolean)
  if (!elements.length && liste.some(x => x.kind === 'rendormi')) elements.push('Rendormi')
  if (!elements.length && liste.some(x => x.kind === 'calin')) elements.push('Câlin')
  return elements.length ? <span className="mb-3 block px-1 text-note font-semibold nuit-doux">{elements.join(' · ')}</span> : null
}

function Noter({ r, nom, now, reveils, ecrire }: { r: ReglageNuits; nom: string; now: Date; reveils: Reveil[]; ecrire: ReturnType<typeof useNuits>['ecrire'] }) {
  const { state, api } = useHome()
  const fid = state.family.id
  const [commentaire, commenter] = useState('')
  const [volume, saisirVolume] = useState<number | null>(null)
  const unite = useUniteBiberon()
  const [envoi, envoyer] = useState(false)
  const nuit = etatNuit(r, now)
  const cleSuivie = nuit.enCours ? nuit.cle : nuitDerniere(r, now)
  const journal = journalDe(reveils, r, cleSuivie, now)
  const suivi = bilanNuit(journal)
  const enCours = nuit.enCours || suivi.enCours || now.getTime() <= gardesDe(r, cleSuivie).fin.getTime() + 3600000
    ? suivi.enCours : bilanNuit(journeeDe(reveils, r, now)).enCours
  const parent = state.members.find(m => m.id === enCours?.member_id)
  const minutes = enCours ? Math.max(0, Math.floor((now.getTime() - Date.parse(enCours.at)) / 60000)) : 0
  const [fait, setFait] = useState<string | null>(null)
  const [souci, setSouci] = useState(0)
  const minuterie = useRef(0)
  /** ce qu'on vient de noter : « Annuler » reste sous la main dix secondes, comme dans le widget */
  const [dernier, setDernier] = useState<Reveil | null>(null)
  const oubli = useRef(0)
  useEffect(() => () => (window.clearTimeout(minuterie.current), window.clearTimeout(oubli.current)), [])
  const rel = pourLaReleve(reveils, r.bebe_id, now)
  const auteur = (x: Reveil) => x.member_id === state.me.id ? 'Toi' : prenom(state.members.find(m => m.id === x.member_id))
  const dernierGeste = (nuit.enCours ? journal : [...journeeDe(reveils, r, now), ...journal])[0]
  const rendormi = !enCours && dernierGeste?.kind === 'rendormi' ? dernierGeste : null
  const annuler = async () => {
    if (!dernier) return
    const x = dernier
    tap()
    setDernier(null)
    setFait(null)
    if (!(await ecrire((v) => ({ ...v, reveils: v.reveils.filter((y) => y.id !== x.id) }), () => api.retirerReveil(fid, x.id)))) warn()
  }
  const noter = async (kind: GenreReveil, cote: Cote | null = null) => {
    if (envoi || (kind === 'reveil' && enCours)) return
    envoyer(true)
    setSouci(0)
    success()
    const x: Reveil = { id: uid(), family_id: fid, bebe_id: r.bebe_id, member_id: state.me.id, kind, cote,
      commentaire: commentaire.trim() || null, ml: kind === 'biberon' ? volume : null, at: new Date().toISOString() }
    const cle = kind + (cote ?? '')
    setFait(cle)
    window.clearTimeout(minuterie.current)
    minuterie.current = window.setTimeout(() => setFait(null), 1400)
    neufs.add(x.id)
    window.setTimeout(() => neufs.delete(x.id), 2500)
    setDernier(x)
    window.clearTimeout(oubli.current)
    oubli.current = window.setTimeout(() => setDernier(null), 10000)
    const ok = await ecrire((n) => ({ ...n, reveils: [x, ...n.reveils] }), () => api.noterReveil(fid, x))
    envoyer(false)
    if (ok) {
      commenter('')
      if (kind === 'biberon' || kind === 'rendormi') saisirVolume(null)
    } else {
      warn()
      setFait(null)
      setDernier(null)
      setSouci((s) => s + 1)
    }
  }
  const genres = genresPour(r.repas)
  const recents = [rel.repas, rel.couche, rendormi].filter((x): x is Reveil => !!x)
    .sort((a,b) => Date.parse(b.at) - Date.parse(a.at))
  return (
    <section aria-label="Suivi du réveil" className="mt-3">
      <fieldset disabled={envoi} className="min-w-0">
        {enCours ? <div role="status" aria-live="polite" className="nuit-carte mb-2.5 flex min-h-14 flex-wrap items-center justify-center gap-x-2 px-3 py-2 text-center">
          <strong className="nuit-ambre">{enCours.member_id === state.me.id ? 'Tu t’en occupes' : parent ? prenom(parent) + ' s’en occupe' : 'Réveil en cours'}</strong>
          <div className="text-note nuit-doux">Depuis {heureDe(new Date(enCours.at))}{minutes > 0 && ' · ' + duree(minutes)}</div>
        </div> : <button type="button" className="nuit-bouton presse mb-2.5 min-h-14 w-full rounded-full font-bold" onClick={() => void noter('reveil')}>Je prends ce réveil</button>}
        {recents.length > 0 && (
          <ul className="nuit-carte mb-2 px-3 py-1 text-note" aria-label="Dernières activités pour le relais">
            {recents.map(x => {
              const I = ICONES[x.kind]
              return <li key={x.id} className="flex items-start gap-2 py-2">
                <I size={17} className="nuit-ambre mt-0.5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <strong>{NOMS[x.kind]}</strong>
                  {x.ml != null && ` · ${quantiteDite(x.ml, unite)}`}{x.cote && ` · côté ${nomCote(x.cote)}`}
                  <span className="block text-legende nuit-doux">{auteur(x)} · {ilYA(x.at, now)}</span>
                  {x.commentaire && <details className="mt-1">
                    <summary className="cursor-pointer break-words nuit-ambre">Commentaire</summary>
                    <p translate="no" className="whitespace-pre-wrap [overflow-wrap:anywhere]">{x.commentaire}</p>
                  </details>}
                </span>
                <span className="font-bold tabular-nums">{heureDe(new Date(x.at))}</span>
              </li>
            })}
          </ul>
        )}
      <div role="status" className="mb-1 flex min-h-11 items-center justify-between">
        {dernier && reveils.some(x => x.id === dernier.id) ? <button key={dernier.id} type="button" disabled={envoi} onClick={() => void annuler()} className="presse flex min-h-11 items-center gap-1.5 px-2 text-note font-bold nuit-clair">
          <Check size={15} strokeWidth={3} className="nuit-ambre" aria-hidden="true" />{NOMS[dernier.kind]} · Annuler
        </button> : <span className="px-1 text-note font-bold nuit-doux">Noter une activité</span>}
      </div>
        <Commentaire valeur={commentaire} changer={commenter} />
        {commentaire.trim() && <p className="mb-2 px-1 text-legende nuit-doux">
          {enSolo(r) ? 'Choisis l’activité à noter.' : 'Choisis une activité pour partager ce commentaire avec l’autre parent.'}
        </p>}
      <div className="grid grid-cols-2 gap-2.5">
        {genres.map((k) =>
          k === 'tetee' ? (
            <div key={k} className="nuit-tuile col-span-2 flex items-stretch gap-1 p-1.5" role="group" aria-label={`Tétée ${elideDe(nom)}`}>
              {(['g', 'd'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => void noter('tetee', c)}
                  data-fait={fait === 'tetee' + c}
                  className={`nuit-cote presse btn-fondu flex min-h-[88px] flex-1 flex-col items-center justify-center gap-1 rounded-[17px] py-2 ${rel.coteSuivant === c ? 'nuit-cote-conseille' : ''}`}
                  aria-label={`Tétée, côté ${nomCote(c)}${rel.coteSuivant === c ? ', côté conseillé' : ''}`}
                >
                  <Icone fait={fait === 'tetee' + c}>
                    <Droplet size={22} strokeWidth={2.2} />
                  </Icone>
                  <span className="text-sous font-extrabold">Tétée · {c === 'g' ? 'gauche' : 'droit'}</span>
                  {rel.coteSuivant && <span className={`text-legende font-semibold ${rel.coteSuivant === c ? 'nuit-ambre' : 'nuit-doux'}`}>{rel.coteSuivant === c ? 'Côté conseillé' : '\u00a0'}</span>}
                </button>
              ))}
            </div>
          ) : k === 'biberon' ? (
            <div key={k} className="nuit-tuile col-span-2 flex items-center gap-1 pr-2">
              <button type="button" onClick={() => void noter(k)} data-fait={fait === k}
                className="presse flex min-h-[64px] flex-1 items-center justify-center gap-2 font-extrabold">
                <Icone fait={fait === k}><Biberon size={25} /></Icone>Biberon
              </button>
              <Quantite ml={volume} changer={saisirVolume} place="Qté" bloque={envoi} />
            </div>
          ) : (
            <button
              key={k}
              type="button"
              onClick={() => void noter(k)}
              data-fait={fait === k}
              className="nuit-tuile presse btn-fondu flex min-h-[72px] flex-col items-center justify-center gap-1.5"
              aria-label={NOMS[k]}
            >
              <Icone fait={fait === k}>
                {(() => {
                  const I = ICONES[k]
                  return <I size={22} strokeWidth={2.2} />
                })()}
              </Icone>
              <span className="text-center text-sous font-extrabold">{NOMS[k]}</span>
            </button>
          ),
        )}
      </div>
      </fieldset>
      {souci > 0 && (
        <p key={souci} className="secoue mt-2 text-center text-note font-semibold nuit-ambre" role="status">
          Cette activité n’a pas pu être enregistrée. Réessaie.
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

function Journal({ bilanMatin, ouvrir, r, base, changements, now, reveils, bruts, ecrire }: { bilanMatin: boolean; ouvrir: () => void; r: ReglageNuits; base: ReglageNuits; changements: Changement[]; now: Date; reveils: Reveil[]; /** à l'heure vraie (ce qui s'enregistre) */ bruts: Reveil[]; ecrire: ReturnType<typeof useNuits>['ecrire'] }) {
  const { state, api } = useHome()
  const fid = state.family.id
  const { me, members } = state
  const e = etatNuit(r, now)
  const cle = e.enCours ? e.cle : nuitDerniere(base, now)
  // la nuit dernière garde les heures qu'elle avait
  const liste = journalDe(reveils, e.enCours ? r : reglageDeLaNuit(base, changements, cle), cle, now)
  // la ligne qu'on retire glisse avant de partir
  const [partants, setPartants] = useState<string[]>([])
  const [sauvegarde, sauvegarder] = useState(false)
  const [corrige, setCorrige] = useState<{ id: string; minutes: number; commentaire: string; volume: number | null } | null>(null)
  const [souci, setSouci] = useState(0)
  // la journée aussi : ce qui est noté depuis ce matin se relit et se corrige
  const journee = journeeDe(reveils, r, now, reglageDeLaNuit(base, changements, nuitDerniere(r, now)))
  const parties = [
    ...(journee.length ? [{ k: 'jour', titre: e.enCours && cle !== cleDuJour(now) ? 'Hier' : 'Aujourd’hui', compte: compterRepas(journee), liste: journee, vide: '' }] : []),
    { k: 'nuit', titre: e.enCours ? 'Journal de la nuit' : bilanMatin ? 'Déroulé de la nuit' : 'La nuit dernière', compte: null, liste, vide: e.enCours ? 'Aucune activité pour l’instant.' : 'Aucune activité cette nuit-là.' },
  ]
  if (e.enCours || bilanMatin) parties.reverse()
  const retirer = async (x: Reveil) => {
    tap()
    setCorrige(null)
    setPartants((p) => [...p, x.id])
    await new Promise((ok) => window.setTimeout(ok, 220))
    const ok = await ecrire((v) => ({ ...v, reveils: v.reveils.filter((y) => y.id !== x.id) }), () => api.retirerReveil(fid, x.id))
    setPartants((p) => p.filter((id) => id !== x.id))
    if (!ok) warn()
  }
  const corriger = async () => {
    if (!corrige || sauvegarde) return
    const { id, minutes } = corrige
    const avant = bruts.find((x) => x.id === id)
    if (!avant) return
    const commentaire = corrige.commentaire.trim() || null
    const ml = avant.kind === 'biberon' ? corrige.volume : null
    if (!minutes && commentaire === (avant.commentaire ?? null) && ml === (avant.ml ?? null)) {
      setCorrige(null)
      return
    }
    sauvegarder(true)
    const apres: Reveil = { ...avant, id: uid(), commentaire, ml, at: minutes ? decaler(avant.at, minutes, new Date()) : avant.at }
    select()
    setSouci(0)
    // noté à la bonne heure d'abord, l'ancien retiré ensuite : si le réseau coupe, rien ne se perd
    const ok = await ecrire((v) => ({ ...v, reveils: [apres, ...v.reveils.filter((y) => y.id !== id)] }), async () => { await api.noterReveil(fid, apres); await api.retirerReveil(fid, id) })
    sauvegarder(false)
    if (ok) {
      setCorrige(null)
      success()
    } else (warn(), setSouci((s) => s + 1))
  }
  return (
    <>
      {parties.map((g) => (
        <section key={g.k} className="mt-5" aria-labelledby={`nuit-journal-${g.k}`}>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h3 id={`nuit-journal-${g.k}`} className="text-note font-bold nuit-doux">{g.titre}</h3>
            {g.k === 'nuit' ? <button type="button" className="presse nuit-ambre flex min-h-11 items-center gap-1 text-note font-bold" onClick={ouvrir}><History size={16} />Historique<ChevronRight size={16} /></button> : g.compte && <span className="text-note tabular-nums nuit-doux">{g.compte}</span>}
          </div>
          {g.k === 'nuit' && !bilanMatin && <ResumeNuit liste={g.liste} />}
          {g.liste.length === 0 ? <p className="nuit-carte px-4 py-4 text-center text-note nuit-doux">{g.vide}</p> : (
        <ul className="nuit-carte overflow-hidden py-1.5">
          {g.liste.map((x) => {
            const m = members.find((y) => y.id === x.member_id)
            const I = ICONES[x.kind]
            const neuf = neufs.has(x.id)
            const mien = x.member_id === me.id
            const recent = mien && Date.parse(x.at) >= now.getTime() - 12 * 3600000
            const ouvert = corrige?.id === x.id
            const vu = ouvert ? new Date(decaler(x.at, corrige.minutes, now)) : new Date(x.at)
            const reculer = (de: number) => (select(), setCorrige((c) => c && { ...c, minutes: Math.round((Date.parse(decaler(x.at, c.minutes + de, now)) - Date.parse(x.at)) / 60000) }))
            return (
              <li key={x.id} className={`nuit-entree ${neuf ? 'nuit-arrive' : ''} ${partants.includes(x.id) ? 'nuit-part-retire' : ''}`}>
                <div className="flex min-h-[52px] items-center gap-3 pl-4 pr-1">
                  {recent ? (
                    <button type="button" disabled={sauvegarde} aria-expanded={ouvert} aria-label={`Modifier ${NOMS[x.kind]} à ${heureDe(vu)}`} onClick={() => (tap(), setCorrige(ouvert ? null : { id: x.id, minutes: 0, commentaire: x.commentaire ?? '', volume: x.ml ?? null }))} className={`presse -mx-2 flex h-11 w-[80px] shrink-0 items-center rounded-full px-2 text-left text-sous font-bold tabular-nums ${ouvert ? 'nuit-ambre' : ''}`}>
                      <span className="nuit-heure whitespace-nowrap">{heureDe(vu)}</span>
                    </button>
                  ) : <span className="w-[64px] shrink-0 whitespace-nowrap text-sous font-bold tabular-nums">{heureDe(vu)}</span>}
                  <I size={x.kind === 'biberon' ? 20 : 17} className="nuit-ambre shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-sous leading-tight">
                    {NOMS[x.kind]}
                    {x.cote ? ` · ${nomCote(x.cote)}` : ''}
                    <DetailActivite x={x} />
                  </span>
                  {m && (
                    <span className="flex shrink-0 items-center gap-1.5 text-note nuit-doux">
                      <Avatar m={m} size={22} />
                      <span className="max-w-[72px] truncate max-[359px]:hidden">{mien ? 'Toi' : prenom(m)}</span>
                    </span>
                  )}
                  {mien ? (
                    <button type="button" onClick={() => void retirer(x)} className="presse grid h-11 w-11 shrink-0 place-items-center rounded-full nuit-doux" aria-label={`Retirer : ${NOMS[x.kind]} à ${heureDe(vu)}`}>
                      <X size={16} strokeWidth={2.6} />
                    </button>
                  ) : (
                    <span className="w-3 shrink-0" aria-hidden="true" />
                  )}
                </div>
                {ouvert && (
                  <fieldset disabled={sauvegarde} className="anim-fondu min-w-0 px-3 pb-3 pt-1" aria-label="Modifier l’activité">
                    <div className="flex items-center gap-2">
                    {([-30, -5, 5] as const).map((d) => (
                      <button key={d} type="button" disabled={d > 0 && vu.getTime() >= now.getTime() - 60000} onClick={() => reculer(d)} className="nuit-pilule presse min-h-11 flex-1 whitespace-nowrap rounded-full px-1 text-note font-bold tabular-nums max-[359px]:text-legende disabled:opacity-35" aria-label={`${Math.abs(d)} minutes plus ${d < 0 ? 'tôt' : 'tard'}`}>{d < 0 ? '−' : '+'}&nbsp;{Math.abs(d)} min</button>
                    ))}
                    </div>
                    {x.kind === 'biberon' && <div className="mt-2 flex items-center justify-between gap-2 px-1 text-note">Quantité bue
                      <Quantite ml={corrige.volume} changer={volume => setCorrige(c => c && { ...c, volume })} bloque={sauvegarde} />
                    </div>}
                    <Commentaire valeur={corrige.commentaire} changer={commentaire => setCorrige({...corrige, commentaire})} />
                    <div className="flex gap-2">
                      <button type="button" className="min-h-11 flex-1" onClick={() => setCorrige(null)}>Annuler</button>
                      <button type="button" onClick={() => void corriger()} className="nuit-bouton presse min-h-11 flex-1 rounded-full font-bold">Enregistrer</button>
                    </div>
                  </fieldset>
                )}
              </li>
            )
          })}
        </ul>
          )}
        </section>
      ))}
      {souci > 0 && <p key={souci} className="secoue mt-2 text-center text-note font-semibold nuit-ambre" role="status">Modification non enregistrée. Réessaie.</p>}
      {!corrige && [...journee, ...liste].some((x) => x.member_id === me.id && Date.parse(x.at) >= now.getTime() - 12 * 3600000) && <p className="mt-2 px-1 text-legende nuit-doux">Touche l’heure pour modifier une activité.</p>}
    </>
  )
}

// ───── Les réglages : avec qui, ce que boit le bébé, les heures, qui commence ─────

const REPAS: { k: Repas; label: string }[] = [
  { k: 'sein', label: 'Au sein' },
  { k: 'biberon', label: 'Au biberon' },
  { k: 'mixte', label: 'Les deux' },
]

function Semaine({ semaine, rythme, choisir, me, members }: {
  semaine: ReturnType<typeof preparerSemaine>; rythme: Rythme; choisir: (r: Rythme) => void; me: Member; members: Member[]
}) {
  const nom = (id: string) => id === me.id ? 'Toi' : personneDe(members, id).nom
  const format = new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short' })
  return <details className="nuit-carte mt-4 px-3 text-note">
    <summary className="cursor-pointer py-4 font-bold">Les 7 prochaines nuits</summary>
    <div className="grid gap-2">
      {(['actuel', 'fixe', 'entiere'] as const).map(mode =>
        <Choix key={mode} actif={rythme === mode} onClick={() => choisir(mode)}>
          {mode === 'actuel' ? 'Garder le planning prévu' : mode === 'fixe' ? 'Les mêmes tours chaque nuit' : 'Une nuit entière à tour de rôle'}
        </Choix>)}
    </div>
    <p className="my-3 nuit-doux">Les dates personnalisées restent inchangées. Le planning habituel reprend ensuite.</p>
    {semaine.plein && <p role="alert" className="nuit-ambre">Trop de dates personnalisées. Garde le planning prévu ou modifie une seule nuit.</p>}
    <ul className="pb-2">{semaine.dates.map(date => {
      const [a,b] = toursDe(semaine.planning, date)
      return <li key={date} className="flex items-start justify-between gap-2 border-t border-white/10 py-2">
        <span className="shrink-0 nuit-doux">{format.format(midi(date))}</span>
        <span className="text-right">{nom(a)}{a === b ? ' toute la nuit' : ` puis ${nom(b)} à ${heure(semaine.planning.releve)}`}
          {semaine.preserves.includes(date) && <span className="block text-legende nuit-ambre">Déjà prévue</span>}
        </span>
      </li>
    })}</ul>
  </details>
}

function Reglages({ depart, b, avant, nom, me, members, proches, now, trace, onInviter, onChange }: { depart: boolean; b: ReglageNuits; /** ce qui est enregistré */ avant?: ReglageNuits; nom: string; me: Member; members: Member[]; /** ceux qui ont leur téléphone, les adultes d'abord */ proches: Member[]; now: Date; /** la base garde les anciennes heures : la nuit en cours ne bouge pas */ trace: boolean; onInviter: () => void; onChange: (r: ReglageNuits) => void }) {
  const changer = (patch: Partial<ReglageNuits>) => onChange({ ...b, ...patch })
  const unite = useUniteBiberon()
  const seul = enSolo(b)
  const partenaire = seul ? null : b.parents.find((p) => p !== me.id) ?? b.parents[1]
  // un personnage d'enfant ou d'ado : on ne le propose pas d'emblée, mais on peut (un dessin ne dit pas l'âge)
  const [tous, montrerTous] = useState(false)
  const adultes = proches.filter((m) => tous || estAdulte(m) || m.id === partenaire)
  const caches = proches.length - adultes.length
  const qui = (id: string) => members.find((m) => m.id === id)
  const nomDe = (id: string) => (id === me.id ? 'Toi' : prenom(qui(id)))
  const bl = blocs(b)
  // (le planning, pas la nuit qu'on a arrangée à part)
  const ce = etatNuit({ ...b, apart: null }, now)
  const premiers = { a: ce.premier, b: ce.second }
  const court = bl.premier < BLOC_CONSEILLE ? premiers.a : bl.second < BLOC_CONSEILLE ? premiers.b : null
  const heuresChangent = !!avant && (avant.debut !== b.debut || avant.releve !== b.releve || avant.fin !== b.fin)
  const enCours = !!avant && etatNuit(avant, now).enCours
  const releves = relevesPossibles(b)
  const i = releves.indexOf(b.releve)
  return (
    <>
      {depart && <Accroche nom={nom} seul={seul} />}

      {(proches.length > 0 || depart) && (
        <Bloc titre={proches.length ? 'Avec qui te relaies-tu ?' : 'Qui veille la nuit ?'}>
          <div className="flex flex-wrap gap-2">
            {/* seul la première fois : « Juste moi » d'abord, déjà choisi */}
            {!proches.length && <Choix actif={seul} onClick={() => undefined}>Juste moi</Choix>}
            {!proches.length && <Choix actif={false} onClick={() => (tap(), onInviter())}><UserRoundPlus size={18} aria-hidden="true" />Inviter l’autre parent</Choix>}
            {adultes.map((m) => (
              <Choix key={m.id} actif={partenaire === m.id} onClick={() => onChange(partenaire ? remplacer(b, partenaire, m.id) : partager(b, me.id, m.id, now))}>
                <Avatar m={m} size={26} />
                {m.display_name}
              </Choix>
            ))}
            {caches > 0 && <Choix actif={false} onClick={() => (select(), montrerTous(true))}>Quelqu’un d’autre</Choix>}
            {proches.length > 0 && <Choix actif={seul} onClick={() => onChange(veillerSeul(b, me.id))}>Juste moi</Choix>}
          </div>
        </Bloc>
      )}

      <Bloc titre={`Les repas ${de(nom)}`}>
        <div className="grid grid-cols-3 gap-2">
          {REPAS.map((x) => (
            <Choix key={x.k} actif={b.repas === x.k} onClick={() => changer({ repas: x.k, allaite: x.k === 'biberon' ? null : seul ? me.id : b.allaite })} centre>
              {x.label}
            </Choix>
          ))}
        </div>
        {b.repas !== 'biberon' && !seul && (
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

      {b.repas !== 'sein' && <Bloc titre="Unité des biberons">
        <div className="grid grid-cols-2 gap-2">
          <Choix actif={unite === 'ml'} onClick={() => choisirUnite('ml')} centre>Millilitres (ml)</Choix>
          <Choix actif={unite === 'oz'} onClick={() => choisirUnite('oz')} centre>Onces (oz)</Choix>
        </div>
        <p className="mt-2.5 px-1 text-note nuit-doux">Sur ce téléphone seulement : chacun choisit la sienne.</p>
      </Bloc>}

      {/* un parent seul, la première fois : une seule question, et on note */}
      {!(seul && depart) && <Bloc titre={seul ? 'La nuit' : 'Horaires habituels'}>
        <div className="nuit-carte px-4">
          <Pas label="Début de nuit" valeur={heure(b.debut)} moins={b.debut > DEBUTS[0] ? () => changer({ debut: b.debut - 30 }) : undefined} plus={b.debut < DEBUTS[DEBUTS.length - 1] && nuitPossible({ debut: b.debut + 30, fin: b.fin }) ? () => changer({ debut: b.debut + 30 }) : undefined} />
          {!seul && <Pas label="Heure du relais" valeur={heure(b.releve)} moins={i > 0 ? () => changer({ releve: releves[i - 1] }) : undefined} plus={i < releves.length - 1 ? () => changer({ releve: releves[i + 1] }) : undefined} fort />}
          <Pas label="Fin de nuit" valeur={heure(b.fin)} moins={b.fin > FINS[0] && nuitPossible({ debut: b.debut, fin: b.fin - 30 }) ? () => changer({ fin: b.fin - 30 }) : undefined} plus={b.fin < FINS[FINS.length - 1] ? () => changer({ fin: b.fin + 30 }) : undefined} />
        </div>
        {!seul && <p key={`${bl.premier}-${bl.second}-${premiers.a}`} className={`anim-fondu mt-2.5 px-1 text-note ${court ? 'font-semibold nuit-ambre' : 'nuit-doux'}`}>
          {court
            ? `${court === me.id ? 'Ton repos prévu' : `Repos prévu pour ${nomDe(court)}`} : ${duree(court === premiers.a ? bl.premier : bl.second)}. Tu peux déplacer le relais pour allonger ce temps.`
            : bl.premier === bl.second
              ? `Repos prévu pour chacun · ${duree(bl.premier)}`
              : `Temps de repos prévu : ${premiers.a === me.id ? 'toi' : nomDe(premiers.a)} ${duree(bl.premier)}, ${premiers.b === me.id ? 'toi' : nomDe(premiers.b)} ${duree(bl.second)}.`}
        </p>}
      </Bloc>}

      {heuresChangent && enCours && !seul && (
        <p className="anim-fondu mt-2 flex gap-2 px-1 text-note nuit-doux">
          <Moon size={15} className="nuit-ambre mt-[3px] shrink-0" aria-hidden="true" />
          <span>{trace ? `La nuit en cours ne bouge pas : ces heures valent à partir de ${now.getHours() < 12 ? 'ce' : 'demain'} soir.` : 'Une nuit est en cours : ces heures la changent aussi.'}</span>
        </p>
      )}

      {!seul && <Bloc titre={ce.enCours ? 'Qui commence cette nuit ?' : 'Qui commence ce soir ?'}>
        <div className="grid grid-cols-2 gap-2">
          {b.parents.map((id) => (
            <Choix key={id} actif={ce.premier === id} onClick={() => changer({ premier: id, ref: ce.cle })} centre>
              {qui(id) && <Avatar m={qui(id)!} size={26} />}
              {nomDe(id)}
            </Choix>
          ))}
        </div>
        <p className="mt-2.5 px-1 text-note nuit-doux">Par défaut, vous changez de tour chaque soir.</p>
      </Bloc>}
    </>
  )
}


/** Le début de la feuille, la première fois : la lune, et l'idée en une phrase. */
function Accroche({ nom, seul }: { nom: string; seul: boolean }) {
  return (
    <div className="flex flex-col items-center pb-1 pt-2 text-center">
      <span className="nuit-lune" aria-hidden="true">
        <Moon size={30} strokeWidth={2} />
      </span>
      <p className="mt-3 font-rond text-titre3">{seul ? 'La nuit, un toucher suffit' : 'Organisez-vous pour que chacun puisse se reposer'}</p>
      <p className="mt-1.5 max-w-[320px] text-note nuit-doux">
        {seul
          ? `Note une tétée, un biberon ou une couche. À 3 h, tu sais tout de suite où en est ${nom}.`
          : `La nuit est répartie en deux tours : pendant que l’un veille sur ${nom}, l’autre peut se reposer. Puis vous inversez les rôles.`}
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

const midi = (cle: string) => new Date(cle + 'T12:00:00')
const horloge = (d: Date) => [d.getHours(), d.getMinutes()].map(x => String(x).padStart(2, '0')).join(':')

function Historique({ base, r, now, nuits, ecrire, ville }: {
  base: ReglageNuits; r: ReglageNuits; now: Date; nuits: Nuits; ecrire: ReturnType<typeof useNuits>['ecrire']; ville: string | null
}) {
  const { api, state: { me, members } } = useHome()
  const { family_id: fid, bebe_id: bebe } = base
  const e = etatNuit(r, now)
  const derniere = e.enCours ? e.cle : nuitDerniere(base, now)
  const [choix, choisir] = useState<string | null>(null)
  const cle = choix && choix < derniere ? choix : derniere
  const [cal, calendrier] = useState<string | null>(null)
  const mois = cal ?? cle.slice(0, 7) + '-01'
  const premier = midi(mois)
  const suivant = cleDuJour(new Date(premier.getFullYear(), premier.getMonth() + 1, 1, 12))
  const [archive, chargerMois] = useState<{ mois: string; data: Pick<Nuits, 'reveils' | 'changements'> | null }>()
  const [essai, reessayer] = useState(0)
  useEffect(() => {
    if (!api.historiqueNuits) return
    let actif = true
    chargerMois(undefined)
    // Marge pour les décalages horaires et la matinée du mois suivant.
    void api.historiqueNuits(fid, bebe, plus(mois, -1) + 'T00:00:00Z', plus(suivant, 2) + 'T00:00:00Z')
      .then(data => actif && chargerMois({ mois, data }), () => actif && chargerMois({ mois, data: null }))
    return () => { actif = false }
  }, [api, fid, bebe, mois, suivant, essai])
  const data = api.historiqueNuits ? archive?.mois === mois ? archive.data : undefined : nuits
  // Les trois dernières nuits restent synchronisées, y compris les suppressions.
  const courant = lireNuit(nuits, bebe, new Date())
  const passe = lireNuit({ ...data, reglages: [base], reveils: data?.reveils ?? [] }, bebe, new Date())
  function journal(j: string) {
    const source = j >= plus(derniere, -2) ? courant : passe
    const reglage = reglageDeLaNuit(base, source.changements, j)
    return journalDe(source.reveils, reglage, j, now)
  }
  const liste = journal(cle)
  const [edition, modifier] = useState<{ x?: Reveil; commentaire?: string; volume?: number | null; heure: string; kind: GenreReveil; cote: Cote | null } | null>(null)
  const [envoi, envoyer] = useState(false)
  const [erreur, signaler] = useState(false)
  const formulaire = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { modifier(null) }, [cle])
  useLayoutEffect(() => {
    if (edition) formulaire.current?.scrollIntoView({ block: 'nearest' })
  }, [edition?.x?.id, !!edition])
  const doigt = useRef<{ x: number; y: number } | null>(null)
  const aller = (j: string) => {
    if (j > derniere || envoi) return
    choisir(j === derniere ? null : j)
    calendrier(null)
    modifier(null)
    signaler(false)
  }
  const zone = base.fuseau || fuseauDici() || 'UTC'
  const reglage = reglageDeLaNuit(base, courant.changements, cle)
  const { debut, fin } = gardesDe(reglage, cle)
  const limite = Date.now() - 36 * 3600000
  const possible = instantA(plus(cle, 1), horloge(fin), zone).getTime() + 3600000 > limite
  const heureSaisie = edition?.heure ?? ''
  const jour = heureSaisie < '12:00' ? plus(cle, 1) : cle
  const instant = instantA(jour, heureSaisie, zone)
  const local = aLHeureDe(instant, zone)
  const valide = (!edition?.x || liste.some(x => x.id === edition.x?.id))
    && instant.getTime() >= limite && instant.getTime() <= Date.now() && horloge(local) === heureSaisie
    && local.getTime() >= debut.getTime() - 3600000 && local.getTime() <= fin.getTime() + 3600000
  // l'heure n'a pas bougé : on la garde à la seconde près, et il suffit d'avoir changé la quantité ou le commentaire
  const memeHeure = !!edition?.x && heureSaisie === horloge(new Date(edition.x.at))
  const inchange = memeHeure && (edition!.commentaire?.trim() || null) === (edition!.x!.commentaire ?? null) && (edition!.volume ?? null) === (edition!.x!.ml ?? null)
  async function sauver() {
    if (!edition || !valide || envoi || inchange) return
    const ancien = edition.x
    const x: Reveil = { id: uid(), family_id: fid, bebe_id: bebe, member_id: me.id, at: ancien && memeHeure ? ancien.at : instant.toISOString(), kind: edition.kind, cote: edition.cote,
      commentaire: edition.commentaire?.trim() || null,
      ml: edition.kind === 'biberon' ? edition.volume ?? null : null }
    envoyer(true)
    const ok = await ecrire(n => ({ ...n, reveils: [x, ...n.reveils.filter(y => y.id !== ancien?.id)] }), async () => {
      await api.noterReveil(fid, x)
      if (ancien) await api.retirerReveil(fid, ancien.id)
    })
    envoyer(false)
    signaler(!ok)
    if (ok) { modifier(null); success() }
  }
  const date = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric' })
  const fleche = 'presse grid size-11 shrink-0 place-items-center rounded-full nuit-pilule disabled:opacity-30'
  return <div onTouchStart={ev => {
    const t = ev.touches[0]
    doigt.current = !edition && !cal && ev.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
  }} onTouchEnd={ev => {
    if (!doigt.current) return
    const t = ev.changedTouches[0], dx = t.clientX - doigt.current.x, dy = t.clientY - doigt.current.y
    doigt.current = null
    if (Math.abs(dx) > Math.max(65, Math.abs(dy) * 2)) aller(plus(cle, dx > 0 ? -1 : 1))
  }}>
    <div className="flex items-center justify-between gap-1">
      <button className={fleche} disabled={envoi} aria-label={cal ? 'Mois précédent' : 'Nuit précédente'} onClick={() => cal ? calendrier(plus(mois, -1).slice(0,7) + '-01') : aller(plus(cle,-1))}><ChevronLeft size={20}/></button>
      <button className="presse flex min-h-12 flex-col items-center text-note font-bold" disabled={envoi} aria-expanded={!!cal} onClick={() => calendrier(cal ? null : mois)}>
        <span className="flex items-center gap-1 nuit-ambre"><CalendarDays size={16}/>{cal ? 'Calendrier' : 'Nuit du'}</span>
        <span aria-live="polite">{cal ? premier.toLocaleDateString(locale(), { month: 'long', year: 'numeric' }) : date.formatRange?.(midi(cle), midi(plus(cle, 1))) ?? [cle, plus(cle, 1)].map(j => date.format(midi(j))).join(' – ')}</span>
      </button>
      <button className={fleche} disabled={envoi || (cal ? suivant > derniere : cle >= derniere)} aria-label={cal ? 'Mois suivant' : 'Nuit suivante'} onClick={() => cal ? calendrier(suivant) : aller(plus(cle,1))}><ChevronRight size={20}/></button>
    </div>
    {ville && <p className="text-center text-note nuit-doux">{ville}</p>}
    {(cal || cle !== derniere) && <button className="presse mx-auto block min-h-11 text-note font-bold nuit-ambre" disabled={envoi} onClick={() => aller(derniere)}>{e.enCours ? 'Revenir à cette nuit' : 'Revenir à la dernière nuit'}</button>}
    {cal && <div className="nuit-carte mt-2 grid grid-cols-7 p-2 text-center text-note">
      {septJours(premierJour()).map((j) => <span className="nuit-doux py-2" key={j}>{midi(plus('2026-01-04', j)).toLocaleDateString(locale(), { weekday: 'short' })}</span>)}
      {Array.from({ length: midi(plus(suivant,-1)).getDate() }, (_,i) => {
        const j = plus(mois, i), note = j <= derniere && journal(j).length > 0
        return <button key={j} aria-pressed={j === cle} disabled={j > derniere} aria-label={date.format(midi(j)) + (note ? ' ✓' : '')}
          style={i ? undefined : {gridColumnStart: (premier.getDay() - premierJour() + 7) % 7 + 1}}
          className={`presse relative h-11 rounded-full disabled:opacity-25 ${j === cle ? 'nuit-bouton font-bold' : ''}`} onClick={() => aller(j)}>
          {i+1}{note && <span className={`absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-current ${j === cle ? '' : 'nuit-ambre'}`}/>}
        </button>
      })}
    </div>}
    {(cal || cle < plus(derniere,-2)) && !data ? <div role="status" className="mt-5 text-center text-note nuit-doux">{data === null ?
      <button className="nuit-pilule min-h-11 rounded-full px-4" onClick={() => reessayer(essai+1)}>Chargement impossible. Réessayer</button> : 'Chargement…'}</div> : !cal && <>
      {liste.length ? <>
        <div className="nuit-carte mt-5 px-3 pt-3 pb-0.5"><ResumeNuit liste={liste} /></div>
        <h3 className="mt-5 mb-2 px-1 text-note font-bold nuit-doux">Le déroulé de la nuit</h3>
        <ul className="nuit-carte py-1">
          {liste.map(x => {
            const m = members.find(y => y.id === x.member_id), I = ICONES[x.kind], d = new Date(x.at)
            const editable = x.member_id === me.id && Date.parse(nuits.reveils.find(y => y.id === x.id)?.at ?? '') >= limite
            return <li key={x.id} className="nuit-entree flex min-h-14 items-center gap-2 px-3 text-note">
              <button disabled={!editable || envoi} className="min-h-11 w-16 shrink-0 text-left font-bold tabular-nums enabled:underline enabled:decoration-dotted enabled:underline-offset-4" onClick={() => { signaler(false); modifier({ x, commentaire: x.commentaire ?? '', volume: x.ml ?? null, heure: horloge(d), kind: x.kind, cote: x.cote }) }}>{heureDe(d)}</button>
              <I size={17} className="nuit-ambre shrink-0"/><span className="min-w-0 flex-1 py-2">{NOMS[x.kind]}{x.cote && ' · ' + nomCote(x.cote)}<DetailActivite x={x} /></span>
              {m && <><Avatar m={m} size={22}/><span className="max-w-16 truncate nuit-doux">{m.id === me.id ? 'Toi' : prenom(m)}</span></>}
            </li>
          })}
        </ul>
      </> : <p className="nuit-carte mt-5 p-5 text-center text-note nuit-doux">Rien de noté cette nuit-là.</p>}
      {edition ? <div ref={formulaire} className="nuit-carte mt-4 p-4 text-note">
        <div className="flex items-center justify-between"><strong>{edition.x ? NOMS[edition.kind] : 'Ajouter un oubli'}</strong>
          <input type="time" aria-label="Heure" className="nuit-pilule min-h-11 rounded-full px-3 [color-scheme:dark]" value={edition.heure} onChange={ev => modifier({...edition, heure: ev.target.value})}/></div>
        {!edition.x && <div className="mt-2 flex flex-wrap gap-2">{(['reveil', ...genresPour(base.repas)] as GenreReveil[]).map(kind => <button key={kind} aria-pressed={edition.kind === kind} className={`min-h-11 rounded-full px-3 ${edition.kind === kind ? 'nuit-bouton' : 'nuit-pilule'}`} onClick={() => modifier({...edition, kind, cote: null})}>{NOMS[kind]}</button>)}</div>}
        {!edition.x && edition.kind === 'tetee' && <div className="mt-2 flex gap-2">{(['g','d'] as const).map(cote => <button key={cote} className={`min-h-11 rounded-full px-3 ${edition.cote === cote ? 'nuit-bouton' : 'nuit-pilule'}`} onClick={() => modifier({...edition, cote})}>{nomCote(cote)}</button>)}</div>}
        {!valide && <p className="mt-2 nuit-doux">Choisis une heure passée de cette nuit, dans les 36 dernières heures.</p>}
        {erreur && <p role="alert" className="nuit-ambre">Cette activité n’a pas pu être enregistrée. Réessaie.</p>}
        {edition.kind === 'biberon' && <div className="mt-3 flex items-center justify-between gap-2">Quantité bue
          <Quantite ml={edition.volume ?? null} changer={volume => modifier(v => v && { ...v, volume })} bloque={envoi} />
        </div>}
        <Commentaire valeur={edition.commentaire ?? ''} changer={commentaire => modifier({...edition, commentaire})} bloque={envoi} />
        <div className="mt-3 flex gap-2"><button className="min-h-11 flex-1" disabled={envoi} onClick={() => modifier(null)}>Annuler</button><button className="nuit-bouton min-h-11 flex-1 rounded-full" disabled={envoi || !valide || inchange || (edition.kind === 'tetee' && !edition.cote)} onClick={() => void sauver()}>Enregistrer</button></div>
      </div> : possible && <button className="nuit-pilule presse mx-auto mt-4 flex min-h-11 items-center gap-2 rounded-full px-4 text-note font-bold" onClick={() => { signaler(false); modifier({heure: horloge(e.enCours && cle === derniere ? now : fin), kind: genresPour(base.repas)[0], cote: null}) }}><Plus size={16}/>Ajouter un oubli</button>}
    </>}
  </div>
}
