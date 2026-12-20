-- Additive migration: allow the `sort` activity type (added with the Sorting module).
alter table public.activities drop constraint activities_type_check;
alter table public.activities add constraint activities_type_check check (type in ('choice', 'story', 'sort'));
