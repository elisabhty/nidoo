-- Plannings scolaires : l'emploi du temps importé d'un fichier .ics (quand le site de l'école refuse les serveurs du
-- cloud, le parent télécharge le fichier dans Pronote ou ÉcoleDirecte). Écrit par sync-ical seulement : un fichier ne
-- se relit pas tout seul, l'appli ne tente donc pas de le relire et dit qu'il faut en importer un nouveau.
alter table public.cours_enfants add column ical_fichier boolean not null default false;

drop policy cours_enfants_ajouter on public.cours_enfants;
create policy cours_enfants_ajouter on public.cours_enfants for insert to authenticated
  with check (private.is_member(family_id) and private.membre_de(member_id, family_id) and ical_nom is null and ical_sync is null and ical_erreur is null and not ical_fichier);
