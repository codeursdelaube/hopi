-- Hopi Premium : un paiement unique (GeniusPay, mobile money ou carte) débloque à vie les cours
-- avancés et les deux derniers cours intermédiaires de toutes les filières (src/lib/learn/path.ts).
-- Chaque achat crée une ligne `payments` ; le Premium n'est activé qu'après vérification du
-- statut auprès de l'API GeniusPay, côté serveur (page de retour ou webhook signé).
-- Table lue et écrite uniquement par le serveur (clé secrète) : aucun droit pour les utilisateurs.

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount int not null check (amount >= 200),
  currency text not null default 'XOF',
  -- Référence GeniusPay (ex. MTX-… ou SANDBOX_…), connue après la création du paiement.
  reference text unique,
  -- Page de paiement GeniusPay, réutilisée si l'utilisateur relance l'achat (lien valable 24 h).
  checkout_url text,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  environment text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index on public.payments (user_id, created_at desc);

-- Idempotence : au plus UN paiement en attente par compte. Un double clic, deux onglets ou un
-- retour arrière ne peuvent pas créer un second paiement (et donc un double débit) : l'insertion
-- concurrente échoue, et l'appli renvoie vers le paiement déjà en cours.
create unique index payments_one_pending_per_user
  on public.payments (user_id) where status = 'pending';

alter table public.payments enable row level security;
revoke all on public.payments from anon, authenticated;

-- Marque le paiement payé et passe le compte en Premium, en une seule transaction.
-- Sans effet si le paiement est déjà validé : le webhook et la page de retour peuvent
-- appeler la fonction en même temps sans rien faire deux fois.
-- Renvoie true si ce paiement vient d'être validé, false s'il l'était déjà.
create or replace function public.complete_payment(p_reference text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  update public.payments
     set status = 'completed', completed_at = now()
   where reference = p_reference and status <> 'completed'
  returning user_id into v_user;

  if v_user is null then
    return false;
  end if;

  update public.profiles set plan = 'premium' where id = v_user;
  return true;
end;
$$;

revoke execute on function public.complete_payment(text) from public, anon, authenticated;
grant execute on function public.complete_payment(text) to service_role;
