begin;

create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  join_code text not null unique default replace(gen_random_uuid()::text, '-', '')
);
create table if not exists public.classroom_students (
  classroom_id uuid not null references public.classrooms(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  primary key (classroom_id, student_id)
);
create index if not exists classrooms_teacher_idx on public.classrooms(teacher_id);
create index if not exists classroom_students_student_idx on public.classroom_students(student_id);

alter table public.classrooms enable row level security;
alter table public.classroom_students enable row level security;
revoke all on public.classrooms, public.classroom_students from public, anon, authenticated;

-- The roster function below is the only way teachers can read other accounts.
drop policy if exists arabtangga_read_profiles on public.profiles;
create policy arabtangga_read_profiles on public.profiles for select to authenticated
  using (id = auth.uid());
drop policy if exists arabtangga_read_progress on public.learning_progress;
create policy arabtangga_read_progress on public.learning_progress for select to authenticated
  using (user_id = auth.uid());

create or replace function public.arabtangga_list_classes()
returns table(id uuid, name text, join_code text)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.name, case when p.role = 'teacher' then c.join_code end
  from public.classrooms c
  join public.profiles p on p.id = auth.uid()
  where (p.role = 'teacher' and c.teacher_id = p.id)
     or (p.role = 'student' and exists (
       select 1 from public.classroom_students s where s.classroom_id = c.id and s.student_id = p.id
     ))
  order by c.name, c.id;
$$;

create or replace function public.arabtangga_create_class(class_name text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare class_id uuid;
begin
  if not public.arabtangga_is_teacher() then
    raise exception 'Hanya akun guru yang bisa membuat kelas.';
  end if;
  insert into public.classrooms (teacher_id, name)
  values (auth.uid(), btrim(class_name)) returning id into class_id;
  return class_id;
end;
$$;

create or replace function public.arabtangga_join_class(code text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare class_id uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'student') then
    raise exception 'Gunakan akun siswa untuk bergabung.';
  end if;
  select c.id into class_id
  from public.classrooms c
  join public.profiles p on p.id = c.teacher_id and p.role = 'teacher'
  where c.join_code = lower(btrim(code));
  if class_id is null then
    raise exception 'Kode kelas tidak ditemukan. Periksa kode dari gurumu.';
  end if;
  insert into public.classroom_students values (class_id, auth.uid()) on conflict do nothing;
  return class_id;
end;
$$;

create or replace function public.arabtangga_class_report(class_id uuid)
returns table(student_id uuid, display_name text, last_sign_in_at timestamptz, progress jsonb)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.display_name, u.last_sign_in_at, coalesce((
    select jsonb_agg(jsonb_build_object(
      'lesson_id', lp.lesson_id, 'correct_count', lp.correct_count,
      'score', lp.score, 'updated_at', lp.updated_at
    ) order by lp.updated_at desc)
    from public.learning_progress lp where lp.user_id = p.id and lp.correct_count > 0
  ), '[]'::jsonb)
  from public.classrooms c
  join public.classroom_students s on s.classroom_id = c.id
  join public.profiles p on p.id = s.student_id and p.role = 'student'
  join auth.users u on u.id = p.id
  where c.id = class_id and c.teacher_id = auth.uid() and public.arabtangga_is_teacher()
  order by p.display_name, p.id;
$$;

revoke all on function public.arabtangga_list_classes(), public.arabtangga_create_class(text),
  public.arabtangga_join_class(text), public.arabtangga_class_report(uuid) from public, anon;
grant execute on function public.arabtangga_list_classes(), public.arabtangga_create_class(text),
  public.arabtangga_join_class(text), public.arabtangga_class_report(uuid) to authenticated;

commit;
