// « Urgences » (Elisa, 3 déc.) : un petit bouton en haut de la Carte, toujours là sans défiler, qui ouvre une feuille.
// En haut, mon adresse à dire aux secours (la première chose que demandent le 15 ou le 18) ; dessous, les numéros,
// chacun appelle d'un toucher (l'iPhone demande de confirmer avant de composer) ; le 114 ouvre Messages, l'adresse
// déjà écrite. L'adresse reste sur ce téléphone : rien ne part à la famille.
import { FlaskConical, LoaderCircle, LocateFixed, MessageCircle, Phone, Siren } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { adresseExacte, coordonnees, phraseSms, type AdresseExacte } from '../lib/adresseExacte'
import { endroitDe } from '../lib/endroits'
import { select, tap } from '../lib/haptic'
import { autorisation, lirePosition, messagePosition, POSITION_DEMO } from '../lib/localisation'
import { useHome } from '../lib/store'
import { afficherNumero } from '../lib/telephone'
import { lienUrgence, libelleUrgence, URGENCES } from '../lib/urgences'
import { IconeEndroit } from './iconeEndroit'
import { Tuile } from './maPosition'
import { Sheet } from './ui'

/** Le petit bouton, en haut à droite de la Carte. */
export function BoutonUrgences({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => (select(), onClick())}
      aria-haspopup="dialog"
      aria-label="Urgences : les numéros, et mon adresse"
      className="presse flex h-9 items-center gap-1.5 rounded-full bg-[#FDE8E8] pl-2.5 pr-3.5 text-sous font-bold text-[#C9252C]"
    >
      <Siren size={17} strokeWidth={2.4} aria-hidden="true" />
      Urgences
    </button>
  )
}

type Ici = AdresseExacte & { lat: number; lon: number; precision: number | null }

