import type { Drawing, Member, Thought } from './types'

/** À qui envoyer une attention : mes proches qui ont Nidoo sur leur téléphone. Un enfant (ou un aîné) sans téléphone ne la
 *  recevrait jamais (Elisa, 24 déc. : « on ne peut pas lui envoyer d'attention, donc enlève »). */
export const joignables = (membres: Member[], moi: string) => membres.filter((m) => m.id !== moi && !!m.user_id)

type Attention = { kind: 'geste'; item: Thought } | { kind: 'dessin'; item: Drawing }

/** Les dessins fournis sont déjà filtrés par la maison et les lectures locales. */
export function attentionsEnAttente(gestes: Thought[], dessins: Drawing[], membre: string, dessinPrioritaire?: string): Attention[] {
  const attentions: Attention[] = [
    ...gestes.filter((t) => t.to_member === membre && !t.seen_at).map((item) => ({ kind: 'geste' as const, item })),
    ...dessins.map((item) => ({ kind: 'dessin' as const, item })),
  ]
  attentions.sort((a, b) => a.item.created_at.localeCompare(b.item.created_at))
  const position = dessinPrioritaire ? attentions.findIndex((a) => a.kind === 'dessin' && a.item.id === dessinPrioritaire) : -1
  if (position > 0) {
    const [dessin] = attentions.splice(position, 1)
    attentions.unshift(dessin)
  }
  return attentions
}
