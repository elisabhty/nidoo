# Médias de l’accueil Nidoo

## Film et affiche

Le montage de `public/video/nidoo-intro.mp4` dure environ 13 secondes, en 720 × 1280, H.264 et AAC. L’affiche JPEG provient du même film. Le mot-symbole `public/art/accueil/nidoo.svg` et le slogan sont affichés par l’interface. La signature de fin arrive à 9,5 secondes. En cas de remontage, vérifier ce repère dans `src/screens/Bienvenue.tsx`.

Les images de cottonbro studio ont été obtenues sous [licence Pexels](https://www.pexels.com/license/).

- [Girl running around the house](https://www.pexels.com/video/girl-running-around-the-house-5998838/)
- [Kids playing inside the house](https://www.pexels.com/video/kids-playing-inside-the-house-5998153/)
- [Family playing in the living room](https://www.pexels.com/video/family-playing-in-the-living-room-5998834/)
- [Mother and daughter playing on the couch](https://www.pexels.com/video/mother-and-daughter-playing-on-the-couch-5998163/)

Les rires proviennent de la [collection Mixkit](https://mixkit.co/free-sound-effects/laugh/), sous [Mixkit Sound Effects Free License](https://mixkit.co/license/).

| Référence | Effet |
| --- | --- |
| 427 | Laughing children indoors |
| 2265 | Happy child laughing |
| 2263 | Child laughing happily |
| 431 | Kid giggle laugh |
| 416 | Female cheerful laughter |

La musique, les pas et les froissements ont été créés pour le montage. Les personnes filmées illustrent une scène familiale. Aucune autorisation individuelle de droit à l’image n’a été vérifiée séparément. Éviter de suggérer qu’elles recommandent Nidoo ou utilisent l’application.

## Décor

Le paysage `public/art/accueil/vallee.webp` a été généré pour Nidoo avec l’outil de création d’images d’OpenAI. Les maisons, le panda, les personnages et les compagnons proviennent de la bibliothèque de l’application. Les sélections de la famille sont réutilisées à l’emménagement.

## Portraits du fil de démonstration

Les portraits fictifs de Papi, Mamie et Tonton dans `public/art/visages/` ont été générés avec l’outil de création d’images d’OpenAI pour les commentaires de l’accueil. Les miniatures des auteurs et des réactions sont des cadrages des photos de chaque souvenir.

## Les widgets sur un seul écran

Les trois scènes fictives de `public/art/accueil/widget-*.webp` ont été générées avec le même outil à partir de ces portraits. Après le fil, la démo fait défiler les photos sur un seul écran. Un toucher, un balayage ou les flèches du clavier permettent de choisir une photo et arrêtent le défilement automatique. La démo ne lit aucune photo personnelle et ne publie rien.

Sur le web et sur iPhone, la création de maison propose cet essai juste après le fil. Le message « Je suis bien arrivée » reprend le portrait de Maman. Touche le message pour agrandir la carte fictive du quartier (`public/art/accueil/quartier.svg`). La démo ne demande aucune autorisation de localisation ou de notification. Une double impulsion accompagne le message sur les appareils compatibles. Le réglage de réduction des animations coupe cet effet et le défilement automatique.

Donne une friandise à Moka pour lui ajouter trois cœurs, coche ou décoche « Mettre à jour le planning », puis vote pour la pizza ou les pâtes. Le décompte passe de quatre à cinq quand Tonton vote. Avec les animations réduites, les cinq votes sont présents dès le départ. Changer de plat déplace ta voix sans augmenter le total. Les essais sont oubliés en quittant l’étape.

## Installer la maison (17 décembre)

Une fois dans sa maison (créée ou rejointe), neuf pages courtes au plus la remplissent pour de vrai. Écran : `src/screens/Installation.tsx` ; règles testées : `src/lib/installation.ts`.

Avant et après elles, « On personnalise ton expérience » (`src/components/personnalisation.tsx`) : mon personnage dans un anneau qui se remplit, le nombre qui monte de 0, une ligne qui se coche pour chaque chose faite.

- Avant les questions, il s'arrête à ce qui est vraiment fait (31 % pour celle qui crée : profil, personnage, compagnon, maison) ; la barre des questions repart de là.
- À la fin, de 0 à 100 %, il reprend ce qu'on a réglé, et seulement ça (`resumeInstallation`). Les 100 % attendent que la cuisine soit enregistrée et la maison relue, 6 secondes au plus.

| Page | Qui la voit | Ce qu'elle fait |
| --- | --- | --- |
| Qui vit avec toi ? | celle qui crée | ajoute bébé, enfant, ado ; ou note qu'il arrivera avec son téléphone (il n'est pas créé deux fois) |
| Et toi, tes journées ? | tous | travail, études, reconversion, maison, retraite ; école, collège, lycée pour un enfant |
| Les emplois du temps | s'il y en a à remplir | voir ci-dessous |
| Allergies, puis régimes et goûts | celle qui crée, si la cuisine n'est pas réglée | les préférences repas de la maison |
| Nidoo te prévient | si iOS n'a pas encore demandé | minuteurs, tâches, événements, puis la question d'iOS |
| Où es-tu ? | tous | le pays (deviné d'après le fuseau), le partage de position |
| Qui prévenir ? | les adultes | un contact d'urgence, choisi dans les Contacts d'Apple (aucun accès au répertoire) |
| On commence ? | tous | une tâche, une envie, un événement, l'agenda de l'iPhone |

Qui remplit l'emploi du temps :

- bébé : personne ;
- maternelle, primaire : le parent, avec une journée type ;
- collège, lycée : l'élève, sur son téléphone, quand il rejoint la maison ; le parent s'il n'en a pas (Pronote, QR code, photo) ;
- études, formation, reconversion : soi-même, avec un lien iCal ou une photo. Les vacances scolaires ne s'appliquent pas.

« Plus tard » passe une page, la croix remet le tout à plus tard ; on la retrouve dans Famille › Réglages › « Installer la maison ». La page des notifications n'a pas de « Plus tard » : Apple demande que son message mène à la question d'iOS.

La synchronisation de l'agenda (`src/lib/agendaTelephone.ts`, `agendas` et `agendaEvenements` dans `NidooPlugin.swift`) lit les calendriers choisis, trois mois devant, à l'ouverture de l'appli. Elle n'écrit rien dans le calendrier de l'iPhone. Elle demande une version installée après le 17 décembre ; avant, la ligne n'apparaît pas.
