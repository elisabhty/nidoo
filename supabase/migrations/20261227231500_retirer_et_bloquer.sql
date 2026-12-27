-- NIDOO — Retirer quelqu'un de la maison, et le bloquer du même geste (Elisa, 27 déc. : « pouvoir retirer et bloquer aussi ! »).
-- On ne pouvait bloquer qu'une demande d'entrée ; quelqu'un qu'on retirait pouvait la refaire aussitôt. Mêmes règles que
-- refuser_et_proteger (20261225174043) : le compte est bloqué, pas le pseudo ; rien ne le dit à la personne ; on peut la débloquer.
-- Rien n'est changé à ce qui existe : une fonction de plus.
create or replace function public.retirer_et_bloquer(p_member uuid, p_nouveau_code boolean default true)
returns text language plpgsql security definer set search_path = '' as $$
declare
  m public.members%rowtype;
  code text;
begin
  select * into m from public.members x where x.id = p_member for update;
  if not found then raise exception 'MEMBRE_INCONNU'; end if;
  -- ceux qui répondent aux demandes : eux seuls voient les personnes bloquées, et peuvent les débloquer
  if not private.accepte_demandes(m.family_id, auth.uid()) then raise exception 'PAS_RESPONSABLE'; end if;
  if m.user_id is null then raise exception 'BLOCAGE_SANS_COMPTE'; end if;
  if m.user_id = auth.uid() then raise exception 'UTILISE_QUITTER'; end if;
  if exists (select 1 from public.families f where f.id = m.family_id and f.created_by = m.user_id) then raise exception 'BLOCAGE_CREATEUR'; end if;
  insert into public.personnes_bloquees (family_id, user_id, empreintes, display_name, avatar, color, bloque_par)
    values (m.family_id, m.user_id, private.empreintes(m.user_id), m.display_name, m.avatar, m.color,
      (select x.display_name from public.members x where x.family_id = m.family_id and x.user_id = auth.uid()))
    on conflict do nothing;
  delete from public.members x where x.id = m.id;
  if p_nouveau_code then
    code := private.gen_invite_code();
    update public.families set invite_code = code, invite_expires_at = now() + interval '7 days' where id = m.family_id;
  end if;
  return code;
end;
$$;
revoke execute on function public.retirer_et_bloquer(uuid, boolean) from public, anon;
grant execute on function public.retirer_et_bloquer(uuid, boolean) to authenticated;
