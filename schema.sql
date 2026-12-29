-- WaxNow: databaseoppsett for Supabase.
-- Lim inn hele filen i SQL Editor og trykk Run. Den kan kjøres flere ganger uten å slette data.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;          -- ikke synlig gjennom API-et
grant usage on schema private to anon, authenticated;

-- ---------- Tabeller ----------
create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,20}$'),
  created_at timestamptz not null default now());

create table if not exists public.logs(
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{6,40}$'),
  data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=20000),
  shared boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(user_id,id));

create table if not exists public.items(      -- egne ski og egne renn
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  id text not null check (id ~ '^[a-z0-9]{6,40}$'),
  kind text not null check (kind in ('ski','race')),
  data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=8000),
  primary key(user_id,id));

create table if not exists public.shops(
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  url text not null default '' check (url='' or url ~ '^https://'));

create table if not exists public.shop_members(
  shop_id uuid references public.shops(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  primary key(shop_id,user_id));

create table if not exists public.tips(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  shop_id uuid references public.shops(id) on delete cascade,   -- tom = løpertips
  data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=12000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());
create index if not exists tips_updated on public.tips(updated_at desc);
create index if not exists logs_shared on public.logs(updated_at desc) where shared;

create table if not exists private.admins(user_id uuid primary key references public.profiles(id) on delete cascade);
create table if not exists private.blocked(user_id uuid primary key references public.profiles(id) on delete cascade);
create table if not exists private.recovery(user_id uuid primary key references public.profiles(id) on delete cascade, hash bytea not null);
create table if not exists private.shop_codes(shop_id uuid primary key references public.shops(id) on delete cascade, hash bytea not null, expires timestamptz not null);
create table if not exists private.hidden(kind text, target text, primary key(kind,target));
create table if not exists private.reports(
  kind text check (kind in ('tip','log')), target text, user_id uuid references public.profiles(id) on delete cascade,
  reason text, created_at timestamptz default now(), primary key(kind,target,user_id));
revoke all on all tables in schema private from public, anon, authenticated;

-- ---------- Hjelpefunksjoner ----------
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from private.admins where user_id=auth.uid()) $$;
create or replace function private.is_blocked(u uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from private.blocked where user_id=u) $$;
create or replace function private.is_hidden(k text,t text) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from private.hidden where kind=k and target=t) $$;
create or replace function private.is_member(s uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.shop_members where shop_id=s and user_id=auth.uid()) $$;
create or replace function private.code_hash(c text) returns bytea language sql immutable set search_path='' as
$$ select sha256(convert_to(regexp_replace(upper(coalesce(c,'')),'[^A-Z0-9]','','g'),'UTF8')) $$;
create or replace function private.make_code(n int) returns text language plpgsql volatile set search_path='' as $$
declare b bytea:=extensions.gen_random_bytes(n); r text:=''; begin
  for i in 0..n-1 loop
    if i>0 and i%5=0 then r:=r||'-'; end if;
    r:=r||substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',(get_byte(b,i)&31)+1,1);
  end loop; return r; end $$;

-- ---------- Ny bruker får profil automatisk ----------
create or replace function private.new_user() returns trigger language plpgsql security definer set search_path='' as $$
begin insert into public.profiles(id,username) values(new.id,lower(split_part(new.email,'@',1))); return new; end $$;
drop trigger if exists waxnow_new_user on auth.users;
create trigger waxnow_new_user after insert on auth.users for each row execute function private.new_user();

-- ---------- Grenser mot spam ----------
create or replace function private.limits() returns trigger language plpgsql security definer set search_path='' as $$
declare n int; begin
  if tg_table_name='tips' then
    select count(*) into n from public.tips where user_id=new.user_id and created_at>now()-interval '1 day';
    if n >= (case when new.shop_id is null then 20 else 200 end) then raise exception 'For mange tips i dag' using errcode='P0001'; end if;
  elsif tg_table_name='logs' then
    select count(*) into n from public.logs where user_id=new.user_id;
    if n>=1000 and not exists(select 1 from public.logs where user_id=new.user_id and id=new.id) then raise exception 'Loggen er full' using errcode='P0001'; end if;
  else
    select count(*) into n from public.items where user_id=new.user_id;
    if n>=300 and not exists(select 1 from public.items where user_id=new.user_id and id=new.id) then raise exception 'For mange ski eller renn' using errcode='P0001'; end if;
  end if; return new; end $$;
