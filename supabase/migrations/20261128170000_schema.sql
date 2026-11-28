-- AIM Construct: schema, row-level security and storage.
--
-- Access model
--   anon          : may read the published snapshot and approved reviews. Nothing else.
--   authenticated : nothing, unless the user is listed in public.admins.
--   admins        : full access to content, reviews, contact requests and gallery files.
--   service_role  : used only inside Edge Functions (form submissions, rate limiting).
-- Visitors never insert rows directly; the forms go through Edge Functions.

-- ---------------------------------------------------------------- admins
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
comment on table public.admins is 'Users allowed to administer the site. Rows are added by SQL only, never from the browser.';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

-- ---------------------------------------------------------------- content (drafts)
create table public.site_documents (
  key        text primary key check (key in ('site', 'ui', 'legal')),
  data       jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
comment on table public.site_documents is 'Draft site settings, interface strings and legal texts, as edited in the admin panel.';

create table public.service_categories (
  id       text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  sort     integer not null default 0,
  slug_ro  text not null unique check (slug_ro ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug_ru  text not null unique check (slug_ru ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ro  text not null check (char_length(name_ro) between 1 and 120),
  name_ru  text not null check (char_length(name_ru) between 1 and 120),
  intro_ro text not null default '',
  intro_ru text not null default ''
);

create table public.services (
  id           text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category_id  text not null references public.service_categories (id) on delete restrict,
  sort         integer not null default 0,
  is_active    boolean not null default true,
  slug_ro      text not null unique check (slug_ro ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  slug_ru      text not null unique check (slug_ru ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ro      text not null check (char_length(name_ro) between 1 and 120),
  name_ru      text not null check (char_length(name_ru) between 1 and 120),
  image        text check (image is null or char_length(image) <= 300),
  -- keywords, summary, intro, what, included, materials, steps, benefits; each { "ro": ..., "ru": ... }
  content      jsonb not null check (jsonb_typeof(content) = 'object'),
  needs_review boolean not null default true,
  updated_at   timestamptz not null default now()
);
create index services_category_idx on public.services (category_id, sort);
comment on column public.services.is_active is 'false hides the service from the public site without deleting its content.';

create table public.gallery_projects (
  id             uuid primary key default gen_random_uuid(),
  sort           integer not null default 0,
  category       text not null check (char_length(category) between 1 and 40),
  title_ro       text not null check (char_length(title_ro) between 1 and 120),
  title_ru       text not null check (char_length(title_ru) between 1 and 120),
  description_ro text not null default '' check (char_length(description_ro) <= 600),
  description_ru text not null default '' check (char_length(description_ru) <= 600),
  alt_ro         text not null check (char_length(alt_ro) between 1 and 300),
  alt_ru         text not null check (char_length(alt_ru) between 1 and 300),
  -- Either the name of an image bundled with the site, or a path inside the "gallery" bucket.
  image          text not null check (char_length(image) between 1 and 300),
  width          integer not null check (width between 1 and 10000),
  height         integer not null check (height between 1 and 10000),
  is_published   boolean not null default true,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------- visitor submissions
create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 60),
  rating      smallint not null check (rating between 1 and 5),
  body        text not null check (char_length(body) between 10 and 1000),
  lang        text not null check (lang in ('ro', 'ru')),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  consent_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null
);
create index reviews_status_idx on public.reviews (status, created_at desc);

create table public.contact_requests (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 80),
  phone      text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  message    text not null default '' check (char_length(message) <= 1500),
  lang       text not null check (lang in ('ro', 'ru')),
  page       text not null default '' check (char_length(page) <= 200),
  status     text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contact_requests_status_idx on public.contact_requests (status, created_at desc);
comment on table public.contact_requests is 'Personal data. Readable by admins only. Delete rows according to the retention period in the privacy policy.';

-- ---------------------------------------------------------------- publishing
create table public.publish_versions (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  note       text not null default '' check (char_length(note) <= 300),
  snapshot   jsonb not null
);

create table public.published_site (
  id           smallint primary key default 1 check (id = 1),
  version_id   bigint references public.publish_versions (id) on delete set null,
  published_at timestamptz not null default now(),
  snapshot     jsonb not null
);
comment on table public.published_site is 'The one snapshot the public site is built from. Public content only.';

create table public.activity_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  actor     uuid references auth.users (id) on delete set null,
  action    text not null check (char_length(action) <= 60),
  entity    text not null default '' check (char_length(entity) <= 60),
  entity_id text not null default '' check (char_length(entity_id) <= 120)
);
create index activity_log_at_idx on public.activity_log (at desc);

create table public.rate_limits (
  bucket       text not null,
  ip_hash      text not null,
  window_start timestamptz not null,
  hits         integer not null default 1,
  primary key (bucket, ip_hash, window_start)
);
comment on table public.rate_limits is 'Counters for the public forms. Holds a salted hash of the IP, never the address. Rows older than a day are purged.';

-- ---------------------------------------------------------------- functions

-- Assembles everything public into one JSON document. Internal: not callable through the API.
create or replace function public.build_snapshot()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'site',  (select data from public.site_documents where key = 'site'),
    'ui',    (select data from public.site_documents where key = 'ui'),
    'legal', (select data from public.site_documents where key = 'legal'),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'category', jsonb_build_object(
          'id', c.id,
          'slug',  jsonb_build_object('ro', c.slug_ro,  'ru', c.slug_ru),
          'name',  jsonb_build_object('ro', c.name_ro,  'ru', c.name_ru),
          'intro', jsonb_build_object('ro', c.intro_ro, 'ru', c.intro_ru)),
        'services', coalesce((
          select jsonb_agg(s.content || jsonb_build_object(
            'id', s.id,
            'slug', jsonb_build_object('ro', s.slug_ro, 'ru', s.slug_ru),
            'name', jsonb_build_object('ro', s.name_ro, 'ru', s.name_ru),
            'image', s.image) order by s.sort, s.id)
          from public.services s
          where s.category_id = c.id and s.is_active), '[]'::jsonb)
      ) order by c.sort, c.id)
      from public.service_categories c), '[]'::jsonb),
    'gallery', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', g.id, 'image', g.image, 'width', g.width, 'height', g.height, 'category', g.category,
        'title',       jsonb_build_object('ro', g.title_ro,       'ru', g.title_ru),
        'description', jsonb_build_object('ro', g.description_ro, 'ru', g.description_ru),
        'alt',         jsonb_build_object('ro', g.alt_ro,         'ru', g.alt_ru)) order by g.sort, g.created_at)
      from public.gallery_projects g
      where g.is_published), '[]'::jsonb)
  );
