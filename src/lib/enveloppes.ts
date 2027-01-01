// Plusieurs budgets (Elisa, 27 déc. : « genre budget vacances… on pourra créer des budgets en fait ») : à côté de celui de la maison, chacun
// peut en créer d'autres. Une dépense est dans un seul budget : ce qui est dans « Vacances » n'entame pas le mois de la maison. Les règles
// sont dans la base (20261227170000_plusieurs_budgets.sql) ; ici, leur nom, leur image, et comment on regarde un seul budget à la fois.
import type { Acces } from './accesTaches'
import type { Depense, EtatBudget, ReglageBudget } from './budget'

export type SaisieEnveloppe = { id: string; nom: string; image: string; /** en centièmes ; facultatif */ montant: number | null; /** il repart de zéro chaque mois ; sinon, en tout */ mensuel: boolean; /** null : on n'y touche pas */ acces: Acces | null }
export type Enveloppe = Omit<SaisieEnveloppe, 'acces'> & { acces: Acces; par: string | null; /** je choisis qui le voit, et je peux le supprimer */ regle: boolean; voient: string[]; /** fini, depuis ce jour */ range: string | null; /** tout ce qu'il a coûté, même avant ce qui est lu */ total: number }

/** L'image et les mots qui la choisissent toute seule. Une image inconnue (une appli plus récente) montre la tirelire. */
const IMAGES: { k: string; /** public/art/mochi (2 janv. : Mochi en situation, à la place des objets) */ art: string; nom: string; mots?: RegExp }[] = [
  { k: 'avion', art: 'vacances', nom: 'Vacances', mots: /vacance|voyage|avion|\bvols?\b|holiday|vacation|\btrip\b|travel|vacacion|\bviaje|ferias|viagem|vacanz|viaggi|urlaub|\breise|\bflug/ },
  { k: 'plage', art: 'plage', nom: 'Plage', mots: /plage|\bmer\b|\bete\b|camping|beach|seaside|summer|playa|verano|praia|verao|spiaggia|\bmare\b|estate|strand|sommer/ },
  { k: 'montagne', art: 'neige', nom: 'Montagne', mots: /montagne|\bski\b|neige|rando|mountain|\bsnow|hik(?:e|ing)|montana|nieve|montanha|\bneve\b|montagna|\bberge?\b|wander/ },
  { k: 'valise', art: 'valise', nom: 'Valise', mots: /week[ -]?end|escapade|sejour|colonie|\bcolo\b|getaway|city break|escapada|fuga|gita|ausflug|kurztrip/ },
  { k: 'sapin', art: 'noel', nom: 'Noël', mots: /\bnoel\b|\bfetes de fin|reveillon|christmas|\bxmas\b|navidad|\bnatal\b|natale|weihnacht/ },
  { k: 'gateau', art: 'anniversaire', nom: 'Anniversaire', mots: /anniv|birthday|cumple|aniversario|compleanno|geburtstag/ },
  { k: 'fete', art: 'fetes', nom: 'Fêtes', mots: /\bfetes?\b|bapteme|communion|\bparty\b|baptism|\bfiesta|bautizo|\bfesta|batizado|battesimo|\bfeier|taufe/ },
  { k: 'cadeau', art: 'cadeaux', nom: 'Cadeaux', mots: /cadeau|\bgifts?\b|present|regalo|presente|regali|geschenk/ },
  { k: 'alliances', art: 'mariage', nom: 'Mariage', mots: /mariage|\bpacs\b|wedding|\bboda|casamento|matrimonio|nozze|hochzeit/ },
  { k: 'travaux', art: 'travaux', nom: 'Travaux', mots: /travaux|renov|bricol|peinture|cuisine|salle de bain|\bdiy\b|reforma|\bobras?\b|\blavori\b|ristruttur|umbau|renovier|handwerk/ },
  { k: 'fauteuil', art: 'deco', nom: 'Déco', mots: /meuble|\bdeco|chambre|canape|salon|furniture|mueble|movei|mobili|arredo|mobel|einricht/ },
  { k: 'carton', art: 'demenagement', nom: 'Déménagement', mots: /demenag|\bmoving\b|mudanza|mudanca|trasloco|umzug/ },
  { k: 'jardin', art: 'jardin', nom: 'Jardin', mots: /jardin|potager|garden|giardino|garten/ },
  { k: 'voiture', art: 'voiture', nom: 'Voiture', mots: /voiture|\bauto\b|essence|garage|permis|\bcars?\b|coche|carro|macchina|benzina|fuhrerschein/ },
  { k: 'velo', art: 'velo', nom: 'Vélo', mots: /\bvelos?\b|\bbikes?\b|bicycle|bicicleta|\bbici\b|fahrrad/ },
  { k: 'poussette', art: 'bebe', nom: 'Bébé', mots: /\bbebe\b|naissance|creche|\bnounou|\bbaby|newborn|childcare|guarderia|nacimiento|nascimento|neonato|nascita|\bnido\b|geburt\b|kita\b/ },
  { k: 'cartable', art: 'ecole', nom: 'École', mots: /rentree|\becole|fournitures|cantine|etudes|school|colegio|escuela|escola|scuola|schul/ },
  { k: 'basket', art: 'enfants', nom: 'Enfants', mots: /enfants?\b|activite|\bkids?\b|children|\bninos?\b|criancas|bambini|kinder/ },
  { k: 'ballon', art: 'sport', nom: 'Sport', mots: /\bsports?\b|\bfoot|licence|\bjudo|danse|soccer|deporte|\bfutbol|esporte|futebol|calcio|sportverein|fussball/ },
  { k: 'guitare', art: 'musique', nom: 'Musique', mots: /musique|guitare|piano|concert|music|musica|musik|konzert/ },
  { k: 'patte', art: 'animaux', nom: 'Animaux', mots: /\bchats?\b|\bchiens?\b|animal|animaux|veto|croquettes|\bpets?\b|\bcat\b|\bdog\b|mascota|\bperro|\bgato|cachorro|\bcane\b|gatto|haustier|\bhund|katze/ },
  { k: 'vetements', art: 'shopping', nom: 'Shopping', mots: /vetement|habits|shopping|soldes|clothes|clothing|\bropa\b|roupa|vestiti|abbigliamento|kleidung|klamotten/ },
  { k: 'assiette', art: 'resto', nom: 'Restos', mots: /resto|restaurant|repas|eating out|comida|refeicao|ristorant|\bcena\b|essen\b/ },
  { k: 'panier', art: 'courses', nom: 'Courses', mots: /courses|marche|grocer|\bcompra\b|mercado|\bspesa\b|einkauf|lebensmittel/ },
  { k: 'roue', art: 'sorties', nom: 'Sorties', mots: /sorties?|loisir|outings?|leisure|salidas|ocio|passeio|lazer|uscite|tempo libero|freizeit|ausfluge/ },
  { k: 'sante', art: 'sante', nom: 'Santé', mots: /sante|dentiste|lunettes|appareil|\bhealth|dentist|\bsalud|saude|salute|gesundheit|zahnarzt/ },
  { k: 'telephone', art: 'telephone', nom: 'Téléphone', mots: /telephone|internet|\bphone|telefono|telemovel|handy/ },
  { k: 'tirelire', art: 'epargne', nom: 'Épargne', mots: /poche|tirelire|imprevu|epargne|economies|savings|\bahorro|poupanca|risparmi|\bspar(?:en|buch|schwein)|pocket money|\bpaga\b|mesada|paghetta|taschengeld/ },
  { k: 'coeur', art: 'dons', nom: 'Solidarité' },
  { k: 'etoile', art: 'champion', nom: 'Champion' },
  // (2 janv. : « il en faudrait beaucoup plus ») ; un téléphone pas encore à jour montre la tirelire
  { k: 'loisirs', art: 'loisirs', nom: 'Loisirs', mots: /\bjeux?\b|console|gaming|videojuego|videogioc|videospiel|\bhobb/ },
  { k: 'livres', art: 'livres', nom: 'Livres', mots: /\blivres?\b|lecture|\bbooks?\b|\blibros?\b|\blivros?\b|\blibri\b|\bbucher/ },
  { k: 'hightech', art: 'hightech', nom: 'High-tech', mots: /ordinateur|high.?tech|\btele\b|tablette|computer|laptop|ordenador|computador/ },
  { k: 'beaute', art: 'beaute', nom: 'Beauté', mots: /beaute|coiffeur|\bcils\b|ongles|beauty|belleza|beleza|bellezza|friseur|kosmetik/ },
  { k: 'bijoux', art: 'bijoux', nom: 'Bijoux', mots: /bijou|\bmontre\b|jewel|\bjoyas?\b|\bjoias?\b|gioiell|schmuck/ },
  { k: 'cuisine', art: 'cuisine', nom: 'Cuisine', mots: /ustensile|robot|thermomix/ },
  { k: 'art', art: 'art', nom: 'Art', mots: /\barts?\b|dessin|peintre|kunst/ },
  { k: 'photo', art: 'photo', nom: 'Photo', mots: /photo|\bfotos?\b/ },
  { k: 'repas', art: 'repas', nom: 'Repas en famille' },
  { k: 'logement', art: 'logement', nom: 'Logement', mots: /loyer|logement|\bappart|\brent\b|alquiler|aluguel|affitto|\bmiete/ },
  { k: 'energie', art: 'energie', nom: 'Énergie', mots: /electricite|\bgaz\b|chauffage|energi|energy|\bluz\b|\bstrom\b/ },
  { k: 'menage', art: 'menage', nom: 'Ménage', mots: /menage|cleaning|limpieza|limpeza|pulizie|\bputz/ },
  { k: 'transports', art: 'transports', nom: 'Transports', mots: /transport|\btrain\b|metro|navigo|trasporti|\bbahn\b/ },
  { k: 'carburant', art: 'carburant', nom: 'Carburant', mots: /carburant|gasoil|diesel|\bfuel\b|gasolina|kraftstoff/ },
  { k: 'abonnements', art: 'abonnements', nom: 'Abonnements', mots: /abonnement|netflix|streaming|subscription|suscripci|assinatura|abbonament|\babos?\b/ },
  { k: 'assurances', art: 'assurances', nom: 'Assurances', mots: /assurance|mutuelle|insurance|\bseguros?\b|assicuraz|versicherung/ },
  { k: 'banque', art: 'banque', nom: 'Banque', mots: /banque|\bcredit|\bpret\b|\bloan|\bprestamo|emprestimo|prestito|kredit/ },
  { k: 'impots', art: 'impots', nom: 'Impôts', mots: /\bimpots?\b|\btax(?:es)?\b|impuesto|imposto|\btasse\b|steuer/ },
  { k: 'papiers', art: 'papiers', nom: 'Papiers', mots: /papiers|demarche|passeport|paperwork|papeleo/ },
  { k: 'travail', art: 'travail', nom: 'Travail', mots: /travail|boulot|freelance|\bwork\b|trabajo|trabalho|\blavoro\b|\barbeit/ },
  { k: 'quotidien', art: 'quotidien', nom: 'Quotidien' },
  { k: 'autres', art: 'autres', nom: 'Autres' },
]
export const imagesDeBudget = IMAGES.map(({ k, nom }) => ({ k, nom }))
export const artDuBudget = (k: string | null) => `mochi/${!k ? 'logement' : (IMAGES.find((i) => i.k === k) ?? IMAGES.find((i) => i.k === 'tirelire')!).art}`

