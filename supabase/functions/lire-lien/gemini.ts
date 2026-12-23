// NIDOO — « lire-lien » : les consignes données à Gemini et la lecture de ses réponses. Séparé d'index.ts le 23 déc.
// (rien n'y a changé).
import { aGemini, appelGemini } from './acces.ts'
import { propre } from './reseau.ts'

export type Pour = 'courses' | 'wishlist'
export type Article = { nom: string; qte: string }
export type Cadeau = { nom: string; prix: string }
/** devine : les ingrédients habituels du plat nommé (la vidéo ne les donne pas) — l'appli invite à vérifier. */
export type Resultat = { pour: Pour | 'rien'; titre: string; site: string; lien: string; image: string | null; articles: Article[]; cadeaux: Cadeau[]; via: 'ia' | 'page'; devine?: boolean }

// ───── Gemini : une liste propre, comme on l'écrirait à la main ─────
// les légendes TikTok et Instagram s'écrivent souvent sans accents, ou en capitales (« MARCHE DE NOEL ») : Nidoo les
// rétablit (Elisa, 21 déc. : « corrige les accents quand c'est un import TikTok, Insta… »)
export const FRANCAIS_PROPRE = `Écris toujours en bon français : remets les accents et les majuscules justes qui manquent souvent dans
les légendes (« MARCHE DE NOEL DE LA VILLETTE » → « Marché de Noël de la Villette », « avenue Jean-Jaures » → « avenue
Jean-Jaurès », « Creperie du chateau » → « Crêperie du Château »). Un nom de marque ou un nom étranger reste tel qu'il
s'écrit (« Big Mamma », « Five Guys »).`
export const CONSIGNE = `Tu aides une famille française à remplir sa liste de courses et sa liste de cadeaux (wishlist), à partir d'une page web : une recette, une vidéo TikTok, Instagram ou YouTube (sa légende, sa description), un article de blog ou une fiche produit.

Décide ce que la page permet :
- "courses" si on peut y lire une recette ou des ingrédients à acheter. Dans "articles", liste les ingrédients à acheter, un par élément :
  • "nom" : court, comme sur une liste de courses, en français, une majuscule, sans article ni détail de préparation (« Farine », « Œufs », « Crème fraîche épaisse », « Parmesan », « Citron vert », « Huile d'olive »).
  • "qte" : la quantité de la recette, simple (« 500 g », « 20 cl », « 3 », « 1 botte », « 2 c. à soupe ») ou "" si la page n'en dit rien. Les mesures américaines (cups, tbsp, tsp, oz, lb) deviennent des mesures françaises (g, cl, c. à soupe, c. à café).
  • N'invente rien qui ne soit pas dans la page. Pas d'ustensiles, pas d'eau du robinet. Regroupe les doublons (en additionnant les quantités quand c'est possible). Garde l'ordre de la recette.
  • Seule exception : une vidéo (ou un article) qui nomme clairement un plat sans en donner les ingrédients. Donne alors les ingrédients habituels de ce plat, sans quantités, et mets "devine" à true. Sinon "devine" vaut false.
- "wishlist" si la page présente un objet à acheter ou à offrir (un produit, une idée cadeau). Dans "cadeaux", le ou les produits : "nom" clair et court (marque et modèle si on les connaît, coloris seulement si confirmé ; retire les suffixes de boutique et répétitions comme « chaussures unisexe »), "prix" en euros comme « 29,99 € », ou "" si absent ou incertain.
- "rien" sinon (ou si la page est vide, bloquée, ou demande de se connecter).

"titre" : le nom de la recette ou du produit, court (60 caractères au plus), en français si possible, sans hashtag ni émoji.
${FRANCAIS_PROPRE}`

export const SCHEMA = {
  type: 'OBJECT',
  properties: {
    pour: { type: 'STRING', enum: ['courses', 'wishlist', 'rien'] },
    titre: { type: 'STRING' },
    devine: { type: 'BOOLEAN' },
    articles: { type: 'ARRAY', items: { type: 'OBJECT', properties: { nom: { type: 'STRING' }, qte: { type: 'STRING' } }, required: ['nom', 'qte'] } },
    cadeaux: { type: 'ARRAY', items: { type: 'OBJECT', properties: { nom: { type: 'STRING' }, prix: { type: 'STRING' } }, required: ['nom', 'prix'] } },
  },
  required: ['pour', 'titre', 'devine', 'articles', 'cadeaux'],
}
// les modèles changent : on essaie dans l'ordre, et on passe au suivant s'il est retiré (404) ou surchargé (429, 503)
export const MODELES = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash', 'gemini-flash-latest']

