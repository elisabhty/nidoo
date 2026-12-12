-- Les billets d'un événement (Elisa, 12 déc. : « garder le billet dans l'événement ») : la photo, la capture ou le PDF
-- d'un billet, gardé avec l'événement pour le montrer à l'entrée le jour J (son QR code compris). Tout le monde dans la
-- maison peut en ajouter et les voir, même sur un événement créé par un autre ; on retire les siens (et le créateur de
-- l'événement, les billets de son événement). Les fichiers : le compartiment privé « billets », rangé par maison puis
-- par événement ({maison}/{événement}/{fichier}), 8 Mo au plus, photos et PDF seulement.
create table public.evenement_billets (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  chemin text not null unique,
  type text not null check (type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  nom text not null default '' check (char_length(nom) <= 120),
  ajoute_par uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index evenement_billets_event on public.evenement_billets (event_id);
alter table public.evenement_billets enable row level security;

create policy evenement_billets_lire on public.evenement_billets for select to authenticated
  using (private.is_member(family_id));
create policy evenement_billets_ajouter on public.evenement_billets for insert to authenticated
  with check (
    private.is_member(family_id)
    and ajoute_par = private.my_member(family_id)
    and exists (select 1 from public.events e where e.id = event_id and e.family_id = evenement_billets.family_id)
    and chemin like family_id::text || '/' || event_id::text || '/%'
    and (select count(*) from public.evenement_billets b where b.event_id = evenement_billets.event_id) < 12
  );
create policy evenement_billets_retirer on public.evenement_billets for delete to authenticated
  using (
    private.is_member(family_id)
    and (ajoute_par = private.my_member(family_id)
      or exists (select 1 from public.events e where e.id = event_id and e.created_by = private.my_member(family_id)))
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('billets', 'billets', false, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
create policy billets_lire on storage.objects for select to authenticated
  using (bucket_id = 'billets' and private.is_member(private.family_of_path(name)));
create policy billets_ajouter on storage.objects for insert to authenticated
  with check (bucket_id = 'billets' and private.is_member(private.family_of_path(name)));
create policy billets_retirer on storage.objects for delete to authenticated
  using (bucket_id = 'billets' and private.is_member(private.family_of_path(name))
    and (owner_id = (select auth.uid())::text
      or exists (select 1 from public.evenement_billets b join public.events e on e.id = b.event_id
                 where b.chemin = storage.objects.name and e.created_by = private.my_member(b.family_id))));