drop trigger if exists lim on public.tips;  create trigger lim before insert on public.tips  for each row execute function private.limits();
drop trigger if exists lim on public.logs;  create trigger lim before insert on public.logs  for each row execute function private.limits();
drop trigger if exists lim on public.items; create trigger lim before insert on public.items for each row execute function private.limits();
create or replace function private.touch() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at:=now(); return new; end $$;
drop trigger if exists touch on public.tips; create trigger touch before update on public.tips for each row execute function private.touch();
drop trigger if exists touch on public.logs; create trigger touch before update on public.logs for each row execute function private.touch();

-- ---------- Tilgangsregler ----------
alter table public.profiles enable row level security;
alter table public.logs enable row level security;
alter table public.items enable row level security;
alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.tips enable row level security;

revoke all on public.profiles,public.logs,public.items,public.shops,public.shop_members,public.tips from anon,authenticated;
grant select on public.profiles,public.logs,public.shops,public.tips to anon,authenticated;
grant insert,update,delete on public.logs to authenticated;
grant select,insert,update,delete on public.items to authenticated;
grant insert(shop_id,data),update(data),delete on public.tips to authenticated;

drop policy if exists les on public.profiles; create policy les on public.profiles for select using (true);
drop policy if exists les on public.shops;    create policy les on public.shops for select using (true);

drop policy if exists les on public.logs; create policy les on public.logs for select using
  (user_id=(select auth.uid()) or (shared and not private.is_blocked(user_id) and not private.is_hidden('log',user_id::text||'/'||id)));
drop policy if exists ny on public.logs; create policy ny on public.logs for insert to authenticated with check
  (user_id=(select auth.uid()) and not (shared and private.is_blocked(user_id)));
drop policy if exists endre on public.logs; create policy endre on public.logs for update to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
drop policy if exists slett on public.logs; create policy slett on public.logs for delete to authenticated using (user_id=(select auth.uid()));

drop policy if exists egne on public.items; create policy egne on public.items for all to authenticated
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

drop policy if exists les on public.tips; create policy les on public.tips for select using
  (user_id=(select auth.uid()) or (not private.is_blocked(user_id) and not private.is_hidden('tip',id::text)));
drop policy if exists ny on public.tips; create policy ny on public.tips for insert to authenticated with check
  (user_id=(select auth.uid()) and not private.is_blocked(user_id) and (shop_id is null or private.is_member(shop_id)));
drop policy if exists endre on public.tips; create policy endre on public.tips for update to authenticated
  using (not private.is_blocked((select auth.uid())) and case when shop_id is null then user_id=(select auth.uid()) else private.is_member(shop_id) end)
  with check (not private.is_blocked((select auth.uid())) and case when shop_id is null then user_id=(select auth.uid()) else private.is_member(shop_id) end);
drop policy if exists slett on public.tips; create policy slett on public.tips for delete to authenticated
  using (user_id=(select auth.uid()) or (shop_id is not null and private.is_member(shop_id)) or private.is_admin());

-- ---------- Konto ----------
create or replace function public.my_status() returns json language sql stable security definer set search_path='' as $$
  select json_build_object('username',p.username,'admin',private.is_admin(),'blocked',private.is_blocked(p.id),
   'has_code',exists(select 1 from private.recovery r where r.user_id=p.id),
   'shops',coalesce((select json_agg(json_build_object('id',s.id,'name',s.name,
      'members',(select json_agg(json_build_object('id',q.id,'username',q.username) order by q.username) from public.shop_members m2 join public.profiles q on q.id=m2.user_id where m2.shop_id=s.id)) order by s.name)
      from public.shop_members m join public.shops s on s.id=m.shop_id where m.user_id=p.id),'[]'::json))
  from public.profiles p where p.id=auth.uid() $$;

create or replace function public.new_recovery_code() returns text language plpgsql security definer set search_path='' as $$
declare c text:=private.make_code(20); begin
  if auth.uid() is null then raise exception 'Ikke logget inn' using errcode='P0001'; end if;
  insert into private.recovery values(auth.uid(),private.code_hash(c)) on conflict(user_id) do update set hash=excluded.hash;
  return c; end $$;

