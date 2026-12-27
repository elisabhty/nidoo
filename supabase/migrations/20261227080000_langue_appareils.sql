-- NIDOO : la langue de chaque iPhone (Elisa, 27 déc. : « une traduction de l'appli… widget, activité, notification également »).
-- La base continue d'écrire ses notifications en français ; la fonction « notifier » les dit dans la langue de l'appli sur l'iPhone
-- qui les reçoit (supabase/functions/notifier/langues.js). Rien d'autre ne change : ni à qui, ni quand, ni ce qu'un toucher ouvre.
-- Un iPhone qui n'a rien dit reçoit le français, comme avant.
alter table public.appareils add column if not exists langue text;
alter table public.appareils drop constraint if exists appareils_langue_check;
alter table public.appareils add constraint appareils_langue_check check (langue is null or (char_length(langue) <= 20 and langue ~ '^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$'));

-- « en-US » : la langue, et le pays pour la façon d'écrire l'heure. Seulement pour un iPhone à soi.
create or replace function public.enregistrer_langue(p_jeton text, p_langue text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  update public.appareils set langue = nullif(btrim(p_langue), '') where jeton = p_jeton and user_id = auth.uid();
end; $$;
revoke all on function public.enregistrer_langue(text, text) from public, anon;
grant execute on function public.enregistrer_langue(text, text) to authenticated;
