-- Codes promo Hopi Premium : générés uniquement par le compte administrateur
-- (adokoueric117@gmail.com) depuis les Réglages. Permettent d'offrir Hopi Premium
-- gratuitement à un nombre maximal de personnes pendant une durée limitée.
-- Tables lues et écrites uniquement par le serveur (clé secrète) : aucun droit client.

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(btrim(code)) and char_length(code) between 4 and 32),
  max_uses int not null check (max_uses >= 1 and max_uses <= 10000),
  used_count int not null default 0 check (used_count >= 0),
  expires_at timestamptz not null,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index promo_codes_created_at_idx on public.promo_codes (created_at desc);

create table public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  promo_code_id uuid not null references public.promo_codes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (promo_code_id, user_id)
);

create index promo_redemptions_user_idx on public.promo_redemptions (user_id);

alter table public.promo_codes enable row level security;
revoke all on public.promo_codes from anon, authenticated;

alter table public.promo_redemptions enable row level security;
revoke all on public.promo_redemptions from anon, authenticated;

-- Utilise un code promo et passe le compte en Premium en une seule transaction atomique.
-- Le verrou `for update` empêche deux utilisateurs simultanés de dépasser `max_uses`.
create or replace function public.redeem_promo_code(p_code text, p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_plan text;
  v_promo public.promo_codes%rowtype;
begin
  if v_code = '' then
    return 'not_found';
  end if;

  select plan into v_plan
    from public.profiles
   where id = p_user_id
   for update;

  if v_plan is null then
    return 'not_found';
  end if;

  if v_plan = 'premium' then
    return 'already_premium';
  end if;

  select * into v_promo
    from public.promo_codes
   where code = v_code
   for update;

  if not found then
    return 'not_found';
  end if;

  if not v_promo.is_active then
    return 'inactive';
  end if;

  if v_promo.expires_at <= now() then
    return 'expired';
  end if;

  if v_promo.used_count >= v_promo.max_uses then
    return 'exhausted';
  end if;

  if exists (
    select 1 from public.promo_redemptions
     where promo_code_id = v_promo.id and user_id = p_user_id
  ) then
    return 'already_used';
  end if;

  insert into public.promo_redemptions (promo_code_id, user_id)
  values (v_promo.id, p_user_id);

  update public.promo_codes
     set used_count = used_count + 1
   where id = v_promo.id;

  update public.profiles
     set plan = 'premium'
   where id = p_user_id;

  return 'redeemed';
end;
$$;

revoke execute on function public.redeem_promo_code(text, uuid) from public, anon, authenticated;
grant execute on function public.redeem_promo_code(text, uuid) to service_role;
