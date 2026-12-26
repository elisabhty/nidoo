// La fiche confiée à quelqu'un qui n'est pas sur Nidoo (partage.html#JETON) : ni appli ni compte. Il ouvre le lien, entre le
// code qu'on lui a donné à part, et lit la fiche. Rien n'en est gardé sur son téléphone : elle est relue à chaque fois, et
// disparaît dès que l'accès est retiré ou fini.
import { StrictMode, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Check, ChevronRight, Heart, LoaderCircle, PencilLine, Sparkles } from 'lucide-react'
import '../index.css'
import '../enfant/enfant.css'
import { FicheLecture } from '../components/ficheLecture'
import { hautMochi, IconeReconnaitre, Porte, Retrouver, direGarder, useGarder, type Garder } from '../components/garderAcces'
import { Pret } from '../components/pret'
import { Btn } from '../components/ui'
import { moyenDeReconnaitre } from '../lib/accesGarde'
import { elideDe } from '../lib/elision'
import { centrerMochi } from '../lib/mochiAxe'
import { nouveautes, tracesDe, type Traces } from '../lib/nouveautes'
import { jetonPartage, lireFichePartagee, signalerFiche, type Lecture, type VuePartage } from '../lib/partages'

/** Le secret de cet appareil : le lien et le code ne suffisent plus ailleurs, une fois la fiche ouverte ici. */
let appareil = (() => {
  const cle = 'nidoo.partage.cle'
  let c: string | null = null
  try { c = localStorage.getItem(cle) } catch { /* navigation privée */ }
  if (!c || !/^[0-9a-f]{48}$/.test(c)) {
    c = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('')
    try { localStorage.setItem(cle, c) } catch { /* il faudra un nouveau lien à la prochaine visite */ }
  }
  return c
})()

/** Il revient de derrière Face ID (lib/accesGarde.ts) : l'iPhone avait oublié la page. */
const reprendre = (c: string) => { appareil = c; try { localStorage.setItem('nidoo.partage.cle', c) } catch { /* navigation privée */ } }

/** Mochi change selon la situation (Elisa, 25 déc.) ; le même cadre partout, les pieds en bas : la page ne saute pas. */
type Pose = 'enveloppe' | 'perplexe' | 'sablier' | 'referme' | 'telephones' | 'crayon'
const OMBRE = 'drop-shadow-[0_14px_18px_rgba(96,66,180,0.22)]'
const Mochi = ({ pose, taille = 148 }: { pose: Pose; taille?: number }) => <img key={pose} src={`./art/accueil/mochi-${pose}.webp`} alt="" style={{ height: taille, width: 'auto', ...centrerMochi(`mochi-${pose}`) }} className={`anim-pop ${OMBRE}`} draggable={false} />
/** Le bon code : le cadenas s'ouvre, l'enveloppe aussi, et la fiche en sort. Seul le milieu de l'image change ; une planche
 *  de quatorze dessins posée par-dessus, au pixel près (scripts/mochi_fiche.py). */
