create table if not exists organization_reviews (
  id text primary key,
  organization_slug text not null,
  rating smallint not null check (rating >= 1 and rating <= 5),
  body text not null,
  author_name text,
  created_at timestamptz not null default now()
);

create index if not exists organization_reviews_slug_created_idx
  on organization_reviews (organization_slug, created_at desc);
