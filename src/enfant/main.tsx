// La page de l'autre parent (enfant.html#JETON) : ni appli ni compte. Il ouvre le lien, dit que c'est lui, l'autre confirme,
// et il a l'essentiel : où dort l'enfant, quand ça change, proposer, répondre, son agenda (Elisa, 24 déc.).
import { StrictMode, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { langue, preparerLangue } from '../langues/parole'
import { garderDeux, garderNoms } from '../langues/nomsDeux'
import { ArrowLeftRight, CalendarPlus, ChevronLeft, CircleHelp, FileText, History, Info, Moon, Pencil, RefreshCw, Share } from 'lucide-react'
import '../index.css'
import './enfant.css'
import { Bandeau, Bascule, Bouton, Carte, Code, Entree, Img, Lequel, Paysage, Tete, TeteDe, Titre3, useDecompte, type Regard } from '../components/deuxBase'
import { Abonner, Attention, Attente, EcoleAChange, useEcartEcole, Chemin, dire, direDemande, Echanger, Mois, Passages, Regler, Repondre, Traces, VoirHistorique, useMinute, useVacances } from '../components/deuxEcrans'
import { Copies, Document, sourceDe } from '../components/deuxDocument'
import { AideDeux, type SujetAide } from '../components/deuxAide'
import { BoutonGuide } from '../components/boutonGuide'
import { Histoire } from '../components/deuxHistoire'
import { active, BoutonGarder, Coche, IconeReconnaitre, MochiCle, Porte, Retrouver, SouciGarder, direGarder, useGarder, type Garder } from '../components/garderAcces'
import { appareilDit, moyenDeReconnaitre } from '../lib/accesGarde'
import { BandeauAppli } from '../components/bandeauAppli'
import { Pret } from '../components/pret'
import { codeAcces } from '../lib/codeAcces'
import { aGarder, appelerPage, aRepondre, aRepondreTout, compterDeux, direErreur, enAttente, gardeDe, heureDeux, jetonDuLien, nomsDe, persoDe, type CopieDeux, type Deux, type Piece, type VuePage } from '../lib/deuxMaisons'
import { messageCode, sujet, Sujet } from '../lib/deuxMots'
import { elideDe } from '../lib/elision'
import { direHeure, direRythme, jourDe } from '../lib/garde'
import { gardeAvec, type Planning } from '../lib/gardeDates'
import { partagerTexte } from '../lib/share'
import { aiderLesVieuxIphone } from '../lib/vieilIphone'

aiderLesVieuxIphone()

const MAISONS: [string, string] = ['autre-maison', 'maison-maison']
const lire = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const ecrire = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navigation privée */ } }
/** Le secret de cet appareil : sans lui, le lien seul ne montre rien. (Il peut revenir de derrière Face ID : lib/accesGarde.ts) */
let cleAppareil = (() => {
  let c = lire('nidoo.enfant.cle')
  if (!c || c.length < 40) { c = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join(''); ecrire('nidoo.enfant.cle', c) }
  return c
})()
const reprendreCle = (c: string) => { cleAppareil = c; ecrire('nidoo.enfant.cle', c) }
const ouvrir = (url: string) => { if (url.startsWith('http')) window.open(url, '_blank', 'noopener'); else location.href = url }
const IPHONE = /iPhone|iPod/.test(navigator.userAgent)

function Cadre({ children, logo = true }: { children: ReactNode; logo?: boolean }) {
  return <div className="pe deux" data-invite="">{logo && <img className="pe-logo" src="./enfant-logo.svg" alt="Nidoo" />}{children}</div>
}
const Message = ({ titre, children, bas }: { titre: string; children: ReactNode; bas?: ReactNode }) => <Cadre><main className="pe-centre"><Img n="autre-maison" size={128} /><h1>{titre}</h1><p>{children}</p>{bas && <div className="pe-bas">{bas}</div>}</main></Cadre>

