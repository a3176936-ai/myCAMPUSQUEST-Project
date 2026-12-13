begin;

drop policy if exists "Authenticated users can read study materials" on public.study_materials;
drop policy if exists "Active users can read study materials" on public.study_materials;
create policy "Active users can read study materials"
on public.study_materials for select to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and p.role in (
        'student'::public.campusquest_role,
        'teacher'::public.campusquest_role
      )
  )
);

drop policy if exists "Active teachers can add study materials" on public.study_materials;
create policy "Active teachers can add study materials"
on public.study_materials for insert to authenticated
with check (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Teachers can delete their study materials" on public.study_materials;
drop policy if exists "Active teachers can delete their study materials" on public.study_materials;
create policy "Active teachers can delete their study materials"
on public.study_materials for delete to authenticated
using (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Authenticated users can read announcements" on public.announcements;
drop policy if exists "Active users can read announcements" on public.announcements;
create policy "Active users can read announcements"
on public.announcements for select to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and p.role in (
        'student'::public.campusquest_role,
        'teacher'::public.campusquest_role
      )
  )
);

drop policy if exists "Active teachers can create announcements" on public.announcements;
create policy "Active teachers can create announcements"
on public.announcements for insert to authenticated
with check (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Teachers can update their announcements" on public.announcements;
drop policy if exists "Active teachers can update their announcements" on public.announcements;
create policy "Active teachers can update their announcements"
on public.announcements for update to authenticated
using (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
)
with check (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Teachers can delete their announcements" on public.announcements;
drop policy if exists "Active teachers can delete their announcements" on public.announcements;
create policy "Active teachers can delete their announcements"
on public.announcements for delete to authenticated
using (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Students and assigned teachers see doubts" on public.doubts;
drop policy if exists "Active participants see assigned doubts" on public.doubts;
create policy "Active participants see assigned doubts"
on public.doubts for select to authenticated
using (
  (
    auth.uid() = student_id
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'student'
        and p.status = 'active'
    )
  )
  or (
    auth.uid() = teacher_id
    and exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = 'teacher'
        and p.status = 'active'
    )
  )
);

drop policy if exists "Active students can create doubts" on public.doubts;
create policy "Active students can create doubts"
on public.doubts for insert to authenticated
with check (
  auth.uid() = student_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'student'
      and p.status = 'active'
  )
  and public.is_active_teacher(teacher_id)
);

drop policy if exists "Assigned teachers can reply to doubts" on public.doubts;
drop policy if exists "Active assigned teachers can reply to doubts" on public.doubts;
create policy "Active assigned teachers can reply to doubts"
on public.doubts for update to authenticated
using (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
)
with check (
  auth.uid() = teacher_id
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Authenticated users can download study materials" on storage.objects;
drop policy if exists "Active users can download listed study materials" on storage.objects;
create policy "Active users can download listed study materials"
on storage.objects for select to authenticated
using (
  bucket_id = 'study-materials'
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and p.role in (
        'student'::public.campusquest_role,
        'teacher'::public.campusquest_role
      )
  )
  and exists (
    select 1
    from public.study_materials m
    where m.file_path = name
  )
);

drop policy if exists "Teachers can upload their own study materials" on storage.objects;
drop policy if exists "Active teachers can upload their own study materials" on storage.objects;
create policy "Active teachers can upload their own study materials"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'study-materials'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

drop policy if exists "Teachers can delete their own study materials" on storage.objects;
drop policy if exists "Active teachers can delete their own study materials" on storage.objects;
create policy "Active teachers can delete their own study materials"
on storage.objects for delete to authenticated
using (
  bucket_id = 'study-materials'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'teacher'
      and p.status = 'active'
  )
);

create or replace function public.get_active_teachers()
returns table (
  id uuid,
  name text,
  department text,
  designation text,
  subject_specialization text
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.department, p.designation, p.subject_specialization
  from public.profiles p
  where p.role = 'teacher'
    and p.status = 'active'
    and exists (
      select 1
      from public.profiles caller
      where caller.id = auth.uid()
        and caller.status = 'active'
        and caller.role in (
          'student'::public.campusquest_role,
          'teacher'::public.campusquest_role
        )
    )
  order by p.name;
$$;

create or replace function public.get_doubt_people()
returns table (
  id uuid,
  name text,
  branch text,
  department text,
  designation text,
  subject_specialization text
)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct p.id, p.name, p.branch, p.department, p.designation, p.subject_specialization
  from public.profiles p
  where exists (
    select 1
    from public.profiles caller
    where caller.id = auth.uid()
      and caller.status = 'active'
      and caller.role in (
        'student'::public.campusquest_role,
        'teacher'::public.campusquest_role
      )
  )
  and p.status = 'active'
  and p.id in (
    select d.student_id from public.doubts d where d.teacher_id = auth.uid()
    union
    select d.teacher_id from public.doubts d where d.student_id = auth.uid()
  );
$$;

update storage.buckets
set public = false
where id = 'study-materials';

commit;
