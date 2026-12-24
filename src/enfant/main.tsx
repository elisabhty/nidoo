// La page de l'autre parent (enfant.html#JETON) : ni appli ni compte. Il ouvre le lien, dit que c'est lui, l'autre confirme,
// et il a l'essentiel : où dort l'enfant, quand ça change, proposer, répondre, son agenda (Elisa, 24 déc.).
import { StrictMode, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeftRight, CalendarPlus, ChevronLeft, CircleHelp, History, Pencil, RefreshCw, Share } from 'lucide-react'
import '../index.css'
import './enfant.css'
import { Bouton, Carte, Entree, Img, Lequel, Paysage, Tete, TeteDe, Titre3, type Regard } from '../components/deuxBase'
import { Abonner, Chemin, dire, direDemande, Echanger, Mois, Passages, Regler, Repondre, Traces, useMinute, useVacances } from '../components/deuxEcrans'
import { Histoire } from '../components/deuxHistoire'
import { appelerPage, aRepondre, direErreur, enAttente, gardeDe, jetonDuLien, nomsDe, persoDe, type Deux, type VuePage } from '../lib/deuxMaisons'
import { elideDe } from '../lib/elision'
import { direHeure, direRythme, jourDe } from '../lib/garde'
import { partagerTexte } from '../lib/share'

const MAISONS: [string, string] = ['autre-maison', 'maison-maison']
const lire = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const ecrire = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navigation privée */ } }
/** Le secret de cet appareil : sans lui, le lien seul ne montre rien. */
const cleAppareil = (() => {
  let c = lire('nidoo.enfant.cle')
  if (!c || c.length < 40) { c = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join(''); ecrire('nidoo.enfant.cle', c) }
  return c
})()
const ouvrir = (url: string) => { if (url.startsWith('http')) window.open(url, '_blank', 'noopener'); else location.href = url }
const IPHONE = /iPhone|iPod/.test(navigator.userAgent)

function Cadre({ children, logo = true }: { children: ReactNode; logo?: boolean }) {
  return <div className="pe deux" data-invite="">{logo && <img className="pe-logo" src="./enfant-logo.svg" alt="Nidoo" />}{children}</div>
}
const Message = ({ titre, children, bas }: { titre: string; children: ReactNode; bas?: ReactNode }) => <Cadre><main className="pe-centre"><Img n="autre-maison" size={128} /><h1>{titre}</h1><p>{children}</p>{bas && <div className="pe-bas">{bas}</div>}</main></Cadre>

