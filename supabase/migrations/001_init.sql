-- National Glass & Aluminium: phase 1 schema. Run once in the Supabase SQL editor. Safe to re-run.
create table if not exists public.owners(email text primary key, name text);
create or replace function public.is_owner() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from public.owners where lower(email)=lower(coalesce(auth.jwt()->>'email',''))) $$;
create table if not exists public.activity(id bigserial primary key, at timestamptz not null default now(), who text, tbl text, row_id text, action text, label text);
create or replace function public.touch() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create or replace function public.log_change() returns trigger language plpgsql security definer set search_path=public as $$
declare r record;
begin r:=case when tg_op='DELETE' then old else new end;
 insert into public.activity(who,tbl,row_id,action,label) values(coalesce(auth.jwt()->>'email','system'),tg_table_name,r.id,lower(tg_op),coalesce(r.data->>'name',r.data->>'no',r.id));
 return r; end $$;
do $$ declare t text; begin
 foreach t in array array['products','enquiries','quotes','orders','expenses','site_visits','offcuts','recipes','settings'] loop
  execute format('create table if not exists public.%I(id text primary key, data jsonb not null default ''{}''::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now())',t);
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists owners_all on public.%I',t);
  execute format('create policy owners_all on public.%I for all to authenticated using (public.is_owner()) with check (public.is_owner())',t);
  execute format('drop trigger if exists trg_touch on public.%I',t);
  execute format('create trigger trg_touch before update on public.%I for each row execute function public.touch()',t);
  if t<>'settings' then
   execute format('drop trigger if exists trg_log on public.%I',t);
   execute format('create trigger trg_log after insert or update or delete on public.%I for each row execute function public.log_change()',t);
  end if;
  begin execute format('alter publication supabase_realtime add table public.%I',t); exception when others then null; end;
 end loop; end $$;
alter table public.owners enable row level security; alter table public.activity enable row level security;
drop policy if exists owners_read on public.owners; create policy owners_read on public.owners for select to authenticated using (public.is_owner());
drop policy if exists act_read on public.activity; create policy act_read on public.activity for select to authenticated using (public.is_owner());
-- Next: add the owners, then create their logins under Authentication > Users:
-- insert into public.owners(email) values ('owner1@example.com'),('owner2@example.com');
