-- Executar uma vez em um projeto Supabase novo.
create extension if not exists postgis with schema extensions;

create table public.trees (
  id uuid primary key,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  location extensions.geography(Point, 4326) generated always as
    (extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography) stored,
  category text not null check (category in ('pink','yellow','white','gray','green')),
  species text not null default '' check (char_length(species) <= 120),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  photo_path text not null unique,
  constraint owned_photo check (photo_path = created_by::text || '/' || id::text || '.jpg')
);
create index trees_location_idx on public.trees using gist (location);
alter table public.trees enable row level security;

-- Leituras públicas, sem expor o identificador da conta Google.
revoke all on public.trees from anon, authenticated;
grant select (id,lat,lng,category,species,notes,created_at,photo_path) on public.trees to anon, authenticated;
grant insert (id,lat,lng,category,species,notes,created_by,photo_path) on public.trees to authenticated;
create policy "Public map" on public.trees for select to anon, authenticated using (true);
create policy "Authenticated discoveries" on public.trees for insert to authenticated
  with check (auth.uid() = created_by);

-- Bucket público: a fotografia é pública por design. Limitar upload à pasta
-- da conta autenticada, tipo JPEG e 2 MiB. Nunca usar service_role no frontend.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('tree-photos','tree-photos',true,2097152,array['image/jpeg'])
on conflict (id) do nothing;

create policy "Upload own tree photo" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'tree-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name),1) = 1
    and storage.extension(name) = 'jpg'
  );

-- Remoção de upload órfão pelo próprio autor; não permite remover foto
-- vinculada a uma árvore existente. A API Storage exige SELECT para DELETE.
create policy "Read own uploads" on storage.objects for select to authenticated
  using (bucket_id = 'tree-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create or replace function public.is_registered_photo(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trees t where t.photo_path = path)
$$;
revoke all on function public.is_registered_photo(text) from public;
grant execute on function public.is_registered_photo(text) to authenticated;
create policy "Delete own orphan photo" on storage.objects for delete to authenticated
  using (bucket_id = 'tree-photos' and (storage.foldername(name))[1] = auth.uid()::text
    and not public.is_registered_photo(name));