-- Glemt passord: riktig brukernavn og kode gir nytt passord, ny kode og utlogging overalt
create or replace function public.reset_password(p_username text,p_code text,p_password text) returns text language plpgsql security definer set search_path='' as $$
declare u uuid; c text; begin
  if char_length(coalesce(p_password,''))<8 or octet_length(p_password)>72 then raise exception 'Passordet må ha minst 8 tegn' using errcode='P0001'; end if;
  select p.id into u from public.profiles p join private.recovery r on r.user_id=p.id
   where p.username=lower(trim(p_username)) and r.hash=private.code_hash(p_code);
  if u is null then raise exception 'Feil brukernavn eller kode' using errcode='P0001'; end if;
  update auth.users set encrypted_password=extensions.crypt(p_password,extensions.gen_salt('bf',10)),updated_at=now() where id=u;
  delete from auth.sessions where user_id=u;
  c:=private.make_code(20);
  update private.recovery set hash=private.code_hash(c) where user_id=u;
  return c; end $$;

create or replace function public.delete_account() returns void language plpgsql security definer set search_path='' as $$
begin if auth.uid() is null then raise exception 'Ikke logget inn' using errcode='P0001'; end if;
  delete from auth.users where id=auth.uid(); end $$;

-- ---------- Butikker ----------
create or replace function public.shop_new_code(p_shop uuid) returns text language plpgsql security definer set search_path='' as $$
declare c text:=private.make_code(15); begin
  if not (private.is_admin() or (private.is_member(p_shop) and not private.is_blocked(auth.uid()))) then raise exception 'Ingen tilgang' using errcode='P0001'; end if;
  insert into private.shop_codes values(p_shop,private.code_hash(c),now()+interval '14 days')
   on conflict(shop_id) do update set hash=excluded.hash,expires=excluded.expires;
  return c; end $$;

create or replace function public.redeem_shop_code(p_code text) returns text language plpgsql security definer set search_path='' as $$
declare s uuid; begin
  if auth.uid() is null or private.is_blocked(auth.uid()) then raise exception 'Ingen tilgang' using errcode='P0001'; end if;
  select shop_id into s from private.shop_codes where hash=private.code_hash(p_code) and expires>now();
  if s is null then raise exception 'Koden er feil eller utløpt' using errcode='P0001'; end if;
  insert into public.shop_members values(s,auth.uid()) on conflict do nothing;
  return (select name from public.shops where id=s); end $$;

