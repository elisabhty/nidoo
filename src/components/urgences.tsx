// Les numéros d'urgence, dans Famille › Mes proches (Elisa, 3 déc.) : chaque ligne appelle d'un toucher (l'iPhone
// demande de confirmer avant de composer), le 114 ouvre Messages.
import { FlaskConical, MessageCircle, Phone } from 'lucide-react'
import { tap } from '../lib/haptic'
import { afficherNumero } from '../lib/telephone'
import { lienUrgence, libelleUrgence, URGENCES } from '../lib/urgences'

export function NumerosUrgence() {
  return (
    <section className="mx-4 mt-6" aria-labelledby="numeros-urgence">
      <h2 id="numeros-urgence" className="mb-2 px-1 font-rond text-titre3">Numéros d’urgence</h2>
      <div className="groupe shadow-carte">
        {URGENCES.map((u, i) => {
          const court = u.numero.length <= 3
          const affiche = afficherNumero(u.numero)
          return (
            <a
              key={u.numero}
              href={lienUrgence(u)}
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
      <p className="mt-2 px-1 text-note text-brume">Le 15, 17, 18, 112 et 114 sont gratuits, 24 h/24.</p>
    </section>
  )
}
