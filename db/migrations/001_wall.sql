-- Fan wall (13-spec-wall, 16-moderation). Nothing personal: no IPs, no emails, no accounts.
create type note_status as enum ('pending', 'approved', 'rejected', 'hidden');
create type note_style as enum ('postit', 'ticket', 'cutout', 'cdr', 'tape', 'sticker');

create table notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status note_status not null default 'pending',
  message text not null check (char_length(message) between 1 and 280),
  nickname text check (char_length(nickname) <= 24),
  country char(2) check (country ~ '^[A-Z]{2}$'),
  style note_style not null,
  lang text not null default 'en' check (lang in ('en', 'es')),
  open_on date,                      -- time capsule; null = a normal note
  delete_code_hash text not null unique,
  flagged boolean not null default false,
  filter_reason text,
  report_count int not null default 0,
  featured_week date,                -- note of the week (Monday of that week)
  reviewed_at timestamptz
);
create index notes_board on notes (status, created_at desc, id desc);
create index notes_queue on notes (status, flagged desc, created_at);

create table reactions (
  note_id uuid not null references notes (id) on delete cascade,
  emoji text not null check (emoji in ('shroom', 'cd', 'bolt', 'heart')),
  device_hash text not null,
  created_at timestamptz not null default now(),
  primary key (note_id, device_hash)
);

create table reports (
  note_id uuid not null references notes (id) on delete cascade,
  device_hash text not null,
  created_at timestamptz not null default now(),
  primary key (note_id, device_hash)
);

-- keys are daily-rotating HMACs of the IP: raw IPs are never stored
create table rate_limits (
  key_hash text not null,
  bucket text not null,
  day date not null,
  count int not null default 0,
  primary key (key_hash, bucket, day)
);

create table admin_attempts (ip_hash text not null, at timestamptz not null default now());
create index admin_attempts_ip on admin_attempts (ip_hash, at);
