-- NIDOO — le mot mystère dans la langue de la maison (Elisa, 27 déc. : « comment ça le mot mystère reste en français », puis « Oui »).
-- Toute la maison cherche le même mot dans la même grille : la langue du mot est donc celle de la maison, pas celle de chaque
-- téléphone. Au départ, la plus parlée dans la maison (chaque appli dit la sienne, mot_ma_langue) ; ensuite, celle qu'on choisit
-- dans le jeu (mot_choisir_langue). Une grille commencée se termine dans sa langue : le changement arrive avec le mot suivant.
-- Les 220 mots français, leur ordre et les grilles d'avant ne bougent pas.

-- ───── Les mots ─────
alter table private.mots_mystere add column if not exists langue text not null default 'fr';
alter table private.mots_mystere drop constraint if exists mots_mystere_langue_check;
alter table private.mots_mystere add constraint mots_mystere_langue_check check (langue in ('fr', 'en', 'es', 'pt', 'it', 'de'));
alter table private.mots_mystere drop constraint if exists mots_mystere_pkey;
alter table private.mots_mystere add constraint mots_mystere_pkey primary key (langue, mot);
alter table private.mots_mystere drop constraint if exists mots_mystere_rang_key;
alter table private.mots_mystere add constraint mots_mystere_rang_key unique (langue, rang);

