-- When somebody first closed a title file. The mark stays when the file is opened again. Only an owner can delete a file that has it.
alter table title add column finished_at text;
create trigger title_closed after update of closed on title when new.closed = 1 and new.finished_at is null begin
  update title set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id;
end;
create trigger title_added_closed after insert on title when new.closed = 1 begin
  update title set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id;
end;

-- The version that Undo took back, for a file that was closed once.
create table title_undone (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  title_id text not null references title(id) on delete cascade,
  number integer not null,
  doc text not null,
  -- The change that was taken back, and who had made it and when.
  what text not null,
  made_by text not null,
  made_at text not null,
  user_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index title_undone_title on title_undone (title_id, number);

-- Files closed before this change, and files that were closed and opened again. The history knows those only by their name.
update title set finished_at = coalesce(
  (select min(a.at) from audit a where a.workspace_id = title.workspace_id and a.action = 'title.closed' and a.subject = title.name),
  case when closed = 1 then updated_at end);