const OUVRE = { x: 170, y: 150, l: 216, h: 222, n: 14, L: 458, H: 560, /** court : la fiche peut servir en urgence (Elisa, 25 déc. au soir : 500 à 800 ms en tout) */ duree: 460 }
function MochiOuvre({ taille, joue, onFini }: { taille: number; joue: boolean; onFini: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const images = useRef<Promise<[HTMLImageElement, HTMLImageElement]> | null>(null)
  const fini = useRef(onFini)
  fini.current = onFini
  useEffect(() => {
    const charger = (n: string) => new Promise<HTMLImageElement>((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = `./art/accueil/mochi-${n}.webp` })
    images.current = Promise.all([charger('enveloppe'), charger('ouvre')])
    images.current.catch(() => undefined)
  }, [])
  useEffect(() => {
    if (!joue) return
    let f = 0, vivant = true
    // quoi qu'il arrive (une image qui ne vient pas), la fiche s'ouvre
    let dit = false
    const finir = () => { if (!dit) (dit = true, window.clearTimeout(secours), fini.current()) }
    const secours = window.setTimeout(finir, 700)
    images.current?.then(([base, planche]) => {
      const c = toile.current?.getContext('2d')
      if (!vivant || !c) return
      const t0 = performance.now()
      const pas = () => {
        const u = Math.min(1, (performance.now() - t0) / OUVRE.duree), i = Math.min(OUVRE.n - 1, Math.floor(u * OUVRE.n))
        c.clearRect(0, 0, OUVRE.L, OUVRE.H)
        c.drawImage(base, 0, 0)
        c.drawImage(planche, i * OUVRE.l, 0, OUVRE.l, OUVRE.h, OUVRE.x, OUVRE.y, OUVRE.l, OUVRE.h)
        if (u < 1) f = requestAnimationFrame(pas)
        else finir()
      }
      pas()
    }, () => vivant && finir())
    return () => { vivant = false; cancelAnimationFrame(f); window.clearTimeout(secours) }
  }, [joue])
  const place = { height: taille, width: (taille * OUVRE.L) / OUVRE.H }
  // l'enveloppe est une image ordinaire, là tout de suite ; la toile, par-dessus, ne sert qu'à l'ouvrir
  return <span className={`relative block ${OMBRE}`} style={{ ...place, ...centrerMochi('mochi-enveloppe') }} aria-hidden="true"><img src="./art/accueil/mochi-enveloppe.webp" alt="" style={place} draggable={false} /><canvas ref={toile} width={OUVRE.L} height={OUVRE.H} style={place} className="absolute inset-0" /></span>
}
const Message = ({ titre, pose, children }: { titre: string; pose: Pose; children: ReactNode }) => (
  <main className="pe-centre"><Mochi pose={pose} /><h1>{titre}</h1><p>{children}</p></main>
)
const DEMANDE = 'Demande un nouveau code à la personne qui t’a envoyé le lien.'
const calme = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** Six cases, un seul champ par-dessus : le clavier des chiffres, coller, effacer, tout marche comme d'habitude. */
function EntreeCode({ faux, attend, ouvre, onOuvert, onCode }: { faux: { reste: number; n: number } | null; attend: boolean; /** le code est bon */ ouvre: boolean; onOuvert: () => void; onCode: (c: string) => void }) {
  const [c, setC] = useState('')
  const [foyer, setFoyer] = useState(false)
  const [aide, setAide] = useState(false)
  const champ = useRef<HTMLInputElement>(null)
  useEffect(() => { if (faux) (setC(''), champ.current?.focus()) }, [faux])
  const rate = !!faux && !c && !ouvre
  return (
    <main className="pe-centre" style={{ paddingTop: '3dvh' }}>
      <div className="grid h-[156px] place-items-center">{rate && <Mochi pose="perplexe" taille={156} />}<div hidden={rate}><MochiOuvre taille={156} joue={ouvre} onFini={onOuvert} /></div></div>
      <div role={rate ? 'alert' : ouvre ? 'status' : undefined}>
        <h1 style={{ marginTop: 14 }}>{ouvre ? 'C’est ouvert !' : rate ? 'Ce code ne correspond pas' : <>Une fiche t’attend <Heart size={23} strokeWidth={0} fill="#8f6be8" className="inline-block align-[-2px]" aria-hidden="true" /></>}</h1>
        <p className={`transition-opacity duration-200 ${ouvre ? 'opacity-0' : ''}`}>{rate ? <>Vérifie les 6 chiffres et réessaie.<span className="block">{faux.reste > 1 ? `Il te reste ${faux.reste} essais.` : 'C’est le dernier essai.'}</span></> : 'Saisis le code à 6 chiffres communiqué par ton proche pour la consulter.'}</p>
      </div>
      <form className="pe-bas" style={{ marginTop: 22 }} onSubmit={(e) => { e.preventDefault(); if (c.length === 6 && !attend && !ouvre) (champ.current?.blur(), onCode(c)) }}>
        <div key={faux?.n ?? 0} className={`relative mx-auto flex w-full max-w-[336px] justify-between ${rate ? 'tremble' : ''}`}>
          {Array.from({ length: 6 }, (_, i) => {
            const ici = foyer && !ouvre && i === Math.min(c.length, 5)
            return (
              <span key={i} className={`grid h-[58px] w-[46px] place-items-center rounded-[16px] font-rond text-[27px] font-extrabold tabular-nums transition-[box-shadow,background-color,color] duration-200 ${i === 3 ? 'ml-3.5' : ''} ${ouvre ? 'bg-[#f0faf5] text-vert-fonce shadow-[inset_0_0_0_1.5px_#8ccba8]' : rate ? 'bg-white shadow-[inset_0_0_0_1.5px_rgba(190,70,60,0.5)]' : ici ? 'bg-white shadow-[inset_0_0_0_2px_var(--color-teinte),0_8px_18px_-12px_rgba(96,66,180,0.8)]' : 'bg-white shadow-[inset_0_0_0_1.5px_rgba(150,122,235,0.3)]'}`} style={ouvre ? { transitionDelay: `${i * 22}ms` } : undefined} aria-hidden="true">
                {c[i] ? <b key={c[i]} className="anim-pop">{c[i]}</b> : ici ? <i className="h-6 w-[2px] animate-pulse rounded-full bg-teinte" /> : null}
              </span>
            )
          })}
          <input ref={champ} value={c} readOnly={ouvre} onChange={(e) => setC(e.target.value.replace(/\D/g, '').slice(0, 6))} onFocus={() => setFoyer(true)} onBlur={() => setFoyer(false)} inputMode="numeric" autoComplete="off" aria-label="Le code à 6 chiffres" aria-invalid={rate}
            className="absolute inset-0 h-full w-full cursor-pointer bg-transparent text-[16px] text-transparent caret-transparent opacity-[0.01] outline-hidden" />
        </div>
        <div className={`flex flex-col gap-2.5 transition-opacity duration-200 ${ouvre ? 'pointer-events-none opacity-0' : ''}`}>
          <Btn type="submit" className="mt-1.5" disabled={c.length < 6 || attend}>{attend ? 'Un instant…' : 'Ouvrir la fiche'}</Btn>
          <p className="pe-note" style={{ textWrap: 'balance' }}>Pas besoin de télécharger Nidoo ni de créer un compte.</p>
          <button type="button" aria-expanded={aide} onClick={() => setAide((v) => !v)} className="presse mx-auto min-h-11 px-3 text-[15.5px] font-bold text-teinte-fonce">Je n’ai pas reçu le code</button>
          {aide && <p role="status" className="anim-entre mx-auto -mt-1 max-w-[320px] rounded-[18px] bg-white/85 px-4 py-3 text-center text-[15.5px] leading-snug text-encre shadow-[inset_0_0_0_1px_rgba(150,122,235,0.18)]">{DEMANDE}</p>}
        </div>
      </form>
    </main>
  )
}

/** « Suggérer une correction » : discret, en bas. Une suggestion pour le parent ; la fiche, elle, ne change pas d'ici. */
function Signaler({ jeton, de }: { jeton: string; de: string }) {
  const [etat, setEtat] = useState<'ferme' | 'ouvert' | 'envoi' | 'fait' | 'souci'>('ferme')
  const [t, setT] = useState('')
  const boite = useRef<HTMLDivElement>(null)
  if (etat === 'fait') return (
    <div role="status" className="anim-entre mt-4 flex items-center gap-4 rounded-[24px] bg-white/90 py-4 pl-4 pr-5 text-left shadow-[0_0_0_1px_rgba(150,122,235,0.17)]">
      <Mochi pose="crayon" taille={92} />
      <p className="min-w-0 flex-1 text-[15.5px] leading-snug"><b className="block text-[17px] font-bold text-encre">Ta suggestion a été envoyée</b>{de || 'La personne qui te l’a confiée'} la vérifiera avant de modifier la fiche.</p>
    </div>
  )
  if (etat === 'ferme') return <button type="button" onClick={() => { setEtat('ouvert'); window.setTimeout(() => boite.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60) }} className="presse -ml-2 mt-1 flex min-h-11 items-center gap-2.5 rounded-full px-2 text-[15.5px] font-bold text-teinte-fonce"><PencilLine size={16} strokeWidth={2.3} aria-hidden="true" />Suggérer une correction</button>
  const envoyer = async () => {
    setEtat('envoi')
    try { setEtat((await signalerFiche(jeton, appareil, t)) ? 'fait' : 'souci') } catch { setEtat('souci') }
  }
  return (
    <div ref={boite} className="anim-entre mt-3 scroll-mb-6 rounded-[24px] bg-white/90 p-4 text-left shadow-[0_0_0_1px_rgba(150,122,235,0.17)]">
      <label htmlFor="corriger" className="block text-[16px] font-bold text-encre">Qu’est-ce qui est à corriger ?</label>
      <textarea id="corriger" autoFocus value={t} onChange={(e) => setT(e.target.value)} rows={3} maxLength={300} placeholder="Par exemple : il a aussi une allergie au kiwi." className="mt-2 block w-full resize-none rounded-[16px] bg-doux px-3.5 py-3 text-[16px] leading-snug text-encre outline-hidden placeholder:text-pale focus:shadow-[inset_0_0_0_1.5px_var(--color-teinte)]" />
      {etat === 'souci' && <p role="alert" className="mt-2 text-[14.5px] font-semibold text-[#B03A2E]">Ce n’est pas parti. Réessaie dans une minute.</p>}
      <div className="mt-3 flex gap-2"><Btn kind="gris" className="flex-1" onClick={() => setEtat('ferme')}>Annuler</Btn><Btn className="flex-1" disabled={!t.trim() || etat === 'envoi'} onClick={() => void envoyer()}>Envoyer</Btn></div>
    </div>
  )
}

/** Ce qu'on a déjà lu ici : une empreinte par ligne, jamais la fiche elle-même (lib/nouveautes.ts). */
const VUES = (j: string) => `nidoo.partage.vues.${j.slice(0, 8)}`
const lireVues = (j: string): Traces | null => { try { return JSON.parse(localStorage.getItem(VUES(j)) ?? 'null') as Traces | null } catch { return null } }
const garderVues = (j: string, l: Lecture | null) => { try { if (l) localStorage.setItem(VUES(j), JSON.stringify(tracesDe(l, appareil))); else localStorage.removeItem(VUES(j)) } catch { /* rien : on ne dira pas ce qui a changé */ } }

/** Seulement si le partage dure plus que la mémoire de l'iPhone (sept jours sans visite) : une fiche pour ce soir n'en a pas
 *  besoin. Après l'important : ce qu'on est venu chercher passe d'abord. */
const SEMAINE = 7 * 864e5
const CarteGarder = ({ g }: { g: Garder }) => (
  <button type="button" disabled={g.etat === 'attend' || g.etat === 'fait'} aria-busy={g.etat === 'attend' || undefined} onClick={() => void g.garder()}
    className={`presse flex min-h-[74px] w-full items-center gap-3.5 rounded-[24px] px-3.5 py-3 text-left transition-colors duration-300 ${g.etat === 'fait' ? 'bg-[#E4F4EA] text-vert-fonce' : 'bg-[#EDE6FB]'}`}>
    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[15px] text-white transition-colors duration-300 ${g.etat === 'fait' ? 'bg-[#236345]' : 'bg-teinte'}`} aria-hidden="true">{g.etat === 'fait' ? <Check size={23} strokeWidth={3} className="anim-pop" /> : g.etat === 'attend' ? <LoaderCircle size={22} strokeWidth={2.6} className="animate-spin" /> : <IconeReconnaitre size={24} />}</span>
    {g.etat === 'fait' ? <b role="status" className="text-[17px]">C’est activé</b> : <span className="min-w-0 flex-1 text-[14.5px] leading-[1.35] text-[#5b5670]"><b className="block text-[17px] leading-tight text-teinte-fonce">Activer {moyenDeReconnaitre()}</b><span role={g.etat === 'annule' || g.etat === 'souci' ? 'status' : undefined} className="mt-0.5 block">{direGarder(g, 'Accède à cette fiche sans avoir à saisir de code à chaque fois.')}</span></span>}
    {g.etat !== 'fait' && <ChevronRight size={19} strokeWidth={2.4} className="shrink-0 text-teinte-fonce opacity-70" aria-hidden="true" />}
  </button>
)

function Page() {
  const [jeton, setJeton] = useState(() => jetonPartage(location.hash))
  const [vue, setVue] = useState<VuePartage | null>(null)
  const [faux, setFaux] = useState<{ reste: number; n: number } | null>(null)
  const [neuf, setNeuf] = useState<{ phrases: string[]; lignes: string[] } | null>(null)
  const [neuves, setNeuves] = useState<string[]>()
  const [ouvre, setOuvre] = useState<VuePartage | null>(null)
  // la fiche est déjà là, dessous, quand l'écran du code s'efface : jamais d'écran vide entre les deux
  const [efface, setEfface] = useState(false)
  const [parVisage, setParVisage] = useState(false)
  const [hors, setHors] = useState(false)
  const [attend, setAttend] = useState(false)
  useEffect(() => { const f = () => (setVue(null), setFaux(null), setJeton(jetonPartage(location.hash))); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const lire = useCallback(async (code: string | null = null) => {
    if (!jeton) return
    try {
      const c = appareil, v = await lireFichePartagee(jeton, c, code)
      if (c !== appareil) return // l'accès vient d'être retrouvé
      if (v.etat === 'faux') setFaux((x) => ({ reste: v.reste, n: (x?.n ?? 0) + 1 }))
      if (v.etat === 'oui') {
        // ce qui a changé reste annoncé tant qu'on ne l'a pas regardé
        const avant = lireVues(jeton)
        if (avant) setNeuf(nouveautes(avant, v, appareil))
        else garderVues(jeton, v)
      } else if (v.etat === 'ferme') garderVues(jeton, null)
      setHors(false)
      // le bon code : Mochi ouvre l'enveloppe, puis la fiche arrive
      if (v.etat === 'oui' && code && !calme()) setOuvre(v)
      else setVue(v)
    } catch {
      setHors(true)
      setVue((x) => (x ? { ...x } : x))
    }
  }, [jeton])
  useEffect(() => {
    void lire()
    // au retour sur la page, et toutes les 30 secondes : un accès interrompu se ferme, une allergie ajoutée arrive
    const f = () => { if (document.visibilityState === 'visible') void lire() }
    document.addEventListener('visibilitychange', f)
    window.addEventListener('pageshow', f)
    const t = window.setInterval(f, 30e3)
    return () => { document.removeEventListener('visibilitychange', f); window.removeEventListener('pageshow', f); window.clearInterval(t) }
  }, [lire])

  const garder = useGarder('fiche', () => appareil, `Fiche ${elideDe(vue?.etat === 'oui' ? vue.enfant.prenom : 'mon proche')}`)
  const retrouve = async (c: string) => {
    if (!jeton) return false
    const v = await lireFichePartagee(jeton, c, null)
    if (v.etat !== 'oui' && v.etat !== 'code' && v.etat !== 'pause') return false
    reprendre(c); garder.retrouve()
    if (v.etat === 'oui') garderVues(jeton, v)
    // la même enveloppe s'ouvre, qu'on entre avec le code ou avec son visage
    if (v.etat === 'oui' && !calme()) (setParVisage(true), setOuvre(v))
    else setVue(v)
    return true
  }

  const montrer = () => {
    if (!jeton || vue?.etat !== 'oui') return
    garderVues(jeton, vue)
    const l = neuf?.lignes ?? []
    setNeuf(null)
    if (!l.length) return
    setNeuves(l)
    window.setTimeout(() => document.querySelector(`[data-ligne="${CSS.escape(l[0])}"]`)?.scrollIntoView({ behavior: calme() ? 'auto' : 'smooth', block: 'center' }), 40)
    window.setTimeout(() => setNeuves(undefined), 4300)
  }

  if (!jeton) return <Message pose="perplexe" titre="Ce lien est incomplet">Ouvre-le directement depuis le message que tu as reçu, sans le recopier.</Message>
  if (!vue) return hors ? <Message pose="enveloppe" titre="Pas de connexion">La fiche s’affichera dès que le réseau revient.</Message> : <div className="pe-charge" role="status" aria-label="La fiche se charge"><i /><i /><i /></div>
  if (vue.etat === 'ferme') return <Message pose="referme" titre="Cette fiche n’est plus disponible">Si tu en as encore besoin, demande à la personne qui t’a envoyé le lien.</Message>
  // (sans réseau aussi, l'accès s'arrête à l'heure dite)
  if (vue.etat === 'fini' || (vue.etat === 'oui' && Date.parse(vue.fin) <= Date.now())) return <Message pose="sablier" titre="Le partage est terminé">La personne qui t’a envoyé le lien peut le prolonger. Garde le lien : il remarchera tel quel.</Message>
  // déjà ouverte par quelqu'un : la même personne la rouvre avec Face ID, une autre a besoin d'un code
  if (vue.etat === 'pris' && garder.possible === null) return <div className="pe-charge" role="status" aria-label="La fiche se charge"><i /><i /><i /></div>
  if (vue.etat === 'pris' && !garder.possible) return <Message pose="telephones" titre="Il te faut un nouveau code">Demande-le à la personne qui t’a envoyé le lien.</Message>
  if (vue.etat === 'bloque') return <Message pose="perplexe" titre="Accès temporairement bloqué">Il se rouvrira avec un nouveau code. Demande-le à la personne qui t’a envoyé le lien.</Message>
  if (vue.etat === 'pause') return <Message pose="referme" titre="Cette fiche n’est pas disponible pour le moment">Garde le lien et réessaie plus tard, ou demande à la personne qui te l’a envoyé.</Message>
  const fiche = vue.etat === 'oui' ? vue : null, long = !!fiche && Date.parse(fiche.fin) - Date.now() > SEMAINE
  // l'enveloppe est ouverte : la fiche est déjà dessous
  const arriver = () => { if (!ouvre) return; window.scrollTo(0, 0); setEfface(true); setVue(ouvre); setOuvre(null); window.setTimeout(() => (setEfface(false), setParVisage(false)), 260) }
  const ouvert = !!ouvre || efface
  return (
    <div className="relative">
      {fiche && (
        <main key="fiche" className="px-4 pt-1">
          {hors && <p role="status" className="mb-3 rounded-[16px] bg-[#FFF4DC] px-4 py-2.5 text-center text-[15px] font-semibold text-[#8A5A08]">Pas de connexion : cette fiche n’est peut-être plus à jour.</p>}
          {neuf && (
            <section role="status" className="anim-entre sticky top-[calc(env(safe-area-inset-top,0px)+8px)] z-10 mb-4 rounded-[22px] bg-white/95 px-4 pb-1 pt-3.5 shadow-[inset_0_0_0_1px_rgba(150,122,235,0.26),0_12px_26px_-22px_rgba(96,66,180,0.8)]">
              <p className="flex items-start gap-2.5 text-[16px] font-bold leading-snug"><Sparkles size={18} strokeWidth={2.3} className="mt-0.5 shrink-0 text-teinte-fonce" aria-hidden="true" /><span className="min-w-0 flex-1">La fiche {elideDe(fiche.enfant.prenom)} a été mise à jour</span></p>
              <div className="pl-7">{neuf.phrases.map((p) => <p key={p} className="mt-0.5 text-[15.5px] leading-snug text-brume">{p}</p>)}
                <button type="button" onClick={montrer} className="presse -ml-2 flex min-h-11 items-center rounded-full px-2 text-[15.5px] font-bold text-teinte-fonce">{!neuf.lignes.length ? 'J’ai compris' : neuf.lignes.length > 1 ? 'Voir les modifications' : 'Voir la modification'}</button></div>
            </section>
          )}
          <FicheLecture l={fiche} neuves={neuves} invite={garder.aFaire && long && <CarteGarder g={garder} />} signaler={<Signaler jeton={jeton} de={fiche.de} />} />
        </main>
      )}
      {(!fiche || efface) && (
        <div key="code" className={efface ? 'code-efface' : undefined} aria-hidden={efface || undefined}>
          {vue.etat === 'pris' || parVisage ? (
            // (sans le prénom : le lien a pu être transféré)
            <Porte image={<MochiOuvre taille={hautMochi()} joue={ouvert} onFini={arriver} />} titre={ouvert ? 'C’est ouvert !' : 'C’est bien toi ?'} ouvert={ouvert} texte={<>Pour protéger les informations de cette fiche, confirme ton identité avec {moyenDeReconnaitre()}.</>}>
              <Retrouver sorte="fiche" onCle={retrouve} />
              <p className="pe-note"><b className="block font-semibold text-encre">Tu n’arrives pas à accéder à la fiche ?</b>{DEMANDE}</p>
            </Porte>
          ) : <EntreeCode faux={faux} attend={attend} ouvre={ouvert} onOuvert={arriver} onCode={(c) => (setAttend(true), void lire(c).finally(() => setAttend(false)))} />}
        </div>
      )}
    </div>
  )
}

// relue depuis le haut : ce qui a changé s'annonce là
try { history.scrollRestoration = 'manual' } catch { /* rien */ }
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Pret ensuite={['./art/accueil/mochi-perplexe.webp']}>
      <div className="pe pe-ciel">
        <img className="pe-logo" src="./enfant-logo.svg" alt="Nidoo" />
        <Page />
      </div>
    </Pret>
  </StrictMode>,
)
