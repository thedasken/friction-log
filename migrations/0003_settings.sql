create table settings (
  singleton boolean primary key default true check (singleton),
  export_prompt text
);

insert into settings default values;
