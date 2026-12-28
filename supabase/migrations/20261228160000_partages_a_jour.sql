-- La fiche confiée à quelqu'un qui n'est pas sur Nidoo reste d'accord avec celle de la maison (audit du 28 déc.).
--  · le numéro d'un contact corrigé sur la fiche : l'accès le suit (il était retrouvé par son ancien numéro, et la nounou ne voyait
--    plus qui appeler) ; un contact retiré s'en va aussi de l'accès, et n'y revient pas tout seul le jour où on le remet ;
--  · ses petites habitudes effacées : la rubrique s'enlève de tous ses accès. Réécrites plus tard, elles sont privées au départ, et ne
--    partent plus chez quelqu'un à qui on ne les a pas confiées ;
--  · deux suggestions de suite, avant que le parent ait regardé : les deux restent (la dernière effaçait la première).

create or replace function private.partages_sans_fiche() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'allergies' then
    delete from public.fiche_partages p where p.member_id = old.member_id and not 'habitudes' = any(p.quoi);
    update public.fiche_partages p set quoi = array['habitudes'], contacts = '{}' where p.member_id = old.member_id;
  else
    delete from public.fiche_partages p where p.member_id = old.member_id and p.quoi = array['habitudes'] and cardinality(p.contacts) = 0;
    update public.fiche_partages p set quoi = array_remove(p.quoi, 'habitudes') where p.member_id = old.member_id and 'habitudes' = any(p.quoi);
  end if;
  return null;
end;
$$;

create function private.partages_contacts() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p public.fiche_partages; v text[];
begin
  for p in select * from public.fiche_partages x where x.member_id = new.member_id and cardinality(x.contacts) > 0 for update loop
    -- la même clé ; sinon, pour quelqu'un de l'extérieur, le même nom avec un autre numéro
    select coalesce(array_agg(distinct s.cle), '{}') into v from (
      select coalesce(
        (select k.cle from unnest(p.contacts) k(cle) where k.cle = u.cle and exists (select 1 from jsonb_array_elements(new.prevenir) n where coalesce(n->>'m', n->>'numero') = k.cle)),
        (select n->>'numero' from jsonb_array_elements(old.prevenir) a join jsonb_array_elements(new.prevenir) n on lower(btrim(n->>'nom')) = lower(btrim(a->>'nom'))
          where a->>'numero' = u.cle and n ? 'numero' limit 1)) as cle
      from unnest(p.contacts) u(cle)) s where s.cle is not null;
    if v @> p.contacts and v <@ p.contacts then continue; end if;
    -- il ne montrait que lui : plus rien à lire
    if cardinality(v) + cardinality(p.quoi) = 0 then delete from public.fiche_partages x where x.id = p.id;
    else update public.fiche_partages x set contacts = v where x.id = p.id; end if;
  end loop;
  return null;
end;
$$;
revoke all on function private.partages_contacts() from public, anon, authenticated;
create trigger partages_contacts after update of prevenir on public.allergies for each row when (old.prevenir is distinct from new.prevenir) execute function private.partages_contacts();

alter table public.fiche_partages drop constraint if exists fiche_partages_signale_check;
alter table public.fiche_partages add constraint fiche_partages_signale_check check (char_length(signale) between 1 and 900);
create or replace function public.signaler_fiche(p_jeton text, p_appareil text, p_texte text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v text := left(btrim(coalesce(p_texte, '')), 300);
begin
  if v = '' or p_jeton is null or p_appareil is null then return false; end if;
  -- (celle qui attend encore reste devant ; au-delà de la place, ce sont les plus anciennes qui partent)
  update public.fiche_partages p set signale_le = now(),
      signale = case when p.signale is null or p.signale = v then v when position(v in p.signale) > 0 then p.signale else btrim(right(p.signale || E'\n' || v, 900)) end
    where p.jeton = private.empreinte(p_jeton) and p.appareil = private.empreinte(p_appareil) and p.fin > now() and p.suspendu_le is null
      and (p.signale_le is null or p.signale_le < now() - interval '1 minute');
  return found;
end;
$$;
