import type { Drawing, Thought } from './types'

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
