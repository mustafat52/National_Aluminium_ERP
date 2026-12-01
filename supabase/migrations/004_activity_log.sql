-- Activity log v2: the app records every action with the signed-in owner's name. Safe to re-run.
create or replace function public.log_event(p_tbl text,p_action text,p_label text) returns void language plpgsql security definer set search_path=public as $$
declare w text;
begin
 if not public.is_owner() then raise exception 'not an owner'; end if;
 select coalesce(o.name,o.email) into w from public.owners o where lower(o.email)=lower(coalesce(auth.jwt()->>'email',''));
 insert into public.activity(who,tbl,row_id,action,label) values(coalesce(w,'unknown'),p_tbl,null,p_action,p_label);
end $$;
revoke all on function public.log_event(text,text,text) from public;
grant execute on function public.log_event(text,text,text) to authenticated;
-- The app now writes clear entries itself, so remove the old automatic generic ones (avoids duplicates).
do $$ declare t text; begin
 foreach t in array array['products','enquiries','quotes','orders','expenses','site_visits','offcuts','recipes'] loop
  execute format('drop trigger if exists trg_log on public.%I',t);
 end loop; end $$;