/** Où je suis : l'adresse entière (numéro, code postal), un de nos lieux si j'y suis, et les coordonnées. */
function TuEsIci({ onAdresse }: { onAdresse: (a: AdresseExacte | null) => void }) {
  const { state, api } = useHome()
  const [etat, setEtat] = useState<'attente' | 'cherche' | 'ok' | 'erreur'>('attente')
  const [ici, setIci] = useState<Ici | null>(null)
  const [erreur, setErreur] = useState('')
  const vivant = useRef(true)
  useEffect(() => () => void (vivant.current = false), [])
  const chercher = async () => {
    setEtat('cherche')
    try {
      const p = api.mode === 'local' ? POSITION_DEMO : await lirePosition()
      const a = (await adresseExacte(p.lat, p.lon)) ?? { rue: p.lieu ?? null, ville: p.ville ?? null }
      if (!vivant.current) return
      setIci({ ...a, lat: p.lat, lon: p.lon, precision: p.precision ?? null })
      onAdresse(a.rue || a.ville ? a : null)
      setEtat('ok')
    } catch (e) {
      if (!vivant.current) return
      setErreur(messagePosition(e))
      setEtat('erreur')
    }
  }
  // déjà autorisée : elle se cherche toute seule ; sinon, un bouton (l'iPhone demandera la permission)
  useEffect(() => {
    if (api.mode === 'local') return void chercher()
    void autorisation().then((a) => {
      if (a === 'active' || a === 'toujours') void chercher()
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const lieu = ici ? endroitDe({ lat: ici.lat, lon: ici.lon, precision_m: ici.precision }, state.endroits) : null

  return (
    <section className="groupe p-4 shadow-carte" aria-labelledby="urgence-ici" aria-busy={etat === 'cherche'}>
      <div className="flex items-start gap-3">
        <Tuile className="bg-[#E3F1FD] text-[#2F7FD0]">
          <LocateFixed size={21} strokeWidth={2.4} />
        </Tuile>
        <div className="min-w-0 flex-1" aria-live="polite">
          <p id="urgence-ici" className="text-note font-semibold text-brume">Ton adresse, à dire aux secours</p>
          {etat === 'ok' && ici ? (
            <>
              {lieu && (
                <p className="mt-0.5 flex items-center gap-1 text-sous font-semibold text-teinte-fonce">
                  <IconeEndroit nom={lieu.nom} size={14} /> {lieu.nom}
                </p>
              )}
              {ici.rue || ici.ville ? (
                <p className="mt-0.5 break-words text-titre3 font-bold leading-snug text-encre">
                  {ici.rue && <span className="block">{ici.rue}</span>}
                  {ici.ville && <span className={ici.rue ? 'block text-corps font-semibold' : 'block'}>{ici.ville}</span>}
                </p>
              ) : (
                <p className="mt-0.5 text-corps font-semibold text-encre">Pas d’adresse ici : donne ta position.</p>
              )}
              <p className="mt-1 text-note text-brume">
                {coordonnees(ici.lat, ici.lon)}
                {ici.precision != null && ici.precision > 30 && <> · à {Math.round(ici.precision)} m près</>}
              </p>
            </>
          ) : etat === 'cherche' ? (
            <p className="mt-1 flex items-center gap-2 text-corps text-encre">
              <LoaderCircle size={18} className="animate-spin text-teinte motion-reduce:animate-none" aria-hidden="true" /> Je cherche ton adresse…
            </p>
          ) : (
            <>
              {etat === 'erreur' && <p className="mt-1 text-note font-semibold text-peche-fonce">{erreur}</p>}
              <button
                type="button"
                onClick={() => (tap(), void chercher())}
                className="presse mt-2 flex min-h-11 items-center gap-2 rounded-full bg-teinte-doux px-4 text-sous font-bold text-teinte-fonce"
              >
                <LocateFixed size={17} strokeWidth={2.4} aria-hidden="true" /> {etat === 'erreur' ? 'Réessayer' : 'Afficher mon adresse'}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

/** Les numéros, une ligne chacun. */
function ListeUrgences({ sms }: { sms: string | null }) {
  return (
    <div className="groupe mt-4 shadow-carte">
      {URGENCES.map((u, i) => {
        const court = u.numero.length <= 3
        const affiche = afficherNumero(u.numero)
        return (
          <a
            key={u.numero}
            href={lienUrgence(u, sms)}
            onClick={() => tap()}
            aria-label={libelleUrgence(u, affiche)}
            className="presse-ligne flex w-full items-center gap-3 pl-3.5 text-left"
          >
            <span
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] font-rond font-extrabold"
              style={{ background: u.fond, color: u.encre, fontSize: u.numero.length > 2 ? 16 : 19 }}
              aria-hidden="true"
            >
              {court ? u.numero : <FlaskConical size={20} strokeWidth={2.3} />}
            </span>
            <span className={`flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3.5 ${i < URGENCES.length - 1 ? 'border-b border-trait' : ''}`}>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-corps font-semibold">{u.nom}</span>
                <span className="block break-words text-note text-brume">{court ? u.pour : `${affiche} · ${u.pour}`}</span>
              </span>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${u.sms ? 'bg-[#E3EEFB] text-[#2F7FD0]' : 'bg-vert-doux text-vert-fonce'}`} aria-hidden="true">
                {u.sms ? <MessageCircle size={16} strokeWidth={2.5} /> : <Phone size={16} strokeWidth={2.5} />}
              </span>
            </span>
          </a>
        )
      })}
    </div>
  )
}

export function UrgencesSheet({ onClose }: { onClose: () => void }) {
  const [adresse, setAdresse] = useState<AdresseExacte | null>(null)
  return (
    <Sheet title="Urgences" onClose={onClose}>
      <TuEsIci onAdresse={setAdresse} />
      <ListeUrgences sms={phraseSms(adresse)} />
      <p className="mt-2 px-1 text-note text-brume">Le 15, 17, 18, 112 et 114 sont gratuits, 24 h/24.</p>
    </Sheet>
  )
}
