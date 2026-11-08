-- Maître Hopi de la semaine : dimanche à 18 h (UTC, l'heure de Lomé), le classement se fige et
-- le premier est élu. Sa carte est conservée ici, avec le nom qu'il avait au moment de l'élection.
-- Table lue et écrite uniquement par le serveur (clé secrète) : aucun droit pour les utilisateurs.

create table public.weekly_champions (
  week_start date primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  display_name text,
  weekly_xp int not null check (weekly_xp > 0),
  crowned_at timestamptz not null default now(),
  -- Rempli quand le champion a vu l'animation (une seule fois).
  celebrated_at timestamptz
);

create index on public.weekly_champions (user_id, week_start desc);

alter table public.weekly_champions enable row level security;
revoke all on public.weekly_champions from anon, authenticated;

-- Le classement ne compte plus les XP gagnés après dimanche 18 h.
-- À égalité, le premier arrivé à ce total passe devant.
create or replace function public.weekly_leaderboard(limit_count int default 50)
returns table (display_name text, avatar_url text, weekly_xp bigint, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.display_name,
    p.avatar_url,
    sum(e.amount)::bigint as weekly_xp,
    p.id = (select auth.uid()) as is_me
  from public.xp_events e
  join public.profiles p on p.id = e.user_id
  where e.created_at >= date_trunc('week', now() at time zone 'utc') at time zone 'utc'
    and e.created_at <
      (date_trunc('week', now() at time zone 'utc') + interval '6 days 18 hours') at time zone 'utc'
  group by p.id, p.display_name, p.avatar_url
  order by weekly_xp desc, max(e.created_at), p.id
  limit least(greatest(limit_count, 1), 100);
$$;

-- Élit le champion de la dernière semaine figée. Sans effet si c'est déjà fait (appels simultanés
-- compris) ou si personne n'a gagné d'XP. Les semaines d'avant cette fonctionnalité sont ignorées.
create or replace function public.crown_weekly_champion(p_now timestamptz default now())
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamp := p_now at time zone 'utc';
  v_week timestamp := date_trunc('week', v_now);
begin
  if v_now < v_week + interval '6 days 18 hours' then
    v_week := v_week - interval '7 days';
  end if;
  if v_week < timestamp '2026-11-02' then
    return;
  end if;

  insert into public.weekly_champions (week_start, user_id, display_name, weekly_xp)
  select v_week::date, p.id, p.display_name, sum(e.amount)::int
  from public.xp_events e
  join public.profiles p on p.id = e.user_id
  where e.created_at >= v_week at time zone 'utc'
    and e.created_at < (v_week + interval '6 days 18 hours') at time zone 'utc'
  group by p.id, p.display_name
  having sum(e.amount) > 0
  order by sum(e.amount) desc, max(e.created_at), p.id
  limit 1
  on conflict (week_start) do nothing;
end;
$$;

revoke execute on function public.crown_weekly_champion(timestamptz)
  from public, anon, authenticated;
grant execute on function public.crown_weekly_champion(timestamptz) to service_role;