$$;
revoke all on function public.build_snapshot() from public, anon, authenticated;

-- Publish the current drafts. Admins only.
create or replace function public.publish_site(p_note text default '')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_snapshot jsonb;
  v_id bigint;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  v_snapshot := public.build_snapshot();
  if v_snapshot -> 'site' is null or v_snapshot -> 'ui' is null or v_snapshot -> 'legal' is null then
    raise exception 'site, ui and legal documents must exist before publishing';
  end if;
  insert into public.publish_versions (created_by, note, snapshot)
  values ((select auth.uid()), left(coalesce(p_note, ''), 300), v_snapshot)
  returning id into v_id;
  insert into public.published_site (id, version_id, published_at, snapshot)
  values (1, v_id, now(), v_snapshot)
  on conflict (id) do update
    set version_id = excluded.version_id, published_at = excluded.published_at, snapshot = excluded.snapshot;
  insert into public.activity_log (actor, action, entity, entity_id)
  values ((select auth.uid()), 'publish', 'version', v_id::text);
  return v_id;
end;
$$;
revoke all on function public.publish_site(text) from public, anon;
grant execute on function public.publish_site(text) to authenticated;

-- Put an earlier published version back on the public site. Drafts are left untouched.
create or replace function public.restore_version(p_version_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_snapshot jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select snapshot into v_snapshot from public.publish_versions where id = p_version_id;
  if v_snapshot is null then
    raise exception 'version % not found', p_version_id;
  end if;
  update public.published_site
     set version_id = p_version_id, published_at = now(), snapshot = v_snapshot
   where id = 1;
  insert into public.activity_log (actor, action, entity, entity_id)
  values ((select auth.uid()), 'restore', 'version', p_version_id::text);
end;
$$;
revoke all on function public.restore_version(bigint) from public, anon;
grant execute on function public.restore_version(bigint) to authenticated;

-- Fixed-window rate limiter for the public forms. Returns true when the call is allowed.
create or replace function public.check_rate_limit(p_bucket text, p_ip_hash text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';
  insert into public.rate_limits (bucket, ip_hash, window_start, hits)
  values (p_bucket, p_ip_hash, v_window, 1)
  on conflict (bucket, ip_hash, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  return v_hits <= p_max;
end;
$$;
revoke all on function public.check_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, text, integer, integer) to service_role;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger site_documents_touch   before update on public.site_documents   for each row execute function public.touch_updated_at();
create trigger services_touch         before update on public.services         for each row execute function public.touch_updated_at();
create trigger contact_requests_touch before update on public.contact_requests for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------- row-level security
alter table public.admins             enable row level security;
alter table public.site_documents     enable row level security;
alter table public.service_categories enable row level security;
alter table public.services           enable row level security;
alter table public.gallery_projects   enable row level security;
alter table public.reviews            enable row level security;
alter table public.contact_requests   enable row level security;
alter table public.publish_versions   enable row level security;
alter table public.published_site     enable row level security;
alter table public.activity_log       enable row level security;
alter table public.rate_limits        enable row level security;

-- Start from nothing, then grant exactly what each role needs.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.published_site to anon, authenticated;
grant select on public.reviews        to anon, authenticated;
grant select on public.admins         to authenticated;
grant select, insert, update, delete on
  public.site_documents, public.service_categories, public.services, public.gallery_projects
  to authenticated;
grant update, delete on public.reviews to authenticated;
grant select, update, delete on public.contact_requests to authenticated;
grant select on public.publish_versions, public.activity_log to authenticated;
grant insert on public.activity_log to authenticated;

create policy "published site is public" on public.published_site
  for select to anon, authenticated using (true);

create policy "approved reviews are public" on public.reviews
  for select to anon, authenticated using (status = 'approved');
create policy "admins read all reviews" on public.reviews
  for select to authenticated using ((select public.is_admin()));
create policy "admins moderate reviews" on public.reviews
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete reviews" on public.reviews
  for delete to authenticated using ((select public.is_admin()));

create policy "admins see the admin list" on public.admins
  for select to authenticated using ((select public.is_admin()));

create policy "admins manage documents" on public.site_documents
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage categories" on public.service_categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage services" on public.services
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins manage gallery" on public.gallery_projects
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins read contact requests" on public.contact_requests
  for select to authenticated using ((select public.is_admin()));
create policy "admins update contact requests" on public.contact_requests
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete contact requests" on public.contact_requests
  for delete to authenticated using ((select public.is_admin()));

create policy "admins read versions" on public.publish_versions
  for select to authenticated using ((select public.is_admin()));
create policy "admins read activity" on public.activity_log
  for select to authenticated using ((select public.is_admin()));
create policy "admins write activity" on public.activity_log
  for insert to authenticated with check ((select public.is_admin()) and actor = (select auth.uid()));

-- rate_limits has no policies: only the service role (which bypasses RLS) can touch it.

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery', 'gallery', true, 8388608, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Files are served through the bucket's public URL. Listing, uploading, replacing and
-- deleting are for admins only.
create policy "admins list gallery files" on storage.objects
  for select to authenticated using (bucket_id = 'gallery' and (select public.is_admin()));
create policy "admins upload gallery files" on storage.objects
  for insert to authenticated with check (bucket_id = 'gallery' and (select public.is_admin()));
create policy "admins replace gallery files" on storage.objects
  for update to authenticated using (bucket_id = 'gallery' and (select public.is_admin()))
  with check (bucket_id = 'gallery' and (select public.is_admin()));
create policy "admins delete gallery files" on storage.objects
  for delete to authenticated using (bucket_id = 'gallery' and (select public.is_admin()));
