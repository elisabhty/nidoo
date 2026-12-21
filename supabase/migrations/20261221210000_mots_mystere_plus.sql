-- NIDOO — 72 mots de plus au mot mystère (Elisa, 21 déc. : « fait aussi le mot mystère pour des mots »).
-- Banque portée de 148 à 220 mots, cycle d'environ sept mois. Attention : le mot du jour dépend du nombre
-- total de mots, donc le mot de demain peut changer le jour où cette migration est appliquée, et un mot récent
-- peut revenir plus tôt que prévu. Aucun effet côté client.

insert into private.mots_mystere (mot) values
  ('SAVON'), ('LINGE'), ('VOLET'), ('PLAID'), ('POELE'), ('COLIS'), ('RUBAN'), ('TISSU'), ('CLEFS'), ('FILLE'),
  ('NEVEU'), ('NIECE'), ('MAMIE'), ('GRAND'), ('LIBRE'), ('JEUNE'), ('FROID'), ('FRAIS'), ('FACHE'), ('FIGUE'),
  ('DATTE'), ('STEAK'), ('CYGNE'), ('AIGLE'), ('LOUPS'), ('LIONS'), ('BISON'), ('HYENE'), ('HIPPO'), ('RHINO'),
  ('CROCO'), ('GUEPE'), ('CHAMP'), ('VAGUE'), ('MAREE'), ('GRELE'), ('BRUME'), ('ROSEE'), ('LILAS'), ('GALET'),
  ('ANCRE'), ('DIGUE'), ('MATIN'), ('REGLE'), ('COLLE'), ('RECRE'), ('LECON'), ('PATIN'), ('FLUTE'), ('RUGBY'),
  ('DAMES'), ('PHOTO'), ('BARBE'), ('ONGLE'), ('JAMBE'), ('GILET'), ('VESTE'), ('BERET'), ('TALON'), ('SHORT'),
  ('GANTS'), ('PLACE'), ('AIDER'), ('NAVET'), ('MERLE'), ('MORSE'), ('CANOE'), ('KAYAK'), ('VIGNE'), ('HARPE'),
  ('NAGER'), ('AIMER')
on conflict (mot) do nothing;
