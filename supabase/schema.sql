begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Siswa',
  role text not null default 'student' check (role in ('student', 'teacher'))
);
alter table public.profiles add column if not exists class_name text;

create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  score integer not null default 0,
  correct_count integer not null default 0,
  answered_ids jsonb not null default '[]',
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create or replace function public.arabtangga_create_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, class_name)
  values (new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 40), ''), 'Siswa'),
    nullif(left(trim(new.raw_user_meta_data ->> 'class_name'), 24), ''))
  on conflict (id) do update set class_name = coalesce(profiles.class_name, excluded.class_name);
  return new;
end;
$$;
revoke all on function public.arabtangga_create_profile() from public;
drop trigger if exists arabtangga_create_profile on auth.users;
create trigger arabtangga_create_profile after insert on auth.users
for each row execute function public.arabtangga_create_profile();

insert into public.profiles (id, display_name, class_name)
select id, coalesce(nullif(left(trim(raw_user_meta_data ->> 'display_name'),40),''),'Siswa'),
  nullif(left(trim(raw_user_meta_data ->> 'class_name'),24),'')
from auth.users on conflict (id) do nothing;

create or replace function public.arabtangga_is_teacher()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'teacher');
$$;
revoke all on function public.arabtangga_is_teacher() from public;
grant execute on function public.arabtangga_is_teacher() to authenticated;

alter table public.profiles enable row level security;
alter table public.learning_progress enable row level security;

do $$
declare existing_policy record;
begin
  for existing_policy in select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'learning_progress')
  loop
    execute format('drop policy %I on public.%I', existing_policy.policyname, existing_policy.tablename);
  end loop;
end;
$$;

revoke all on public.profiles, public.learning_progress from public, anon, authenticated;
grant select on public.profiles, public.learning_progress to authenticated;
create policy arabtangga_read_profiles on public.profiles for select to authenticated
  using (id = auth.uid() or (role = 'student' and public.arabtangga_is_teacher()));
create policy arabtangga_read_progress on public.learning_progress for select to authenticated
  using (user_id = auth.uid() or (public.arabtangga_is_teacher() and exists (
    select 1 from public.profiles where id = user_id and role = 'student'
  )));

create or replace function public.record_learning_progress(lessons jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare student_id uuid := auth.uid();
declare lesson record;
declare merged jsonb;
begin
  if student_id is null then
    raise exception 'Masuk untuk menyimpan progres';
  end if;

  for lesson in select * from jsonb_to_recordset(lessons) as item(lesson_id text, answered_ids jsonb)
    order by lesson_id
  loop
    insert into public.learning_progress (user_id, lesson_id)
    values (student_id, lesson.lesson_id) on conflict (user_id, lesson_id) do nothing;

    select answered_ids into merged from public.learning_progress
    where user_id = student_id and lesson_id = lesson.lesson_id for update;

    select jsonb_agg(distinct answer) into merged
    from jsonb_array_elements(merged || lesson.answered_ids) as ids(answer);

    update public.learning_progress
      set answered_ids = merged, correct_count = jsonb_array_length(merged),
        score = jsonb_array_length(merged) * 10, updated_at = now()
      where user_id = student_id and lesson_id = lesson.lesson_id
        and answered_ids @> merged is not true;
  end loop;
end;
$$;
revoke all on function public.record_learning_progress(jsonb) from public;
grant execute on function public.record_learning_progress(jsonb) to authenticated;

commit;
