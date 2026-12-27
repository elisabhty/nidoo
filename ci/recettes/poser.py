# Pose l'essai du clavier : la maison d'exemple, le script, une recette dont les étapes sont en anglais. (branche d'essai seulement)
import json, sys, re
t = sys.argv[1]
p = f'{t}/src/lib/majDistance.ts'; s = open(p).read(); open(p, 'w').write(s.replace('maj/version.json', 'maj/rien.json'))
p = f'{t}/src/lib/localBackend.ts'; s = open(p).read()
a = s.index('async lireRecette(url, texte) {'); b = s.index("nom: 'Gratin de pâtes au Boursin'", a)
s = s[:b] + "langue: 'en', etapesBrutes: true, " + s[b:]
i = s.index('etapes: [', b); j = s.index(']', i)
s = s[:i] + "etapes: ['Season the chicken with salt and pepper.', 'Heat the oil and cook the chicken for 6 minutes on each side.', 'Add the garlic and cream, then simmer for 5 minutes.', 'Serve with rice.'" + s[j:]
s = s.replace("image: texte && !url ? null", "...({} as object), image: texte && !url ? null", 1)
open(p, 'w').write('// @ts-nocheck\n' + s)