-- 220 mots de tous les jours par langue, sans accent à taper ; l'ordre est celui des listes
insert into private.mots_mystere (langue, mot, rang)
select v.langue, m.mot, m.n - 1
from (values
  ('en', 'PIANO HOTEL WAGON STORY DAISY SHARK GRAPE SWEET UNCLE HAPPY GIANT BEACH CRISP TOWEL PAPER SPACE ATTIC SEVEN PASTA LUNCH QUIET PLATE EARLY TOOTH MOUTH DRESS ROBOT SKATE JEWEL CARDS TOAST EIGHT SMILE TWINS CORAL CANDY WHALE BERRY FUZZY SCARF SHELF STONE PORCH PILOT HORSE THREE SLEEP COUCH TEDDY APPLE THUMB SNAIL GLOVE MEDAL JUDGE BIRDS STICK SHOES JELLY TABLE FAIRY SPOON STORE ROUTE TORCH TREES SUGAR NURSE ELBOW MAPLE CHALK PLANE KITTY RAINY DRUMS ROSES QUEEN PHONE WHITE CROWN HOUSE PEACH FEAST NIECE PEDAL NOVEL ONION SYRUP BRUSH CLOCK BREAD EAGLE PURSE EARTH CLASS FROGS CABIN MOVIE SWING TOWER LIONS TRUST PROUD MONTH RIVER TRAIN VIDEO GOOSE CHILD SPICE MOUSE COACH SNACK WORLD BAKER OCEAN FENCE MUSIC ANKLE FLOUR FRUIT FERRY JUICE FROST SUNNY CHAIR GAMES PARTY GLOBE BLACK RULER OLIVE RADIO GRASS MANGO HONEY KNIFE CREAM BENCH PLANT HEART BASIL BACON FLAME BEARS BRICK NIGHT CLOUD SHORE GREEN TIGER SHELL DUCKS CHESS SEEDS GLASS WHEEL SOCKS MOTOR COCOA DANCE BRAVE PEARL PRIZE QUICK MOOSE PIZZA CAMEL LIGHT STEAK SLIDE SHIRT SALAD CHEEK GOATS SPARK SHARE STOVE LAUGH SHEEP JOLLY ROUND MONEY DREAM GUEST COMET FRESH ROBIN CURRY LEMON DWARF RIDER SPORT TRUCK SAUCE YOUNG STAMP ALIEN BUNNY FLOOR FIELD SCORE TODAY SHINY PUPPY GRAND WINDY YEAST TEETH STORM BROWN PAINT WATER PHOTO PANDA MAGIC JEANS BOARD STRAW BRAIN'),
  ('es', 'VASOS GUISO BESOS VIAJE OREJA BOLSO ABRIL GUAPO FELIZ REGLA CINTA HOTEL MANTA ROJOS VERDE VALLE DEDOS BARCA TECHO JABON SOPAS HORNO SALTO CANTO TRAJE ENERO CODOS RUEDA MAGIA LUCES PATIO JULIO METRO VIDEO PLATO TERMO NOCHE POTRO BUENO HOJAS ZORRO LIMON DULCE TRONO RISAS BRUJA PISOS JAMON LENTO MEDIR MUNDO MOTOS CALDO YOGUR PERRO CROMO GLOBO GORRO NIETO LAGOS BRAZO TARTA MESAS TINTA PANDA CALLE PLAZA LETRA CLASE NADAR VIEJO NORTE CHICA PLUMA COSTA LECHE FOTOS NUBES JOVEN TRIGO BATIR ROSAS RITMO FRESA BAILE CAVAR FUEGO LARGO CARRO BANCO OESTE PISTA CACAO LUNAS MEJOR METAL CREMA CARTA RADIO COMER AVION ANCLA PESCA ARBOL OVEJA FRUTA PRIMO NOVIA PLATA CAMPO ANCHO SILLA AVENA JOYAS TEJAS ABEJA TALON CLARO MOSCA NEGRO BURRO FALDA FICHA BEBES CHILE CALOR PADRE COLOR COCHE DUCHA VOLAR SOLES TOCAR PECHO VIVIR LOBOS LISTO AMIGA ARCOS PLAYA MANGO CHICO BANDA SIGLO POLLO GATOS BALON REINA MIRAR BOCAS JARRA ANDAR LAZOS RAYOS LLAVE CABRA PIZZA LIBRO PASTA TORRE SUELO NOVIO QUESO NIETA RATON PAPEL PRIMA LAPIZ RAMPA HIELO MONTE MADRE HOGAR TAZAS MUSEO NIEVE TRUCO JUNIO ASADO SUAVE MELON PIANO NOTAS HUEVO CIELO JUGAR AMIGO TIGRE PATOS RELOJ PERLA ISLAS NAVES SALSA VACAS BOTAS BEBER JUEGO CERDO ARENA NARIZ LUNES BARCO PARED SALON LABIO DADOS ONDAS GALLO TARDE CORTO ARROZ CARNE MANOS LISTA HADAS VELAS NUEVO SELLO ROBOT'),
  ('pt', 'PALCO COPOS GRILO PASTA SORTE PEDRA FOTOS COMER CHAVE TERRA BARCO NOTAS FADAS DEDOS COSTA BOLAS LINDA REINO PATIO LARES ARCOS CABRA TINTA POETA JOGAR ALUNO ARTES MUSEU JOIAS LUVAS JULHO PIZZA OLHAR RISOS URSOS RAIOS LIMPO FRUTA CORVO VOLEI BALAS TENDA ROSAS GRUPO FILME RIMAS TURMA LAGOS METRO RATOS HORTA PORCO FELIZ TARDE JUNHO LONGO OLHOS COROA NUVEM PEITO CINTO NORTE CLARO PRATA CONTO AULAS BRAVO BOTAS GARFO LINDO BARCA ILHAS RAMPA BOLSA CURTO VENTO LARGO PISTA CANTO CESTA BOCAS CASAS VERSO MANTA MUNDO TORRE FORNO CARRO GATOS NOIVA PESCA LEITE AVEIA NOZES SURFE PAPAI SONHO VERDE CAIXA POLVO DOCES VASOS CORES AMIGA TERNO HORAS TELHA NOITE SALTO NAVES BEBES MILHO PROSA ANDAR PORTA VALES ARROZ PATOS GATAS VELAS LUZES PEIXE PRAIA DADOS ONTEM MANGA BICHO SUAVE BRUXA BOLOS PAPEL TRIGO TROCO PULAR VELHO VINHO LISTA PRETO BRASA CALOR SELOS BOLHA RITMO NADAR ZEBRA RODAS CAMPO LENHA FESTA COLAR VIDEO JOGOS PRIMA MOLHO TOCAR LILAS LAPIS GRAMA MEIAS BEBER PIANO ONDAS MOTOS LOBOS TENIS ROTAS NARIZ AMIGO LENTO LIVRO CIRCO CARNE CALDO MASSA PUDIM BANDA CREME TESTA PRATO CARTA TORTA VACAS TRENS MONTE AREIA AZUIS CHUVA VIVER JOVEM SAPOS TIGRE REGRA MAGIA BURRO PANDA LABIO TRONO FAROL OESTE ABRIL CAMAS CACAU CORDA FICHA FOLHA RADIO LETRA MOSCA NOIVO GRATO TROCA HOTEL MAPAS BEIJO BANHO TEMPO DUCHA NETOS DENTE PRIMO'),
  ('it', 'NONNA SCENA CALZE FIORE TRENO PASTO TAZZA CORVO NOTTE TETTO VOLPE METRO ZAINO CIELO ROSSO FETTA SEDIE CORTO POLPO MONTI PANNA PESCI CARRO MAPPA PORTA CALDO MARZO MONDO FIABE COCCO TINTA PIANO OMBRA PENNE BANDA FIUME GAMBA LARGO VIOLA BURRO FESTE NUOVO SALSA RUOTA POETA LETTI CAMPO SONNO MAGIA NUOTO CORSE PACCO CARTA FICHI AMICO PIEDE RITMO LIBRO LEONE BELLO SASSI BIMBA ASINI PORRO UMORE MENTA VIDEO PRATO GATTI NONNO ACQUA PONTE AGLIO HOTEL VERDE ISOLA BAGNO BOSCO PESCA PASTA BRAVO DENTI FUOCO TENDA CAPRA ZUCCA TORRE PORTO FUNGO LATTA SFERA MUCCA FORNO RAMPA CONTO FIGLI GIOCO LARDO RADIO PIUMA BACIO GONNA FESTA SEDIA CIRCO TRAMA BOLLE CALMO LISTA TRENI AVENA VASCA CORSA LAGHI TRONO VALLE ALICE PIZZA COSTA SACCO PALCO CUORE DOLCE ABITO MONTE SOGNI TOCCO PISTA PENNA OCCHI FIABA TERRA NONNI PIGRO BALLO DENTE FORTE PORTE ARCHI LENTO TROTA TONNO STUFA GLOBO PALLA PADRE CARNE PESCE LATTE SASSO BANCO AMICA POSTO RIGHE MIELE TONDO BOCCA MARCA CALZA MUSEO FIENO TEMPO PANDA MAGHI BRODO GALLO BARCA BAFFI GATTO LIBRI CESTO REGNO RUOTE PELLE BOLLA LUNGO BRACE PIEDI LETTO TURNO FURBO TIGRE SPORT TORTA TESTA GRANO MANGO GIOIA MADRE MOSCA BARBA CANTO BRAVA CUOCO SALTO LAMPO COZZE ASINO PERLA VENTO OVEST GOMMA BIMBO GUSTO MAREA SOGNO CAFFE RAZZO PROSA LEGNA BELLA VIGNA BORSA CREMA CARTE VETRO VERSO CORDA ROBOT PALLE'),
  ('de', 'MALEN TASSE NAGEL WEICH BREIT BOHNE STEIN BIENE WANGE PERLE ROMAN TANGO HEUTE STUHL RATTE LIEBE MAPPE KLEID ZEBRA FARBE GABEL PLATZ LAMPE STIRN CREME ZEHEN FEDER TORTE TIGER ROSEN WITZE RADIO PFERD BRAUN APRIL FLUSS PIZZA NACHT PAKET SPIEL RUFEN LINSE BAUEN SCHAF DECKE MUTIG HANDY PUPPE LOTUS BRIEF FEIER JACKE LIPPE REGAL ENGEL KAKAO EICHE KREIS WURST ABEND GEBEN KNOPF MONAT FEUER HOTEL LINIE BIRNE VIDEO KASSE KUNST KISTE TANNE STADT LEUTE KERZE POKAL MILCH POLKA STOFF PIANO LESEN HAFER STIFT MOTOR LASER WOLKE BESEN STERN HONIG STURM KUGEL SEIDE RASEN KOMET KETTE BLUSE KANNE KABEL FUCHS ADLER SEITE TANTE SUPPE LANGE HASEN FISCH RUNDE BAUCH WOCHE ONKEL CURRY SOCKE REISE SALAT FROST NEBEL STROM TAFEL CLOWN REGEN VOGEL TEDDY MARKT BLATT QUARK PASTA BLITZ BITTE TALER TRICK KLEIN WOLLE RAMPE ALIEN BRETT ENTEN REDEN SEHEN ERNTE VATER SONNE ZIEGE ZWEIG WANNE LADEN HEBEL TINTE FALKE KEKSE SPORT RIESE HALLO PAUSE NADEL SAHNE ENKEL FADEN BOGEN PUNKT BOOTE HOLEN ESSEN NUDEL GEIGE ZWERG KATZE SEGEL PANDA ZANGE KEGEL THRON HAFEN BLUME GEHEN NEFFE LEISE KRONE HIRTE KATER ANKER INSEL OHREN TRAUM SEIFE APFEL IDEEN SCHAL BERGE MAGIE JUNGE GURKE ELFEN EIMER TISCH BLASE WAGEN MUSIK KARTE BADEN REGEL HAARE WELLE WESTE LAGER BUCHE STARK BRAUT PARTY ZELTE LINDE MANGO MARKE PILZE PREIS WIESE BODEN PFEIL HUNDE DANKE PALME')
) as v (langue, mots) cross join lateral unnest(string_to_array(v.mots, ' ')) with ordinality as m (mot, n)
on conflict do nothing;

