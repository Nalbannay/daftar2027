create table if not exists public.daftar_docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^(main|d-[0-9]{4}-[0-9]{2})$'),
  j text not null check (length(j) < 2000000),
  rev integer not null default 1,
  primary key (user_id, id)
);
alter table public.daftar_docs enable row level security;
revoke all on public.daftar_docs from anon;
grant select, insert, update, delete on public.daftar_docs to authenticated;
drop policy if exists "own rows" on public.daftar_docs;
create policy "own rows" on public.daftar_docs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
