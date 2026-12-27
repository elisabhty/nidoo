// Plusieurs budgets (Elisa, 27 déc. : « genre budget vacances… on pourra créer des budgets en fait ») : à côté de celui de la maison, chacun
// peut en créer d'autres. Une dépense est dans un seul budget : ce qui est dans « Vacances » n'entame pas le mois de la maison. Les règles
// sont dans la base (20261227170000_plusieurs_budgets.sql) ; ici, leur nom, leur image, et comment on regarde un seul budget à la fois.
import type { Acces } from './accesTaches'
import type { Depense, EtatBudget, ReglageBudget } from './budget'

export type SaisieEnveloppe = { id: string; nom: string; image: string; /** en centièmes ; facultatif */ montant: number | null; /** il repart de zéro chaque mois ; sinon, en tout */ mensuel: boolean; /** null : on n'y touche pas */ acces: Acces | null }
export type Enveloppe = Omit<SaisieEnveloppe, 'acces'> & { acces: Acces; par: string | null; /** je choisis qui le voit, et je peux le supprimer */ regle: boolean; voient: string[]; /** fini, depuis ce jour */ range: string | null; /** tout ce qu'il a coûté, même avant ce qui est lu */ total: number }

/** L'image et les mots qui la choisissent toute seule. Une image inconnue (une appli plus récente) montre la tirelire. */
const IMAGES: { k: string; art?: string; nom: string; mots?: RegExp }[] = [
  { k: 'avion', art: 'picto-vacances', nom: 'Avion', mots: /vacance|voyage|avion|\bvols?\b|holiday|vacation|\btrip\b|travel|vacacion|\bviaje|ferias|viagem|vacanz|viaggi|urlaub|\breise|\bflug/ },
  { k: 'plage', nom: 'Plage', mots: /plage|\bmer\b|\bete\b|camping|beach|seaside|summer|playa|verano|praia|verao|spiaggia|\bmare\b|estate|strand|sommer/ },
  { k: 'montagne', nom: 'Montagne', mots: /montagne|\bski\b|neige|rando|mountain|\bsnow|hik(?:e|ing)|montana|nieve|montanha|\bneve\b|montagna|\bberge?\b|wander/ },
  { k: 'valise', nom: 'Valise', mots: /week[ -]?end|escapade|sejour|colonie|\bcolo\b|getaway|city break|escapada|fuga|gita|ausflug|kurztrip/ },
  { k: 'sapin', nom: 'Sapin de Noël', mots: /\bnoel\b|\bfetes de fin|reveillon|christmas|\bxmas\b|navidad|\bnatal\b|natale|weihnacht/ },
  { k: 'gateau', art: 'picto-gateau', nom: 'Gâteau', mots: /anniv|birthday|cumple|aniversario|compleanno|geburtstag/ },
  { k: 'fete', art: 'picto-fete', nom: 'Fête', mots: /\bfetes?\b|bapteme|communion|\bparty\b|baptism|\bfiesta|bautizo|\bfesta|batizado|battesimo|\bfeier|taufe/ },
  { k: 'cadeau', art: 'picto-cadeau', nom: 'Cadeau', mots: /cadeau|\bgifts?\b|present|regalo|presente|regali|geschenk/ },
  { k: 'alliances', nom: 'Alliances', mots: /mariage|\bpacs\b|wedding|\bboda|casamento|matrimonio|nozze|hochzeit/ },
  { k: 'travaux', nom: 'Travaux', mots: /travaux|renov|bricol|peinture|cuisine|salle de bain|\bdiy\b|reforma|\bobras?\b|\blavori\b|ristruttur|umbau|renovier|handwerk/ },
  { k: 'fauteuil', nom: 'Fauteuil', mots: /meuble|\bdeco|chambre|canape|salon|furniture|mueble|movei|mobili|arredo|mobel|einricht/ },
  { k: 'carton', nom: 'Carton', mots: /demenag|\bmoving\b|mudanza|mudanca|trasloco|umzug/ },
  { k: 'jardin', nom: 'Jardin', mots: /jardin|potager|garden|giardino|garten/ },
  { k: 'voiture', nom: 'Voiture', mots: /voiture|\bauto\b|essence|garage|permis|\bcars?\b|coche|carro|macchina|benzina|fuhrerschein/ },
  { k: 'velo', nom: 'Vélo', mots: /\bvelos?\b|\bbikes?\b|bicycle|bicicleta|\bbici\b|fahrrad/ },
  { k: 'poussette', nom: 'Poussette', mots: /\bbebe\b|naissance|creche|\bnounou|\bbaby|newborn|childcare|guarderia|nacimiento|nascimento|neonato|nascita|\bnido\b|geburt\b|kita\b/ },
  { k: 'cartable', nom: 'Cartable', mots: /rentree|\becole|fournitures|cantine|etudes|school|colegio|escuela|escola|scuola|schul/ },
  { k: 'basket', art: 'picto-activite', nom: 'Basket', mots: /enfants?\b|activite|\bkids?\b|children|\bninos?\b|criancas|bambini|kinder/ },
  { k: 'ballon', nom: 'Ballon', mots: /\bsports?\b|\bfoot|licence|\bjudo|danse|soccer|deporte|\bfutbol|esporte|futebol|calcio|sportverein|fussball/ },
  { k: 'guitare', nom: 'Guitare', mots: /musique|guitare|piano|concert|music|musica|musik|konzert/ },
  { k: 'patte', nom: 'Patte', mots: /\bchats?\b|\bchiens?\b|animal|animaux|veto|croquettes|\bpets?\b|\bcat\b|\bdog\b|mascota|\bperro|\bgato|cachorro|\bcane\b|gatto|haustier|\bhund|katze/ },
  { k: 'vetements', nom: 'Vêtements', mots: /vetement|habits|shopping|soldes|clothes|clothing|\bropa\b|roupa|vestiti|abbigliamento|kleidung|klamotten/ },
  { k: 'assiette', nom: 'Assiette', mots: /resto|restaurant|repas|eating out|comida|refeicao|ristorant|\bcena\b|essen\b/ },
  { k: 'panier', art: 'picto-courses', nom: 'Panier', mots: /courses|marche|grocer|\bcompra\b|mercado|\bspesa\b|einkauf|lebensmittel/ },
  { k: 'roue', art: 'picto-sortie', nom: 'Grande roue', mots: /sorties?|loisir|outings?|leisure|salidas|ocio|passeio|lazer|uscite|tempo libero|freizeit|ausfluge/ },
  { k: 'sante', art: 'courses/pansements', nom: 'Pansements', mots: /sante|dentiste|lunettes|appareil|\bhealth|dentist|\bsalud|saude|salute|gesundheit|zahnarzt/ },
  { k: 'telephone', nom: 'Téléphone', mots: /telephone|abonnement|internet|\bphone|subscription|telefono|suscripci|telemovel|assinatura|abbonament|handy|\babos?\b/ },
  { k: 'tirelire', nom: 'Tirelire', mots: /poche|tirelire|imprevu|pocket money|\bpaga\b|mesada|paghetta|taschengeld/ },
  { k: 'coeur', art: 'picto-coeur', nom: 'Cœur' },
  { k: 'etoile', art: 'picto-etoile', nom: 'Étoile' },
]
export const imagesDeBudget = IMAGES.map(({ k, nom }) => ({ k, nom }))
export const artDuBudget = (k: string | null) => { if (!k) return 'maison-maison'; const x = IMAGES.find((i) => i.k === k) ?? IMAGES.find((i) => i.k === 'tirelire')!; return x.art ?? `budget/${x.k}` }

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