-- le mot français du jour : le même qu'avant, parmi les mots français seulement
create or replace function private.mot_du_jour(d date) returns text
language sql stable security definer set search_path = '' as $$
  select case when d < '2026-12-24'::date
    then (select mot from private.mots_mystere where langue = 'fr' and ancien order by md5(mot || 'nidoo') offset (((d - date '2026-01-01') % 148) + 148) % 148 limit 1)
    else (select mot from private.mots_mystere where langue = 'fr' and rang = (d - '2026-12-24'::date) % (select count(*) from private.mots_mystere where langue = 'fr')) end
$$;
create or replace function private.mot_du_jour(d date, l text) returns text
language sql stable security definer set search_path = '' as $$
  select case when l = 'fr' then private.mot_du_jour(d)
    else (select mot from private.mots_mystere where langue = l and rang = greatest(d - '2026-12-24'::date, 0) % (select count(*) from private.mots_mystere where langue = l)) end
$$;
revoke all on function private.mot_du_jour(date) from public, anon, authenticated;
revoke all on function private.mot_du_jour(date, text) from public, anon, authenticated;

-- ───── La langue de la grille, et celle de la maison ─────
alter table public.mot_maison add column if not exists langue text not null default 'fr';
alter table public.mot_maison drop constraint if exists mot_maison_langue_check;
alter table public.mot_maison add constraint mot_maison_langue_check check (langue in ('fr', 'en', 'es', 'pt', 'it', 'de'));