function Page() {
  const [jeton, setJeton] = useState(() => jetonDuLien(location.hash))
  useEffect(() => { const f = () => setJeton(jetonDuLien(location.hash)); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  if (!jeton) return <Message titre="Ce lien est incomplet">Ouvre-le directement depuis le message que tu as reçu, sans le recopier.</Message>
  return <Lien key={jeton} jeton={jeton} />
}
function Lien({ jeton }: { jeton: string }) {
  const kVue = `nidoo.enfant.${jeton.slice(0, 12)}`
  const [vue, setVue] = useState<VuePage | null>(() => { try { const v = JSON.parse(lire(kVue) ?? 'null') as VuePage | null; return v?.etat === 'oui' && v.enfants?.length ? v : null } catch { return null } })
  const [horsLigne, setHorsLigne] = useState(false)
  const [lu, setLu] = useState<Date | null>(null)
  const [quelquun, setQuelquun] = useState(false)
  const [invite, setInvite] = useState(false)
  const [vuHistoire, setVuHistoire] = useState(() => !!lire(`${kVue}.vu`))
  const recevoir = useCallback((v: VuePage) => {
    setVue(v); setHorsLigne(false); setLu(new Date())
    if (v.etat === 'oui') ecrire(kVue, JSON.stringify(v)); else try { localStorage.removeItem(kVue) } catch { /* rien */ }
  }, [kVue])
  const relire = useCallback(() => { const c = cleAppareil; return appelerPage(jeton, c).then((v) => { if (c === cleAppareil) recevoir(v) }, () => setHorsLigne(true)) }, [jeton, recevoir])
  const etat = vue?.etat
  useEffect(() => {
    void relire()
    const f = () => { if (document.visibilityState === 'visible') void relire() }
    document.addEventListener('visibilitychange', f); window.addEventListener('online', f)
    // en attendant la confirmation, on regarde souvent ; ensuite, de temps en temps
    const t = window.setInterval(f, etat === 'attend' ? 5000 : 40000)
    return () => { document.removeEventListener('visibilitychange', f); window.removeEventListener('online', f); window.clearInterval(t) }
  }, [relire, etat])
  // l'iPhone a oublié la page, pas la personne : son secret revient, et la page avec
  const retrouve = async (c: string) => {
    const v = await appelerPage(jeton, c)
    if (v.etat === 'ferme' || v.etat === 'nouveau') return false
    reprendreCle(c); garder.retrouve(); finHistoire(); recevoir(v)
    return true
  }
  const garder = useGarder('planning', () => cleAppareil, `Planning ${elideDe(vue?.etat === 'oui' ? nomsDe(vue.enfants.map((e) => e.fiche)) : 'mon enfant')}`)
  const finHistoire = () => { ecrire(`${kVue}.vu`, '1'); setVuHistoire(true) }

  if (!vue) return horsLigne ? <Message titre="Pas de connexion" bas={<Bouton vert onClick={relire}><RefreshCw size={18} strokeWidth={2.4} />Réessayer</Bouton>}>La page s’ouvrira dès que tu auras du réseau.</Message> : <Cadre logo={false}><div className="pe-charge" role="status" aria-label="La page s’ouvre"><i /><i /><i /></div></Cadre>
  if (vue.etat === 'ferme') return <Message titre="Ce planning n’est plus accessible avec ce lien" bas={<Retrouver sorte="planning" discret onCle={retrouve} />}>Si besoin, demande une nouvelle invitation.</Message>
  // le planning partagé est supprimé : cet appareil garde l'historique
  if (vue.etat === 'fini') return <Cadre><main className="pe-jour"><header><h1>{vue.copies.length > 1 ? 'Ces plannings ont été supprimés' : `Le planning ${elideDe(vue.copies[0]?.prenom || 'ton enfant')} a été supprimé`}</h1></header><p className="ciel-suite mx-5 mb-5 text-[16px] leading-snug text-brume">Tu gardes ta copie de l’historique. Pour la garder longtemps, télécharge-la : elle ne s’ouvre que depuis cet appareil.</p><Copies vert copies={vue.copies} editer={documentDe(jeton)} /></main></Cadre>
  if (vue.etat === 'oui') garderDeux(vue.enfants); else garderNoms([...vue.enfants.map((e) => e.prenom), vue.autre, vue.moi])
  const a = vue.autre, fiches = vue.etat === 'oui' ? vue.enfants.map((e) => e.fiche) : vue.enfants, p = nomsDe(fiches), premier = fiches[0], pron = fiches.length > 1 ? Sujet(fiches).toLowerCase() : premier && sujet(premier)
  if (!premier) return <Message titre="Ce planning n’est plus accessible avec ce lien">Si besoin, demande une nouvelle invitation.</Message>
  if (vue.etat === 'non') return <Message titre="Accès non accordé">Ce lien ne permet pas de consulter le planning. Tu peux fermer cette page.</Message>
  if (quelquun && vue.etat !== 'oui') return <Message titre="Tu as reçu ce lien par erreur ?" bas={<Bouton vert genre="doux" onClick={() => setQuelquun(false)}>Revenir à l’invitation</Bouton>}>Tu peux fermer cette page. Le planning reste masqué.</Message>
  // l'accès a déjà été validé : c'est sans doute la même personne, dont l'iPhone a oublié la page
  if (vue.etat === 'nouveau' && vue.deja && !invite && garder.possible !== false) return (
    <Cadre>
      <Porte image={<MochiCle n="panda-cle" />} titre="C’est bien toi ?" texte={<>Pour protéger les informations {elideDe(p)}, confirme ton identité avec {moyenDeReconnaitre()}.</>}>
        <Retrouver sorte="planning" onCle={retrouve} />
        {garder.possible && <Bouton genre="texte" onClick={() => setInvite(true)}>Je n’ai pas activé {moyenDeReconnaitre()}</Bouton>}
      </Porte>
    </Cadre>
  )
  if (vue.etat === 'nouveau') return (
    <Cadre>
      <main className="pe-arrivee">
        <div className="pe-paysage"><Paysage fiche={premier} maisons={[MAISONS[1], MAISONS[0]]} h={300} /></div>
        <h1>{a} t’invite à partager le planning {elideDe(p)}</h1>
        <p>Tu verras quand {p} {fiches.length > 1 ? 'sont' : 'est'} chez toi, quand {pron} {fiches.length > 1 ? 'arrivent' : 'arrive'} et quand {pron} {fiches.length > 1 ? 'repartent' : 'repart'}. {a} doit valider ton accès pour que tu puisses le voir.</p>
        <div className="pe-bas">
          <Bouton vert onClick={() => appelerPage(jeton, cleAppareil, 'moi').then(recevoir, () => setHorsLigne(true))}>Continuer sans installer Nidoo</Bouton>
          <Bouton vert genre="doux" onClick={() => ouvrir(IPHONE ? `nidoo://ouvrir/enfant/${jeton}` : `./index.html#enfant=${jeton}`)}>Ouvrir dans Nidoo</Bouton>
          <Bouton genre="texte" onClick={() => setQuelquun(true)}>Ce lien ne m’est pas destiné</Bouton>
          {horsLigne && <p role="alert" className="pe-alerte">Ça n’a pas marché. Vérifie ta connexion.</p>}
          <p className="pe-note"><Info size={14} strokeWidth={2.2} aria-hidden />Invitation pour {vue.moi}. Aucun compte à créer.</p>
        </div>
      </main>
    </Cadre>
  )
  if (!vuHistoire) return <Cadre><main className="pe-histoire"><Histoire pour={{ enfant: premier, autre: a, moi: persoDe(vue.moi), lui: persoDe(a), invite: true, maisons: MAISONS, court: true }} fin="Continuer" onFin={finHistoire} onPasser={finHistoire} /></main></Cadre>
  const code = codeAcces(cleAppareil, jeton)
  if (vue.etat === 'attend') return (
    <Cadre>
      <main className="pe-centre">
        <span className="pe-attend"><TeteDe m={persoDe(a)} maison={MAISONS[1]} size={88} ring /></span>
        <h1>En attente de validation</h1>
        <Code code={code} titre="Ton code" className="mt-4 w-full max-w-[320px]" />
        <p>Communique ce code à {a} pour valider ton accès. Le planning {elideDe(p)} s’affichera ensuite ici.</p>
        <div className="pe-bas"><Bouton vert onClick={() => partagerTexte(messageCode(p, code, elideDe))}><Share size={18} strokeWidth={2.4} />Envoyer mon code à {a}</Bouton><Bouton genre="texte" onClick={() => setQuelquun(true)}>Ce lien ne m’est pas destiné</Bouton></div>
      </main>
    </Cadre>
  )
  // tout juste validé, sur un téléphone qui finit par oublier : on garde l'accès d'abord, une fois
  if (garder.cherche) return <Cadre logo={false}><div className="pe-charge" role="status" aria-label="La page s’ouvre"><i /><i /><i /></div></Cadre>
  if (garder.enGrand && !horsLigne) return <PageGarder g={garder} />
  return <Chaque garder={garder} enfants={vue.enfants} copies={vue.copies} jeton={jeton} lu={lu} horsLigne={horsLigne} recevoir={recevoir} relire={relire} />
}

function PageGarder({ g }: { g: Garder }) {
  return (
    <Cadre>
      <Porte image={<MochiCle n="mochi-assis" />} titre="Rouvre cette page sans code" part={g.etat === 'part'} texte={active(g) ? <span key="oui" className="anim-entre block">Cette page s’ouvrira sans code, même dans plusieurs mois.</span> : <>Active {moyenDeReconnaitre()}, et ton {appareilDit()} te reconnaîtra, même dans plusieurs mois.</>}>
        <div><BoutonGarder g={g} /><SouciGarder g={g} /></div>
        <div className={`flex flex-col gap-1 transition-opacity duration-200 ${active(g) ? 'pointer-events-none opacity-0' : ''}`}><Bouton genre="texte" onClick={g.tard}>Plus tard</Bouton><p className="pe-note">Ton {appareilDit()} te proposera d’enregistrer une clé : accepte, il la garde avec tes mots de passe.</p></div>
      </Porte>
    </Cadre>
  )
}
/** « Ce soir, Noé dort chez Maman » (ailleurs, la phrase d'origine : « Noé is sleeping at Mom’s tonight ») */
const ceSoir = (t: string) => (langue() === 'fr' && t.endsWith(' ce soir') ? `Ce soir, ${t.slice(0, -8)}` : t)
// ───── Tous les jours ─────
type Vue = 'echanger' | 'repondre' | 'regler' | 'traces' | 'document' | 'copies' | 'agenda'
/** Le guide de chaque écran (les autres n'en ont pas). */
const SUJET: Partial<Record<Vue, SujetAide>> = { echanger: 'changer', repondre: 'repondre', agenda: 'agenda', traces: 'document', document: 'document', copies: 'document' }
/** Un document écrit par la base, pour un planning en cours ou pour ma copie d'un planning supprimé. */
const documentDe = (jeton: string) => async (enfant: string, du: string | null, au: string | null): Promise<Piece | null> => { const v = await appelerPage(jeton, cleAppareil, 'document', { enfant, du, au }); return ((v.etat === 'oui' || v.etat === 'fini') && v.document) || null }
function Chaque({ garder, enfants, copies, jeton, lu, horsLigne, recevoir, relire }: { garder: Garder; enfants: Deux[]; copies?: CopieDeux[]; jeton: string; lu: Date | null; horsLigne: boolean; recevoir: (v: VuePage) => void; relire: () => Promise<void> }) {
  // tant qu'on n'a pas choisi : d'abord l'enfant pour qui une réponse est attendue
  const [qui, setQui] = useState<string | null>(null)
  const brut = enfants.find((e) => e.id === qui) ?? enfants.find(aRepondre) ?? enfants[0]
  // (les vacances de sa zone, si l'appli de l'autre ne les a pas encore rangées)
  const vac = useVacances(brut.rythme?.zone, brut.vacances), x = brut.vacances.length ? brut : { ...brut, vacances: vac }
  const reel = useMinute(), maintenant = heureDeux(x, reel), g = gardeDe(x), p = x.fiche.prenom, a = x.autre
  /** le même planning, avec le calendrier que l'école vient de changer */
  const [depuis, setDepuis] = useState<Planning | undefined>(undefined)
  const [vue, setVueBrut] = useState<Vue | null>(null)
  const [laquelle, setLaquelle] = useState<string | null>(null)
  const [dit, setDit] = useState<string | null>(null)
  const [compte, setCompte] = useDecompte()
  // le bouton « retour » du téléphone referme l'écran, pas la page
  /** la nuit touchée sur le calendrier, à demander */
  const [nuitVoulue, setNuitVoulue] = useState<string | null>(null)
  const retour = useRef<(() => boolean) | null>(null)
  const demander = (j: string | null) => { setNuitVoulue(j); setVue('echanger') }
  const setVue = (v: Vue | null) => { if (v && !vue) history.pushState({ v }, ''); if (!v && vue) history.back(); else setVueBrut(v) }
  /** « Comment ça fonctionne », par-dessus l'écran où l'on est : « retour » ne referme que lui */
  const [aide, setAide] = useState<SujetAide | null>(null), [histoireVue, setHistoireVue] = useState(false), aideLa = useRef(false)
  const aider = (s: SujetAide) => { history.pushState({ aide: s }, ''); aideLa.current = true; setAide(s) }
  useEffect(() => { const f = () => { if (aideLa.current) { aideLa.current = false; setAide(null); setHistoireVue(false) } else setVueBrut(null) }; window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f) }, [])
  useEffect(() => { if (!dit) return; const t = window.setTimeout(() => setDit(null), 4600); return () => window.clearTimeout(t) }, [dit])
  const r: Regard = {
    x, g, auj: jourDe(maintenant), maintenant, maisons: MAISONS, moi: persoDe(x.moi), lui: persoDe(a), invite: true, fratrie: enfants.filter((e) => e.id !== x.id),
    agir: async (action, y, pour = x.id) => { setQui(x.id); try { recevoir(await appelerPage(jeton, cleAppareil, action, { ...y, enfant: pour })) } catch (e) { void relire(); throw new Error(direErreur(e)) } },
    historique: async () => { const v = await appelerPage(jeton, cleAppareil, 'historique', { enfant: x.id }); return (v.etat === 'oui' && v.historique) || null },
    // (tant que la base ne sait pas écrire un document, elle répond sans, et la page l'écrit elle-même)
    document: (du, au) => (x.piece ? documentDe(jeton)(x.id, du, au) : Promise.resolve(null)),
  }
  const attendues = aRepondreTout(x), attendue = attendues.find((d) => d.id === laquelle) ?? attendues[0], mienne = x.demandes.find((d) => d.etat === 'attend' && d.par === x.cote)
  // la demande de l'autre, sous ses yeux : s'il la retire ensuite, elle reste dans l'historique
  const neuves = attendues.filter((d) => d.vu_at === null).map((d) => d.id).join()
  useEffect(() => { if (neuves) void appelerPage(jeton, cleAppareil, 'vu', { enfant: x.id }).then(recevoir, () => undefined) }, [neuves]) // eslint-disable-line react-hooks/exhaustive-deps
  // « (1) » dans l'onglet du navigateur : une demande attend
  const n = compterDeux(enfants)
  useEffect(() => { document.title = `${n ? `(${n}) ` : ''}Ses deux maisons · Nidoo` }, [n])
  const ecartEcole = useEcartEcole(r)
  const d = dire(x, reel)
  // le tout premier rythme : on y répond d'abord, la page de tous les jours vient après
  const premier = !g && attendue?.genre === 'rythme'
  const heure = lu ? direHeure(`${String(lu.getHours()).padStart(2, '0')}:${String(lu.getMinutes()).padStart(2, '0')}`).replace(/ /g, '\u00a0') : ''
  return (
    <Cadre>
      <main className="pe-jour">
        <Lequel liste={enfants} v={x.id} onChange={setQui} />
        {premier ? <div className="pt-3"><div className="mb-3 flex justify-end px-4"><BoutonGuide vert onClick={() => aider('repondre')} /></div><Repondre r={r} d={attendue} vert onAutre={() => setVue('regler')} onFini={(oui) => setDit(oui ? 'Planning accepté' : 'Demande déclinée')} /></div> : (
          <>
            <header><div className="pe-haut"><p>{reel.getHours() < 5 || reel.getHours() >= 18 ? 'Bonsoir' : 'Bonjour'} {x.moi} <span aria-hidden="true">👋</span></p><BoutonGuide vert onClick={() => aider(attendue ? 'repondre' : 'lire')} /></div><h1>{g ? ceSoir(d.titre) : mienne ? `Proposition envoyée à ${a}` : `${a} prépare le planning ${elideDe(p)}`}</h1><p className="pe-frais" data-hors={horsLigne || undefined}>{horsLigne ? 'Pas de connexion : ce que tu vois peut avoir changé' : heure ? <><RefreshCw size={14} strokeWidth={2.4} />À jour à {heure}</> : 'On vérifie…'}</p></header>
            {attendues.map((d) => <Bandeau key={d.id} x={x} d={d} lui={r.lui} maison={MAISONS[1]} dit={direDemande(r, d)} onClick={() => (setLaquelle(d.id), setVue('repondre'))} />)}
            {g ? (
              <>
                <Carte className="p-3.5"><div className="flex items-center gap-3"><Tete m={x.fiche} size={50} /><div className="min-w-0 flex-1"><h2 className="text-[17px] font-bold leading-tight">{d.suite}</h2></div></div><Chemin x={x} maisons={MAISONS} m={reel} /></Carte>
                {ecartEcole && <div className="mt-3"><EcoleAChange r={r} e={ecartEcole} vert onVoir={() => { setDepuis(ecartEcole.contenu); setVue('regler') }} /></div>}
                <Mois r={r} g={g} demande={enAttente(x, 'echange')?.contenu} className="mt-3" action={(j) => <Bouton vert onClick={() => demander(j)}><ArrowLeftRight size={19} strokeWidth={2.4} />{j ? 'Demander cette nuit' : 'Proposer un changement'}</Bouton>} />
                <Attention r={r} g={g} />
                <Carte className="mt-3 py-1"><VoirHistorique r={r} vert onClick={() => setVue('traces')} /></Carte>
                <Titre3>À venir</Titre3><Passages r={r} g={g} />
              </>
            ) : (
              // sa proposition, qu'il voit déjà pendant que l'autre y réfléchit
              <>{mienne?.genre === 'rythme' ? <><Mois r={{ ...r, g: gardeAvec(mienne.contenu, x.vacances) }} g={gardeAvec(mienne.contenu, x.vacances)} className="mt-3" /></> : <div className="pe-paysage"><Paysage fiche={x.fiche} maisons={[MAISONS[1], MAISONS[0]]} h={210} /></div>}
                <p className="mx-8 mt-4 text-center text-[16px] leading-snug text-brume">{mienne ? `Ce planning deviendra le vôtre quand ${a} l’acceptera.` : 'Tu pourras l’accepter ou proposer des modifications. Tu peux aussi en proposer un.'}</p>
                {!mienne && <div className="mx-4 mt-4"><Bouton vert onClick={() => setVue('regler')}>Proposer un planning</Bouton></div>}</>
            )}
            {mienne && <Attente r={r} d={mienne} vert court={!g} onRappeler={() => partagerTexte(`Je t’ai fait une proposition pour ${p}. Tu peux y répondre dans Nidoo.`)} onModifier={!g ? () => setVue('regler') : undefined} onRetirer={() => r.agir('repondre', { demande: mienne.id, oui: false }).catch((e: Error) => setDit(e.message))} />}
            <Carte className="mt-5 py-1">
              {g && <Entree vert icone={<Pencil size={18} strokeWidth={2.3} />} titre="Votre planning de garde" dit={direRythme(g.rythme)} onClick={() => setVue('regler')} />}
              {!g && aGarder(x.demandes).length > 0 && <Entree vert nombre={attendues.length} icone={<History size={19} strokeWidth={2.3} />} titre="Vos demandes" dit={attendue ? `${a} attend ta réponse` : mienne ? 'En attente de réponse' : 'Voir l’historique'} onClick={() => setVue('traces')} />}
              {x.agenda && g && <Entree vert icone={<CalendarPlus size={19} strokeWidth={2.3} />} titre="Ajouter à mon agenda" dit="Calendrier Apple ou Google" onClick={() => setVue('agenda')} />}
              {g && <Bascule vert icone={<Moon size={18} strokeWidth={2.3} />} titre="Compter les nuits" dit={compte ? 'Le décompte s’affiche en haut' : 'Seule la date s’affiche'} oui={compte} onChange={setCompte} />}
              {!!copies?.length && <Entree vert icone={<FileText size={19} strokeWidth={2.3} />} titre="Historique gardé" dit="D’un planning supprimé" onClick={() => setVue('copies')} />}
              {garder.aFaire && <Entree vert icone={active(garder) ? <Coche taille={19} /> : <IconeReconnaitre size={19} />} titre={active(garder) ? 'C’est activé' : `Activer ${moyenDeReconnaitre()}`} dit={direGarder(garder, 'Pour rouvrir cette page sans code')} onClick={() => void garder.garder()} />}
              <Entree vert icone={<CircleHelp size={19} strokeWidth={2.3} />} titre="Comment ça fonctionne" onClick={() => aider('lire')} />
            </Carte>
            {g && <section className="pe-maison"><div><Img n="autre-maison" size={118} /><span className="-ml-4"><Tete m={x.fiche} size={52} ring /></span></div><h2>Une maison Nidoo pour {nomsDe(enfants.map((e) => e.fiche))} chez toi</h2><p>Tes photos, tes repas, vos jeux en famille. Cette maison reste privée, {a} n’y a pas accès.</p><button type="button" className="presse" onClick={() => ouvrir(IPHONE ? `nidoo://ouvrir/enfant/${jeton}` : `./index.html#enfant=${jeton}`)}>{IPHONE ? 'Ouvrir dans l’application Nidoo' : 'Créer ma maison Nidoo'}</button>{IPHONE && <a href={`./index.html#enfant=${jeton}`}>Je n’ai pas encore l’application</a>}</section>}
          </>
        )}
      </main>
      {vue && <Panneau titre={{ echanger: attendue?.genre === 'echange' ? 'Proposer une autre date' : 'Proposer un changement', repondre: 'Ta réponse', regler: 'Votre planning de garde', traces: 'Historique des demandes', document: 'Ton récapitulatif', copies: 'Historique gardé', agenda: 'Ajouter à mon agenda' }[vue]} onAide={SUJET[vue] && (() => aider(SUJET[vue]!))} key={vue === 'document' ? vue : 'vue'} onClose={() => (vue === 'document' ? setVueBrut('traces') : vue === 'regler' && retour.current?.() ? undefined : setVue(null))}>
        {vue === 'echanger' && g && <Echanger r={r} g={g} vert depart={nuitVoulue ?? undefined} onPlanning={() => setVueBrut('regler')} onFini={() => setVue(null)} />}
        {vue === 'repondre' && (attendue ? <Repondre r={r} d={attendue} vert onAutre={() => (setNuitVoulue(null), setVueBrut(attendue.genre === 'rythme' ? 'regler' : 'echanger'))} onFini={(oui, noms) => { setVue(null); setDit(oui ? `${noms === p ? 'Planning' : 'Plannings'} ${elideDe(noms)} mis à jour` : 'Demande déclinée') }} /> : <p className="mx-8 mt-10 text-center text-[16px] text-brume">Cette demande n’attend plus de réponse.</p>)}
        {vue === 'regler' && <Regler r={r} depuis={depuis} vert retour={retour} onFini={() => { setDepuis(undefined); setVue(null) }} />}
        {vue === 'traces' && <Traces r={r} vert onDocument={() => setVueBrut('document')} />}
        {vue === 'document' && <Document s={sourceDe(r)} vert />}
        {vue === 'copies' && copies && <Copies vert copies={copies} editer={documentDe(jeton)} />}
        {vue === 'agenda' && x.agenda && <Abonner r={r} g={g} vert ouvrir={ouvrir} />}
      </Panneau>}
      {aide && <Panneau titre="Comment ça fonctionne" onClose={() => history.back()}><AideDeux vert sujet={aide} onHistoire={() => setHistoireVue(true)} /></Panneau>}
      {histoireVue && <Panneau titre="La présentation" plein onClose={() => setHistoireVue(false)}><Histoire pour={{ enfant: x.fiche, autre: a, moi: r.moi, lui: r.lui, invite: true, maisons: MAISONS }} fin="C’est compris" onFin={() => setHistoireVue(false)} /></Panneau>}
      {dit && <p role="status" className="pe-dit" key={dit}>{dit}</p>}
    </Cadre>
  )
}
let panneaux = 0
function Panneau({ titre, plein, onAide, onClose, children }: { titre: string; plein?: boolean; /** cet écran a son guide */ onAide?: () => void; onClose: () => void; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus({ preventScroll: true })
    // (deux l'un sur l'autre : la page dessous reste fixe tant qu'il en reste un)
    panneaux++
    document.documentElement.classList.add('pe-fixe')
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && [...document.querySelectorAll('.pe-panneau')].pop() === boite.current) onClose() }
    window.addEventListener('keydown', f)
    return () => { if (!--panneaux) document.documentElement.classList.remove('pe-fixe'); window.removeEventListener('keydown', f); avant?.focus({ preventScroll: true }) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={boite} tabIndex={-1} className="pe-panneau" role="dialog" aria-modal="true" aria-label={titre}><div className="pe-barre"><button type="button" onClick={onClose} className="presse" aria-label="Retour"><ChevronLeft size={24} strokeWidth={2.4} /></button><h1 data-aide={onAide ? '' : undefined}>{titre}</h1>{onAide && <BoutonGuide vert onClick={onAide} />}</div><div className={plein ? 'pe-plein' : 'pe-dedans'}>{children}</div></div>
}
void preparerLangue().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Pret ensuite={['./art/accueil/mochi-assis.webp']}><BandeauAppli /><Page /></Pret></StrictMode>))
