// « Dessine et devine » dans la langue de chacun (Elisa, 27 déc.) : la base tire un mot français, chacun le voit dans sa langue, et
// ce qu'il propose repart en français. Papa dessine « Katze », Léa devine « chat ». Les mots : src/langues/textes/dessin.tsv.
import { bonneReponse } from '../lib/parties'
import { langue, sens } from './parole'

/** Les mots de la base (private.mots_dessin, 0019_jeux_famille.sql). */
export const MOTS_DESSIN = 'chat,chien,maison,soleil,arbre,fleur,voiture,bateau,avion,poisson,lune,étoile,gâteau,pomme,banane,lunettes,parapluie,nuage,montagne,vélo,train,oiseau,papillon,escargot,tortue,lapin,cochon,vache,cheval,éléphant,girafe,serpent,araignée,crocodile,pingouin,baleine,guitare,piano,ballon,chapeau,chaussure,robe,clé,livre,crayon,ciseaux,téléphone,ordinateur,télévision,lampe,bougie,cadeau,sapin,glace,pizza,carotte,fraise,cerise,champignon,château,fusée,robot,fantôme,couronne,bouteille,tasse,fourchette,échelle,pont,phare,pluie,neige,volcan,cactus,palmier,plage,tente,lit,chaise,horloge,cœur,ancre,drapeau,dragon,sirène,licorne,dinosaure,abeille,coccinelle,hibou,souris,canard,poule,mouton,requin,pieuvre,crabe,citrouille,bonbon,sucette,œuf,fromage,baguette,valise,cerf-volant,arc-en-ciel,bonhomme de neige,tracteur,camion,hélicoptère'.split(',')
const CONNUS = new Set(MOTS_DESSIN)

/** Le mot, dans la langue de l'appli ; ce que quelqu'un a tapé d'autre reste tel quel. */
export const motDessine = (mot: string): string => (CONNUS.has(mot) ? sens(mot, 'dessin') : mot)
/** Ce qu'on propose, en français pour la base : « cat » part « chat ». Inconnu : tel quel. */
export function enMotFrancais(essai: string): string {
  if (langue() === 'fr' || CONNUS.has(essai.trim().toLowerCase())) return essai
  return MOTS_DESSIN.find((m) => bonneReponse(essai, sens(m, 'dessin'))) ?? essai
}