create table if not exists public.mot_langues (
  family_id uuid primary key references public.families (id) on delete cascade,
  langue text not null check (langue in ('fr', 'en', 'es', 'pt', 'it', 'de')),
  -- choisie dans le jeu ; sinon, la plus parlée dans la maison
  choisie boolean not null default false,
  par uuid references public.members (id) on delete set null,
  maj_le timestamptz not null default now()
);
alter table public.mot_langues enable row level security;
revoke all on public.mot_langues from public, anon, authenticated;
grant select on public.mot_langues to authenticated;
drop policy if exists mot_langues_select on public.mot_langues;
create policy mot_langues_select on public.mot_langues for select to authenticated using (private.is_member(family_id));
create index if not exists mot_langues_par on public.mot_langues (par);
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mot_langues') then
    alter publication supabase_realtime add table public.mot_langues;
  end if;
end $$;

-- la langue de l'appli de chacun : elle ne sert qu'à trouver la plus parlée, personne ne la lit
create table if not exists private.langues_membres (
  member_id uuid primary key references public.members (id) on delete cascade,
  langue text not null check (langue in ('fr', 'en', 'es', 'pt', 'it', 'de')),
  vu_le timestamptz not null default now()
);
alter table private.langues_membres enable row level security;
revoke all on private.langues_membres from public, anon, authenticated;
-- jusqu'à aujourd'hui l'appli ne parlait que français : une maison d'avant le reste, tant que les siens n'en disent pas plus
insert into private.langues_membres (member_id, langue) select id, 'fr' from public.members where user_id is not null on conflict do nothing;

