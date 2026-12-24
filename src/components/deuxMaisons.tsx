// Dans l'appli : un enfant et ses deux maisons (Elisa, 24 déc.). La carte de l'accueil dit où il dort et dans combien de
// nuits ça change ; sa page montre le mois, les arrivées et les départs, les échanges ; depuis sa fiche, on relie l'autre maison.
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowLeftRight, CalendarPlus, Check, ChevronRight, CircleHelp, Eye, History, Images, Link2, Link2Off, Lock, MapPin, MessageCircle, Pencil, RefreshCw, Send, Smartphone, Unlink, Users } from 'lucide-react'
import { direRythme, jourDe, ouEnEst } from '../lib/garde'
import { aConfirmer, aRepondre, direErreur, enAttente, gardeDe, lienPage, NOMS_PROPOSES, nomsDe, persoDe, type ApercuDeux, type Deux } from '../lib/deuxMaisons'
import { elideDe, elideQue } from '../lib/elision'
import { select, success, tap } from '../lib/haptic'
import { inverse, messageInvitation, pronom } from '../lib/deuxMots'
import { lookOf } from '../lib/look'
import { persoOf } from '../lib/persos'
import { partagerTexte } from '../lib/share'
import { useHome } from '../lib/store'
import type { Member } from '../lib/types'
import { useDeux, attendreDeux } from '../lib/useDeux'
import type { Zone } from '../lib/cours'
import { Bouton, Carte, Choix, Entree, Img, Lequel, Paysage, Tete, TeteDe, Titre3, type Regard } from './deuxBase'
import { Abonner, Chemin, dire, direDemande, direMoment, Echanger, Mois, useMinute, Passages, Regler, Repondre, Traces } from './deuxEcrans'
import { Histoire, type PourHistoire } from './deuxHistoire'
import { confirmer, Page } from './ui'

const AUTRE = { maison: 'autre-maison', appartement: 'autre-appartement', chalet: 'autre-chalet' } as Record<string, string>
/** Ma maison comme sur l'accueil ; l'autre a un toit vert, et n'a jamais la même forme que la mienne. */
const maisonsDe = (type: string): [string, string] => [`maison-${type in AUTRE ? type : 'maison'}`, type === 'maison' ? 'autre-appartement' : 'autre-maison']
export const autreMaison = (type: string) => maisonsDe(type)[1]
const ouvrir = (url: string) => { if (url.startsWith('http')) window.open(url, '_blank', 'noopener'); else location.href = url }

/** Les enfants qui dorment en ce moment dans leur autre maison : leur fenêtre reste allumée ici. */
export function useLoin(): Map<string, Deux> {
  const { liste } = useDeux(), m = useMinute(liste.length > 0)
  return useMemo(() => new Map(liste.flatMap((x) => { const g = gardeDe(x); return g && x.enfant && ouEnEst(g, m).ici !== x.cote ? [[x.enfant, x] as const] : [] })), [liste, m])
}

// ───── La carte de l'accueil ─────
export function CarteDeux({ onOpen }: { onOpen: (enfant: string) => void }) {
  const { state } = useHome(), { liste } = useDeux(), m = useMinute(liste.length > 0)
  const maisons = maisonsDe(state.family.house_type)
  const vues = liste.filter((x) => x.enfant && state.members.some((y) => y.id === x.enfant) && (x.decide || x.rythme))
  // des frères et sœurs qui suivent le même rythme, avec le même parent : une seule carte pour eux
  const groupes: Deux[][] = []
  for (const x of vues) {
    const cle = (y: Deux) => { const g = gardeDe(y), o = g && ouEnEst(g, m), d = aRepondre(y); return aConfirmer(y) ? `ouvert ${y.lien}` : d ? `${y.lien} ${y.autre} ${JSON.stringify(d.contenu)}` : !o ? `${y.lien} ${!!enAttente(y, 'rythme')}` : [y.autre, o.ici, o.prochain?.jour, o.prochain?.heure, o.prochain?.lieu].join() }
    const deja = groupes.find((l) => cle(l[0]) === cle(x))
    if (deja) deja.push(x); else groupes.push([x])
  }
  if (!groupes.length) return null
  return (
    <div className="deux flex flex-col gap-3">
      {groupes.map((l) => {
        const x = l[0], conf = aConfirmer(x), rep = aRepondre(x)
        const d = conf ? { titre: 'Ton invitation a été ouverte', suite: `Est-ce bien ${x.autre} ?` } : dire(x, m, l.map((y) => y.fiche))
        const titre = d.titre
        return (
          <button key={x.id} type="button" onClick={() => (tap(), onOpen(x.enfant!))} className="deux-carte presse">
            <span className="flex items-center gap-3">
              <span className="flex flex-none">{l.slice(0, 3).map((y, i) => <span key={y.id} className={i ? '-ml-4 rounded-full shadow-[0_0_0_2.5px_#fff]' : ''}><Tete m={y.fiche} size={46} /></span>)}</span>
              <span className="min-w-0 flex-1"><span className="block text-[17px] font-bold leading-tight">{titre}</span><span className="mt-0.5 block text-[15px] leading-snug text-brume">{d.suite}</span></span>
              <ChevronRight size={19} strokeWidth={2.4} className="flex-none text-[#3b3450]" aria-hidden="true" />
            </span>
            {x.rythme && <Chemin x={x} maisons={maisons} m={m} plusieurs={l.length > 1} />}
            {(conf || rep) && <span className="mt-2.5 flex items-center gap-2.5 rounded-[18px] bg-[#fff3db] py-2 pl-3.5 pr-2 text-[15px] font-bold leading-snug text-[#5b4210]"><span className="min-w-0 flex-1">{conf ? 'À confirmer une seule fois' : rep!.genre === 'echange' ? (rep!.contenu.rend ? `${x.autre} souhaite échanger une nuit` : `${x.autre} souhaite une nuit de plus`) : `${x.autre} te propose un planning`}</span><span className="flex-none rounded-full bg-[#5b4210] px-3.5 py-2 text-[14.5px] text-white">{conf ? 'Vérifier' : rep!.genre === 'echange' ? 'Voir la demande' : 'Voir le planning'}</span></span>}
          </button>
        )
      })}
    </div>
  )
}

