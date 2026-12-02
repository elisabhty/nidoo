// « Ma position », sur la page « Où sont mes proches ? » (Elisa, 2 déc., d'après l'interface qu'elle a envoyée) :
// où en est mon partage, en deux lignes qui se lisent d'un coup d'œil — « Partage de position · actif… » et
// « Partage en arrière-plan · désactivé · Activer ». Les réglages (arrêter, pour combien de temps, approximative,
// « Bien arrivé ! ») ne sont plus étalés sur la page : ils s'ouvrent dans une feuille. Et ce qu'on garde, pour qui,
// se lit derrière « Confidentialité et partage », tout en bas.
import { BellRing, ChevronRight, Eye, EyeOff, History, House, LocateFixed, LocateOff, Power, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { select, tap } from '../lib/haptic'
import type { Autorisation } from '../lib/localisation'
import { DUREES, dureeDe, etatPartage, finDuree, ilYA, texteJusqua, type Duree } from '../lib/positions'
import type { Endroit, Position, ReglagesPartage } from '../lib/types'
import { IconeEndroit } from './iconeEndroit'
import { Sheet, Switch } from './ui'

/** La tuile d'une ligne : une icône sur son fond doux, aux coins arrondis comme celles de nos lieux (les personnes,
 *  elles, sont rondes : d'un coup d'œil, on ne confond pas un lieu ou un réglage avec un proche). */
export function Tuile({ className, children, taille = 44 }: { className: string; children: ReactNode; taille?: number }) {
  return (
    <span className={`flex shrink-0 items-center justify-center ${className}`} style={{ width: taille, height: taille, borderRadius: Math.round(taille * 0.32) }} aria-hidden="true">
      {children}
    </span>
  )
}

/** Les trois durées, comme des boutons radio. */
export function ChoixDuree({ valeur, onChoix }: { valeur: Duree; onChoix: (d: Duree) => void }) {
  return (
    <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Partager pendant">
      {DUREES.map((d) => (
        <button
          key={d.cle}
          type="button"
          role="radio"
          aria-checked={valeur === d.cle}
          onClick={() => valeur !== d.cle && (select(), onChoix(d.cle))}
          className={`presse choix-pop rounded-full py-[7px] text-[14.5px] font-semibold transition-colors duration-200 ${valeur === d.cle ? 'bg-teinte text-white' : 'bg-doux text-encre'}`}
        >
          {d.libelle}
        </button>
      ))}
    </div>
  )
}

/** Une ligne de réglage avec son interrupteur. */
function LigneReglage({ icone, teinte, titre, detail, on, actif = true, onChange }: { icone: ReactNode; teinte: string; titre: string; detail: string; on: boolean; actif?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className={`flex items-center gap-3 border-t border-trait py-3 pl-3.5 pr-3 ${actif ? '' : 'opacity-55'}`}>
      <Tuile taille={36} className={teinte}>{icone}</Tuile>
      <span className="min-w-0 flex-1">
        <span className="block text-sous font-semibold text-encre">{titre}</span>
        <span className="block text-note text-brume">{detail}</span>
      </span>
      <Switch on={on} label={titre} disabled={!actif} onChange={onChange} />
    </div>
  )
}

/** Chaque ligne a sa couleur (Elisa, 2 déc. : « moins de violet »), celles des gestes du fil : le violet reste au
 *  bouton principal, à ce qui est choisi et à la maison. */
const TEINTES = {
  vert: 'bg-vert-doux text-vert-fonce',
  bleu: 'bg-[#E3EEFB] text-[#2F6FB5]',
  miel: 'bg-[#FDF0D5] text-[#B9770E]',
  corail: 'bg-[#FDE9E1] text-[#D9603A]',
  ardoise: 'bg-[#E9EAF4] text-[#565B8C]',
  violet: 'bg-teinte-doux text-teinte-fonce',
  eteint: 'bg-[#F1EFF6] text-brume',
} as const

/** Où en est mon partage : la pastille (verte : à jour ; grise : arrêté, en pause ou ancien) et sa phrase. Jamais la
 *  couleur seule : la phrase le dit (« Actif… », « Désactivé »). */
function Etat({ frais, texte }: { frais: boolean; texte: string }) {
  return (
    <span className={`flex items-start gap-1.5 text-note ${frais ? 'font-semibold text-vert-fonce' : 'text-brume'}`}>
      <span key={String(frais)} className={`anim-pop mt-[6px] h-[7px] w-[7px] shrink-0 rounded-full ${frais ? 'bg-vert' : 'bg-pale'}`} aria-hidden="true" />
      <span className="min-w-0">{texte}</span>
    </span>
  )
}

const LIGNE = 'flex min-h-[68px] min-w-0 flex-1 items-center gap-2 py-3'
const ACTION = 'presse flex min-h-11 shrink-0 items-center px-2.5 text-corps font-semibold text-teinte'

/** Les deux lignes de « Ma position ». Je partage : la première ouvre les réglages. Je ne partage pas : « Activer »
 *  (la carte, sous le plan, le propose aussi, avec la durée). La seconde ligne n'existe que dans l'appli iPhone, la
 *  seule à suivre appli fermée : un interrupteur (Elisa, 2 déc. : « on doit pouvoir modifier le partage en
 *  arrière-plan ») — coupé, l'iPhone ne suit plus mes déplacements appli fermée ; remis, et si l'iPhone ne l'autorise
 *  pas encore (« Toujours »), il le demande, ou ouvre ses Réglages. */
export function MaPosition({ moi, natif, auto, arriere: voulu, occupe, onReglages, onActiver, onArriere }: {
  moi: Position | null
  /** dans l'appli iPhone */
  natif: boolean
  auto: Autorisation | null
  /** le partage en arrière-plan est voulu (sur ce téléphone) */
  arriere: boolean
  /** on cherche ma position (je viens de toucher « Activer ») */
  occupe: boolean
  onReglages: () => void
  onActiver: () => void
  onArriere: (oui: boolean) => void
}) {
  // en arrière-plan pour de vrai : voulu, et autorisé par l'iPhone (« Toujours »)
  const enArriere = auto === 'toujours' && voulu
  const etat = etatPartage(moi, { natif, autorisation: auto === 'toujours' && !voulu ? 'active' : auto })
  const refusee = natif && auto === 'refusee'
  const arriere = !!moi && natif && (auto === 'active' || auto === 'toujours' || auto === 'refusee')
  return (
    <div className="groupe mx-4 shadow-carte">
      {moi ? (
        <button type="button" onClick={() => (tap(), onReglages())} className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left">
          <Tuile className={`transition-colors duration-300 ${etat.frais ? TEINTES.vert : TEINTES.eteint}`}>
            <LocateFixed size={21} strokeWidth={2.4} />
          </Tuile>
          <span className={`${LIGNE} pr-3 ${arriere ? 'border-b border-trait' : ''}`}>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">Partage de position</span>
              <Etat frais={etat.frais} texte={etat.texte} />
            </span>
            <ChevronRight size={18} className="shrink-0 text-pale" aria-hidden="true" />
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-3 pl-3.5">
          <Tuile className={TEINTES.eteint}>
            <LocateFixed size={21} strokeWidth={2.4} />
          </Tuile>
          <span className={`${LIGNE} pr-1.5`}>
            <span className="min-w-0 flex-1">
              <span className="block text-corps font-semibold">Partage de position</span>
              <span className="block text-note text-brume" role="status">{occupe ? 'Je cherche ta position…' : etat.texte}</span>
            </span>
            <button type="button" onClick={onActiver} disabled={occupe} className={`${ACTION} disabled:opacity-40`} aria-label="Activer le partage de ma position">
              Activer
            </button>
          </span>
        </div>
      )}
      {arriere && (
        <div className="flex items-center gap-3 pl-3.5">
          {refusee ? (
            <Tuile className={TEINTES.corail}>
              <LocateOff size={20} strokeWidth={2.4} />
            </Tuile>
          ) : (
            <Tuile className={TEINTES.violet}>
              <RefreshCw size={20} strokeWidth={2.4} />
            </Tuile>
          )}
          <span className={`${LIGNE} ${refusee ? 'pr-1.5' : 'pr-3.5'}`}>
            <span className="min-w-0 flex-1">
              {/* (un trait d'union qui ne coupe pas : jamais « plan » seul à la ligne) */}
              <span className="block text-corps font-semibold">{refusee ? 'Accès à ta position' : 'Partage en arrière\u2011plan'}</span>
              {/* ce que fait l'interrupteur (où il en est, la première ligne le dit déjà) */}
              <span className="block text-note text-brume">{refusee ? 'Refusé dans les Réglages de l’iPhone' : 'Même quand NIDOO est fermé'}</span>
            </span>
            {!refusee && <Switch on={enArriere} label="Partage en arrière-plan" onChange={onArriere} />}
            {refusee && (
              <a
                href="app-settings:"
                onClick={() => tap()}
                className={ACTION}
                aria-label="Ouvrir les Réglages de l’iPhone pour redonner l’accès à ta position"
              >
                Réglages
              </a>
            )}
          </span>
        </div>
      )}
    </div>
  )
}

/** « Confidentialité et partage › » : le lien discret, en bas de la page et de la feuille des réglages. */
export function LienConfidentialite({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={() => (tap(), onClick())} className={`presse mx-auto flex min-h-11 items-center gap-1.5 px-4 text-sous font-semibold text-brume ${className}`}>
      <ShieldCheck size={16} strokeWidth={2.4} className="shrink-0" aria-hidden="true" />
      Confidentialité et partage
      <ChevronRight size={15} strokeWidth={2.6} className="shrink-0 text-pale" aria-hidden="true" />
    </button>
  )
}

/** Les réglages de mon partage, dans une feuille : l'arrêter et, quand la maison sait les garder, pour combien de
 *  temps, approximative, « Bien arrivé ! » (Elisa, 26 novembre : « la partie géo »). L'interrupteur coupé se voit
 *  tout de suite ; la feuille se referme une fois le partage arrêté, et la page a changé dessous, sans saut. */
export function PartageSheet({ moi: maPosition, ici, reglable, nbEndroits, endroitsPartages, onArreter, onRegler, onConfidentialite, onClose }: {
  /** null : je ne partage plus (je viens d'arrêter ici, ou mon partage est arrivé à son heure) */
  moi: Position | null
  /** celui de nos lieux où je suis */
  ici: Endroit | null
  reglable: boolean
  nbEndroits: number
  endroitsPartages: boolean
  onArreter: () => Promise<boolean>
  onRegler: (r: ReglagesPartage) => void
  onConfidentialite: () => void
  onClose: () => void
}) {
  const maintenant = Date.now()
  const [arret, setArret] = useState(false)
  // le partage arrêté, la feuille reste le temps de le montrer : elle garde ce qu'elle affichait
  const vue = useRef(maPosition)
  if (maPosition) vue.current = maPosition
  const moi = maPosition ?? vue.current
  const arreter = async () => {
    if (arret) return
    setArret(true)
    // (le temps de voir l'interrupteur basculer, même quand la réponse arrive aussitôt)
    const [ok] = await Promise.all([onArreter(), new Promise<void>((fini) => window.setTimeout(fini, 520))])
    if (ok) onClose()
    else setArret(false)
  }
  // mon partage s'est arrêté tout seul (son heure est passée) : plus rien à régler
  const fini = !maPosition && !arret
  useEffect(() => {
    if (fini) onClose()
  }, [fini]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!moi) return null
  return (
    <Sheet title="Partage de position" onClose={onClose}>
      <div className="flex flex-col items-center pb-4 pt-1 text-center">
        <Tuile taille={64} className={`anim-pop transition-colors duration-300 ${arret ? TEINTES.eteint : TEINTES.vert}`}>
          <LocateFixed size={30} strokeWidth={2.2} />
        </Tuile>
        <p className="mt-2.5 text-corps font-semibold" role="status">{arret ? 'Tes proches ne te voient plus' : 'Tes proches te voient sur la carte'}</p>
        {/* (pas d'adresse ici : elle est sur la carte, sous ma tête — Elisa, 30 nov.) */}
        <p className={`mt-0.5 flex max-w-full items-center justify-center gap-1 text-note text-brume transition-opacity duration-200 ${arret ? 'opacity-0' : ''}`}>
          {ici && <IconeEndroit nom={ici.nom} size={14} />}
          <span className="min-w-0 truncate">{ici ? ici.nom : 'Position partagée'} · {ilYA(moi.updated_at, maintenant)}</span>
        </p>
      </div>

      <div className="groupe carte-evt">
        <div className="flex items-center gap-3 py-3 pl-3.5 pr-3">
          <span className="min-w-0 flex-1 text-corps font-semibold">Partager ma position</span>
          <Switch on={!arret} label="Partager ma position" onChange={() => void arreter()} />
        </div>
        {reglable && (
          <div className={`transition-opacity duration-300 ${arret ? 'pointer-events-none opacity-40' : ''}`} aria-hidden={arret || undefined}>
            <div className="border-t border-trait px-3.5 pb-3 pt-2.5">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="text-sous font-semibold text-encre">Pendant</p>
                {moi.jusqua && <p className="text-note font-semibold text-teinte-fonce">{texteJusqua(moi)}</p>}
              </div>
              <ChoixDuree valeur={dureeDe(moi)} onChoix={(d) => onRegler({ jusqua: finDuree(d) })} />
            </div>
            <LigneReglage
              icone={<EyeOff size={17} strokeWidth={2.4} />}
              teinte={TEINTES.ardoise}
              titre="Position approximative"
              detail="Tes proches voient la ville, pas la rue (à 1 km près)."
              on={!!moi.approx}
              onChange={(v) => onRegler({ approx: v })}
            />
            <LigneReglage
              icone={<BellRing size={17} strokeWidth={2.4} />}
              teinte={TEINTES.miel}
              titre={'Bien arrivé\u00a0!'}
              detail={
                moi.approx
                  ? 'Pas avec une position approximative.'
                  : !nbEndroits
                    ? 'Ajoute d’abord un de nos lieux (École, Travail…).'
                    : !endroitsPartages
                      ? 'Quand nos lieux seront partagés avec toute la famille.'
                      : 'Un petit mot à tes proches quand tu arrives à un de nos lieux.'
              }
              on={!!moi.prevenir && !moi.approx}
              actif={!moi.approx && nbEndroits > 0 && endroitsPartages}
              onChange={(v) => onRegler({ prevenir: v })}
            />
          </div>
        )}
      </div>
      <LienConfidentialite onClick={onConfidentialite} className="mt-3" />
    </Sheet>
  )
}

/** Ce qu'on garde, et pour qui (avant : deux lignes en bas de la page). Rien que du vrai : une ligne par personne
 *  dans la base, lisible par sa famille seulement, effacée dès qu'on arrête (supabase/migrations/…_positions.sql). */
export function ConfidentialiteSheet({ reglable, endroitsPartages, onClose }: { reglable: boolean; endroitsPartages: boolean; onClose: () => void }) {
  const points: { icone: ReactNode; teinte: string; titre: string; detail: string }[] = [
    { icone: <Users size={18} strokeWidth={2.4} />, teinte: TEINTES.bleu, titre: 'Seule ta famille te voit', detail: 'Les proches de ta maison NIDOO, et personne d’autre.' },
    { icone: <History size={18} strokeWidth={2.4} />, teinte: TEINTES.miel, titre: 'Ta dernière position, jamais ton trajet', detail: 'Chaque nouvelle position remplace la précédente : NIDOO ne garde aucun historique.' },
    { icone: <Eye size={18} strokeWidth={2.4} />, teinte: TEINTES.vert, titre: 'Ce que voient tes proches', detail: 'Où tu es, depuis quand, et si ta batterie est presque vide.' },
    ...(reglable ? [{ icone: <EyeOff size={18} strokeWidth={2.4} />, teinte: TEINTES.ardoise, titre: 'Pour un temps, ou approximative', detail: 'Une heure, ce soir ou toujours ; précise, ou à 1 km près.' }] : []),
    { icone: <Power size={18} strokeWidth={2.4} />, teinte: TEINTES.corail, titre: 'Tu arrêtes quand tu veux', detail: 'Ta position disparaît de la carte tout de suite.' },
    {
      icone: <House size={18} strokeWidth={2.4} />,
      teinte: TEINTES.violet,
      titre: 'Nos lieux',
      detail: endroitsPartages ? 'Maison, École… : toute la famille les voit et peut les modifier.' : 'Maison, École… : pour l’instant, ils restent sur ce téléphone.',
    },
  ]
  return (
    <Sheet title="Confidentialité et partage" onClose={onClose}>
      <div className="flex flex-col items-center pb-4 pt-1 text-center">
        <Tuile taille={64} className={`anim-pop ${TEINTES.vert}`}>
          <ShieldCheck size={30} strokeWidth={2.2} />
        </Tuile>
        <p className="mt-2.5 font-rond text-titre3">Ta position, ton choix</p>
        <p className="mt-1 max-w-[300px] text-note text-brume">Tu décides de la partager, et tu peux changer d’avis à tout moment.</p>
      </div>
      <ul className="groupe carte-evt">
        {points.map((p, i) => (
          <li key={p.titre} className="flex items-start gap-3 pl-3.5">
            <span className="py-3">
              <Tuile taille={36} className={p.teinte}>{p.icone}</Tuile>
            </span>
            <span className={`min-w-0 flex-1 py-3 pr-3.5 ${i ? 'border-t border-trait' : ''}`}>
              <span className="block text-sous font-semibold text-encre">{p.titre}</span>
              <span className="block text-note text-brume">{p.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
