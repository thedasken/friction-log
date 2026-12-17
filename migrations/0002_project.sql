create table project (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);

create unique index project_name_key on project (lower(btrim(name)));

alter table friction
  add constraint friction_project_id_fkey
  foreign key (project_id) references project (id) on delete set null;
