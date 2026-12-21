-- NIDOO — l'invitation à jouer attend qu'on ouvre l'appli (21 déc.). L'invitation en direct ne touchait que ceux qui
-- avaient Nidoo ouvert à cet instant : Ely, invitée 50 secondes avant d'ouvrir l'appli, n'a rien vu. L'appli demande
-- maintenant, à l'ouverture et à chaque retour, la dernière invitation encore valable : moins de 10 minutes, et la
-- personne qui invite est toujours dans la salle (ou la partie est toujours en cours).
create or replace function public.mes_invitations_jeu(p_family uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_moi uuid;
  r jsonb;
begin
  if not private.is_member(p_family) then raise exception 'Non autorisé'; end if;
  v_moi := private.my_member(p_family);
  select jsonb_build_object('id', i.id, 'de', i.de, 'jeu', i.jeu, 'nom', i.nom, 'cree', i.cree) into r
  from private.invitations_jeu i
  where i.family_id = p_family and i.a = v_moi and i.cree > now() - interval '10 minutes'
    and (
      exists (select 1 from public.soirees s where s.family_id = p_family and s.jeu = i.jeu and i.de = any (s.joueurs)
              and not (v_moi = any (s.joueurs)) and s.maj > now() - interval '15 minutes')
      or exists (select 1 from public.parties p where p.family_id = p_family and p.id::text = i.jeu and p.status = 'en_cours')
    )
  order by i.cree desc
  limit 1;
  return r;
end; $$;
revoke all on function public.mes_invitations_jeu(uuid) from public, anon;
grant execute on function public.mes_invitations_jeu(uuid) to authenticated;
