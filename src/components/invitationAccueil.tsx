import { Baby, Check, ChevronRight, Copy, UserRoundPlus } from 'lucide-react'
import { LettresCode, useCopie } from './copie'

export function InvitationAccueil({ code, onInviter, onPetit }: { code: string | null; onInviter: () => void; onPetit: () => void }) {
  const { copie, vague, copier } = useCopie()
  return (
    <section className="maison-carte mx-4 mt-4" aria-labelledby="premiers-proches">
      <header className="flex items-center gap-3 px-3.5 pb-1 pt-3.5">
        <span className="maison-icone maison-icone-lavande" aria-hidden="true"><UserRoundPlus size={20} /></span>
        <div className="min-w-0">
          <h2 id="premiers-proches" className="font-rond text-titre3 leading-tight">Invite tes proches</h2>
          <p className="mt-0.5 text-note text-brume">Partage la maison avec ta famille.</p>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
        <button type="button" onClick={onInviter} className="presse min-h-11 rounded-xl bg-teinte-doux px-3 text-note font-extrabold text-teinte-fonce">
          Inviter mes proches
        </button>
        {code && (
          <button type="button" onClick={(e) => void copier(code, e.currentTarget)} className="presse flex min-h-11 items-center gap-2 rounded-xl px-2 text-note font-bold text-brume" aria-label={copie ? 'Code copié' : `Copier le code d’invitation ${code}`}>
            {copie ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {copie ? 'Code copié' : <LettresCode code={code} vague={vague} className="font-rond tracking-[0.12em] text-encre" />}
          </button>
        )}
      </div>
      <button type="button" onClick={onPetit} className="maison-ligne presse w-full border-t border-trait">
        <span className="maison-icone maison-icone-peche" aria-hidden="true"><Baby size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sous font-extrabold leading-snug">Ajouter un proche sans téléphone</span>
          <span className="mt-0.5 block text-note text-brume">Un bébé, un enfant, un grand-parent…</span>
        </span>
        <ChevronRight size={17} className="shrink-0 text-brume" aria-hidden="true" />
      </button>
    </section>
  )
}
