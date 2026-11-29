-- Run after 001. Gives each owner a display name for the welcome screen and adds the four owners.
-- BEFORE RUNNING: replace the four example emails with the owners' real email addresses.
alter table public.owners add column if not exists name text;
insert into public.owners(email,name) values
 ('hakimuddin@example.com','Hakimuddin Bhai'),
 ('aliasgar@example.com','Ali Asgar Bhai'),
 ('huzefa@example.com','Huzefa Bhai'),
 ('taha@example.com','Taha Bhai')
on conflict (email) do update set name=excluded.name;
