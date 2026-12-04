-- Verrou des cours payants AU NIVEAU DE LA BASE : un compte gratuit ne peut lire ni les
-- exercices ni les termes des cours Premium, même en interrogeant l'API Supabase directement.
-- Cours payants (même règle que premiumUnitIds dans src/lib/learn/path.ts) : tous les cours
-- avancés (B2) et les deux derniers cours intermédiaires (B1) de chaque filière.
-- Les unités et titres de leçons restent visibles (affichés avec une couronne dans le parcours).

-- Fonctions « security definer » : elles lisent les tables sans passer par les politiques RLS
-- (sinon la politique des termes, qui consulte les exercices, ne verrait pas les exercices cachés).

create or replace function public.paid_unit_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.units where level = 'B2'
  union all
  select id
    from (
      select id, row_number() over (partition by field_id order by position desc) as rank
        from public.units
       where level = 'B1'
    ) b1
   where rank <= 2;
$$;

create or replace function public.paid_lesson_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select l.id from public.lessons l where l.unit_id in (select public.paid_unit_ids());
$$;

-- Termes enseignés dans un cours payant, sauf ceux qui ont été mot du jour (montrés à tous).
create or replace function public.paid_term_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select e.term_id
    from public.exercises e
   where e.term_id is not null
     and e.lesson_id in (select public.paid_lesson_ids())
  except
  select d.term_id from public.daily_words d;
$$;

-- Le compte connecté a-t-il débloqué Hopi Premium ?
create or replace function public.has_premium()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.plan = 'premium' from public.profiles p where p.id = (select auth.uid())),
    false
  );
$$;

revoke execute on function public.paid_unit_ids() from public, anon;
revoke execute on function public.paid_lesson_ids() from public, anon;
revoke execute on function public.paid_term_ids() from public, anon;
revoke execute on function public.has_premium() from public, anon;
grant execute on function public.paid_unit_ids() to authenticated, service_role;
grant execute on function public.paid_lesson_ids() to authenticated, service_role;
grant execute on function public.paid_term_ids() to authenticated, service_role;
grant execute on function public.has_premium() to authenticated, service_role;

drop policy "contenu lisible par les connectés" on public.exercises;
create policy "exercices gratuits, ou tous avec Premium" on public.exercises
  for select to authenticated
  using ((select public.has_premium()) or lesson_id not in (select public.paid_lesson_ids()));

drop policy "contenu lisible par les connectés" on public.terms;
create policy "termes gratuits, ou tous avec Premium" on public.terms
  for select to authenticated
  using ((select public.has_premium()) or id not in (select public.paid_term_ids()));
