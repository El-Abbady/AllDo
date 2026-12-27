-- AllDo cloud setup. Paste this whole file into Supabase: SQL Editor, New query, Run.
-- Each user gets exactly one row. Row level security makes the database itself refuse to
-- show or change anyone else's row, even if the app code had a bug.

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  rev        integer not null default 1,        -- used by the app to detect two devices saving at once
  updated_at timestamptz not null default now()
);

alter table public.user_data enable row level security;

drop policy if exists "read own row"   on public.user_data;
drop policy if exists "insert own row" on public.user_data;
drop policy if exists "update own row" on public.user_data;
drop policy if exists "delete own row" on public.user_data;

create policy "read own row"   on public.user_data for select using (auth.uid() = user_id);
create policy "insert own row" on public.user_data for insert with check (auth.uid() = user_id);
create policy "update own row" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own row" on public.user_data for delete using (auth.uid() = user_id);

create or replace function public.touch_user_data() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists user_data_touch on public.user_data;
create trigger user_data_touch before update on public.user_data
  for each row execute function public.touch_user_data();

-- Nobody who is not signed in can read anything.
revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;