/** L'appli dit la langue de celui qui l'ouvre. Rend celle du mot de la maison. */
create or replace function public.mot_ma_langue(p_family uuid, p_langue text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_member(p_family);
  l text;
  r public.mot_langues%rowtype;
begin
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  if p_langue is null or p_langue not in ('fr', 'en', 'es', 'pt', 'it', 'de') then raise exception 'LANGUE_INCONNUE'; end if;
  insert into private.langues_membres (member_id, langue) values (me, p_langue)
    on conflict (member_id) do update set langue = excluded.langue, vu_le = now();
  -- la plus parlée ; à égalité, celle de qui était là le premier
  select lm.langue into l from private.langues_membres lm join public.members m on m.id = lm.member_id
    where m.family_id = p_family group by lm.langue order by count(*) desc, min(m.joined_at), lm.langue limit 1;
  insert into public.mot_langues as x (family_id, langue) values (p_family, l)
    on conflict (family_id) do update set langue = excluded.langue, maj_le = now() where not x.choisie and x.langue <> excluded.langue;
  select * into r from public.mot_langues where family_id = p_family;
  return jsonb_build_object('langue', r.langue, 'choisie', r.choisie);
end; $$;
revoke all on function public.mot_ma_langue(uuid, text) from public, anon;
grant execute on function public.mot_ma_langue(uuid, text) to authenticated;

/** Choisir la langue du mot, pour toute la maison. */
create or replace function public.mot_choisir_langue(p_family uuid, p_langue text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_member(p_family);
begin
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  if p_langue is null or p_langue not in ('fr', 'en', 'es', 'pt', 'it', 'de') then raise exception 'LANGUE_INCONNUE'; end if;
  insert into public.mot_langues (family_id, langue, choisie, par) values (p_family, p_langue, true, me)
    on conflict (family_id) do update set langue = excluded.langue, choisie = true, par = excluded.par, maj_le = now();
  return jsonb_build_object('langue', p_langue, 'choisie', true);
end; $$;
revoke all on function public.mot_choisir_langue(uuid, text) from public, anon;
grant execute on function public.mot_choisir_langue(uuid, text) to authenticated;

/** Proposer un mot (20261222233000_mot_ensemble.sql), dans la langue de la grille. p_langue : celle que l'appli montre ; si la
 *  maison vient d'en changer, le premier essai ne part pas (il faut d'abord voir le bon clavier). Une appli d'avant n'en dit rien. */
drop function if exists public.mot_proposer(uuid, text, integer);
create or replace function public.mot_proposer(p_family uuid, p_mot text, p_rang integer, p_langue text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.my_member(p_family);
  d date := private.jour_paris();
  w text := upper(private.norm(coalesce(p_mot, '')));
  l text;
  sol text;
  g public.mot_maison%rowtype;
  avant uuid[];
  n integer;
  joueurs integer;
  v_trouve boolean;
  v_fini boolean;
begin
  if me is null then raise exception 'PAS_MEMBRE'; end if;
  if w !~ '^[A-Z]{5}$' then raise exception 'MOT_5_LETTRES'; end if;
  insert into public.mot_maison (family_id, day) values (p_family, d) on conflict do nothing;
  select * into g from public.mot_maison where family_id = p_family and day = d for update;
  n := cardinality(g.mots);
  if g.trouve or n >= 6 then raise exception 'MOT_ENSEMBLE_FINI'; end if;
  if n is distinct from p_rang then raise exception 'MOT_GRILLE_CHANGEE'; end if;
  if w = any (g.mots) then raise exception 'MOT_DEJA_ESSAYE'; end if;
  select count(*) into joueurs from public.members m where m.family_id = p_family and m.user_id is not null;
  -- chacun son tour : pas deux mots de suite, sauf seul dans la maison, ou si personne n'a pris la suite à temps
  if joueurs > 1 and n > 0 and g.auteurs[n] = me and g.reprise > now() then raise exception 'MOT_PAS_TON_TOUR'; end if;
  if n = 0 then
    l := coalesce((select x.langue from public.mot_langues x where x.family_id = p_family), 'fr');
    if p_langue is not null and p_langue <> l then raise exception 'MOT_LANGUE_CHANGEE'; end if;
  else
    l := g.langue;
  end if;
  sol := private.mot_du_jour(d, l);
  avant := g.auteurs;
  n := n + 1;
  v_trouve := w = sol;
  v_fini := v_trouve or n >= 6;
  update public.mot_maison set
    langue = l,
    mots = mots || w,
    motifs = motifs || private.mot_motif(w, sol),
    auteurs = auteurs || me,
    trouve = v_trouve,
    etoiles = case when v_trouve then 7 - n else 0 end,
    solution = case when v_fini then sol end,
    -- une heure pour laisser la main ; le soir, plus personne n'attend après 23 h
    reprise = case when v_fini or joueurs <= 1 then null
      else least(now() + interval '1 hour', greatest(now(), (d + time '23:00') at time zone 'Europe/Paris')) end,
    updated_at = now()
  where family_id = p_family and day = d
  returning * into g;
  if v_trouve then perform private.award(p_family, me, 'mot', 7 - n); end if;
  if not v_fini then perform private.prevenir_mot(p_family, me, avant); end if;
  return to_jsonb(g) - 'family_id' - 'updated_at';
end; $$;
revoke all on function public.mot_proposer(uuid, text, integer, text) from public, anon;
grant execute on function public.mot_proposer(uuid, text, integer, text) to authenticated;
