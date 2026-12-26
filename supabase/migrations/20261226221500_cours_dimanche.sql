-- Le dimanche dans l'emploi du temps (Elisa, 26 déc. : « Oui les 5 ») : un créneau de la semaine peut tomber le dimanche
-- (une activité, une garde, un parent qui travaille le week-end). 1 lundi … 7 dimanche.
alter table public.cours
  drop constraint cours_jour_check,
  add constraint cours_jour_check check (jour between 1 and 7);
