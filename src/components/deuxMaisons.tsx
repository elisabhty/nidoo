// Dans l'appli : un enfant et ses deux maisons (Elisa, 24 déc.). La carte de l'accueil dit où il dort et dans combien de
// nuits ça change ; sa page montre le mois, les arrivées et les départs, les demandes ; depuis sa fiche, on relie l'autre maison.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeftRight, CalendarPlus, Check, House, KeyRound, ChevronDown, ChevronRight, CircleHelp, Eye, FileText, History, Images, Link2, Link2Off, Lock, MapPin, MessageCircle, Moon, MoveRight, Pencil, RefreshCw, Send, Smartphone, Trash2, Users } from 'lucide-react'
import { direDate, direRythme, jourDe, ouEnEst, type Garde } from '../lib/garde'
import { gardeAvec, type Planning } from '../lib/gardeDates'
import { ficheVide } from '../lib/calendrierScolaire'
import { cleNidoo, codeAcces } from '../lib/codeAcces'
import { aConfirmer, aRepondre, aRepondreTout, compterDeux, direErreur, enAttente, enReponseA, aGarder, estPrive, gardeDe, heureDeux, lienPage, NOMS_PROPOSES, nomsDe, persoDe, type ApercuDeux, type AppareilLien, type CopieDeux, type Deux } from '../lib/deuxMaisons'
import { elideDe, elideQue } from '../lib/elision'
import { select, success, tap } from '../lib/haptic'
import { direProposition, inverse, messageCode, messageInvitation, pronom } from '../lib/deuxMots'
import { lookOf } from '../lib/look'
import { persoOf } from '../lib/persos'
import { partagerTexte } from '../lib/share'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { useDeux } from '../lib/useDeux'
import { Bandeau, Bascule, Bouton, Carte, Choix, Code, Entree, Img, Lequel, Nombre, Paysage, SaisirCode, Tete, TeteDe, Titre3, useDecompte, type Regard } from './deuxBase'
import { Abonner, Attention, Attente, Chemin, dire, direDemande, direMoment, Echanger, Mois, useMinute, Passages, Regler, Repondre, Traces, useEcartEcole, EcoleAChange, VoirHistorique } from './deuxEcrans'
import { Copies, Document, sourceDe } from './deuxDocument'
import { AideDeux, type SujetAide } from './deuxAide'
import { VoirComment } from './demo'
import { Histoire, type PourHistoire } from './deuxHistoire'
import { Avatar, confirmer, Page } from './ui'

const AUTRE = { maison: 'autre-maison', appartement: 'autre-appartement', chalet: 'autre-chalet' } as Record<string, string>
/** Ma maison comme sur l'accueil ; l'autre a un toit vert, et n'a jamais la même forme que la mienne. */
const maisonsDe = (type: string): [string, string] => [`maison-${type in AUTRE ? type : 'maison'}`, type === 'maison' ? 'autre-appartement' : 'autre-maison']
export const autreMaison = (type: string) => maisonsDe(type)[1]
const ouvrir = (url: string) => { if (url.startsWith('http')) window.open(url, '_blank', 'noopener'); else location.href = url }

/** L'invitation est-elle partie ? On ne dit « envoyée » que si la feuille de partage est allée au bout (ou si le message est copié). */
const cleEnvoi = (jeton: string) => `nidoo.invitation.${jeton.slice(0, 12)}`
const partie = (jeton?: string | null) => { try { return !!jeton && localStorage.getItem(cleEnvoi(jeton)) === '1' } catch { return false } }
const noterEnvoi = (jeton: string) => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('nidoo.invitation.')) localStorage.removeItem(k); localStorage.setItem(cleEnvoi(jeton), '1') } catch { /* sans gravité */ } }

/** Mon planning, tant que l'autre parent n'y a pas répondu : je le vois déjà, sur mon téléphone (regard UI UX, 26 déc. : celle qui
 *  l'a préparé ne le voyait plus, et l'autre parent peut ne jamais répondre). Il ne devient le leur qu'une fois accepté. */
export const brouillonDe = (x: Deux): Garde | null => { const d = x.rythme ? null : enAttente(x, 'rythme'); return d && d.par === x.cote && x.decide ? gardeAvec(d.contenu, x.vacances) : null }
const direBrouillon = (x: Deux) => (x.relie ? `${x.autre} n’a pas encore répondu.` : partie(x.jeton) ? `${x.autre} n’a pas encore ouvert ton lien.` : `Il te reste à envoyer le lien à ${x.autre}.`)

/** Les enfants qui dorment en ce moment dans leur autre maison : elle est dans une bulle, au-dessus de leur tête. */
export function useLoin(): Map<string, Deux> {
  const { liste } = useDeux(), m = useMinute(liste.length > 0)
  return useMemo(() => new Map(liste.flatMap((x) => { const g = gardeDe(x); return g && x.enfant && ouEnEst(g, heureDeux(x, m)).ici !== x.cote ? [[x.enfant, x] as const] : [] })), [liste, m])
}

/** Sous « Ses deux maisons », dans la fiche de l'enfant : où on en est. */
export function direDeux(x: Deux | undefined, prenom: string): string {
  if (!x) return `Organiser les nuits ${elideDe(prenom)}`
  if (aConfirmer(x)) return 'Quelqu’un a ouvert ton lien'
  const rep = aRepondre(x)
  if (rep) return `${x.autre} attend ta réponse`
  return x.rythme ? `Voir le planning ${elideDe(prenom)}` : enAttente(x, 'rythme') ? 'Proposition en attente de réponse' : x.relie ? 'Planning à préparer' : 'Invitation en attente'
}
/** « chez Papa ce soir », dans la liste de la famille. */
export const direSoir = (x: Deux | undefined): string | null => { const g = x && gardeDe(x); return g ? `${ouEnEst(g, heureDeux(x!, new Date())).ceSoir === x!.cote ? 'chez toi' : `chez ${x.autre}`} ce soir` : null }

// ───── La carte de l'accueil ─────
export function CarteDeux({ onOpen, onAttente }: { onOpen: (enfant: string) => void; /** ma demande d'accès, en attente : sa page */ onAttente: (jeton: string) => void }) {
  const { state } = useHome(), { liste, attente } = useDeux(), m = useMinute(liste.length > 0)
  const maisons = maisonsDe(state.family.house_type)
  const vues = liste.filter((x) => x.enfant && state.members.some((y) => y.id === x.enfant) && (x.decide || x.rythme))
  // des frères et sœurs qui suivent le même rythme, avec le même parent : une seule carte pour eux
  const groupes: Deux[][] = []
  for (const x of vues) {
    const cle = (y: Deux) => { const g = gardeDe(y), o = g && ouEnEst(g, heureDeux(y, m)), d = aRepondre(y); return aConfirmer(y) ? `ouvert ${y.lien}` : d ? `${y.lien} ${y.autre} ${JSON.stringify(d.contenu)}` : !o ? `${y.lien} ${!!enAttente(y, 'rythme')}` : [y.lien, o.ici, o.prochain?.jour, o.prochain?.heure, o.prochain?.lieu].join() }
    const deja = groupes.find((l) => cle(l[0]) === cle(x))
    if (deja) deja.push(x); else groupes.push([x])
  }
  if (!groupes.length && !attente) return null
  return (
    <div className="deux flex flex-col gap-3">
      {attente && (
        <button type="button" onClick={() => (tap(), onAttente(attente.jeton))} className="deux-carte presse">
          <span className="flex items-center gap-3"><TeteDe m={persoDe(attente.de)} maison={maisons[1]} size={46} /><span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{attente.de} doit valider ton accès</span><span className="mt-0.5 block text-[15px] leading-snug text-brume">Pour le planning {elideDe(attente.noms)}</span></span><ChevronRight size={19} strokeWidth={2.4} className="flex-none text-[#3b3450]" aria-hidden="true" /></span>
          <span className="mt-2.5 flex items-center gap-2.5 rounded-[18px] bg-[#fff3db] px-3.5 py-2.5 text-[15px] font-bold leading-snug text-[#5b4210]"><span className="min-w-0 flex-1">Ton code</span><span className="flex-none font-rond text-[21px] font-extrabold leading-none tracking-[.12em]">{codeAcces(cleNidoo(state.me.id), attente.jeton)}</span></span>
        </button>
      )}
      {groupes.map((l) => {
        const x = l[0], conf = aConfirmer(x), rep = aRepondre(x), n = compterDeux(l)
        const br = brouillonDe(x), expiree = !x.relie && !!x.jeton_fin && Date.parse(x.jeton_fin) < m.getTime()
        const d = conf ? { titre: 'Quelqu’un a ouvert ton lien', suite: `Écris le code ${elideDe(x.autre)} pour valider son accès.` }
          : br && !expiree ? { titre: dire({ ...x, rythme: br.rythme, echanges: br.echanges }, m, l.map((y) => y.fiche)).titre, suite: `D’après ton planning. ${direBrouillon(x)}` }
          : !x.rythme && !x.relie && !expiree && x.cote === 'a' && !partie(x.jeton) ? { titre: 'Ton invitation est prête', suite: `Il te reste à l’envoyer à ${x.autre}.` }
          : dire(x, m, l.map((y) => y.fiche))
        const titre = d.titre
        return (
          <button key={x.id} type="button" onClick={() => (tap(), onOpen(x.enfant!))} className="deux-carte presse">
            <span className="flex items-center gap-3">
              <span className="flex flex-none">{l.slice(0, 3).map((y, i) => <span key={y.id} className={i ? '-ml-4 rounded-full shadow-[0_0_0_2.5px_#fff]' : ''}><Tete m={y.fiche} size={46} /></span>)}</span>
              <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{titre}{x.decide && estPrive(x) && <Lock size={13} strokeWidth={2.8} className="-mt-0.5 ml-1.5 inline text-brume" role="img" aria-label="Privé : personne d’autre ne le voit" />}</span><span className="mt-0.5 block text-[15px] leading-snug text-brume">{d.suite}</span></span>
              <Nombre n={n} />
              <ChevronRight size={19} strokeWidth={2.4} className="flex-none text-[#3b3450]" aria-hidden="true" />
            </span>
            {x.rythme && <Chemin x={x} maisons={maisons} m={m} plusieurs={l.length > 1} />}
            {(conf || rep) && <span className="mt-2.5 flex items-center gap-2.5 rounded-[18px] bg-[#fff3db] py-2 pl-3.5 pr-2 text-[15px] font-bold leading-snug text-[#5b4210]"><span className="min-w-0 flex-1">{conf ? 'À faire une seule fois' : n > 1 ? `${n} demandes ${elideDe(x.autre)} t’attendent` : rep!.genre === 'rythme' && !x.rythme ? 'Tu peux l’accepter, ou proposer autre chose' : direProposition(rep!, x.autre, { reponse: !!enReponseA(x.demandes, rep!), premier: !x.rythme })}</span><span className="flex-none rounded-full bg-[#5b4210] px-3.5 py-2 text-[14.5px] text-white">{conf ? 'Écrire le code' : 'Voir'}</span></span>}
          </button>
        )
      })}
    </div>
  )
}

