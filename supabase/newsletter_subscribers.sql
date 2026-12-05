-- Newsletter sign-ups from the home page (api/submit.js, step=subscribe).
-- Safe to run more than once.
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null default 'home',
  created_at timestamptz not null default now(),
  constraint newsletter_subscribers_email_key unique (email),
  constraint newsletter_subscribers_email_shape
    check (email = lower(email) and char_length(email) between 3 and 254)
);

-- RLS on with no policies: visitors can never read or write this table
-- directly. Only the server (service role) inserts and lists.
alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;
