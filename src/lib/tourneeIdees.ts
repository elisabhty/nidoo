// « Qui veut quoi ? » : ce qu'on propose d'un toucher, dans les six langues (Elisa, 2 janv. : « pouvoir mettre le nom des recettes, et
// petit-déj par exemple cappuccino, expresso, goûter pareil : cookie, LU »). Ce qui est écrit dans une demande est dans la langue de celui
// qui l'envoie ; chacun le relit dans la sienne (tournee.ts). Pas dans les dictionnaires de src/langues : il faut toutes les langues à la fois.
//
// émoji | image (public/art) | français | anglais | espagnol | portugais | italien | allemand
// « # » : un petit titre au-dessus des suivantes. Une ligne qui commence par « - » n'est plus proposée, mais se lit toujours.

export const TITRES = ['Qui veut quoi ?', 'Who wants what?', '¿Quién quiere qué?', 'Quem quer o quê?', 'Chi vuole cosa?', 'Wer möchte was?']

/** Dans l'ordre d'origine : une demande déjà publiée se retrouve à son titre. `art` : Mochi, public/art/mochi. */
export const CARTES: { icone: string; art: string; noms: string[]; courts?: string[]; /** écrits avant le 2 janv. */ anciens?: string[] }[] = [
  { icone: '🍽️', art: 'repas', noms: ['Repas', 'Meal', 'Comida', 'Refeição', 'Pasto', 'Essen'] },
  { icone: '🥤', art: 'boissons', noms: ['Boissons', 'Drinks', 'Bebidas', 'Bebidas', 'Bevande', 'Getränke'] },
  { icone: '🍪', art: 'gouter', noms: ['Goûter', 'Snack', 'Merienda', 'Lanche', 'Merenda', 'Snack'] },
  { icone: '🌅', art: 'petit-dej', noms: ['Petit-déjeuner', 'Breakfast', 'Desayuno', 'Café da manhã', 'Colazione', 'Frühstück'], courts: ['Petit-déj', 'Breakfast', 'Desayuno', 'Café', 'Colazione', 'Frühstück'], anciens: ['Pequeno-almoço'] },
]