// ───── Sa page ─────
type Vue = 'echanger' | 'repondre' | 'regler' | 'traces' | 'agenda' | 'lien' | 'histoire'
const TITRES: Record<Vue, (x: Deux) => string> = { echanger: () => 'Échanger une nuit', repondre: () => 'Ta réponse', regler: () => 'Votre organisation', traces: () => 'Vos demandes', agenda: () => 'Dans ton agenda', lien: (x) => (x.cote === 'b' || x.maison ? `Toi et ${x.autre}` : `L’accès ${elideDe(x.autre)}`), histoire: () => 'Comment ça fonctionne' }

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
  const [zone, setZone] = useState<Zone | null>(null)
  const maisons = maisonsDe(state.family.house_type), g = gardeDe(x), p = x.fiche.prenom, a = x.autre
  const fratrie = tous.filter((y) => y.lien === x.lien && y.id !== x.id && y.decide), eux = nomsDe([x, ...fratrie].map((y) => y.fiche)), nidoo = x.cote === 'b' || !!x.maison
  useEffect(() => { if (!x.rythme) void api.cours(state.family.id).then((d) => setZone(d.zone ?? null)).catch(() => undefined) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const url = x.jeton ? lienPage(x.jeton) : null
  const envoyer = async (texte: string) => { if (!url) return; if ((await partagerTexte(`${texte}\n${url}`)) === 'copie') toast('Message copié', 'info') }
  const r: Regard = {
    x, g, auj: jourDe(maintenant), maintenant, maisons, moi: state.me, lui: persoDe(a), fratrie,
    // le tout premier rythme part avec les vacances de sa zone : l'autre voit déjà le bon calendrier
    agir: async (action, { vacances, ...y }, pour = x.id) => { try { if (vacances && !tous.find((z) => z.id === pour)?.rythme) await api.deuxAgir(pour, state.family.id, 'vacances', { vacances }); await agir(pour, action, y) } catch (e) { throw new Error(direErreur(e)) } },
    prevenir: !x.maison && x.cote === 'a' && url ? (t) => void envoyer(t) : undefined,
  }
  const conf = aConfirmer(x), rep = aRepondre(x), mienne = x.demandes.find((d) => d.etat === 'attend' && d.par === x.cote)
  const expire = !x.relie && x.cote === 'a' && (!x.jeton || (!!x.jeton_fin && Date.parse(x.jeton_fin) < maintenant.getTime()))
  const retire = expire && !x.jeton
  // (les étoiles seulement pour une bonne nouvelle : un refus, un retrait ou une séparation s'écrivent, sans fête)
  const fait: Fait = async (f, ok, fete) => { try { await f(); if (fete) success(); toast(ok, fete ? 'ok' : 'info') } catch (e) { toast(direErreur(e), 'err') } }
  const jours = x.jeton_fin ? Math.min(7, Math.max(1, Math.ceil((Date.parse(x.jeton_fin) - maintenant.getTime()) / 864e5))) : 0
  const fermer = () => setVue(null)
  const d = dire(x, maintenant)
  const histoire: PourHistoire = { enfant: x.fiche, autre: a, moi: state.me, lui: persoDe(a), maisons }
  return (
    <>
      <Page title="Ses deux maisons" onClose={onClose}>
        <div className="deux pb-6">
          <Lequel liste={tous} v={x.id} onChange={onEnfant} />
          {conf && (
            <Carte className="mb-4 p-4">
              <div className="flex items-center gap-3"><span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#fff3db] text-[#6b4a0e]">{conf.nidoo ? <Img n={maisons[1]} size={34} /> : <Smartphone size={23} strokeWidth={2.2} />}</span><div className="min-w-0 flex-1"><h2 className="text-[17px] font-bold leading-tight">{conf.nidoo ? 'Ton invitation a été ouverte dans Nidoo' : 'Ton invitation a été ouverte'}</h2><p className="mt-0.5 text-[14.5px] text-brume">{direMoment(conf.cree)}</p></div></div>
              <p className="mb-3 mt-3 text-[16px] font-medium leading-snug">Est-ce bien {a}&nbsp;? Confirme son identité pour lui donner accès au planning {elideDe(eux)}.</p>
              <p className="mb-3 text-[14.5px] leading-snug text-brume">Tant que tu n’as pas confirmé, le planning reste masqué.</p>
              <Bouton onClick={() => fait(() => agir(x.id, 'confirmer', { appareil: conf.id, oui: true }), `${a} a maintenant accès au planning`, true)}><Check size={19} strokeWidth={3} />Oui, c’est bien {a}</Bouton>
              <Bouton genre="texte" onClick={() => fait(() => agir(x.id, 'confirmer', { appareil: conf.id, oui: false }), 'Accès refusé')}>Refuser l’accès</Bouton>
            </Carte>
          )}
          {rep && <button type="button" onClick={() => (tap(), setVue('repondre'))} className="presse mx-4 mb-4 flex w-[calc(100%-32px)] items-center gap-3 rounded-[24px] bg-[#fff3db] p-3.5 text-left text-[#5b4210]"><TeteDe m={r.lui} maison={maisons[1]} size={46} /><span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{rep.genre === 'rythme' ? `${a} te propose un planning` : rep.contenu.rend ? `${a} souhaite échanger une nuit` : `${a} souhaite une nuit de plus`}</b><span className="mt-0.5 block text-[14.5px] leading-snug">{direDemande(rep)}</span></span><span className="flex-none rounded-full bg-[#5b4210] px-4 py-2.5 text-[15px] font-bold text-white">Voir</span></button>}
          {!g ? conf ? null : (
            <>
              <div className="mx-4 overflow-hidden rounded-[28px]"><Paysage fiche={x.fiche} maisons={maisons} h={210} /></div>
              <div className="px-7 pt-5 text-center"><h2 className="font-rond text-[23px] font-extrabold leading-tight">{retire ? `${a} n’a plus accès au planning` : expire ? 'Ton invitation a expiré' : !x.relie ? `Ton invitation attend ${a}` : mienne ? `${a} n’a pas encore répondu` : rep ? `${a} attend ta réponse` : x.cote === 'b' ? 'Vos deux maisons sont reliées' : `${a} a rejoint le planning`}</h2>
                <p className="mx-auto mt-2 max-w-[310px] text-[16px] leading-snug text-brume">{retire ? 'Tu peux lui envoyer une nouvelle invitation quand tu veux.' : expire ? 'Elle était valable 7 jours. Tu peux en envoyer une nouvelle.' : !x.relie ? `${x.jeton_fin ? `Elle est encore valable ${jours > 1 ? `${jours} jours` : 'aujourd’hui'}. ` : ''}Dès ${elideQue(a)} l’ouvre, tu confirmes son identité ici.` : mienne ? 'Le calendrier s’affichera dès sa réponse.' : rep ? 'Le calendrier s’affichera dès que vous serez d’accord.' : `Il reste à choisir ensemble comment se répartissent les nuits ${elideDe(p)}.`}</p></div>
              <div className="mx-4 mt-5 flex flex-col gap-2">
                {expire && <Bouton onClick={() => fait(() => agir(x.id, 'changer'), 'Nouvelle invitation prête')}><RefreshCw size={18} strokeWidth={2.4} />Créer une nouvelle invitation</Bouton>}
                {!rep && !mienne && x.decide && <Bouton genre={expire ? 'doux' : 'plein'} onClick={() => setVue('regler')}><ArrowLeftRight size={19} strokeWidth={2.4} />Choisir votre organisation</Bouton>}
                {!x.relie && !expire && x.decide && url && <Bouton genre={mienne ? 'plein' : 'doux'} onClick={() => envoyer(messageInvitation(eux, elideDe))}><Send size={18} strokeWidth={2.4} />Renvoyer l’invitation</Bouton>}
              </div>
              {mienne && <Attente r={r} d={mienne} agir={agir} fait={fait} onVoir={() => setVue('regler')} />}
            </>
          ) : (
            <>
              <Carte className="mb-3 p-3.5"><div className="flex items-center gap-3"><Tete m={x.fiche} size={50} /><div className="min-w-0 flex-1"><h2 className="text-[17.5px] font-bold leading-tight">{d.titre}</h2><p className="mt-0.5 text-[15px] leading-snug text-brume">{d.suite}</p></div></div><Chemin x={x} maisons={maisons} m={maintenant} /></Carte>
              <Mois r={r} g={g} />
              <Titre3>Prochaines arrivées et départs</Titre3>
              <Passages r={r} g={g} />
              {/* sans accès, personne ne recevrait la demande : on propose d'abord de le lui rendre */}
              {x.decide && (x.relie ? <div className="mx-4 mt-4"><Bouton onClick={() => setVue('echanger')}><ArrowLeftRight size={19} strokeWidth={2.4} />Échanger une nuit</Bouton></div> : !conf && (
                <Carte className="mt-4 p-4"><b className="block text-[16.5px] leading-snug">{retire ? `${a} n’a plus accès au planning` : expire ? 'Ton invitation a expiré' : `Ton invitation attend ${a}`}</b><p className="mb-3 mt-1 text-[15px] leading-snug text-brume">Vous pourrez échanger des nuits dès {elideQue(a)} aura accès au planning.</p>
                  <Bouton genre="doux" onClick={() => (expire ? void fait(() => agir(x.id, 'changer'), 'Nouvelle invitation prête') : envoyer(messageInvitation(eux, elideDe)))}>{expire ? <><RefreshCw size={18} strokeWidth={2.4} />Créer une nouvelle invitation</> : <><Send size={18} strokeWidth={2.4} />Renvoyer l’invitation</>}</Bouton></Carte>
              ))}
              {mienne && <Attente r={r} d={mienne} agir={agir} fait={fait} />}
            </>
          )}
          {x.decide && (
            <Carte className="mt-5 py-1">
              {g && <Entree icone={<Pencil size={18} strokeWidth={2.3} />} titre="Votre organisation" dit={direRythme(g.rythme)} onClick={() => setVue('regler')} />}
              {x.demandes.length > 0 && <Entree icone={<History size={19} strokeWidth={2.3} />} titre="Vos demandes" dit={direDemande(x.demandes[0])} onClick={() => setVue('traces')} />}
              {g && x.agenda && <Entree icone={<CalendarPlus size={19} strokeWidth={2.3} />} titre="Dans ton agenda" dit="Calendrier Apple ou Google" onClick={() => setVue('agenda')} />}
              <Entree icone={<Link2 size={19} strokeWidth={2.3} />} titre={nidoo ? `Toi et ${a}` : `L’accès ${elideDe(a)}`} dit={nidoo ? 'Vos deux maisons Nidoo' : conf ? 'À confirmer' : x.relie ? 'Accès confirmé' : retire ? 'Accès retiré' : expire ? 'Invitation expirée' : 'Invitation envoyée'} onClick={() => setVue('lien')} />
              <Entree icone={<CircleHelp size={19} strokeWidth={2.3} />} titre="Comment ça fonctionne" onClick={() => setVue('histoire')} />
            </Carte>
          )}
        </div>
      </Page>
      {vue && (
        <Page title={TITRES[vue](x)} compact={vue === 'histoire'} back={p.length <= 6 ? p : 'Retour'} onClose={fermer}>
          <div className={`deux ${vue === 'histoire' ? 'flex min-h-0 flex-1 flex-col px-4 pt-2' : ''}`}>
            {vue === 'histoire' && <Histoire pour={histoire} fin="C’est compris" onFin={fermer} />}
            {vue === 'echanger' && g && <Echanger r={r} g={g} onFini={(e) => { fermer(); toast(`Demande envoyée à ${a}`); r.prevenir?.(`J’aimerais ${e.rend ? 'échanger une nuit' : 'passer une nuit de plus'} avec ${p}. Tu peux répondre ici :`) }} />}
            {vue === 'repondre' && rep && <Repondre r={r} d={rep} onAutre={() => setVue(rep.genre === 'rythme' ? 'regler' : 'echanger')} onFini={(oui) => { fermer(); toast(oui ? 'Le planning est à jour pour vous deux' : 'Demande déclinée', oui ? 'ok' : 'info') }} />}
            {vue === 'repondre' && !rep && <p className="mx-8 mt-10 text-center text-[16px] text-brume">Cette demande a déjà eu sa réponse.</p>}
            {vue === 'regler' && <Regler r={r} zoneConnue={zone} onFini={() => { fermer(); toast(x.relie ? `Planning proposé à ${a}` : `${a} le verra en ouvrant ton invitation`, x.relie ? 'ok' : 'info'); if (x.relie) r.prevenir?.(`Voici le planning que je te propose pour ${p}. Tu peux répondre ici :`) }} />}
            {vue === 'traces' && <Traces r={r} />}
            {vue === 'agenda' && x.agenda && <Abonner r={r} g={g} ouvrir={ouvrir} />}
            {vue === 'lien' && <LeLien x={x} eux={eux} seul={!fratrie.length} maisons={maisons} expire={expire} agir={agir} fait={fait} envoyer={() => envoyer(messageInvitation(eux, elideDe))} />}
          </div>
        </Page>
      )}
    </>
  )
}
type Agir = ReturnType<typeof useDeux>['agir']
type Fait = (f: () => Promise<unknown>, ok: string, fete?: boolean) => Promise<void>
/** Ma demande, tant que l'autre n'a pas répondu : la relancer, la changer, la retirer. */
function Attente({ r, d, agir, fait, onVoir }: { r: Regard; d: Deux['demandes'][number]; agir: Agir; fait: Fait; onVoir?: () => void }) {
  return (
    <Carte className="mt-4 p-4">
      {r.g && <p className="mb-0.5 text-[14.5px] font-semibold text-brume">{r.x.autre} n’a pas encore répondu</p>}<b className="block text-[16.5px] leading-snug">{direDemande(d)}</b>
      <div className="mt-3 flex flex-wrap gap-2">
        {r.prevenir && r.x.relie && <Petit onClick={() => r.prevenir!(d.genre === 'rythme' ? `Voici le planning que je te propose pour ${r.x.fiche.prenom}. Tu peux répondre ici :` : `Je t’ai proposé d’échanger une nuit avec ${r.x.fiche.prenom}. Tu peux répondre ici :`)}>Rappeler</Petit>}
        {onVoir && <Petit onClick={onVoir}>Modifier</Petit>}
        <Petit onClick={() => void fait(() => agir(r.x.id, 'repondre', { demande: d.id, oui: false }), 'Demande retirée')}>Retirer</Petit>
      </div>
    </Carte>
  )
}
const Petit = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <button type="button" onClick={() => (tap(), onClick())} className="presse flex min-h-11 items-center gap-1.5 rounded-full bg-[#f3eefb] px-4 text-[15px] font-bold text-teinte-fonce">{children}</button>

const Voit = ({ icone, t, non }: { icone: ReactNode; t: string; non?: boolean }) => <p className="deux-ligne flex items-center gap-3 py-2.5 text-[16px] font-semibold leading-snug"><span className="grid h-10 w-10 flex-none place-items-center rounded-[13px]" style={non ? { background: '#f1eff5', color: '#625e70' } : { background: '#dcf0e3', color: '#236345' }}>{icone}</span>{t}</p>
function LeLien({ x, eux, seul, maisons, expire, agir, fait, envoyer }: { x: Deux; eux: string; seul: boolean; maisons: [string, string]; expire: boolean; agir: Agir; fait: Fait; envoyer: () => void }) {
  const p = x.fiche.prenom, a = x.autre, vus = (x.appareils ?? []).filter((y) => y.etat === 'oui')
  const page = x.cote === 'a' && !x.maison
  const demander = async (o: Parameters<typeof confirmer>[0], action: 'changer' | 'fermer' | 'couper', ok: string) => { if (await confirmer(o)) await fait(() => agir(x.id, action), ok) }
  return (
    <div className="pb-4">
      <Carte className="px-4 py-3.5"><div className="flex items-center gap-3"><Img n={maisons[1]} size={52} /><div className="min-w-0 flex-1"><b className="block text-[17px] leading-tight">{!page ? `${eux} ${seul ? 'a sa' : 'ont leur'} place dans vos deux maisons Nidoo` : vus.length ? `${a} a accès au planning` : !x.jeton ? `${a} n’a plus accès au planning` : expire ? 'Ton invitation a expiré' : `Ton invitation attend ${a}`}</b>{vus[0] && page && <span className="mt-0.5 block text-[14.5px] text-brume">Dernière visite : {direMoment(vus[0].vu).toLowerCase()}</span>}</div></div></Carte>
      <Titre3>Ce que {a} {!page || vus.length ? 'voit' : 'verra'}</Titre3>
      <Carte className="px-4 py-1"><Voit icone={<Eye size={19} strokeWidth={2.3} />} t={`Le planning ${elideDe(eux)}, les arrivées et les départs`} /><Voit icone={<ArrowLeftRight size={19} strokeWidth={2.3} />} t="Vos demandes et vos réponses" /></Carte>
      <Titre3>Ce qui reste privé</Titre3>
      <Carte className="px-4 py-1"><Voit non icone={<MapPin size={19} strokeWidth={2.3} />} t="Ta localisation" /><Voit non icone={<Images size={19} strokeWidth={2.3} />} t="Tes photos et le fil" /><Voit non icone={<MessageCircle size={19} strokeWidth={2.3} />} t="Tes messages" /><Voit non icone={<Users size={19} strokeWidth={2.3} />} t="Qui vit avec toi" /></Carte>
      <div className="mx-4 mt-5 flex flex-col gap-2">
        {page && !expire && x.jeton && <Bouton onClick={envoyer}><Send size={18} strokeWidth={2.4} />Renvoyer l’invitation</Bouton>}
        {page && <Bouton genre="doux" onClick={() => demander({ title: 'Créer une nouvelle invitation ?', message: `L’ancienne ne fonctionnera plus, et le calendrier auquel ${a} est abonné non plus. Tu lui enverras la nouvelle.`, confirm: 'Créer l’invitation' }, 'changer', 'Nouvelle invitation prête')}><RefreshCw size={18} strokeWidth={2.4} />Créer une nouvelle invitation</Bouton>}
        {page && x.relie && <Bouton genre="doux" onClick={() => demander({ title: `Retirer l’accès ${elideDe(a)} ?`, message: `${a} ne verra plus le planning. Tu gardes le tien et l’historique de vos demandes.`, confirm: 'Retirer l’accès' }, 'fermer', 'Accès retiré')}><Link2Off size={18} strokeWidth={2.4} />Retirer l’accès {elideDe(a)}</Bouton>}
        <button type="button" onClick={() => (tap(), void demander({ title: `Ne plus relier les deux maisons ${elideDe(p)} ?`, message: `${p} reste dans ta maison${x.maison || x.cote === 'b' ? ` et dans celle ${elideDe(a)}` : ''}. Son planning et vos demandes s’effacent pour vous deux.`, confirm: 'Ne plus relier', destructive: true }, 'couper', 'Les deux maisons ne sont plus reliées'))} className="presse mt-1 flex min-h-12 w-full items-center justify-center gap-2 text-[16.5px] font-bold text-[#b3261e]"><Unlink size={18} strokeWidth={2.4} />Ne plus relier {p}</button>
      </div>
    </div>
  )
}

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
function Relier({ m, onClose }: { m: Member; onClose: () => void }) {
  const { state, api, toast } = useHome(), { liste, relire } = useDeux()
  // déjà relié à quelqu'un pour un frère ou une sœur : c'est sans doute la même maison, et il n'y a rien à renvoyer
  const connus = liste.filter((x, i) => x.decide && liste.findIndex((y) => y.lien === x.lien) === i)
  const [etape, setEtape] = useState<'deja' | 'histoire' | 'qui'>(connus.length ? 'deja' : 'histoire')
  const [moi, setMoi] = useState(() => nomDe(state.me))
  const [autre, setAutre] = useState(() => (nomDe(state.me) === 'Papa' ? 'Maman' : 'Papa'))
  const maisons = maisonsDe(state.family.house_type), p = m.display_name, a = autre.trim()
  const creer = async () => {
    try {
      const id = await api.relierEnfant(state.family.id, m.id, moi.trim(), a)
      const l = await api.deuxMaisons(state.family.id), x = l?.find((y) => y.id === id)
      success()
      // le message part tout de suite, puis sa page s'ouvre
      if (x?.jeton && (await partagerTexte(`${messageInvitation(p, elideDe)}\n${lienPage(x.jeton)}`)) === 'copie') toast('Invitation copiée : colle-la dans un message', 'info')
    } catch (e) { toast(direErreur(e), 'err') } finally { await relire(true) }
  }
  const avec = async (x: Deux) => {
    try { await api.relierEnfant(state.family.id, m.id, x.moi, x.autre, x.lien); success(); toast(x.relie ? `${x.autre} voit aussi le planning ${elideDe(p)}` : `Ton invitation vaut aussi pour ${p}`) } catch (e) { toast(direErreur(e), 'err') } finally { await relire(true) }
  }
  const fiche = { prenom: p, avatar: m.avatar, color: m.color }
  if (etape === 'deja') return (
    <Page title="Deux maisons" compact onClose={onClose}>
      <div className="deux px-4 pb-6">
        <div className="overflow-hidden rounded-[28px]"><Paysage fiche={fiche} maisons={maisons} h={230} /></div>
        <h2 className="mt-6 text-center font-rond text-[25px] font-extrabold leading-tight [text-wrap:balance]">{p} {inverse(fiche, 'partage')} aussi son temps avec {connus[0].autre}&nbsp;?</h2>
        <p className="mx-auto mt-2 max-w-[310px] text-center text-[16px] leading-snug text-brume">Pas besoin d’une nouvelle invitation. {p} peut suivre le même planning, ou avoir le sien.</p>
        <div className="mt-6 flex flex-col gap-2">
          {connus.map((x) => <Bouton key={x.lien} onClick={() => avec(x)}>Oui, avec {x.autre}, comme {nomsDe(liste.filter((y) => y.lien === x.lien).map((y) => y.fiche))}</Bouton>)}
          <Bouton genre="doux" onClick={() => setEtape('qui')}>Non, une autre maison</Bouton>
        </div>
      </div>
    </Page>
  )
  return (
    <Page title={etape === 'histoire' ? 'Deux maisons' : `L’autre maison ${elideDe(p)}`} compact={etape === 'histoire'} scrollKey={etape} onClose={etape === 'histoire' ? onClose : () => setEtape(connus.length ? 'deja' : 'histoire')}>
      {etape === 'histoire' ? (
        <div className="deux flex min-h-0 flex-1 flex-col px-4 pt-2"><Histoire pour={{ enfant: fiche, autre: a || 'Papa', moi: state.me, lui: persoDe(a || 'Papa'), maisons }} fin="Relier les deux maisons" onFin={() => (select(), setEtape('qui'))} onPasser={() => setEtape('qui')} /></div>
      ) : (
        <div className="deux px-4 pb-6">
          <h2 className="mb-2.5 text-[17px] font-bold leading-snug">Avec qui {p} {inverse(fiche, 'partage')} son temps&nbsp;?</h2>
          <Nom v={autre} onChange={setAutre} label="L’autre parent" />
          <h2 className="mb-2.5 mt-6 text-[17px] font-bold leading-snug">{pronom(fiche) ? `Et toi, comment ${p} ${inverse(fiche, 't’appelle')} ?` : `Et toi, comment t’appelle ${p} ?`}</h2>
          <Nom v={moi} onChange={setMoi} label="Ton nom pour ton enfant" />
          <div className="mt-6 overflow-hidden rounded-[28px]"><Paysage fiche={fiche} maisons={maisons} h={196} /></div>
          <h2 className="mb-2.5 mt-6 text-[17px] font-bold">Comment ça fonctionne&nbsp;?</h2>
          <Carte className="!mx-0 px-4 py-1">
            {([[<Smartphone size={20} strokeWidth={2.3} />, 'Sans Nidoo', `${a || 'L’autre parent'} accède au planning depuis un simple lien.`], [<Img n={maisons[1]} size={34} />, 'Avec Nidoo', `${p} apparaît également dans sa maison sur Nidoo.`], [<Lock size={19} strokeWidth={2.4} />, 'Un accès personnel', `Tu confirmes l’identité ${a ? elideDe(a) : 'de l’autre parent'} avant de partager le planning.`]] as [ReactNode, string, string][]).map(([k, t, d]) => <div key={t} className="deux-ligne flex items-center gap-3 py-3"><span className="grid h-11 w-11 flex-none place-items-center rounded-[14px] bg-[#f3eefb] text-teinte-fonce">{k}</span><span className="min-w-0 flex-1"><span className="block text-[16.5px] font-bold leading-tight">{t}</span><span className="mt-0.5 block text-[14.5px] leading-snug text-brume">{d}</span></span></div>)}
          </Carte>
          <div className="mt-5"><Bouton desactive={!a || !moi.trim()} onClick={creer}><Send size={18} strokeWidth={2.4} />{a ? `Envoyer l’invitation à ${a}` : 'Envoyer l’invitation'}</Bouton></div>
        </div>
      )}
    </Page>
  )
}

// ───── Le lien reçu, quand on a déjà Nidoo ─────
export function RejoindreDeux({ jeton, onClose }: { jeton: string; onClose: () => void }) {
  const { state, api, toast } = useHome(), { liste, relire } = useDeux()
  const [ap, setAp] = useState<ApercuDeux | null | undefined>(undefined)
  /** pour chaque enfant du lien : qui il est chez moi (null : il arrive) */
  const [qui, setQui] = useState<Record<string, string | null>>({})
  const [envoye, setEnvoye] = useState(false)
  const chezMoi = state.members.filter((m) => !m.user_id && !liste.some((x) => x.enfant === m.id))
  const net = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  useEffect(() => {
    void api.deuxApercu(jeton).then((v) => { setAp(v); setQui(Object.fromEntries((v?.enfants ?? []).map((e) => [e.id, chezMoi.find((m) => net(m.display_name) === net(e.prenom))?.id ?? null]))) }).catch(() => setAp(null))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const maisons = maisonsDe(state.family.house_type), noms = ap ? nomsDe(ap.enfants) : '', plusieurs = (ap?.enfants.length ?? 0) > 1
  const dit = (t: string, s: string) => <div className="px-7 pt-10 text-center"><div className="flex justify-center"><Img n={maisons[1]} size={110} /></div><h2 className="mt-4 font-rond text-[24px] font-extrabold leading-tight [text-wrap:balance]">{t}</h2><p className="mx-auto mt-2 max-w-[310px] text-[16px] leading-snug text-brume">{s}</p><div className="mt-6"><Bouton onClick={onClose}>D’accord</Bouton></div></div>
  return (
    <Page title={ap ? 'Deux maisons' : 'Une invitation'} compact onClose={onClose}>
      <div className="deux pb-6">
        {ap === undefined ? <p role="status" className="mt-16 text-center text-[16px] text-brume">On ouvre ton invitation…</p>
          : !ap ? dit('Cette invitation n’est plus valable', 'Demande qu’on t’en envoie une nouvelle.')
          : ap.ma_maison ? dit('Cette invitation vient de ta maison', `Elle est destinée à l’autre parent ${elideDe(noms)}.`)
          : envoye ? dit(`${ap.de} doit confirmer ton identité`, `Le planning ${elideDe(noms)} apparaîtra ensuite sur ton accueil.`)
          : ap.deja ? dit('Cette invitation a déjà été utilisée', `Demande à ${ap.de} de t’en envoyer une nouvelle.`)
          : (
            <>
              <div className="flex flex-col items-center px-6 pt-4 text-center"><TeteDe m={persoDe(ap.de)} maison={maisons[1]} size={66} ring /><h2 className="mt-4 font-rond text-[25px] font-extrabold leading-tight [text-wrap:balance]">{ap.de} t’invite à partager le planning {elideDe(noms)}</h2></div>
              {ap.enfants.map((e) => {
                const choisi = chezMoi.find((m) => m.id === qui[e.id]), libres = chezMoi.filter((m) => m.id === qui[e.id] || !Object.values(qui).includes(m.id))
                return (
                  <section key={e.id}>
                    <Titre3>{`Qui est ${e.prenom} dans ta maison ?`}</Titre3>
                    <Carte className="px-3 py-1.5"><div role="radiogroup" aria-label={`Qui est ${e.prenom} dans ta maison`}>
                      {[...libres.map((m) => ({ id: m.id as string | null, t: m.display_name, m: m as { avatar: string; color: string } })), { id: null, t: `${e.prenom} n’y est pas encore`, m: e }].map((o) => <button key={o.id ?? 'neuf'} type="button" role="radio" aria-checked={qui[e.id] === o.id} onClick={() => (tap(), setQui({ ...qui, [e.id]: o.id }))} className="deux-ligne presse flex w-full items-center gap-3 px-1.5 py-2.5 text-left"><Tete m={o.m} size={46} /><span className="min-w-0 flex-1 text-[16.5px] font-bold leading-snug">{o.t}</span><span className={`grid h-7 w-7 flex-none place-items-center rounded-full ${qui[e.id] === o.id ? 'bg-teinte text-white' : 'shadow-[inset_0_0_0_2px_#c3bad8]'}`}>{qui[e.id] === o.id && <Check size={16} strokeWidth={3.4} />}</span></button>)}</div></Carte>
                    <p className="mx-7 mt-3 text-center text-[15px] leading-snug text-brume">{choisi ? `Son prénom et son personnage seront les mêmes que chez ${ap.de}. Ses photos et ses tâches restent ici.` : `${e.prenom} arrivera chez toi avec son personnage.`}</p>
                  </section>
                )
              })}
              <div className="mx-4 mt-5 flex flex-col gap-1"><Bouton onClick={async () => { try { await api.deuxRejoindre(jeton, state.family.id, qui); attendreDeux(state.family.id, state.me.id); success(); setEnvoye(true); void relire(true) } catch (e) { toast(direErreur(e), 'err') } }}>Relier {noms}</Bouton><Bouton genre="texte" onClick={onClose}>Pas maintenant</Bouton></div>
            </>
          )}
      </div>
    </Page>
  )
}
