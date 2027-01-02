import type { Langue } from '../langues/moteur'

// Le titre reste lisible dans les notifications et sur les anciennes versions.
// Seules les propositions intégrées changent de langue. Le texte libre reste tel quel.
const langues: Langue[] = ['fr','en','es','pt','it','de']
const titres = ['Qui veut quoi ?', 'Who wants what?', '¿Quién quiere qué?', 'Quem quer o quê?', 'Chi vuole cosa?', 'Wer möchte was?']
const cartes = [
  ['🍽️','Repas','Meal','Comida','Refeição','Pasto','Essen'],
  ['🥤','Boissons','Drinks','Bebidas','Bebidas','Bevande','Getränke'],
  ['🍪','Goûter','Snack','Merienda','Lanche','Merenda','Snack'],
  ['🌅','Petit-déjeuner','Breakfast','Desayuno','Pequeno-almoço','Colazione','Frühstück'],
]
const menus = [
  ['🍕 Pizza|🥗 Salade|🍜 Nouilles','🍕 Pizza|🥗 Salad|🍜 Noodles','🍕 Pizza|🥗 Ensalada|🍜 Fideos','🍕 Pizza|🥗 Salada|🍜 Massa','🍕 Pizza|🥗 Insalata|🍜 Noodles','🍕 Pizza|🥗 Salat|🍜 Nudeln'],
  ['☕ Café|🍵 Thé|🧃 Jus','☕ Coffee|🍵 Tea|🧃 Juice','☕ Café|🍵 Té|🧃 Zumo','☕ Café|🍵 Chá|🧃 Sumo','☕ Caffè|🍵 Tè|🧃 Succo','☕ Kaffee|🍵 Tee|🧃 Saft'],
  ['🍎 Pomme|🍪 Cookie|🍌 Banane','🍎 Apple|🍪 Cookie|🍌 Banana','🍎 Manzana|🍪 Galleta|🍌 Plátano','🍎 Maçã|🍪 Bolacha|🍌 Banana','🍎 Mela|🍪 Biscotto|🍌 Banana','🍎 Apfel|🍪 Keks|🍌 Banane'],
  ['🥐 Croissant|🥣 Céréales|🍳 Œufs','🥐 Croissant|🥣 Cereal|🍳 Eggs','🥐 Cruasán|🥣 Cereales|🍳 Huevos','🥐 Croissant|🥣 Cereais|🍳 Ovos','🥐 Cornetto|🥣 Cereali|🍳 Uova','🥐 Croissant|🥣 Müsli|🍳 Eier'],
]
export function tournee(lang: Langue) {
  const i = langues.indexOf(lang)
  const titre = titres[i]
  const types = cartes.map(([icone,...noms], k) => ({
    icone, nom: noms[i], question: icone+' '+noms[i]+' · '+titre, choix: menus[k][i].split('|'),
  }))
  return { titre, types, i }
}
const questions = new Map(langues.flatMap(l => tournee(l).types.map((t,k) => [t.question, { k, choix:t.choix }] as const)))
export function lireTournee(body: string | null, lang: Langue) {
  const original = questions.get(body ?? '')
  if (!original) return null
  const type = tournee(lang).types[original.k]
  return { ...type, traduire: (s: string) => type.choix[original.choix.indexOf(s)] ?? s }
}

/** Une demande par page, sélection ancrée sur son identifiant même si un proche en publie une autre. */
export function pageTournee<T extends { id: string }>(demandes: readonly T[], id: string | null) {
  const index = Math.max(0, demandes.findIndex(m => m.id === id))
  return { index, actuelle: demandes[index] ?? null, recente: demandes[index - 1] ?? null, ancienne: demandes[index + 1] ?? null }
}
