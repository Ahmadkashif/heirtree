-- One piece of land and the family that holds it. `doc` holds the people, marriages, births, deeds, decisions and papers as JSON.
create table title (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null,
  closed integer not null default 0,
  version integer not null default 1,
  doc text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index title_workspace on title (workspace_id, closed, created_at);

-- How a file looked before each change, so that any change can be undone.
create table title_before (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  title_id text not null references title(id) on delete cascade,
  number integer not null,
  doc text not null,
  what text not null,
  user_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index title_before_title on title_before (title_id, number);

-- What a family member wrote back through a private link.
create table title_message (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  title_id text not null references title(id) on delete cascade,
  text text not null,
  read_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index title_message_title on title_message (title_id, created_at);
