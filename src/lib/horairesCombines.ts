/** Première entrée et dernière sortie, sans compter les pauses comme des cours. */
export function bornesParPersonne<T extends { m: { id: string }; c: { debut: string; fin: string } }>(lignes: T[]) {
  const parId = new Map<string, { m: T['m']; debut: string; fin: string }>()
  for (const { m, c } of lignes) {
    const plage = parId.get(m.id)
    if (!plage) parId.set(m.id, { m, debut: c.debut, fin: c.fin })
    else {
      if (c.debut < plage.debut) plage.debut = c.debut
      if (c.fin > plage.fin) plage.fin = c.fin
    }
  }
  return [...parId.values()].sort((a, b) => a.debut.localeCompare(b.debut) || a.fin.localeCompare(b.fin))
}
