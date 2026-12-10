-- Jeux de soirée en direct : seul dans le salon, sa réponse n'est plus révélée tout de suite. Ceux qui ouvrent le jeu
-- quelques secondes après peuvent encore répondre à la même manche ; on révèle quand tout le monde a répondu (à deux
-- ou plus), ou avec « Révéler maintenant ».
create or replace function public.soiree(p_famille uuid, p_jeu text, p_action text, p_id uuid default null,
  p_manche integer default null, p_valeur jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.my_member(p_famille);
  s public.soirees;
begin
  if moi is null then raise exception 'PAS_MEMBRE'; end if;
  if p_jeu is null or p_jeu not in ('avoues', 'classe', 'roles', 'grave') then raise exception 'JEU_INCONNU'; end if;

  if p_action = 'entrer' then
    delete from public.soirees where family_id = p_famille and maj < now() - interval '2 days';
    select * into s from public.soirees
    where family_id = p_famille and jeu = p_jeu and maj > now() - interval '3 hours'
    order by maj desc limit 1 for update;
    if not found then
      if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
      insert into public.soirees (family_id, jeu, joueurs, contenu) values (p_famille, p_jeu, array[moi], p_valeur)
      returning * into s;
    elsif s.maj < now() - interval '15 minutes' then
      -- personne n'a joué depuis un quart d'heure : ceux d'avant sont partis, on repart d'une manche neuve
      if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
      delete from private.soiree_reponses where soiree = s.id;
      update public.soirees set joueurs = array[moi], manche = manche + 1, contenu = p_valeur, ont_repondu = '{}',
        reponses = null, revision = revision + 1, maj = now()
      where id = s.id returning * into s;
    elsif not moi = any (s.joueurs) then
      if cardinality(s.joueurs) >= 12 then raise exception 'SALON_PLEIN'; end if;
      update public.soirees set joueurs = joueurs || moi, revision = revision + 1, maj = now()
      where id = s.id returning * into s;
    end if;
    return private.soiree_vue(s, moi);
  end if;

  select * into s from public.soirees where id = p_id and family_id = p_famille and jeu = p_jeu for update;
  if not found then raise exception 'SALON_INCONNU'; end if;
  -- un autre téléphone est passé avant : on renvoie le salon tel qu'il est
  if p_action in ('repondre', 'reveler', 'suivante') and p_manche is distinct from s.manche then
    return private.soiree_vue(s, moi);
  end if;

  case p_action
  when 'repondre' then
    if s.reponses is null then
      if not moi = any (s.joueurs) then
        if cardinality(s.joueurs) >= 12 then raise exception 'SALON_PLEIN'; end if;
        s.joueurs := s.joueurs || moi;
      end if;
      if not private.soiree_valeur_ok(p_jeu, p_valeur, s.joueurs) then raise exception 'COUP_INTERDIT'; end if;
      insert into private.soiree_reponses (soiree, manche, membre, valeur) values (s.id, s.manche, moi, p_valeur)
      on conflict (soiree, manche, membre) do update set valeur = excluded.valeur;
      update public.soirees
      set joueurs = s.joueurs,
          ont_repondu = case when moi = any (ont_repondu) then ont_repondu else ont_repondu || moi end,
          revision = revision + 1, maj = now()
      where id = s.id returning * into s;
      -- seul dans le salon, on attend les autres (ils arrivent souvent quelques secondes après) : « Révéler maintenant »
      if cardinality(s.joueurs) >= 2 and s.joueurs <@ s.ont_repondu then
        select * into s from private.soiree_reveler(s.id);
      end if;
    end if;
  when 'reveler' then
    if s.reponses is null then
      select * into s from private.soiree_reveler(s.id);
    end if;
  when 'suivante' then
    if not private.soiree_contenu_ok(p_jeu, p_valeur) then raise exception 'CONTENU'; end if;
    delete from private.soiree_reponses where soiree = s.id;
    update public.soirees
    set manche = manche + 1, contenu = p_valeur, ont_repondu = '{}', reponses = null,
        joueurs = case when moi = any (joueurs) then joueurs else joueurs || moi end,
        revision = revision + 1, maj = now()
    where id = s.id returning * into s;
  when 'quitter' then
    update public.soirees set joueurs = array_remove(joueurs, moi), revision = revision + 1, maj = now()
    where id = s.id returning * into s;
    -- le dernier qui n'avait pas répondu s'en va : les autres voient la révélation
    if s.reponses is null and cardinality(s.joueurs) > 0 and cardinality(s.ont_repondu) > 0 and s.joueurs <@ s.ont_repondu then
      select * into s from private.soiree_reveler(s.id);
    end if;
  when 'lire' then
    null;
  else
    raise exception 'ACTION_INCONNUE';
  end case;
  return private.soiree_vue(s, moi);
end $$;
