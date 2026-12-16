-- Frigo ou congélateur (Elisa, 16 déc. : « ça bugge, frigo et congélo ») : la colonne « conservation » a été ajoutée le
-- 14 décembre (20261214233000_menus_conservation.sql) sans le droit de la modifier. La base refusait donc chaque choix
-- (« permission denied for table menus ») et le bouton revenait en arrière. Les règles ne changent pas : on ne modifie que
-- les repas de sa propre maison (menus_changer).
grant update (conservation) on public.menus to authenticated;
