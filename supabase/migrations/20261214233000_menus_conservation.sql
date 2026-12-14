-- Où ranger un plat du batch (Elisa, 14 déc. : « Ok frigo ou congélateur ! ») : au frigo ou au congélateur, choisi plat
-- par plat dans Batch. Vide : Nidoo décide d'après le jour où on le mange (comme avant).
alter table public.menus add column if not exists conservation text check (conservation in ('frigo', 'congelateur'));