export const IDEES = [
  `
# Vite fait|Quick ideas|Algo rápido|Algo rápido|Qualcosa di veloce|Schnell gemacht
🍕|courses/pizza|Pizza|Pizza|Pizza|Pizza|Pizza|Pizza
🍝|courses/pates-bolognaise|Pâtes|Pasta|Pasta|Macarrão|Pasta|Nudeln
🍔|courses/burger|Burger|Burger|Hamburguesa|Hambúrguer|Hamburger|Burger
🥗|courses/salade-cesar|Salade|Salad|Ensalada|Salada|Insalata|Salat
🍜|courses/nouilles|Nouilles|Noodles|Fideos|Yakisoba|Noodles|Asianudeln
🍣|courses/sushi|Sushis|Sushi|Sushi|Sushi|Sushi|Sushi
-🍜|courses/nouilles|Nouilles|Noodles|Fideos|Massa|Noodles|Nudeln
`, `
# Chaud|Hot|Caliente|Quente|Calde|Heiß
☕|plats/BO02|Cappuccino|Cappuccino|Capuchino|Cappuccino|Cappuccino|Cappuccino
☕|plats/BO01|Expresso|Espresso|Expreso|Expresso|Espresso|Espresso
☕|plats/BO03|Café latte|Caffè latte|Café con leche|Café com leite|Caffellatte|Milchkaffee
☕|plats/BO04|Latte macchiato au caramel|Caramel latte macchiato|Latte macchiato con caramelo|Latte macchiato com caramelo|Latte macchiato al caramello|Latte macchiato mit Karamell
☕|plats/D18|Chocolat chaud|Hot chocolate|Chocolate caliente|Chocolate quente|Cioccolata calda|Heiße Schokolade
🍵|courses/the|Thé|Tea|Té|Chá|Tè|Tee
🫖|plats/BO08|Thé à la menthe|Mint tea|Té con menta|Chá de hortelã|Tè alla menta|Minztee
🫖|plats/BO10|Chaï latte|Chai latte|Chai latte|Chai latte|Chai latte|Chai Latte
🍵|plats/BO09|Matcha latte|Matcha latte|Matcha latte|Matcha latte|Matcha latte|Matcha Latte
🌼|courses/infusion|Tisane|Herbal tea|Infusión|Chá de ervas|Tisana|Kräutertee
# Frais|Cold|Frío|Gelado|Fresche|Kalt
🍋|plats/BO11|Citronnade maison|Homemade lemonade|Limonada casera|Limonada caseira|Limonata fatta in casa|Hausgemachte Limonade
🍓|plats/BO12|Smoothie banane-fraise|Strawberry banana smoothie|Batido de plátano y fresa|Smoothie de banana e morango|Frullato banana e fragola|Erdbeer-Bananen-Smoothie
🧊|plats/BO06|Café glacé|Iced coffee|Café con hielo|Café gelado|Caffè freddo|Eiskaffee
🧃|courses/jus-orange|Jus d’orange|Orange juice|Zumo de naranja|Suco de laranja|Succo d’arancia|Orangensaft
🧃|courses/jus-pomme|Jus de pomme|Apple juice|Zumo de manzana|Suco de maçã|Succo di mela|Apfelsaft
🧊|courses/the-glace|Thé glacé|Iced tea|Té helado|Chá gelado|Tè freddo|Eistee
🥤|courses/sirop-menthe|Sirop à l’eau|Cordial|Refresco de sirope|Xarope com água|Acqua e sciroppo|Sirup mit Wasser
💧|courses/eau|Eau|Water|Agua|Água|Acqua|Wasser
-☕|plats/BO01|Café|Coffee|Café|Café|Caffè|Kaffee
-🧃|courses/jus-multifruits|Jus|Juice|Zumo|Sumo|Succo|Saft
`, `
# Les biscuits|Cookies|Galletas|Biscoitos|Biscotti|Kekse
🍪|courses/cookies|Cookie|Cookie|Cookie|Cookie|Cookie|Cookie
🍪|courses/biscuits|Petit LU|Butter biscuit|Galleta de mantequilla|Biscoito de manteiga|Biscotto al burro|Butterkeks
🍪|courses/biscuits-fourres|Prince|Chocolate sandwich cookie|Galleta rellena de chocolate|Biscoito recheado|Biscotto farcito al cioccolato|Doppelkeks
🍪|courses/speculoos|Spéculoos|Speculoos|Speculoos|Speculoos|Speculoos|Spekulatius
🧁|courses/madeleines|Madeleine|Madeleine|Magdalena|Madeleine|Madeleine|Madeleine
🍫|courses/brownie|Brownie|Brownie|Brownie|Brownie|Brownie|Brownie
# Et aussi|And also|Y también|E também|E anche|Und auch
🥞|courses/crepes|Crêpe|Crêpe|Crepe|Crepe|Crêpe|Crêpe
🧇|courses/gaufre|Gaufre|Waffle|Gofre|Waffle|Waffle|Waffel
🍞|courses/pain-au-lait|Pain au lait|Milk roll|Pan de leche|Pão de leite|Panino al latte|Milchbrötchen
🍎|courses/pomme|Pomme|Apple|Manzana|Maçã|Mela|Apfel
🍌|courses/banane|Banane|Banana|Plátano|Banana|Banana|Banane
🍏|courses/compote|Compote|Applesauce|Compota|Purê de maçã|Purea di frutta|Apfelmus
🥛|courses/yaourt|Yaourt|Yogurt|Yogur|Iogurte|Yogurt|Joghurt
☕|plats/D18|Chocolat chaud|Hot chocolate|Chocolate caliente|Chocolate quente|Cioccolata calda|Heiße Schokolade
🥛|plats/BO07|Babyccino|Babyccino|Babyccino|Babyccino|Babyccino|Babyccino
-🍪|courses/cookies|Cookie|Cookie|Galleta|Bolacha|Biscotto|Keks
`, `
# À boire|To drink|Para beber|Para beber|Da bere|Zu trinken
☕|plats/BO02|Cappuccino|Cappuccino|Capuchino|Cappuccino|Cappuccino|Cappuccino
☕|plats/BO01|Expresso|Espresso|Expreso|Expresso|Espresso|Espresso
☕|plats/BO03|Café latte|Caffè latte|Café con leche|Café com leite|Caffellatte|Milchkaffee
☕|plats/D18|Chocolat chaud|Hot chocolate|Chocolate caliente|Chocolate quente|Cioccolata calda|Heiße Schokolade
🍵|courses/the|Thé|Tea|Té|Chá|Tè|Tee
🧃|courses/jus-orange|Jus d’orange|Orange juice|Zumo de naranja|Suco de laranja|Succo d’arancia|Orangensaft
# À manger|To eat|Para comer|Para comer|Da mangiare|Zu essen
🥐|courses/croissant|Croissant|Croissant|Cruasán|Croissant|Cornetto|Croissant
🍫|courses/pain-chocolat|Pain au chocolat|Chocolate croissant|Napolitana de chocolate|Pão de chocolate|Fagottino al cioccolato|Schokocroissant
🥖|courses/baguette|Tartines|Toast|Tostadas|Torradas|Pane e marmellata|Belegte Brote
🥣|courses/cereales|Céréales|Cereal|Cereales|Cereal|Cereali|Cornflakes
🍳|courses/oeufs|Œufs|Eggs|Huevos|Ovos|Uova|Eier
🥞|courses/pancakes|Pancakes|Pancakes|Tortitas|Panquecas|Pancake|Pancakes
🍞|courses/brioche|Brioche|Brioche|Brioche|Brioche|Brioche|Brioche
🥣|courses/muesli|Muesli|Granola|Muesli|Granola|Muesli|Müsli
🍓|courses/panier-fruits|Fruits|Fruit|Fruta|Frutas|Frutta|Obst
-🥣|courses/cereales|Céréales|Cereal|Cereales|Cereais|Cereali|Müsli
`]