// ───── Sa page ─────
type Vue = 'echanger' | 'repondre' | 'regler' | 'traces' | 'document' | 'agenda' | 'lien' | 'voir'
/** Le guide de chaque page (les autres n'en ont pas). */
const SUJET: Partial<Record<Vue, SujetAide>> = { echanger: 'changer', repondre: 'repondre', agenda: 'agenda', traces: 'document', document: 'document', lien: 'code' }
const TITRES: Record<Vue, (x: Deux) => string> = { echanger: (x) => { const d = enAttente(x, 'echange'); return d && d.par !== x.cote ? 'Proposer une autre date' : 'Proposer un changement' }, repondre: () => 'Ta réponse', regler: () => 'Votre planning de garde', traces: () => 'Historique des demandes', document: () => 'Historique du planning de garde', agenda: () => 'Ajouter à mon agenda', lien: (x) => (x.cote === 'b' || x.maison ? `Toi et ${x.autre}` : `L’accès ${elideDe(x.autre)}`), voir: () => 'Qui voit ce planning ?' }

export function DeuxPage({ enfant: depart, onClose }: { enfant: string; onClose: () => void }) {
  // (et ses frères et sœurs reliés, d'une touche)
  const [enfant, setEnfant] = useState(depart)
  const { state } = useHome(), { liste } = useDeux(true)
  const m = state.members.find((y) => y.id === enfant), x = liste.find((y) => y.enfant === enfant)
  // l'enfant retiré, ou le lien coupé de l'autre côté : on revient d'où l'on vient
  const [avait, setAvait] = useState(!!x)
  useEffect(() => { if (x) setAvait(true); else if (avait) onClose() }, [x, avait]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null
  const tous = liste.filter((y) => y.enfant && (y.decide || y.rythme))
  return x ? <SaPage key={x.id} x={x} tous={tous} onEnfant={(id) => setEnfant(tous.find((y) => y.id === id)!.enfant!)} onClose={onClose} /> : avait ? null : <Relier m={m} onClose={onClose} />
}
function SaPage({ x, tous, onEnfant, onClose }: { x: Deux; tous: Deux[]; onEnfant: (id: string) => void; onClose: () => void }) {
  const { state, toast, api } = useHome(), { agir } = useDeux(true), maintenant = useMinute()
  const [vue, setVue] = useState<Vue | null>(null)
  /** « Comment ça fonctionne », par-dessus la page où l'on est : en revenant, rien n'est perdu */
  const [aide, setAide] = useState<SujetAide | null>(null), [histoireVue, setHistoireVue] = useState(false)
  /** la nuit touchée sur le calendrier, à demander */
  const [nuitVoulue, setNuitVoulue] = useState<string | null>(null)
  const retour = useRef<(() => boolean) | null>(null)
  /** la demande ouverte : il peut y en avoir deux (un planning, un changement de date) */
  const [laquelle, setLaquelle] = useState<string | null>(null)
  /** le même planning, avec le calendrier que l'école vient de changer */
  const [depuis, setDepuis] = useState<Planning | undefined>(undefined)
  const gardes = useCopiesDeux(), [anciens, setAnciens] = useState(false)
  const maisons = maisonsDe(state.family.house_type), g = gardeDe(x), p = x.fiche.prenom, a = x.autre
  /** l'heure et le jour du pays où se fait le relais */
  const la = heureDeux(x, maintenant)
  const fratrie = tous.filter((y) => y.lien === x.lien && y.id !== x.id && y.decide), eux = nomsDe([x, ...fratrie].map((y) => y.fiche)), nidoo = x.cote === 'b' || !!x.maison
  const url = x.jeton ? lienPage(x.jeton) : null
  const [envoyee, setEnvoyee] = useState(() => partie(x.jeton))
  useEffect(() => setEnvoyee(partie(x.jeton)), [x.jeton])
  const envoyer = async (texte: string) => { if (!url) return; const o = await partagerTexte(`${texte}\n${url}`); if (o !== 'annule') { noterEnvoi(x.jeton!); setEnvoyee(true) } if (o === 'copie') toast('Message copié', 'info') }
  const [compte, setCompte] = useDecompte()
  const r: Regard = {
    x, g, auj: jourDe(la), maintenant: la, maisons, moi: state.me, lui: persoDe(a), fratrie, tous,
    // (le planning part avec les vacances de son école : l'autre voit déjà le bon calendrier)
    agir: async (action, y, pour = x.id) => { try { await agir(pour, action, y) } catch (e) { throw new Error(direErreur(e)) } },
    // choisies pendant qu'on prépare le planning, elles valent aussi pour son emploi du temps : une seule fiche
    garderEcole: async (membre, f) => {
      const l = (await api.cours(state.family.id)).calendriers
      if (!l) return
      const c = l.find((y) => y.member_id === membre)
      await api.reglerCalendrier(state.family.id, membre, { ...ficheVide(f.pays, f.region), ...f, etablissement: c?.etablissement ?? null, ecartes: [...new Set([...(c?.pays === f.pays && c.region === f.region ? c.ecartes : []), ...f.ecartes])] }, c?.maj_at ?? null)
    },
    prevenir: !x.maison && x.cote === 'a' && url ? (t) => void envoyer(t) : undefined,
    historique: () => api.deuxHistorique(x.id), document: (du, au) => api.deuxDocument(x.id, du, au), monPrenom: state.me.display_name,
  }
  const ecartEcole = useEcartEcole(r)
  const conf = aConfirmer(x), attendues = aRepondreTout(x), rep = attendues.find((d) => d.id === laquelle) ?? attendues[0], mienne = x.demandes.find((d) => d.etat === 'attend' && d.par === x.cote)
  // ses demandes, sous mes yeux : s'il les retire ensuite, elles restent dans l'historique
  const neuves = attendues.filter((d) => d.vu_at === null).map((d) => d.id).join()
  useEffect(() => { if (neuves) void api.deuxAgir(x.id, state.family.id, 'vu').catch(() => undefined) }, [neuves]) // eslint-disable-line react-hooks/exhaustive-deps
  const expire = !x.relie && x.cote === 'a' && (!x.jeton || (!!x.jeton_fin && Date.parse(x.jeton_fin) < maintenant.getTime()))
  const retire = expire && !x.jeton
  // (les étoiles seulement pour une bonne nouvelle : un refus, un retrait ou une séparation s'écrivent, sans fête)
  // (`ok` null : l'écran, ou le bouton lui-même, le dit déjà)
  const fait: Fait = async (f, ok, fete) => { try { await f(); if (fete) success(); if (ok) toast(ok, fete ? 'ok' : 'info'); return true } catch (e) { toast(direErreur(e), 'err'); return false } }
  const attendu = envoyee ? `Ton invitation attend ${a}` : 'Ton invitation est prête', jusque = x.jeton_fin ? `Le lien est valable jusqu’au ${direDate(jourDe(new Date(x.jeton_fin)))}. ` : ''
  const partager = envoyee ? 'Renvoyer le lien' : 'Partager le lien', invite = () => envoyer(messageInvitation(eux, elideDe))
  const retirer = (d: Deux['demandes'][number]) => fait(() => agir(x.id, 'repondre', { demande: d.id, oui: false }), null)
  const rappel = (d: Deux['demandes'][number]) => (r.prevenir && x.relie ? () => r.prevenir!(d.genre === 'rythme' ? `Voici le planning que je te propose pour ${p}. Tu peux répondre ici :` : `Je t’ai proposé un changement dans le planning ${elideDe(p)}. Tu peux y répondre ici :`) : undefined)
  // (« Historique du planning de garde » s'ouvre depuis l'historique : on y revient)
  const fini = () => { setDepuis(undefined); setVue(vue === 'document' ? 'traces' : null) }
  // (en préparant un planning, on revient d'abord à la question d'avant)
  const fermer = () => { if (vue === 'regler' && retour.current?.()) return; fini() }
  const demander = (j: string | null) => { setNuitVoulue(j); setVue('echanger') }
  const sujetDe = (v: Vue) => { const s = SUJET[v]; return s && !(s === 'code' && nidoo) ? () => setAide(s) : undefined }
  const br = brouillonDe(x)
  const d = dire(x, maintenant)
  const histoire: PourHistoire = { enfant: x.fiche, autre: a, moi: state.me, lui: persoDe(a), maisons }
  return (
    <>
      <Page title="Ses deux maisons" onClose={onClose} guide={x.decide ? () => setAide(conf ? 'code' : rep ? 'repondre' : 'lire') : undefined}>
        <div className="deux pb-6">
          <Lequel liste={tous} v={x.id} onChange={onEnfant} />
          {conf && <Verifier key={x.lien} x={x} conf={conf} maison={maisons[1]} agir={agir} fait={fait} onPlusTard={onClose} />}
          {attendues.map((d) => <Bandeau key={d.id} x={x} d={d} lui={r.lui} maison={maisons[1]} dit={direDemande(r, d)} onClick={() => (setLaquelle(d.id), setVue('repondre'))} />)}
          {br && !g && !conf && !expire ? (
            <>
              {mienne && <Attente r={r} d={mienne} onRappeler={rappel(mienne)} onModifier={() => setVue('regler')} onRetirer={() => retirer(mienne)}
                entete={<>
                  <div className="flex items-center gap-3"><Tete m={x.fiche} size={50} /><div className="min-w-0 flex-1"><h2 className="text-[17.5px] font-bold leading-tight">Ton planning pour {p} est prêt</h2><p className="mt-0.5 text-[15px] leading-snug text-brume">{direBrouillon(x)}</p></div></div>
                  <p className="mt-3 rounded-[18px] bg-[#f6f3fb] px-3.5 py-2.5 text-[14.5px] leading-snug">Tu peux déjà t’en servir ici. Il deviendra votre planning à tous les deux quand {a} l’acceptera.</p>
                </>}
                principal={!x.relie && url ? <div className="mt-3"><Bouton genre={envoyee ? 'doux' : 'plein'} onClick={invite}><Send size={18} strokeWidth={2.4} />{envoyee ? 'Renvoyer le lien' : `Envoyer le lien à ${a}`}</Bouton></div> : undefined} />}
              <Mois r={{ ...r, g: br }} g={br} />
              <Titre3>À venir, si {a} est d’accord</Titre3>
              <Passages r={{ ...r, g: br }} g={br} />
            </>
          ) : !g ? conf ? null : (
            <>
              <div className="mx-4 overflow-hidden rounded-[28px]"><Paysage fiche={x.fiche} maisons={maisons} h={210} /></div>
              <div className="px-7 pt-5 text-center"><h2 className="font-rond text-[23px] font-extrabold leading-tight [text-wrap:balance]">{retire ? 'Partage suspendu' : expire ? 'Ton lien a expiré' : !x.relie ? attendu : mienne ? `Proposition envoyée à ${a}` : rep ? `${a} attend ta réponse` : x.cote === 'b' ? 'Vos deux maisons sont reliées' : `${a} a maintenant accès`}</h2>
                <p className="mx-auto mt-2 max-w-[320px] text-[16px] leading-snug text-brume">{retire ? `${a} n’a plus accès. Tu peux créer une nouvelle invitation quand tu veux.` : expire ? 'Il était valable 7 jours. Tu peux en créer un nouveau.' : !x.relie ? `${jusque}Quand ${a} l’ouvrira, tu valideras son accès ici, avec son code.` : mienne ? 'Le calendrier s’affichera dès que vous serez d’accord.' : rep ? 'Le calendrier s’affichera dès que vous serez d’accord.' : `Propose une première répartition des nuits ${elideDe(p)}. ${a} pourra l’accepter ou suggérer un changement.`}</p></div>
              {mienne && <Attente r={r} d={mienne} court onRappeler={rappel(mienne)} onModifier={() => setVue('regler')} onRetirer={() => retirer(mienne)} />}
              <div className="mx-4 mt-5 flex flex-col gap-2">
                {expire && <Bouton onClick={() => fait(() => agir(x.id, 'changer'), null)} fait="Nouveau lien prêt"><RefreshCw size={18} strokeWidth={2.4} />Créer une nouvelle invitation</Bouton>}
                {!x.relie && !expire && x.decide && url && <Bouton genre={envoyee && !mienne ? 'doux' : 'plein'} onClick={invite}><Send size={18} strokeWidth={2.4} />{partager}</Bouton>}
                {!rep && !mienne && x.decide && <Bouton genre={expire || (!x.relie && !envoyee) ? 'doux' : 'plein'} onClick={() => setVue('regler')}><Pencil size={18} strokeWidth={2.4} />Préparer le planning</Bouton>}
              </div>
            </>
          ) : (
            <>
              <Carte className="mb-3 p-3.5"><div className="flex items-center gap-3"><Tete m={x.fiche} size={50} /><div className="min-w-0 flex-1"><h2 className="text-[17.5px] font-bold leading-tight">{d.titre}</h2><p className="mt-0.5 text-[15px] leading-snug text-brume">{d.suite}</p></div></div><Chemin x={x} maisons={maisons} m={maintenant} />{x.decide && <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[14px] font-semibold text-brume">{estPrive(x) ? <><Lock size={14} strokeWidth={2.7} className="flex-none" />Privé : personne d’autre ne le voit dans ta maison</> : <><Users size={15} strokeWidth={2.5} className="flex-none" />Toute ta maison le voit</>}</p>}</Carte>
              {ecartEcole && <EcoleAChange r={r} e={ecartEcole} onVoir={() => { setDepuis(ecartEcole.contenu); setVue('regler') }} />}
              <Mois r={r} g={g} demande={enAttente(x, 'echange')?.contenu}
                // le geste, là où l'on regarde les dates : il était tout en bas, après les vacances et les relais (26 déc.)
                action={x.decide && x.relie ? (j) => <Bouton onClick={() => demander(j)}><ArrowLeftRight size={19} strokeWidth={2.4} />{j ? 'Demander cette nuit' : 'Proposer un changement'}</Bouton> : undefined} />
              {x.decide && <Attention r={r} g={g} />}
              {mienne && <Attente r={r} d={mienne} onRappeler={rappel(mienne)} onRetirer={() => retirer(mienne)} />}
              {/* l'historique, là où l'on regarde le planning (Elisa, 25 déc. : « mettre un lien dans la page de garde ») */}
              {x.decide && <Carte className="mt-3 py-1"><VoirHistorique r={r} onClick={() => setVue('traces')} /></Carte>}
              <Titre3>À venir</Titre3>
              <Passages r={r} g={g} />
              {/* sans accès, personne ne recevrait la demande : on propose d'abord de le lui rendre */}
              {x.decide && !x.relie && !conf && (
                <Carte className="mt-4 p-4"><b className="block text-[17px] leading-snug">{retire ? 'Partage suspendu' : expire ? 'Ton lien a expiré' : attendu}</b><p className="mb-3 mt-1 text-[15px] leading-snug text-brume">{retire || expire ? `Ton planning est conservé. Pour le partager de nouveau avec ${a}, crée une nouvelle invitation : tu valideras son accès comme la première fois.` : `Ton planning est conservé. Vous pourrez de nouveau proposer des changements dès ${elideQue(a)} y aura accès.`}</p>
                  <Bouton genre="doux" onClick={() => (expire ? fait(() => agir(x.id, 'changer'), null) : invite())}>{expire ? <><RefreshCw size={18} strokeWidth={2.4} />Créer une nouvelle invitation</> : <><Send size={18} strokeWidth={2.4} />{partager}</>}</Bouton></Carte>
              )}
            </>
          )}
          {x.decide && (
            <Carte className="mt-5 py-1">
              {g && <Entree icone={<Pencil size={18} strokeWidth={2.3} />} titre="Votre planning de garde" dit={direRythme(g.rythme)} onClick={() => setVue('regler')} />}
              {!g && aGarder(x.demandes).length > 0 && <Entree icone={<History size={19} strokeWidth={2.3} />} nombre={attendues.length} titre="Vos demandes" dit={rep ? `${a} attend ta réponse` : mienne ? 'En attente de réponse' : 'Voir l’historique'} onClick={() => setVue('traces')} />}
              {x.partage && <Entree icone={estPrive(x) ? <Lock size={18} strokeWidth={2.4} /> : <Users size={19} strokeWidth={2.3} />} titre="Qui voit ce planning ?" dit={estPrive(x) ? 'Toi uniquement' : 'Toute ta maison'} onClick={() => setVue('voir')} />}
              {g && x.agenda && <Entree icone={<CalendarPlus size={19} strokeWidth={2.3} />} titre="Ajouter à mon agenda" dit="Calendrier Apple ou Google" onClick={() => setVue('agenda')} />}
              <Entree icone={<Link2 size={19} strokeWidth={2.3} />} titre={nidoo ? `Toi et ${a}` : `L’accès ${elideDe(a)}`} dit={nidoo ? 'Vos deux maisons Nidoo' : conf ? 'À valider' : x.relie ? 'Validé' : retire ? 'Partage suspendu' : expire ? 'Lien expiré' : envoyee ? 'Lien envoyé' : 'Lien prêt à partager'} onClick={() => setVue('lien')} />
              {g && <Bascule icone={<Moon size={18} strokeWidth={2.3} />} titre="Compter les nuits" dit={compte ? 'Le décompte s’affiche sur l’accueil' : 'Seule la date s’affiche'} oui={compte} onChange={setCompte} />}
              {gardes.copies.length > 0 && <Entree icone={<FileText size={19} strokeWidth={2.3} />} titre="Historique conservé" dit="D’un planning supprimé" onClick={() => setAnciens(true)} />}
              <Entree icone={<CircleHelp size={19} strokeWidth={2.3} />} titre="Comment ça fonctionne" onClick={() => setAide('lire')} />
            </Carte>
          )}
        </div>
      </Page>
      {anciens && <HistoriquesDeux {...gardes} onClose={() => setAnciens(false)} />}
      {vue && (
        <Page title={TITRES[vue](x)} guide={sujetDe(vue)} back={vue === 'document' || vue === 'regler' ? 'Retour' : p.length <= 6 ? p : 'Retour'} scrollKey={vue} onClose={fermer}>
          <div className="deux">
            {vue === 'echanger' && g && <Echanger r={r} g={g} depart={nuitVoulue ?? undefined} onPlanning={() => setVue('regler')} onFini={(e) => { fini(); r.prevenir?.(e.rend ? `Je te propose de modifier deux dates pour ${p}. Tu peux répondre ici :` : `J’aimerais passer une nuit de plus avec ${p}. Tu peux répondre ici :`) }} />}
            {vue === 'repondre' && rep && <Repondre r={r} d={rep} onAutre={() => (rep.genre === 'rythme' ? setVue('regler') : demander(null))} onFini={(oui, noms) => { fini(); toast(oui ? `${noms === p ? 'Planning' : 'Plannings'} ${elideDe(noms)} mis à jour` : 'Demande refusée', oui ? 'ok' : 'info') }} />}
            {vue === 'repondre' && !rep && <p className="mx-8 mt-10 text-center text-[16px] text-brume">Cette demande n’attend plus de réponse.</p>}
            {vue === 'regler' && <Regler r={r} depuis={depuis} retour={retour} onFini={() => { fini(); if (x.relie) r.prevenir?.(`Voici le planning que je te propose pour ${p}. Tu peux répondre ici :`) }} />}
            {vue === 'traces' && <Traces r={r} onDocument={() => setVue('document')} />}
            {vue === 'document' && <Document s={sourceDe(r)} />}
            {vue === 'voir' && <QuiVoit x={x} eux={eux} montrer={(oui) => fait(() => agir(x.id, 'montrer', { oui }), null)} />}
            {vue === 'agenda' && x.agenda && <Abonner r={r} g={g} ouvrir={ouvrir} />}
            {vue === 'lien' && <LeLien x={x} eux={eux} seul={!fratrie.length} maisons={maisons} expire={expire} envoyee={envoyee} agir={agir} fait={fait} envoyer={invite} />}
          </div>
        </Page>
      )}
      {aide && (
        <Page title="Comment ça fonctionne" onClose={() => setAide(null)}>
          <div className="deux"><AideDeux code={!nidoo} sujet={aide} onHistoire={() => setHistoireVue(true)} /></div>
        </Page>
      )}
      {histoireVue && (
        <Page title="La présentation" compact onClose={() => setHistoireVue(false)}>
          <div className="deux flex min-h-0 flex-1 flex-col px-4 pt-2"><Histoire pour={histoire} fin="C’est compris" onFin={() => setHistoireVue(false)} /></div>
        </Page>
      )}
    </>
  )
}
type Agir = ReturnType<typeof useDeux>['agir']
/** Quelqu'un a ouvert le lien : on demande son code à l'autre parent, et on l'écrit ici. Plusieurs téléphones attendent ? Le
 *  code dit lequel est le sien. */
function Verifier({ x, conf, maison, agir, fait, onPlusTard }: { x: Deux; conf: AppareilLien; maison: string; agir: Agir; fait: Fait; onPlusTard: () => void }) {
  const a = x.autre, attendent = (x.appareils ?? []).filter((y) => y.etat === 'attend')
  const [code, setCode] = useState<string | null>(null)
  const lui = conf.code ? attendent.find((y) => y.code === code) : conf
  return (
    <Carte className="mb-4 p-4">
      <div className="flex items-center gap-3"><span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#fff3db] text-[#6b4a0e]">{conf.nidoo ? <Img n={maison} size={34} /> : <Smartphone size={23} strokeWidth={2.2} />}</span><div className="min-w-0 flex-1"><h2 className="text-[17px] font-bold leading-tight">Quelqu’un a ouvert ton lien{conf.nidoo ? ' dans Nidoo' : ''}</h2><p className="mt-0.5 text-[14.5px] text-brume">{direMoment(conf.cree)}</p></div></div>
      {conf.code ? <>
        <p className="mb-3 mt-3 text-[16px] leading-snug">Demande à {a} le code affiché sur son téléphone, puis écris-le ici.</p>
        <VoirComment nom="code-a" des={1} className="mb-3.5" />
        <div className="mb-3.5"><SaisirCode bons={attendent.flatMap((y) => (y.code ? [y.code] : []))} titre={`Le code ${elideDe(a)}`} faux="Ce n’est pas le bon code" onCode={setCode} /></div>
      </> : <p className="mb-3.5 mt-3 text-[16px] leading-snug">Appelle ou écris à {a} pour vérifier que c’est bien son téléphone, avant de partager le planning {elideDe(x.fiche.prenom)}.</p>}
      <Bouton desactive={!lui} onClick={() => fait(() => agir(x.id, 'confirmer', { appareil: lui!.id, oui: true }), `${a} a maintenant accès au planning`, true)}><Check size={19} strokeWidth={3} />Valider l’accès</Bouton>
      <div className="mt-2 grid grid-cols-2 gap-2"><Bouton genre="doux" className="!px-2 !text-[16px]" onClick={onPlusTard}>Plus tard</Bouton><Bouton genre="doux" className="!px-2 !text-[16px]" onClick={() => fait(() => agir(x.id, 'confirmer', { appareil: conf.id, oui: false }), 'Accès refusé')}>Refuser l’accès</Bouton></div>
      <p className="mt-3 text-center text-[14.5px] leading-snug text-brume">{conf.code && <b className="block font-semibold text-encre">Ce n’est pas {a} ? Refuse l’accès.</b>}En attendant, le planning reste masqué.</p>
      {attendent.length > 1 && <p className="mt-2 text-center text-[14.5px] font-semibold leading-snug text-[#5b4210]">{attendent.length} téléphones attendent. Le code dira lequel est celui {elideDe(a)}.</p>}
    </Carte>
  )
}
/** « Toi uniquement », ou toute la maison : un geste, une confirmation qui dit les prénoms, et on peut revenir en arrière. */
function QuiVoit({ x, eux, montrer }: { x: Deux; eux: string; montrer: (oui: boolean) => Promise<unknown> }) {
  const { state } = useHome(), prive = estPrive(x)
  const proches = state.members.filter((m) => m.user_id && m.id !== state.me.id), noms = nomsDe(proches.map((m) => ({ prenom: m.display_name })))
  const choisir = async (oui: boolean) => {
    if (oui === !prive) return
    if (oui && !(await confirmer({ title: 'Montrer ce planning à ta maison ?', message: `${proches.length ? `${noms} ${proches.length > 1 ? 'verront' : 'verra'}` : 'Tes proches verront'} où ${eux.includes(' et ') ? 'dorment' : 'dort'} ${eux} et les jours de relais. Ceux qui rejoindront la maison plus tard aussi.`, confirm: 'Montrer le planning' }))) return
    await montrer(oui)
  }
  const options = [
    { oui: false, icone: <Lock size={20} strokeWidth={2.4} />, t: 'Toi uniquement', dit: 'Personne d’autre dans ta maison ne le voit, même ceux qui arriveront plus tard.' },
    { oui: true, icone: <House size={20} strokeWidth={2.4} />, t: 'Toute ta maison', dit: `Tes proches voient où ${eux.includes(' et ') ? 'dorment' : 'dort'} ${eux} et les jours de relais. Ils ne peuvent rien changer.` },
  ]
  return (
    <div className="pb-4">
      <Carte className="px-3 py-1.5"><div role="radiogroup" aria-label="Qui voit ce planning">
        {options.map((o) => { const on = o.oui === !prive; return (
          <button key={o.t} type="button" role="radio" aria-checked={on} onClick={() => (tap(), void choisir(o.oui))} className="deux-ligne presse flex w-full items-center gap-3 px-1.5 py-3.5 text-left">
            <span className="grid h-11 w-11 flex-none place-items-center rounded-[14px]" style={on ? { background: 'var(--ici-doux)', color: 'var(--ici-encre)' } : { background: '#f1eff5', color: '#625e70' }}>{o.icone}</span>
            <span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{o.t}</b><span className="mt-0.5 block text-[14.5px] leading-snug text-brume">{o.dit}</span></span>
            <span className={`grid h-7 w-7 flex-none place-items-center rounded-full ${on ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_2px_#c3bad8]'}`}>{on && <Check size={16} strokeWidth={3.4} />}</span>
          </button>
        ) })}
      </div></Carte>
      {!prive && proches.length > 0 && <Carte className="mt-3 flex items-center gap-3 px-4 py-3"><span className="flex flex-none">{proches.slice(0, 4).map((m, i) => <span key={m.id} className={i ? '-ml-3 rounded-full shadow-[0_0_0_2.5px_#fff]' : ''}><Avatar m={m} size={36} /></span>)}</span><p className="min-w-0 flex-1 text-[15px] leading-snug">{noms} {proches.length > 1 ? 'le voient' : 'le voit'}</p></Carte>}
      <p className="mx-8 mt-3.5 text-center text-[14.5px] leading-snug text-brume">Vos demandes et leur historique restent toujours entre {x.autre} et toi. {x.autre} choisit de son côté, pour sa maison.</p>
    </div>
  )
}
type Fait = (f: () => Promise<unknown>, ok: string | null, fete?: boolean) => Promise<boolean>
const Voit = ({ icone, t, non }: { icone: ReactNode; t: string; non?: boolean }) => <p className="flex min-w-0 items-center gap-2.5 text-[15.5px] font-semibold leading-tight"><span className="grid h-9 w-9 flex-none place-items-center rounded-[12px]" style={non ? { background: '#f1eff5', color: '#625e70' } : { background: '#dcf0e3', color: '#236345' }}>{icone}</span><span className="min-w-0 text-balance">{t}</span></p>
/** Tout tient sur un écran (Elisa, 27 déc.) : où en est l'invitation, ce qui se voit et ce qui reste privé dans une seule carte, puis
 *  les gestes. Un nouveau lien se dit sur le bouton, et montre d'un petit battement ce qu'il reste à faire : le partager. */
function LeLien({ x, eux, seul, maisons, expire, envoyee, agir, fait, envoyer }: { x: Deux; eux: string; seul: boolean; maisons: [string, string]; expire: boolean; envoyee: boolean; agir: Agir; fait: Fait; envoyer: () => void }) {
  const [gerer, setGerer] = useState(false)
  const [neuf, setNeuf] = useState(false)
  const p = x.fiche.prenom, a = x.autre, acces = (x.appareils ?? []).some((y) => y.etat === 'oui')
  const page = x.cote === 'a' && !x.maison
  const demander = async (o: Parameters<typeof confirmer>[0], action: 'fermer' | 'couper', ok: string | null) => { if (await confirmer(o)) await fait(() => agir(x.id, action), ok) }
  const autreLien = (message: string) => ({ fait: 'Lien prêt', avant: () => confirmer({ title: 'Créer un nouveau lien ?', message, confirm: 'Créer le lien' }), onClick: async () => { setNeuf(false); const oui = await fait(() => agir(x.id, 'changer'), null); if (oui) setNeuf(true); return oui } })
  const jusque = page && !acces && !expire && x.jeton && x.jeton_fin ? `Le lien est valable jusqu’au ${direDate(jourDe(new Date(x.jeton_fin)))}.` : null
  return (
    <div className="pb-2">
      <Carte className="flex items-center gap-3 px-4 py-3"><Img n={maisons[1]} size={50} className="flex-none" /><p className="min-w-0 flex-1 leading-tight"><b className="block text-[17px]">{!page ? `${eux} ${seul ? 'a sa' : 'ont leur'} place dans vos deux maisons Nidoo` : acces ? `${a} a accès au planning ${elideDe(eux)}` : !x.jeton ? `Partage suspendu : ${a} n’a plus accès` : expire ? 'Ton lien a expiré' : envoyee ? `Ton invitation attend ${a}` : 'Ton invitation est prête'}</b>{jusque && <span className="mt-0.5 block text-[14.5px] text-brume">{jusque}</span>}</p></Carte>
      <Carte className="mt-3 px-4 pb-4 pt-3.5">
        <h2 className="mb-2.5 text-[16.5px] font-bold leading-tight">Ce que {a} {!page || acces ? 'voit' : 'verra'}</h2>
        <div className="flex flex-col gap-2"><Voit icone={<Eye size={18} strokeWidth={2.3} />} t={`Le planning ${elideDe(eux)}, arrivées et départs`} /><Voit icone={<ArrowLeftRight size={18} strokeWidth={2.3} />} t="Vos demandes et vos réponses" /></div>
        <h2 className="mb-2.5 mt-3.5 border-t border-trait pt-3.5 text-[16.5px] font-bold leading-tight">Ce qui reste privé</h2>
        <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 max-[359px]:grid-cols-1"><Voit non icone={<MapPin size={18} strokeWidth={2.3} />} t="Ta position" /><Voit non icone={<Images size={18} strokeWidth={2.3} />} t="Tes photos et le fil" /><Voit non icone={<MessageCircle size={18} strokeWidth={2.3} />} t="Tes messages" /><Voit non icone={<Users size={18} strokeWidth={2.3} />} t="Qui vit avec toi" /></div>
      </Carte>
      {page && (acces ? (
        <Carte className="mt-3 overflow-hidden">
          <button type="button" aria-expanded={gerer} onClick={() => (tap(), setGerer(!gerer))} className="presse flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[16.5px] font-bold"><Link2 size={19} strokeWidth={2.4} className="text-teinte-fonce" /><span className="flex-1">Gérer le lien</span><ChevronDown size={18} strokeWidth={2.6} className={`transition-transform duration-300 ${gerer ? 'rotate-180' : ''}`} /></button>
          <div className="deux-depli" data-ouvert={gerer || undefined}><div {...(gerer ? {} : { inert: '' })}><div className="flex flex-wrap gap-2 px-4 pb-4">
            <Bouton genre="doux" className="deux-cote" onClick={envoyer}><Send size={18} strokeWidth={2.4} />Renvoyer le lien</Bouton>
            <Bouton genre="doux" className="deux-cote" {...autreLien(`L’ancien ne fonctionnera plus, et le calendrier auquel ${a} est abonné non plus. Tu lui enverras le nouveau, et tu valideras son accès.`)}><RefreshCw size={18} strokeWidth={2.4} />Nouveau lien</Bouton>
          </div></div></div>
        </Carte>
      ) : (
        <div className="mx-4 mt-4 flex flex-wrap gap-2">
          {/* côte à côte (Elisa, 29 déc.) ; l'un sous l'autre quand le texte est agrandi */}
          {!expire && x.jeton && <Bouton onClick={envoyer} className={`deux-cote ${neuf ? 'dbtn-appel' : ''}`}><Send size={18} strokeWidth={2.4} />{envoyee ? 'Renvoyer le lien' : 'Partager le lien'}</Bouton>}
          {expire ? <Bouton fait="Nouveau lien prêt" onClick={() => fait(() => agir(x.id, 'changer'), null)}><RefreshCw size={18} strokeWidth={2.4} />Créer une nouvelle invitation</Bouton> : <Bouton genre="doux" className={x.jeton ? 'deux-cote' : ''} {...autreLien('L’ancien ne fonctionnera plus.')}><RefreshCw size={18} strokeWidth={2.4} />{x.jeton ? 'Nouveau lien' : 'Créer un nouveau lien'}</Bouton>}
        </div>
      ))}
      {/* deux gestes bien distincts (Elisa, 24 déc.) : retirer l'accès garde les dates ; supprimer efface tout, pour les deux */}
      <div className="mx-4 mt-7 flex flex-col gap-4">
        {page && x.relie && <Arret icone={<Link2Off size={19} strokeWidth={2.3} />} titre={`Retirer l’accès ${elideDe(a)}`} dit="Tu gardes ton planning et l’historique." onClick={() => demander({ title: `Retirer l’accès ${elideDe(a)} ?`, message: `${a} ne verra plus le planning ${elideDe(eux)}, et son calendrier ne se mettra plus à jour. Tu garderas ton planning et l’historique.`, confirm: 'Retirer l’accès' }, 'fermer', null)} />}
        <Arret rouge icone={<Trash2 size={19} strokeWidth={2.3} />} titre="Supprimer le planning partagé" dit={x.piece ? `Il s’arrête pour vous deux. Chacun garde sa copie de l’historique.` : `Il s’efface pour vous deux. ${p} reste dans ta maison.`} onClick={() => demander({ title: `Supprimer le planning partagé ${elideDe(p)} ?`, message: `${x.piece ? `Vous n’aurez plus ce planning, ni l’un ni l’autre. Chacun garde une copie de l’historique : la tienne sera dans Compte, Réglages.` : 'Vous perdrez tous les deux ce planning et l’historique de vos demandes. Pour le garder, télécharge-le d’abord dans « Vos demandes ».'} ${p} restera dans ta maison${x.maison || x.cote === 'b' ? ` et dans celle ${elideDe(a)}` : ''}.`, confirm: 'Supprimer le planning', destructive: true }, 'couper', 'Planning partagé supprimé')} />
      </div>
    </div>
  )
}
/** Retirer, supprimer : un bouton qui a l'air d'un bouton, et dessous ce que ça change (Elisa, 29 déc.). */
const Arret = ({ icone, titre, dit, rouge, onClick }: { icone: ReactNode; titre: string; dit: string; rouge?: boolean; onClick: () => void }) => <div><button type="button" onClick={() => (tap(), onClick())} className={`presse flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center text-[17px] font-bold leading-tight ${rouge ? 'bouton-retirer' : 'bg-[#eceaf1] text-encre'}`} style={{ minHeight: 52 }}>{icone}{titre}</button><p className="mx-4 mt-2 text-center text-[14.5px] leading-snug text-balance text-brume">{dit}</p></div>

// ───── Relier l'autre maison ─────
const nomDe = (m: Member) => { const g = persoOf(lookOf(m.avatar, m.user_id ?? m.id)).g; return g === 'homme' ? 'Papa' : 'Maman' }
function Nom({ v, onChange, label }: { v: string; onChange: (s: string) => void; label: string }) {
  const [autre, setAutre] = useState(!NOMS_PROPOSES.includes(v))
  return (
    <>
      <Choix label={label} v={autre ? 'autre' : v} options={[...NOMS_PROPOSES.map((k) => ({ k, t: k })), { k: 'autre', t: 'Autre' }]} onChange={(k) => { setAutre(k === 'autre'); onChange(k === 'autre' ? '' : k) }} />
      {autre && <input autoFocus value={v} onChange={(e) => onChange(e.target.value)} maxLength={24} placeholder="Papi, Karim, Julie…" aria-label={label} autoComplete="off" enterKeyHint="done" onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="mt-2.5 h-[52px] w-full rounded-[18px] bg-white px-4 text-[17px] font-semibold shadow-[inset_0_0_0_1.5px_#e2daf1] outline-hidden placeholder:font-medium placeholder:text-brume focus:shadow-[inset_0_0_0_2px_var(--ici-vif)]" />}
    </>
  )
}
const pause = (ms: number) => new Promise((ok) => window.setTimeout(ok, ms))
function Relier({ m, onClose }: { m: Member; onClose: () => void }) {
  const { state, api, toast } = useHome(), { liste, relire } = useDeux()
  // déjà relié à quelqu'un pour un frère ou une sœur : c'est sans doute la même maison, et il n'y a rien à renvoyer
  const connus = liste.filter((x, i) => x.decide && liste.findIndex((y) => y.lien === x.lien) === i)
  // un planning supprimé laisse son historique : il s'ouvre aussi d'ici
  const gardes = useCopiesDeux(), [anciens, setAnciens] = useState(false)
  const ancien = gardes.copies.length > 0 && <Carte className="!mx-0 mt-5 py-1"><Entree icone={<History size={19} strokeWidth={2.3} />} titre="Voir l’historique" dit="D’un planning supprimé" onClick={() => setAnciens(true)} /></Carte>
  const [etape, setEtape] = useState<'deja' | 'histoire' | 'qui'>(connus.length ? 'deja' : 'histoire')
  const [moi, setMoi] = useState(() => nomDe(state.me))
  const [autre, setAutre] = useState(() => (nomDe(state.me) === 'Papa' ? 'Maman' : 'Papa'))
  const maisons = maisonsDe(state.family.house_type), p = m.display_name, a = autre.trim(), pareil = !!a && a.toLowerCase() === moi.trim().toLowerCase()
  const creer = async () => {
    try {
      const id = await api.relierEnfant(state.family.id, m.id, moi.trim(), a)
      const l = await api.deuxMaisons(state.family.id), x = l?.find((y) => y.id === id)
      success()
      // le message part tout de suite, puis sa page s'ouvre
      if (x?.jeton) { const o = await partagerTexte(`${messageInvitation(p, elideDe)}\n${lienPage(x.jeton)}`); if (o !== 'annule') noterEnvoi(x.jeton); if (o === 'copie') toast('Invitation copiée : colle-la dans un message', 'info') }
    } catch (e) { toast(/DEJA/.test((e as Error)?.message) ? `Un autre parent de la maison s’occupe déjà du planning ${elideDe(p)}.` : direErreur(e), 'err') } finally { await relire(true) }
  }
  const avec = async (x: Deux) => {
    try { await api.relierEnfant(state.family.id, m.id, x.moi, x.autre, x.lien); success(); toast(x.relie ? `${x.autre} voit aussi le planning ${elideDe(p)}` : `Ton invitation vaut aussi pour ${p}`) } catch (e) { toast(direErreur(e), 'err') } finally { await relire(true) }
  }
  const fiche = { prenom: p, avatar: m.avatar, color: m.color }
  /** De l'histoire à l'invitation : le bouton tourne un instant, l'histoire s'efface, puis chaque question arrive à son tour (Elisa,
   *  27 déc. : « transition trop brutale »). */
  const [part, setPart] = useState(false)
  const preparer = async (attente: number) => { await pause(attente); select(); setPart(true); await pause(230); setEtape('qui'); setPart(false) }
  if (etape === 'deja') return (
    <>
    <Page title="Deux maisons" compact onClose={onClose}>
      <div className="deux px-4 pb-6">
        <div className="overflow-hidden rounded-[28px]"><Paysage fiche={fiche} maisons={maisons} h={230} /></div>
        <h2 className="mt-6 text-center font-rond text-[25px] font-extrabold leading-tight [text-wrap:balance]">{p} partage aussi son temps avec {connus.length > 1 ? 'l’un d’eux' : connus[0].autre}&nbsp;?</h2>
        <p className="mx-auto mt-2 max-w-[310px] text-center text-[16px] leading-snug text-brume">Pas besoin d’un nouveau lien. Tu choisiras ensuite le planning {elideDe(p)}, le même ou un autre.</p>
        <div className="mt-6 flex flex-col gap-2">
          {connus.map((x) => <Bouton key={x.lien} onClick={() => avec(x)}>Oui, avec {x.autre}</Bouton>)}
          <Bouton genre="doux" onClick={() => setEtape('qui')}>Choisir une autre personne</Bouton>
        </div>
        {ancien}
      </div>
    </Page>
    {anciens && <HistoriquesDeux {...gardes} onClose={() => setAnciens(false)} />}
    </>
  )
  return (
    <>
    <Page title={etape === 'histoire' ? 'Deux maisons' : `L’autre maison ${elideDe(p)}`} compact={etape === 'histoire'} scrollKey={etape} onClose={etape === 'histoire' ? onClose : () => setEtape(connus.length ? 'deja' : 'histoire')}>
      {etape === 'histoire' ? (
        <div className="rl-histoire deux flex min-h-0 flex-1 flex-col px-4 pt-2" data-part={part || undefined}><Histoire pour={{ enfant: fiche, autre: '', moi: state.me, lui: persoDe(a || 'Papa'), maisons, court: true }} fin="Préparer l’invitation" onFin={() => preparer(620)} onPasser={() => void preparer(0)} /></div>
      ) : (
        <div className="rl-form deux px-4 pb-6">
          <h2 className="mb-2.5 text-[17px] font-bold leading-snug">{pronom(fiche) ? `Comment ${p} ${inverse(fiche, 'appelle')} l’autre parent ?` : `Comment ${p} appelle l’autre parent ?`}</h2>
          <Nom v={autre} onChange={setAutre} label="L’autre parent" />
          <h2 className="mb-2.5 mt-6 text-[17px] font-bold leading-snug">{pronom(fiche) ? `Et toi, comment ${p} ${inverse(fiche, 't’appelle')} ?` : `Et toi, comment t’appelle ${p} ?`}</h2>
          <Nom v={moi} onChange={setMoi} label="Ton nom pour ton enfant" />
          <div className="mt-6 overflow-hidden rounded-[28px]"><Paysage fiche={fiche} maisons={maisons} h={196}><span className="dpay-noms"><b>{moi.trim() ? `Chez ${moi.trim()}` : '…'}</b><b>{a ? `Chez ${a}` : '…'}</b></span></Paysage></div>
          {pareil && <p role="alert" className="mt-2.5 rounded-[18px] bg-[#fff3db] px-4 py-3 text-[15px] font-semibold leading-snug text-[#5b4210]">Les deux maisons s’appelleraient pareil. Choisis deux noms différents, par exemple vos prénoms.</p>}
          <h2 className="mb-2.5 mt-6 text-[17px] font-bold">Comment ça fonctionne&nbsp;?</h2>
          <Carte className="!mx-0 px-4 py-1">
            {([[<Smartphone size={20} strokeWidth={2.3} />, 'Sans Nidoo', `${a || 'L’autre parent'} accède au planning depuis un simple lien.`], [<Img n={maisons[1]} size={34} />, 'Avec Nidoo', `${p} apparaît également dans sa maison sur Nidoo.`], [<Lock size={19} strokeWidth={2.4} />, 'Privé dans ta maison', 'Personne d’autre que toi ne voit ce planning, même si des proches arrivent. Tu peux le montrer à ta famille quand tu veux.'], [<KeyRound size={19} strokeWidth={2.4} />, 'Un accès personnel', `Tu valides l’accès ${a ? elideDe(a) : 'de l’autre parent'} avec un code, avant que le planning s’affiche.`]] as [ReactNode, string, string][]).map(([k, t, d]) => <div key={t} className="deux-ligne flex items-center gap-3 py-3"><span className="grid h-11 w-11 flex-none place-items-center rounded-[14px] bg-[#f3eefb] text-teinte-fonce">{k}</span><span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{t}</span><span className="mt-0.5 block text-[14.5px] leading-snug text-brume">{d}</span></span></div>)}
          </Carte>
          <div className="mt-5"><Bouton desactive={!a || !moi.trim() || pareil} onClick={creer}><Send size={18} strokeWidth={2.4} />{a ? `Envoyer l’invitation à ${a}` : 'Envoyer l’invitation'}</Bouton></div>
          {ancien}
        </div>
      )}
    </Page>
    {anciens && <HistoriquesDeux {...gardes} onClose={() => setAnciens(false)} />}
    </>
  )
}

// ───── Le lien reçu, quand on a déjà Nidoo ─────
export function RejoindreDeux({ jeton, onClose }: { jeton: string; onClose: () => void }) {
  const { state, api, toast } = useHome(), { liste, relire, attente, attendre } = useDeux()
  const code = codeAcces(cleNidoo(state.me.id), jeton)
  /** ma demande, déjà envoyée : la page s'ouvre sur mon code, même sans réseau */
  const mienne = attente?.jeton === jeton ? attente : null
  const [ap, setAp] = useState<ApercuDeux | null | undefined>(mienne ? { enfants: [], de: mienne.de, moi: '', ma_maison: false, deja: false } : undefined)
  /** pour chaque enfant du lien : qui il est chez moi (null : il arrive) */
  const [qui, setQui] = useState<Record<string, string | null | undefined>>({})
  const [envoye, setEnvoye] = useState(!!mienne)
  const [refuse, setRefuse] = useState(false)
  /** ceux que j'avais reliés de mon côté, sans que personne n'ait encore ouvert mon lien : nos deux invitations se sont croisées.
   *  Une seule suffit ; sinon l'enfant arrivait une deuxième fois chez moi (25 déc.) */
  const croisees = liste.filter((x) => x.decide && x.cote === 'a' && !x.relie && !x.rythme && x.enfant)
  const chezMoi = state.members.filter((m) => !m.user_id && (!liste.some((x) => x.enfant === m.id) || croisees.some((x) => x.enfant === m.id)))
  const relier = async (enfants: Record<string, string | null>) => {
    // la mienne s'annule d'abord (avec ce que j'y proposais : personne ne l'a vu)
    for (const x of croisees.filter((y) => Object.values(enfants).includes(y.enfant))) {
      for (const d of x.demandes.filter((y) => y.etat === 'attend' && y.par === x.cote)) await api.deuxAgir(x.id, state.family.id, 'repondre', { demande: d.id, oui: false })
      await api.deuxAgir(x.id, state.family.id, 'couper')
    }
    return api.deuxRejoindre(jeton, state.family.id, enfants)
  }
  const net = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  useEffect(() => {
    void api.deuxApercu(jeton).then((v) => { setAp(v); if (mienne && (!v || v.deja)) { attendre(null); void relire(true) } setQui(Object.fromEntries((v?.enfants ?? []).map((e) => [e.id, chezMoi.length ? undefined : null]))) }).catch(() => { if (!mienne) setAp(null) })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  /** Je redonne mon code : la demande repart avec lui (l'autre parent est prévenu, dix minutes après la dernière fois au plus
   *  tôt), et si elle a été refusée, je l'apprends. Rouvrir la page, elle, ne prévient personne. */
  const redemander = async () => {
    if (!mienne || Date.now() - mienne.t < 6e5) return
    try { if ((await api.deuxRejoindre(jeton, state.family.id, mienne.enfants)) === 'non') { setRefuse(true); attendre(null) } else attendre({ ...mienne, t: Date.now() }) }
    catch (e) { if (/LIEN/.test((e as Error).message)) { attendre(null); setAp(null) } else if (/DEJA/.test((e as Error).message)) { attendre(null); void relire(true); void api.deuxApercu(jeton).then(setAp, () => undefined) } }
  }
  const maisons = maisonsDe(state.family.house_type), noms = ap?.enfants.length ? nomsDe(ap.enfants) : mienne?.noms ?? '', plusieurs = (ap?.enfants.length ?? 0) > 1
  const dit = (t: string, s: string, bouton = 'D’accord') => <div className="px-7 pt-10 text-center"><div className="flex justify-center"><Img n={maisons[1]} size={110} /></div><h2 className="mt-4 font-rond text-[24px] font-extrabold leading-tight [text-wrap:balance]">{t}</h2><p className="mx-auto mt-2 max-w-[310px] text-[16px] leading-snug text-brume">{s}</p><div className="mt-6"><Bouton onClick={onClose}>{bouton}</Bouton></div></div>
  return (
    <Page title={ap ? 'Deux maisons' : 'Une invitation'} compact onClose={onClose}>
      <div className="deux pb-6">
        {ap === undefined ? <p role="status" className="mt-16 text-center text-[16px] text-brume">On ouvre ton invitation…</p>
          : !ap ? dit('Ce lien ne fonctionne plus', 'Si besoin, demande une nouvelle invitation.')
          : ap.ma_maison ? dit('Cette invitation vient de ta maison', `Elle est destinée à l’autre parent ${elideDe(noms)}.`)
          : liste.some((x) => x.cote === 'b' && ap.enfants.some((e) => e.id === x.id)) ? dit('C’est validé', `Le planning ${elideDe(noms)} est sur ton accueil.`, 'Retour à l’accueil')
          : refuse ? dit('Accès non accordé', 'Ce lien ne permet pas de consulter le planning.')
          : envoye && !ap.deja ? (
            <div className="px-7 pt-6 text-center"><div className="flex justify-center"><TeteDe m={persoDe(ap.de)} maison={maisons[1]} size={84} ring /></div><h2 className="mt-5 font-rond text-[24px] font-extrabold leading-tight [text-wrap:balance]">En attente de validation</h2>
              <Code code={code} titre="Ton code" className="mt-4" />
              <p className="mx-auto mt-4 max-w-[320px] text-[16px] leading-snug text-brume">Communique ce code à {ap.de} pour valider ton accès. Le planning {elideDe(noms)} arrivera ensuite sur ton accueil.</p>
              <div className="mt-6 flex flex-col gap-2"><Bouton onClick={() => { void partagerTexte(messageCode(noms, code, elideDe)).then((o) => { if (o === 'copie') toast('Message copié', 'info') }); void redemander() }}><Send size={18} strokeWidth={2.4} />Envoyer mon code à {ap.de}</Bouton><Bouton genre="doux" onClick={onClose}>Retour à l’accueil</Bouton></div></div>
          )
          : ap.deja ? dit('Cette invitation a déjà été utilisée', `Demande à ${ap.de} de t’en envoyer une nouvelle.`)
          : (
            <>
              <div className="flex flex-col items-center px-6 pt-4 text-center"><TeteDe m={persoDe(ap.de)} maison={maisons[1]} size={66} ring /><h2 className="mt-4 font-rond text-[25px] font-extrabold leading-tight [text-wrap:balance]">{ap.de} t’invite à partager le planning {elideDe(noms)}</h2></div>
              {ap.enfants.map((e) => {
                const choisi = chezMoi.find((m) => m.id === qui[e.id]), pareilNom = (m: Member) => net(m.display_name) === net(e.prenom)
                // le même prénom d'abord ; mais c'est lui qui choisit (il peut y avoir deux Noé)
                const libres = chezMoi.filter((m) => m.id === qui[e.id] || !Object.values(qui).includes(m.id)).sort((x, y) => +pareilNom(y) - +pareilNom(x))
                return (
                  <section key={e.id}>
                    {/* aucun enfant ici : rien à choisir, on dit qui arrive (Elisa, 24 déc.) */}
                    {!chezMoi.length ? <Titre3>{`${e.prenom} rejoint ta maison`}</Titre3> : <Titre3>{`Quelle fiche correspond à ${e.prenom} ?`}</Titre3>}
                    {!chezMoi.length ? <Carte className="flex items-center gap-3 p-3.5"><Tete m={e} size={54} /><p className="min-w-0 flex-1 text-[16px] font-semibold leading-snug">Dès que {ap.de} valide ton accès, {e.prenom} arrive chez toi avec son personnage.</p></Carte> : <Carte className="px-3 py-1.5"><div role="radiogroup" aria-label={`Quelle fiche correspond à ${e.prenom}`}>
                      {[...libres.map((m) => ({ id: m.id as string | null, t: m.display_name, m: m as { avatar: string; color: string } })), { id: null, t: `${e.prenom} n’est pas encore ici`, m: e }].map((o) => <button key={o.id ?? 'neuf'} type="button" role="radio" aria-checked={qui[e.id] === o.id} onClick={() => (tap(), setQui({ ...qui, [e.id]: o.id }))} className="deux-ligne presse flex w-full items-center gap-3 px-1.5 py-2.5 text-left"><Tete m={o.m} size={46} /><span className="min-w-0 flex-1 text-[16.5px] font-bold leading-snug">{o.t}</span><span className={`grid h-7 w-7 flex-none place-items-center rounded-full ${qui[e.id] === o.id ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_2px_#c3bad8]'}`}>{qui[e.id] === o.id && <Check size={16} strokeWidth={3.4} />}</span></button>)}</div></Carte>}
                    {chezMoi.length > 0 && <p className="mx-7 mt-3 text-center text-[15px] leading-snug text-brume">{choisi ? 'Son prénom et son personnage seront communs aux deux maisons. Ses photos et ses tâches resteront ici.' : qui[e.id] === null ? `${e.prenom} arrivera chez toi avec son personnage.` : `Choisis sa fiche, ou ajoute ${e.prenom} à ta maison.`}</p>}
                    {choisi && croisees.some((x) => x.enfant === choisi.id) && <p className="mx-7 mt-2 text-center text-[15px] leading-snug text-brume">Vos deux invitations se sont croisées : une seule suffit, la tienne s’annule.</p>}
                    {choisi && choisi.avatar !== e.avatar && <p className="mx-auto mt-2.5 flex w-fit items-center gap-3 rounded-full bg-white py-1.5 pl-2 pr-4 text-[14.5px] font-semibold shadow-(--shadow-carte)"><Tete m={choisi} size={36} /><MoveRight size={17} strokeWidth={2.5} className="text-brume" aria-hidden="true" /><Tete m={e} size={36} />Son nouveau personnage</p>}
                  </section>
                )
              })}
              <p className="mx-7 mt-5 text-center text-[15px] leading-snug text-brume [text-wrap:balance]"><Lock size={15} strokeWidth={2.6} className="-mt-0.5 mr-1.5 inline" aria-hidden="true" />Ce planning est privé : dans ta maison, personne d’autre que toi ne le verra.</p>
              <div className="mx-4 mt-4 flex flex-col gap-1"><Bouton desactive={ap.enfants.some((e) => qui[e.id] === undefined)} onClick={async () => { try { const enfants = qui as Record<string, string | null>; if ((await relier(enfants)) === 'non') return setRefuse(true); attendre({ t: Date.now(), jeton, de: ap.de, noms, enfants }); success(); setEnvoye(true); void relire(true) } catch (e) { toast(direErreur(e), 'err') } }}>{plusieurs ? `Relier ${noms}` : qui[ap.enfants[0]?.id] ? 'Relier cette fiche' : `Relier ${noms}`}</Bouton><Bouton genre="texte" onClick={onClose}>Pas maintenant</Bouton></div>
            </>
          )}
      </div>
    </Page>
  )
}

// ───── Les historiques gardés, quand un planning partagé a été supprimé ─────
/** Mes copies (vide tant qu'aucun planning n'a été supprimé : la ligne des réglages n'apparaît pas). */
export function useCopiesDeux(): { copies: CopieDeux[]; relire: () => void } {
  const { api, state } = useHome(), { liste } = useDeux(), [copies, setCopies] = useState<CopieDeux[]>([])
  const relire = useCallback(() => void api.deuxCopies().then(setCopies, () => undefined), [api])
  useEffect(relire, [relire, state.family.id, liste.length])
  return { copies, relire }
}
export function HistoriquesDeux({ copies, relire, onClose }: { copies: CopieDeux[]; relire: () => void; onClose: () => void }) {
  const { api, state, toast } = useHome()
  useEffect(() => { if (!copies.length) onClose() }, [copies.length]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Page title={copies.length > 1 ? 'Historiques de garde' : 'Historique de garde'} onClose={onClose}>
      <div className="deux"><Copies copies={copies} monPrenom={state.me.display_name} editer={(id, du, au) => api.deuxDocument(id, du, au)} effacer={async (c) => {
        if (!(await confirmer({ title: 'Effacer ta copie de l’historique ?', message: `Tu ne pourras plus télécharger cet historique. ${c.autre} garde sa copie. Les documents déjà téléchargés restent valables.`, confirm: 'Effacer ma copie', destructive: true }))) return
        try { await api.effacerCopieDeux(c.id); toast('Copie effacée', 'info'); relire() } catch (e) { toast(direErreur(e), 'err') }
      }} /></div>
    </Page>
  )
}
