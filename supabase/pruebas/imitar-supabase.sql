-- Imita lo mínimo de Supabase en un Postgres común para poder probar schema.sql:
-- los roles anon y authenticated, auth.users y auth.uid(), storage y la publicación de Realtime.
create role anon nologin;
create role authenticated nologin;

create schema auth;
create table auth.users (id uuid primary key, email text);
-- En Supabase sale del token. Aquí se finge con: set request.jwt.claim.sub = '<uuid>'
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;

create publication supabase_realtime;

-- Supabase da todos los permisos sobre public a anon y authenticated, y la seguridad la pone RLS.
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
grant usage on schema storage to anon, authenticated;
grant all on storage.objects to anon, authenticated;
grant select on storage.buckets to anon, authenticated;

-- pg_net: en Supabase manda la petición. Aquí la anota en una tabla para poder revisarla.
create schema net;
create table net.enviados (id serial primary key, url text, body jsonb, headers jsonb);
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}',
                              headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint
language sql as $$ insert into net.enviados (url, body, headers) values (url, body, headers) returning id $$;
grant usage on schema net to anon, authenticated;
