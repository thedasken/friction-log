create table friction (
  id uuid primary key default gen_random_uuid(),
  text text not null check (btrim(text) <> ''),
  impact text not null default 'low' check (impact in ('high', 'low')),
  -- No foreign key yet: the project table arrives with the Projects ticket.
  project_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index friction_created_at_idx on friction (created_at desc, id desc);