const plat = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
/** « Vacances au ski » : la montagne ; ce qui précise passe avant « vacances ». Rien de reconnu : null. */
export function imageDuNom(nom: string): string | null {
  const t = plat(nom), l = IMAGES.filter((i) => i.mots?.test(t)).map((i) => i.k)
  return l.find((k) => k !== 'avion') ?? l[0] ?? null
}

/** Ce qu'on propose d'un toucher. En décembre, Noël d'abord ; à la fin de l'été, la rentrée. */
export function idees(auj: string): { nom: string; image: string }[] {
  const mois = Number(auj.slice(5, 7)), l = [['Vacances', 'avion'], ['Noël', 'sapin'], ['Travaux', 'travaux'], ['Anniversaire', 'gateau'], ['Rentrée', 'cartable'], ['Bébé', 'poussette'], ['Voiture', 'voiture'], ['Mariage', 'alliances'], ['Argent de poche', 'tirelire']].map(([nom, image]) => ({ nom, image }))
  const premier = mois >= 10 && mois <= 12 ? 'sapin' : mois === 8 || mois === 9 ? 'cartable' : null
  return premier ? [...l.filter((x) => x.image === premier), ...l.filter((x) => x.image !== premier)] : l
}
export const NOM_MAX = 30

/** Un seul budget (null : la maison), comme s'il n'y avait que lui : les écrans qui savent montrer la maison savent montrer les autres. */
export function vuDans(e: EtatBudget, id: string | null): EtatBudget {
  const depenses = e.depenses.filter((d) => (d.enveloppe ?? null) === id)
  if (!id) return { ...e, depenses }
  const x = e.autres?.find((y) => y.id === id)
  const budget: ReglageBudget | null = x ? { repere: x.montant, par: x.par, regle: x.regle, acces: x.acces } : null
  return { ...e, ouvert: !!x, voient: x?.voient ?? [], budget, depenses }
}
/** Ce qu'il a coûté : ce mois-ci s'il est au mois, en tout sinon. Rien de « moi uniquement ». */
export const depenseDans = (l: readonly Depense[], x: Pick<Enveloppe, 'id' | 'mensuel'>, mois: string) =>
  l.reduce((s, d) => s + (d.enveloppe === x.id && !d.prive && (!x.mensuel || d.jour.startsWith(mois)) ? d.total : 0), 0)
