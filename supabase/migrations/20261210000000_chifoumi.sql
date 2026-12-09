create table public.chifoumi_parties (
  id uuid primary key default gen_random_uuid(),
  famille uuid not null references public.families on delete cascade,
  a uuid not null references public.members on delete cascade,
  b uuid not null references public.members on delete cascade,
  manche integer not null default 1,
  score_a integer not null default 0,
  score_b integer not null default 0,
  coup_a text, coup_b text,
  reactions jsonb not null default '[]',
  revision bigint not null default 0,
  unique(famille,a,b), check(a < b)
);
create table private.chifoumi_coups (
  partie uuid references public.chifoumi_parties on delete cascade,
  joueur uuid not null, coup text not null check(coup in ('pierre','feuille','ciseaux')),
  primary key(partie,joueur)
);
alter table private.chifoumi_coups enable row level security;
revoke all on private.chifoumi_coups from public, anon, authenticated;
alter table public.chifoumi_parties enable row level security;
revoke all on public.chifoumi_parties from public, anon, authenticated;
grant select on public.chifoumi_parties to authenticated;
create policy chifoumi_participants on public.chifoumi_parties for select to authenticated
using (private.my_member(famille) in (a,b));
alter publication supabase_realtime add table public.chifoumi_parties;

create function public.chifoumi(p_famille uuid, p_proche uuid, p_action text default 'lire',
  p_manche integer default null, p_valeur text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  moi uuid := private.my_member(p_famille);
  jeu public.chifoumi_parties;
  ca text; cb text; gagne_a boolean; retour jsonb;
begin
  if moi is null or p_proche = moi or not exists (
    select 1 from public.members where family_id=p_famille and id=p_proche and user_id is not null
  ) then raise exception 'Partenaire indisponible'; end if;
  insert into public.chifoumi_parties(famille,a,b)
    values(p_famille,least(moi,p_proche),greatest(moi,p_proche)) on conflict do nothing;
  select * into strict jeu from public.chifoumi_parties where famille=p_famille and
    a=least(moi,p_proche) and b=greatest(moi,p_proche) for update;
  if p_action <> 'lire' and p_manche is distinct from jeu.manche then
    raise exception 'La manche a changé';
  end if;
  case p_action
  when 'jouer' then
    if jeu.coup_a is null then
      insert into private.chifoumi_coups values(jeu.id,moi,p_valeur) on conflict do nothing;
      if found then
        select max(coup) filter(where joueur=jeu.a), max(coup) filter(where joueur=jeu.b)
          into ca,cb from private.chifoumi_coups where partie=jeu.id;
        if ca is not null and cb is not null then
          gagne_a := (ca,cb) in (('pierre','ciseaux'),('ciseaux','feuille'),('feuille','pierre'));
          jeu.coup_a := ca; jeu.coup_b := cb;
          jeu.score_a := jeu.score_a + gagne_a::integer;
          jeu.score_b := jeu.score_b + (not gagne_a and ca<>cb)::integer;
        end if;
        update public.chifoumi_parties set coup_a=jeu.coup_a,coup_b=jeu.coup_b,
          score_a=jeu.score_a,score_b=jeu.score_b,revision=revision+1 where id=jeu.id returning * into jeu;
      end if;
    end if;
  when 'rejouer' then
    if jeu.coup_a is not null then
      delete from private.chifoumi_coups where partie=jeu.id;
      update public.chifoumi_parties set manche=manche+1,coup_a=null,coup_b=null,revision=revision+1
        where id=jeu.id returning * into jeu;
    end if;
  when 'reaction' then
    if p_valeur is null or p_valeur not in ('😂','🤝','🔥','🥳') then raise exception 'Réaction inconnue'; end if;
    retour := jeu.reactions;
    if jsonb_array_length(retour)>=6 then retour := retour - 0; end if;
    update public.chifoumi_parties set reactions=retour || jsonb_build_array(jsonb_build_object('auteur',moi,'emoji',p_valeur)),
      revision=revision+1 where id=jeu.id returning * into jeu;
  when 'lire' then null;
  else raise exception 'Action inconnue';
  end case;
  return to_jsonb(jeu) || jsonb_build_object(
    'mon_coup',(select coup from private.chifoumi_coups where partie=jeu.id and joueur=moi),
    'proche_pret',exists(select 1 from private.chifoumi_coups where partie=jeu.id and joueur=p_proche));
end $$;
revoke all on function public.chifoumi(uuid,uuid,text,integer,text) from public, anon;
grant execute on function public.chifoumi(uuid,uuid,text,integer,text) to authenticated;
