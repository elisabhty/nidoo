-- Une seule valeur par jour local. Aucun historique dans la synchronisation familiale.
create table public.humeurs_privees (
  membre uuid not null references public.members(id) on delete cascade,
  jour date not null,
  humeur text not null check (char_length(humeur) between 1 and 32),
  note text check (char_length(note) <= 80),
  primary key (membre, jour)
);
alter table public.humeurs_privees enable row level security;
revoke all on public.humeurs_privees from public, anon, authenticated;
grant select,insert,update,delete on public.humeurs_privees to authenticated;
create policy mon_journal on public.humeurs_privees for all to authenticated
  using (exists (select 1 from public.members m where m.id = membre and m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.members m where m.id = membre and m.user_id = (select auth.uid())));

-- Un partage et sa copie privée réussissent ensemble. Une correction passée
-- écrit seulement dans humeurs_privees, sans republier ni donner d’étoile.
create function public.partager_mon_humeur(p_membre uuid, p_jour date, p_humeur text, p_note text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if p_jour is null or p_jour not between (now() at time zone 'UTC')::date - 1 and (now() at time zone 'UTC')::date + 1 then
    raise exception 'HUMEUR_DATE';
  end if;
  update public.members set mood = p_humeur, mood_note = case when p_humeur is not null then p_note end
    where id = p_membre and user_id = auth.uid();
  if not found then raise exception 'HUMEUR_NON_ENREGISTREE'; end if;
  if p_humeur is null then
    delete from public.humeurs_privees where membre = p_membre and jour = p_jour;
  else
    insert into public.humeurs_privees(membre,jour,humeur,note) values (p_membre,p_jour,p_humeur,p_note)
      on conflict (membre,jour) do update set humeur = excluded.humeur, note = excluded.note;
  end if;
end;
$$;
revoke all on function public.partager_mon_humeur(uuid,date,text,text) from public, anon;
grant execute on function public.partager_mon_humeur(uuid,date,text,text) to authenticated;
