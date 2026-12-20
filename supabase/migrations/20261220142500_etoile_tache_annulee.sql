-- « Annuler » une tâche cochée reprend son étoile (Elisa, 20 déc. : « quand je clique sur annuler ça me met quand même
-- l'étoile »). L'étoile de la mission est notée avec sa tâche (star_log.ref) ; décochée (« Annuler », ou rouverte dans
-- la liste), la tâche rend son étoile. Cochée, décochée, recochée : une seule étoile au bout, et la limite de 8 par jour
-- ne compte plus les étoiles rendues.

alter table public.star_log add column if not exists ref uuid;
create index if not exists star_log_ref on public.star_log (ref) where ref is not null;

create or replace function private.on_item_done() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  l_id bigint;
  l_montant integer;
begin
  if new.kind <> 'tache' then
    return new;
  end if;
  if new.done and not old.done and new.done_by is not null then
    -- cochée : une étoile (8 missions par jour au plus), notée avec la tâche
    if not exists (select 1 from public.star_log s where s.ref = new.id and s.reason = 'mission')
       and (select count(*) from public.star_log s
            where s.member_id = new.done_by and s.reason = 'mission' and s.created_at >= date_trunc('day', now())) < 8 then
      insert into public.star_log (family_id, member_id, reason, amount, ref) values (new.family_id, new.done_by, 'mission', 1, new.id);
      update public.families set stars = stars + 1 where id = new.family_id;
    end if;
  elsif old.done and not new.done then
    -- décochée : son étoile repart
    select s.id, s.amount into l_id, l_montant from public.star_log s
      where s.ref = old.id and s.reason = 'mission' order by s.created_at desc limit 1;
    -- cochée juste avant cette mise à jour (sans ref) : la dernière étoile de mission de la même personne, de l'heure
    if l_id is null and old.done_by is not null then
      select s.id, s.amount into l_id, l_montant from public.star_log s
        where s.ref is null and s.reason = 'mission' and s.member_id = old.done_by and s.family_id = old.family_id
          and s.created_at >= now() - interval '75 minutes'
        order by s.created_at desc limit 1;
    end if;
    if l_id is not null then
      delete from public.star_log where id = l_id;
      update public.families set stars = greatest(0, stars - l_montant) where id = old.family_id;
    end if;
  end if;
  return new;
end; $$;
