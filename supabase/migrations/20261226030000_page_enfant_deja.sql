-- « Il faut pas que ça oublie » (Elisa, 25 déc. au soir). L'iPhone efface la mémoire d'une page après sept jours sans visite :
-- l'autre parent retombait sur l'invitation. Son accès est maintenant aussi gardé derrière Face ID (src/lib/accesGarde.ts) ; la
-- page doit seulement savoir qu'un accès a déjà été validé avec ce lien, pour lui proposer d'abord de le retrouver.
-- Rien d'autre ne change : 'deja' dit oui ou non, jamais qui ni combien ; un appareil inconnu ne voit toujours pas le planning.
create or replace function public.page_enfant(p_jeton text, p_cle text, p_action text default 'voir', p_x jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.deux_parents; x public.deux_maisons_appareils; v_enfant uuid; v_copies jsonb; v_piece jsonb;
begin
  if p_jeton is null or char_length(p_jeton) <> 64 or p_cle is null or char_length(p_cle) not between 20 and 80 or p_cle like 'nidoo-%' then return jsonb_build_object('etat', 'ferme'); end if;
  select * into l from public.deux_parents where jeton = p_jeton and (jeton_fin is null or jeton_fin > now());
  -- les plannings supprimés dont cet appareil avait l'accès : il garde sa copie de l'historique
  v_copies := private.deux_copies_page(p_jeton, p_cle);
  if p_action = 'document' and exists (select 1 from jsonb_array_elements(v_copies) k where k ->> 'id' = p_x ->> 'enfant') then
    v_piece := private.deux_editer((select k.contenu from public.deux_maisons_copies k where k.id = (p_x ->> 'enfant')::uuid), 'b', (p_x ->> 'du')::date, (p_x ->> 'au')::date, (p_x ->> 'enfant')::uuid);
  end if;
  if l.id is null then return case when v_copies = '[]' then jsonb_build_object('etat', 'ferme') else jsonb_build_object('etat', 'fini', 'copies', v_copies, 'document', v_piece) end; end if;
  select * into x from public.deux_maisons_appareils where lien = l.id and cle = p_cle for update;
  if x.id is null then
    if p_action <> 'moi' then return jsonb_build_object('etat', 'nouveau', 'enfants', private.deux_enfants(l.id), 'autre', l.a_nom, 'moi', l.b_nom,
      'deja', exists (select 1 from public.deux_maisons_appareils where lien = l.id and etat = 'oui')); end if;
    if (select count(*) from public.deux_maisons_appareils where lien = l.id) >= 12 then raise exception 'TROP'; end if;
    insert into public.deux_maisons_appareils(lien, cle) values (l.id, p_cle) returning * into x;
    perform private.deux_prevenir(private.deux_premier(l.id), 'a', 'ouvert');
  end if;
  update public.deux_maisons_appareils set vu_at = now() where id = x.id;
  if x.etat <> 'oui' then return jsonb_build_object('etat', x.etat, 'enfants', private.deux_enfants(l.id), 'autre', l.a_nom, 'moi', l.b_nom); end if;
  if p_action in ('proposer', 'repondre', 'vu', 'historique') or (p_action = 'document' and v_piece is null) then
    select id into v_enfant from public.deux_maisons where id = (p_x ->> 'enfant')::uuid and lien = l.id;
    if v_enfant is null then raise exception 'INCONNUE'; end if;
    if p_action = 'proposer' then perform private.deux_proposer(v_enfant, 'b', p_x ->> 'genre', p_x -> 'contenu');
    elsif p_action = 'vu' then perform private.deux_vu(v_enfant, 'b');
    elsif p_action = 'document' then v_piece := private.deux_editer(private.deux_tout(v_enfant), 'b', (p_x ->> 'du')::date, (p_x ->> 'au')::date, v_enfant);
    elsif p_action = 'repondre' then perform private.deux_motiver(v_enfant, 'b', (p_x ->> 'demande')::uuid, p_x ->> 'motif'); perform private.deux_repondre(v_enfant, 'b', (p_x ->> 'demande')::uuid, (p_x ->> 'oui')::boolean);
    end if;
  end if;
  return jsonb_build_object('etat', 'oui', 'autre', l.a_nom, 'moi', l.b_nom, 'enfants', coalesce((select jsonb_agg(private.deux_etat(l, e, 'b', true) order by e.created_at) from public.deux_maisons e where e.lien = l.id), '[]'))
    || case when p_action = 'historique' then jsonb_build_object('historique', private.deux_histoire(v_enfant)) else '{}' end
    || case when v_copies <> '[]' then jsonb_build_object('copies', v_copies) else '{}' end || case when v_piece is not null then jsonb_build_object('document', v_piece) else '{}' end;
end;
$$;