create or replace function public.shop_remove_member(p_shop uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$
begin if not (private.is_admin() or private.is_member(p_shop)) then raise exception 'Ingen tilgang' using errcode='P0001'; end if;
  delete from public.shop_members where shop_id=p_shop and user_id=p_user;
  delete from private.shop_codes where shop_id=p_shop; end $$;   -- gammel kode skal ikke slippe noen inn igjen

-- ---------- Rapportering ----------
-- Løpertips og delte logger skjules etter tre rapporter fra kontoer eldre enn ett døgn.
-- Butikktips skjules ikke automatisk, så konkurrenter ikke kan rapportere hverandre bort.
create or replace function public.report(p_kind text,p_target text,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare n int; begin
  if auth.uid() is null or private.is_blocked(auth.uid()) then raise exception 'Logg inn for å rapportere' using errcode='P0001'; end if;
  if not ((p_kind='tip' and exists(select 1 from public.tips where id::text=p_target)) or
          (p_kind='log' and exists(select 1 from public.logs where shared and user_id::text||'/'||id=p_target))) then raise exception 'Fant ikke innlegget' using errcode='P0001'; end if;
  insert into private.reports values(p_kind,p_target,auth.uid(),left(coalesce(p_reason,''),300)) on conflict do nothing;
  select count(*) into n from private.reports r join public.profiles p on p.id=r.user_id where r.kind=p_kind and r.target=p_target and p.created_at<now()-interval '1 day';
  if n>=3 and not exists(select 1 from public.tips where p_kind='tip' and id::text=p_target and shop_id is not null) then
    insert into private.hidden values(p_kind,p_target) on conflict do nothing; end if; end $$;

-- ---------- Bare for deg som eier ----------
create or replace function private.need_admin() returns void language plpgsql stable security definer set search_path='' as $$
begin if not private.is_admin() then raise exception 'Ingen tilgang' using errcode='P0001'; end if; end $$;

create or replace function public.admin_overview() returns json language plpgsql stable security definer set search_path='' as $$
begin perform private.need_admin(); return json_build_object(
  'users',(select count(*) from public.profiles),
  'shops',coalesce((select json_agg(json_build_object('id',s.id,'name',s.name,'url',s.url,'tips',(select count(*) from public.tips t where t.shop_id=s.id),
     'members',coalesce((select json_agg(json_build_object('id',p.id,'username',p.username) order by p.username) from public.shop_members m join public.profiles p on p.id=m.user_id where m.shop_id=s.id),'[]'::json)) order by s.name) from public.shops s),'[]'::json),
  'reports',coalesce((select json_agg(x) from (select r.kind,r.target,count(*) n,string_agg(nullif(r.reason,''),' · ') reasons,private.is_hidden(r.kind,r.target) hidden,
      coalesce(t.user_id,l.user_id) author,p.username,coalesce(t.data,l.data) data from private.reports r
      left join public.tips t on r.kind='tip' and t.id::text=r.target left join public.logs l on r.kind='log' and l.user_id::text||'/'||l.id=r.target
      left join public.profiles p on p.id=coalesce(t.user_id,l.user_id)
      where coalesce(t.user_id,l.user_id) is not null
      group by r.kind,r.target,t.user_id,l.user_id,p.username,t.data,l.data order by max(r.created_at) desc limit 100) x),'[]'::json),
  'blocked',coalesce((select json_agg(json_build_object('id',p.id,'username',p.username)) from private.blocked b join public.profiles p on p.id=b.user_id),'[]'::json)); end $$;

create or replace function public.admin_create_shop(p_name text,p_url text) returns text language plpgsql security definer set search_path='' as $$
declare s uuid; begin perform private.need_admin();
  insert into public.shops(name,url) values(trim(p_name),coalesce(trim(p_url),'')) returning id into s; return public.shop_new_code(s); end $$;
create or replace function public.admin_delete_shop(p_shop uuid) returns void language plpgsql security definer set search_path='' as $$
begin perform private.need_admin(); delete from public.shops where id=p_shop; end $$;
create or replace function public.admin_report(p_kind text,p_target text,p_hide boolean) returns void language plpgsql security definer set search_path='' as $$
begin perform private.need_admin();
  if p_hide then insert into private.hidden values(p_kind,p_target) on conflict do nothing;
  else delete from private.hidden where kind=p_kind and target=p_target; end if;
  delete from private.reports where kind=p_kind and target=p_target; end $$;
create or replace function public.admin_block(p_user uuid,p_on boolean) returns void language plpgsql security definer set search_path='' as $$
begin perform private.need_admin();
  if p_on then insert into private.blocked values(p_user) on conflict do nothing; else delete from private.blocked where user_id=p_user; end if; end $$;

-- ---------- Hvem kan kalle hva ----------
revoke execute on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_admin(),private.is_blocked(uuid),private.is_hidden(text,text),private.is_member(uuid) to anon,authenticated;
revoke execute on function public.my_status(),public.new_recovery_code(),public.reset_password(text,text,text),public.delete_account(),
  public.shop_new_code(uuid),public.redeem_shop_code(text),public.shop_remove_member(uuid,uuid),public.report(text,text,text),
  public.admin_overview(),public.admin_create_shop(text,text),public.admin_delete_shop(uuid),public.admin_report(text,text,boolean),public.admin_block(uuid,boolean)
  from public,anon,authenticated;
grant execute on function public.my_status(),public.new_recovery_code(),public.delete_account(),
  public.shop_new_code(uuid),public.redeem_shop_code(text),public.shop_remove_member(uuid,uuid),public.report(text,text,text),
  public.admin_overview(),public.admin_create_shop(text,text),public.admin_delete_shop(uuid),public.admin_report(text,text,boolean),public.admin_block(uuid,boolean)
  to authenticated;
grant execute on function public.reset_password(text,text,text) to anon,authenticated;
notify pgrst,'reload schema';
