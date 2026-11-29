-- Activity log shows the owner's name (for example "Huzefa Bhai") instead of the email. Safe to re-run.
create or replace function public.log_change() returns trigger language plpgsql security definer set search_path=public as $$
declare r record; w text;
begin r:=case when tg_op='DELETE' then old else new end;
 select coalesce(o.name,o.email) into w from public.owners o where lower(o.email)=lower(coalesce(auth.jwt()->>'email',''));
 insert into public.activity(who,tbl,row_id,action,label) values(coalesce(w,auth.jwt()->>'email','system'),tg_table_name,r.id,lower(tg_op),coalesce(r.data->>'name',r.data->>'no',r.id));
 return r; end $$;