function Page() {
  const [jeton, setJeton] = useState(() => jetonDuLien(location.hash))
  useEffect(() => { const f = () => setJeton(jetonDuLien(location.hash)); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  if (!jeton) return <Message titre="Cette invitation est incomplète">Ouvre le lien directement depuis le message que tu as reçu, sans le recopier.</Message>
  return <Lien key={jeton} jeton={jeton} />
}
function Lien({ jeton }: { jeton: string }) {
  const kVue = `nidoo.enfant.${jeton.slice(0, 12)}`
  const [vue, setVue] = useState<VuePage | null>(() => { try { const v = JSON.parse(lire(kVue) ?? 'null') as VuePage | null; return v?.etat === 'oui' && v.enfants?.length ? v : null } catch { return null } })
  const [horsLigne, setHorsLigne] = useState(false)
  const [lu, setLu] = useState<Date | null>(null)
  const [quelquun, setQuelquun] = useState(false)
  const [vuHistoire, setVuHistoire] = useState(() => !!lire(`${kVue}.vu`))
  const recevoir = useCallback((v: VuePage) => {
    setVue(v); setHorsLigne(false); setLu(new Date())
    if (v.etat === 'oui') ecrire(kVue, JSON.stringify(v)); else try { localStorage.removeItem(kVue) } catch { /* rien */ }
  }, [kVue])
  const relire = useCallback(() => appelerPage(jeton, cleAppareil).then(recevoir, () => setHorsLigne(true)), [jeton, recevoir])
  const etat = vue?.etat
  useEffect(() => {
    void relire()
    const f = () => { if (document.visibilityState === 'visible') void relire() }
    document.addEventListener('visibilitychange', f); window.addEventListener('online', f)
    // en attendant la confirmation, on regarde souvent ; ensuite, de temps en temps
    const t = window.setInterval(f, etat === 'attend' ? 5000 : 40000)
    return () => { document.removeEventListener('visibilitychange', f); window.removeEventListener('online', f); window.clearInterval(t) }
  }, [relire, etat])
  const finHistoire = () => { ecrire(`${kVue}.vu`, '1'); setVuHistoire(true) }

  if (!vue) return horsLigne ? <Message titre="Pas de connexion" bas={<Bouton vert onClick={relire}><RefreshCw size={18} strokeWidth={2.4} />Réessayer</Bouton>}>La page s’ouvrira dès que tu auras du réseau.</Message> : <Cadre logo={false}><div className="pe-charge" role="status" aria-label="La page s’ouvre"><i /><i /><i /></div></Cadre>
  if (vue.etat === 'ferme') return <Message titre="Cette invitation n’est plus valable">Elle a expiré ou a été remplacée. Demande qu’on t’en envoie une nouvelle.</Message>
  const a = vue.autre, fiches = vue.etat === 'oui' ? vue.enfants.map((e) => e.fiche) : vue.enfants, p = nomsDe(fiches), premier = fiches[0]
  if (!premier) return <Message titre="Cette invitation n’est plus valable">Demande qu’on t’en envoie une nouvelle.</Message>
  if (vue.etat === 'non') return <Message titre={`${a} n’a pas confirmé ton identité`}>Si c’est une erreur, demande-lui une nouvelle invitation.</Message>
  if (vue.etat === 'nouveau') return quelquun ? <Message titre={`Cette invitation est pour ${vue.moi}`} bas={<Bouton vert genre="doux" onClick={() => setQuelquun(false)}>Revenir</Bouton>}>Tu peux fermer cette page. Rien n’a été enregistré.</Message> : (
    <Cadre>
      <main className="pe-arrivee">
        <div className="pe-paysage"><Paysage fiche={premier} maisons={[MAISONS[1], MAISONS[0]]} h={250} /></div>
        <h1>{a} t’invite à partager le planning {elideDe(p)}</h1>
        <p>Retrouve {fiches.length > 1 ? 'leurs' : 'ses'} jours de présence, {fiches.length > 1 ? 'leurs' : 'ses'} prochaines arrivées et {fiches.length > 1 ? 'leurs' : 'ses'} départs. Vous pourrez aussi vous proposer des changements à tout moment.</p>
        <div className="pe-bas">
          <Bouton vert onClick={() => appelerPage(jeton, cleAppareil, 'moi').then(recevoir, () => setHorsLigne(true))}>C’est bien moi, {vue.moi}</Bouton>
          <Bouton vert genre="doux" onClick={() => ouvrir(IPHONE ? `nidoo://ouvrir/enfant/${jeton}` : `./index.html#enfant=${jeton}`)}>J’ai déjà Nidoo</Bouton>
          <Bouton genre="texte" onClick={() => setQuelquun(true)}>Cette invitation ne m’est pas destinée</Bouton>
          {horsLigne && <p role="alert" className="pe-alerte">Ça n’a pas marché. Vérifie ta connexion.</p>}
          <p className="pe-note">Aucune installation ni création de compte nécessaire. {a} devra simplement confirmer ton identité.</p>
        </div>
      </main>
    </Cadre>
  )
  if (!vuHistoire) return <Cadre><main className="pe-histoire"><Histoire pour={{ enfant: premier, autre: a, moi: persoDe(vue.moi), lui: persoDe(a), invite: true, maisons: MAISONS }} fin="Continuer" onFin={finHistoire} onPasser={finHistoire} /></main></Cadre>
  if (vue.etat === 'attend') return (
    <Cadre>
      <main className="pe-centre">
        <span className="pe-attend"><TeteDe m={persoDe(a)} maison={MAISONS[1]} size={88} ring /></span>
        <h1>{a} doit confirmer ton identité</h1><p>La confirmation se fait dans son application Nidoo. Le planning s’affichera ensuite ici, automatiquement.</p>
        <div className="pe-bas"><Bouton vert onClick={() => partagerTexte(`J’ai ouvert ton invitation pour le planning ${elideDe(p)}. Peux-tu confirmer mon identité dans Nidoo ?`)}><Share size={18} strokeWidth={2.4} />Prévenir {a}</Bouton></div>
      </main>
    </Cadre>
  )
  return <Chaque enfants={vue.enfants} jeton={jeton} lu={lu} horsLigne={horsLigne} recevoir={recevoir} relire={relire} />
}

/** « Ce soir, Noé dort chez Maman » */
const ceSoir = (t: string) => (t.endsWith(' ce soir') ? `Ce soir, ${t.slice(0, -8)}` : t)
// ───── Tous les jours ─────
type Vue = 'echanger' | 'repondre' | 'regler' | 'traces' | 'agenda' | 'histoire'
function Chaque({ enfants, jeton, lu, horsLigne, recevoir, relire }: { enfants: Deux[]; jeton: string; lu: Date | null; horsLigne: boolean; recevoir: (v: VuePage) => void; relire: () => Promise<void> }) {
  // tant qu'on n'a pas choisi : d'abord l'enfant pour qui une réponse est attendue
  const [qui, setQui] = useState<string | null>(null)
  const brut = enfants.find((e) => e.id === qui) ?? enfants.find(aRepondre) ?? enfants[0]
  // (les vacances de sa zone, si l'appli de l'autre ne les a pas encore rangées)
  const vac = useVacances(brut.rythme?.zone, brut.vacances), x = brut.vacances.length ? brut : { ...brut, vacances: vac }
  const maintenant = useMinute(), g = gardeDe(x), p = x.fiche.prenom, a = x.autre
  const [vue, setVueBrut] = useState<Vue | null>(null)
  const [dit, setDit] = useState<string | null>(null)
  // le bouton « retour » du téléphone referme l'écran, pas la page
  const setVue = (v: Vue | null) => { if (v && !vue) history.pushState({ v }, ''); if (!v && vue) history.back(); else setVueBrut(v) }
  useEffect(() => { const f = () => setVueBrut(null); window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f) }, [])
  useEffect(() => { if (!dit) return; const t = window.setTimeout(() => setDit(null), 4600); return () => window.clearTimeout(t) }, [dit])
  const r: Regard = {
    x, g, auj: jourDe(maintenant), maintenant, maisons: MAISONS, moi: persoDe(x.moi), lui: persoDe(a), invite: true, fratrie: enfants.filter((e) => e.id !== x.id),
    agir: async (action, { vacances: _v, ...y }, pour = x.id) => { setQui(x.id); try { recevoir(await appelerPage(jeton, cleAppareil, action, { ...y, enfant: pour })) } catch (e) { void relire(); throw new Error(direErreur(e)) } },
  }
  const attendue = x.demandes.find((d) => d.etat === 'attend' && d.par !== x.cote), mienne = x.demandes.find((d) => d.etat === 'attend' && d.par === x.cote)
  const d = dire(x, maintenant)
  // le tout premier rythme : on y répond d'abord, la page de tous les jours vient après
  const premier = !g && attendue?.genre === 'rythme'
  const heure = lu ? direHeure(`${String(lu.getHours()).padStart(2, '0')}:${String(lu.getMinutes()).padStart(2, '0')}`).replace(/ /g, '\u00a0') : ''
  return (
    <Cadre>
      <main className="pe-jour">
        <Lequel liste={enfants} v={x.id} onChange={setQui} />
        {premier ? <div className="pt-3"><Repondre r={r} d={attendue} vert onAutre={() => setVue('regler')} onFini={(oui) => setDit(oui ? 'Le planning est à jour pour vous deux' : 'Demande déclinée')} /></div> : (
          <>
            <header><p>Bonjour {x.moi} <span aria-hidden="true">👋</span></p><h1>{g ? ceSoir(d.titre) : mienne ? `${a} n’a pas encore répondu` : `${a} prépare le planning ${elideDe(p)}`}</h1><p className="pe-frais" data-hors={horsLigne || undefined}>{horsLigne ? 'Pas de connexion : ce que tu vois peut avoir changé' : heure ? <><RefreshCw size={14} strokeWidth={2.4} />À jour à {heure}</> : 'On vérifie…'}</p></header>
            {attendue && <button type="button" onClick={() => setVue('repondre')} className="presse mx-4 mb-3 flex w-[calc(100%-32px)] items-center gap-3 rounded-[24px] bg-[#fff3db] p-3.5 text-left text-[#5b4210]"><TeteDe m={r.lui} maison={MAISONS[1]} size={46} /><span className="min-w-0 flex-1"><b className="block text-[16.5px] leading-tight">{attendue.genre === 'rythme' ? `${a} te propose un nouveau planning` : attendue.contenu.rend ? `${a} souhaite échanger une nuit` : `${a} souhaite une nuit de plus`}</b><span className="mt-0.5 block text-[14.5px] leading-snug">{direDemande(attendue)}</span></span><span className="flex-none rounded-full bg-[#5b4210] px-4 py-2.5 text-[15px] font-bold text-white">Voir</span></button>}
            {g ? (
              <>
                <Carte className="p-3.5"><div className="flex items-center gap-3"><Tete m={x.fiche} size={50} /><div className="min-w-0 flex-1"><h2 className="text-[17px] font-bold leading-tight">{d.suite}</h2></div></div><Chemin x={x} maisons={MAISONS} m={maintenant} /></Carte>
                <Mois r={r} g={g} className="mt-3" />
                <Titre3>Prochaines arrivées et départs</Titre3><Passages r={r} g={g} />
                <div className="mx-4 mt-4"><Bouton vert onClick={() => setVue('echanger')}><ArrowLeftRight size={19} strokeWidth={2.4} />Échanger une nuit</Bouton></div>
              </>
            ) : (
              <><div className="pe-paysage"><Paysage fiche={x.fiche} maisons={[MAISONS[1], MAISONS[0]]} h={210} /></div>
                <p className="mx-8 mt-4 text-center text-[16px] leading-snug text-brume">{mienne ? 'Le calendrier s’affichera dès sa réponse.' : 'Tu pourras l’accepter ou proposer des modifications. Tu peux aussi en proposer un.'}</p>
                {!mienne && <div className="mx-4 mt-4"><Bouton vert onClick={() => setVue('regler')}>Proposer un planning</Bouton></div>}</>
            )}
            {mienne && <Carte className="mt-4 p-4"><p className="text-[14.5px] font-semibold text-brume">{a} n’a pas encore répondu</p><b className="mt-0.5 block text-[16.5px] leading-snug">{direDemande(mienne)}</b><div className="mt-3 flex flex-wrap gap-2"><Petit onClick={() => partagerTexte(`Je t’ai fait une proposition pour ${p}. Tu peux y répondre dans Nidoo.`)}><Share size={16} strokeWidth={2.5} />Prévenir {a}</Petit><Petit onClick={() => r.agir('repondre', { demande: mienne.id, oui: false }).then(() => setDit('Demande retirée'), (e: Error) => setDit(e.message))}>Retirer</Petit></div></Carte>}
            <Carte className="mt-5 py-1">
              {x.agenda && g && <Entree vert icone={<CalendarPlus size={19} strokeWidth={2.3} />} titre="Dans mon agenda" dit="Calendrier Apple ou Google" onClick={() => setVue('agenda')} />}
              {g && <Entree vert icone={<Pencil size={18} strokeWidth={2.3} />} titre="Votre organisation" dit={direRythme(g.rythme)} onClick={() => setVue('regler')} />}
              {x.demandes.length > 0 && <Entree vert icone={<History size={19} strokeWidth={2.3} />} titre="Vos demandes" dit={direDemande(x.demandes[0])} onClick={() => setVue('traces')} />}
              <Entree vert icone={<CircleHelp size={19} strokeWidth={2.3} />} titre="Comment ça fonctionne" onClick={() => setVue('histoire')} />
            </Carte>
            {g && <section className="pe-maison"><div><Img n="autre-maison" size={118} /><span className="-ml-4"><Tete m={x.fiche} size={52} ring /></span></div><h2>Une maison Nidoo pour {nomsDe(enfants.map((e) => e.fiche))} chez toi</h2><p>Tes photos, tes repas, vos jeux en famille. Cette maison reste privée, {a} n’y a pas accès.</p><button type="button" className="presse" onClick={() => ouvrir(IPHONE ? `nidoo://ouvrir/enfant/${jeton}` : `./index.html#enfant=${jeton}`)}>{IPHONE ? 'Ouvrir dans l’application Nidoo' : 'Créer ma maison Nidoo'}</button>{IPHONE && <a href={`./index.html#enfant=${jeton}`}>Je n’ai pas encore l’application</a>}</section>}
          </>
        )}
      </main>
      {vue && <Panneau titre={{ echanger: 'Échanger une nuit', repondre: 'Ta réponse', regler: 'Votre organisation', traces: 'Vos demandes', agenda: 'Dans mon agenda', histoire: 'Comment ça fonctionne' }[vue]} plein={vue === 'histoire'} onClose={() => setVue(null)}>
        {vue === 'histoire' && <Histoire pour={{ enfant: x.fiche, autre: a, moi: r.moi, lui: r.lui, invite: true, maisons: MAISONS }} fin="C’est compris" onFin={() => setVue(null)} />}
        {vue === 'echanger' && g && <Echanger r={r} g={g} vert onFini={() => { setVue(null); setDit(`Demande envoyée à ${a}`) }} />}
        {vue === 'repondre' && (attendue ? <Repondre r={r} d={attendue} vert onAutre={() => setVueBrut(attendue.genre === 'rythme' ? 'regler' : 'echanger')} onFini={(oui) => { setVue(null); setDit(oui ? 'Le planning est à jour pour vous deux' : 'Demande déclinée') }} /> : <p className="mx-8 mt-10 text-center text-[16px] text-brume">Cette demande a déjà eu sa réponse.</p>)}
        {vue === 'regler' && <Regler r={r} zoneConnue={(enAttente(x, 'rythme')?.contenu.zone as 'A' | undefined) ?? null} vert onFini={() => { setVue(null); setDit(`Planning proposé à ${a}`) }} />}
        {vue === 'traces' && <Traces r={r} />}
        {vue === 'agenda' && x.agenda && <Abonner r={r} g={g} vert ouvrir={ouvrir} />}
      </Panneau>}
      {dit && <p role="status" className="pe-dit" key={dit}>{dit}</p>}
    </Cadre>
  )
}
const Petit = ({ children, onClick }: { children: ReactNode; onClick: () => unknown }) => <button type="button" onClick={() => void onClick()} className="presse flex min-h-11 items-center gap-1.5 rounded-full bg-[#e0ede5] px-4 text-[15px] font-bold text-vert-fonce">{children}</button>
function Panneau({ titre, plein, onClose, children }: { titre: string; plein?: boolean; onClose: () => void; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus({ preventScroll: true })
    document.documentElement.classList.add('pe-fixe')
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', f)
    return () => { document.documentElement.classList.remove('pe-fixe'); window.removeEventListener('keydown', f); avant?.focus({ preventScroll: true }) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={boite} tabIndex={-1} className="pe-panneau" role="dialog" aria-modal="true" aria-label={titre}><div className="pe-barre"><button type="button" onClick={onClose} className="presse" aria-label="Retour"><ChevronLeft size={24} strokeWidth={2.4} /></button><h1>{titre}</h1></div><div className={plein ? 'pe-plein' : 'pe-dedans'}>{children}</div></div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>)