export async function demanderGemini(contexte: string, prefere: Pour): Promise<{ pour: Pour | 'rien'; titre: string; devine: boolean; articles: Article[]; cadeaux: Cadeau[] } | null> {
  if (!(await aGemini())) return null
  const requete = (reflechir: boolean) =>
    JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${CONSIGNE}\n\n(Si les deux sont possibles, préfère « ${prefere} ».)\n\n--- LA PAGE ---\n${contexte}` }] }],
      // une extraction, pas un raisonnement : le moins de réflexion possible, pour répondre vite
      generationConfig: { temperature: 0.2, maxOutputTokens: 4096, responseMimeType: 'application/json', responseSchema: SCHEMA, ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
    })
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const corps = requete(reflechir)
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 12000)
    try {
      const r = await appelGemini(modele, corps, ctrl.signal)
      if (!r) return null
      if (!r.ok) {
        const pourquoi = (await r.text().catch(() => '')).slice(0, 300)
        console.error('Gemini', modele, r.status, pourquoi)
        // un réglage que ce modèle ne connaît pas (la réflexion) : le même modèle, sans lui
        if (r.status === 400 && !reflechir && /thinking/i.test(pourquoi)) {
          reflechir = true
          n--
          continue
        }
        if (r.status === 400 || r.status === 401 || r.status === 403) return null
        continue // 404 (modèle retiré), 429 (quota), 5xx : on essaie le suivant
      }
      const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      const texte = d.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
      const v = JSON.parse(texte) as { pour?: string; titre?: string; devine?: boolean; articles?: Article[]; cadeaux?: Cadeau[] }
      const pour = v.pour === 'courses' || v.pour === 'wishlist' ? v.pour : 'rien'
      return {
        pour,
        titre: propre(v.titre, 80),
        devine: v.devine === true,
        articles: (v.articles ?? []).map((a) => ({ nom: propre(a.nom, 70), qte: propre(a.qte, 24) })).filter((a) => a.nom).slice(0, 40),
        cadeaux: (v.cadeaux ?? []).map((c) => ({ nom: propre(c.nom, 100), prix: propre(c.prix, 30) })).filter((c) => c.nom).slice(0, 10),
      }
    } catch (e) {
      console.error('Gemini', modele, String(e))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}

// ───── Une recette complète (le mode « recette ») ─────
export const UNITES = ['g', 'kg', 'cl', 'ml', 'l', 'pce', 'tranche', 'gousse', 'botte', 'rouleau', 'boule', 'pot', 'cas', 'cac', 'aucune']
export const CONSIGNE_RECETTE = `Tu aides une famille française à garder une recette dans son application de cuisine, à partir d'une page web
(un site de recettes, la légende d'une vidéo TikTok, Instagram ou YouTube) ou d'un texte collé à la main.

"assez" : true seulement si on peut vraiment cuisiner le plat avec ce qui est écrit (des ingrédients ET une façon de
faire, même courte). Une légende du genre « recette en vidéo 👇 » ou un simple titre : false (le reste n'a alors pas
d'importance). N'invente jamais d'ingrédient ni d'étape absents du texte ; tu peux seulement compléter une évidence
(« sel, poivre »).

"titre" : le nom du plat, court (50 caractères au plus), en français, une majuscule, sans hashtag ni émoji.
"emoji" : un seul émoji qui représente le plat.
"cat" : "quotidien" (plat de tous les jours), "weekend" (plat qui prend du temps), "entree" (entrée, apéro, salade,
soupe), "dessert" (dessert, gâteau, goûter, boisson sucrée) ou "fete" (plat de fête).
"plat" : true pour ce qui se fait en un plat entier qu'on partage (gâteau, tarte, quiche, cake, pizza, lasagnes au
plat) ; false pour ce qui se sert à l'assiette (pâtes, curry, salade, soupe…).
"parts" : pour combien de personnes (ou de parts) sont les quantités du texte ; 4 si le texte ne le dit pas.
"minutes" : le temps total, cuisson comprise. "difficulte" : "facile" ou "moyen".
"ingredients" : dans l'ordre de la recette, un par élément :
  • "nom" : comme sur une liste de courses, une majuscule, sans article (« Farine », « Œufs », « Crème fraîche
    épaisse », « Citron vert », « Huile d'olive ») ;
  • "qty" et "unit" : la quantité du texte pour "parts" personnes ; unit parmi g, kg, cl, ml, l, pce (à la pièce),
    tranche, gousse, botte, rouleau, boule, pot, cas (cuillère à soupe), cac (cuillère à café) ; les mesures
    américaines (cups, tbsp, tsp, oz, lb) deviennent g, cl, cas ou cac ; qty 0 et unit "aucune" si le texte n'en dit rien ;
  • "placard" : true pour ce qu'on a d'habitude chez soi (sel, poivre, huile, sucre, farine, épices, levure).
"etapes" : 3 à 12 étapes, chacune une seule action claire, au tutoiement et à l'impératif, comme « Fais revenir
l'oignon 5 min dans l'huile d'olive. » ou « Préchauffe le four à 180 °C. ». Chaque cuisson ou attente se dit avec
l'un de ces verbes, suivi de sa durée en chiffres, en « min » ou en « h » : « fais cuire 25 min au four », « fais
gratiner 10 min », « laisse mijoter 20 min », « laisse cuire 8 min », « laisse reposer 1h », « laisse lever 1h30 »,
« mets au frais 2h » (jamais « enfourne pour… » ni « 1 heure »). Pas de quantités (elles sont dans les ingrédients),
sauf une proportion utile ; ni hashtag, ni émoji, ni « abonne-toi ».
${FRANCAIS_PROPRE}`
export const SCHEMA_RECETTE = {
  type: 'OBJECT',
  properties: {
    assez: { type: 'BOOLEAN' },
    titre: { type: 'STRING' },
    emoji: { type: 'STRING' },
    cat: { type: 'STRING', enum: ['quotidien', 'weekend', 'entree', 'dessert', 'fete'] },
    plat: { type: 'BOOLEAN' },
    parts: { type: 'INTEGER' },
    minutes: { type: 'INTEGER' },
    difficulte: { type: 'STRING', enum: ['facile', 'moyen'] },
    ingredients: { type: 'ARRAY', items: { type: 'OBJECT', properties: { nom: { type: 'STRING' }, qty: { type: 'NUMBER' }, unit: { type: 'STRING', enum: UNITES }, placard: { type: 'BOOLEAN' } }, required: ['nom', 'qty', 'unit', 'placard'] } },
    etapes: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['assez', 'titre', 'emoji', 'cat', 'plat', 'parts', 'minutes', 'difficulte', 'ingredients', 'etapes'],
}
export type IngredientLu = { nom: string; qty: number; unit: string; placard: boolean }
export type RecetteLue = { titre: string; emoji: string; cat: string; plat: boolean; parts: number; minutes: number; difficulte: 'facile' | 'moyen'; ingredients: IngredientLu[]; etapes: string[]; image: string | null; lien: string; site: string }

/** Gemini en JSON, avec un schéma : les modèles dans l'ordre, sans réflexion d'abord (une extraction, pas un problème). */
export async function geminiJson(texte: string, schema: unknown, maxTokens: number): Promise<Record<string, unknown> | null> {
  if (!(await aGemini())) return null
  let reflechir = false
  for (let n = 0; n < MODELES.length; n++) {
    const modele = MODELES[n]
    const ctrl = new AbortController()
    const minuterie = setTimeout(() => ctrl.abort(), 20000)
    try {
      const r = await appelGemini(modele, JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: texte }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens, responseMimeType: 'application/json', responseSchema: schema, ...(reflechir ? {} : { thinkingConfig: { thinkingLevel: 'minimal' } }) },
      }), ctrl.signal)
      if (!r) return null
      if (!r.ok) {
        const pourquoi = (await r.text().catch(() => '')).slice(0, 300)
        console.error('Gemini', modele, r.status, pourquoi)
        if (r.status === 400 && !reflechir && /thinking/i.test(pourquoi)) {
          reflechir = true
          n--
          continue
        }
        if (r.status === 400 || r.status === 401 || r.status === 403) return null
        continue
      }
      const d = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
      return JSON.parse(d.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '') as Record<string, unknown>
    } catch (e) {
      console.error('Gemini', modele, String(e))
    } finally {
      clearTimeout(minuterie)
    }
  }
  return null
}
