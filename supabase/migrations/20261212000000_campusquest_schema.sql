create extension if not exists pgcrypto;

create type public.campusquest_role as enum ('student', 'teacher');
create type public.campusquest_account_status as enum ('active', 'pending');
create type public.campusquest_report_status as enum ('Lost', 'Found', 'Recovered');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role public.campusquest_role not null,
  status public.campusquest_account_status not null default 'active',
  enrollment_id text,
  branch text,
  semester text,
  employee_id text,
  department text,
  designation text,
  subject_specialization text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lost_found_reports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references public.profiles(id) on delete set null,
  title text not null,
  status public.campusquest_report_status not null,
  category text not null,
  description text not null,
  date date not null,
  location text not null,
  contact text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.study_materials (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  subject text not null,
  semester text not null,
  file_name text not null,
  file_path text not null,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null,
  important_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.doubts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  question text not null,
  reply text not null default '',
  status text not null default 'pending' check (status in ('pending', 'resolved')),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id text primary key,
  title text not null,
  category text not null,
  date date not null,
  time text not null,
  venue text not null,
  organizer text not null,
  description text not null,
  emoji text,
  created_at timestamptz not null default now()
);

create table public.companies (
  id text primary key,
  name text not null,
  sector text not null,
  visit_date date not null,
  roles text not null,
  eligibility text not null,
  program text not null,
  emoji text,
  description text not null,
  created_at timestamptz not null default now()
);

create table public.subjects (
  code text primary key,
  name text not null,
  instructor text not null,
  credits integer not null check (credits > 0),
  progress integer not null check (progress between 0 and 100),
  grade text not null
);

create table public.timetable_entries (
  id bigint generated always as identity primary key,
  day text not null check (day in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')),
  position smallint not null check (position > 0),
  class_time text not null,
  title text not null,
  room text not null,
  unique (day, position)
);

create table public.leaderboard_demo_students (
  id text primary key,
  name text not null,
  branch text not null,
  xp integer not null check (xp >= 0),
  avatar text not null
);

create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, student_id)
);

create table public.quests (
  id text primary key,
  title text not null,
  description text not null,
  category text not null,
  xp integer not null check (xp >= 0),
  created_at timestamptz not null default now()
);

create table public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  quest_id text not null references public.quests(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique (quest_id, student_id)
);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
for each row execute function public.handle_updated_at();

create trigger lost_found_reports_updated_at before update on public.lost_found_reports
for each row execute function public.handle_updated_at();

create trigger announcements_updated_at before update on public.announcements
for each row execute function public.handle_updated_at();

create trigger doubts_updated_at before update on public.doubts
for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  account_role public.campusquest_role;
begin
  account_role := coalesce((new.raw_user_meta_data->>'role')::public.campusquest_role, 'student');

  insert into public.profiles (
    id, name, email, role, status, enrollment_id, branch, semester,
    employee_id, department, designation, subject_specialization, bio
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    account_role,
    case when account_role = 'teacher' then 'pending'::public.campusquest_account_status
         else 'active'::public.campusquest_account_status end,
    new.raw_user_meta_data->>'enrollmentId',
    new.raw_user_meta_data->>'branch',
    new.raw_user_meta_data->>'semester',
    new.raw_user_meta_data->>'employeeId',
    new.raw_user_meta_data->>'department',
    new.raw_user_meta_data->>'designation',
    new.raw_user_meta_data->>'subjectSpecialization',
    coalesce(new.raw_user_meta_data->>'bio', '')
  );
  return new;
exception
  when invalid_text_representation then
    raise exception 'Invalid role supplied';
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.lost_found_reports enable row level security;
alter table public.study_materials enable row level security;
alter table public.announcements enable row level security;
alter table public.doubts enable row level security;
alter table public.events enable row level security;
alter table public.companies enable row level security;
alter table public.subjects enable row level security;
alter table public.timetable_entries enable row level security;
alter table public.leaderboard_demo_students enable row level security;
alter table public.event_registrations enable row level security;
alter table public.quests enable row level security;
alter table public.quest_completions enable row level security;

revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, branch, semester, department, designation, subject_specialization, bio)
on public.profiles to authenticated;

create policy "Users can update their own profile"
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Users can read their own profile"
on public.profiles for select to authenticated using (auth.uid() = id);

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
set search_path = public
as $$
  select p.id, p.name, p.department, p.designation, p.subject_specialization
  from public.profiles p
  where p.role = 'teacher' and p.status = 'active'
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
set search_path = public
as $$
  select distinct p.id, p.name, p.branch, p.department, p.designation, p.subject_specialization
  from public.profiles p
  where p.id in (
    select d.student_id from public.doubts d where d.teacher_id = auth.uid()
    union
    select d.teacher_id from public.doubts d where d.student_id = auth.uid()
  );
$$;

create or replace function public.is_active_teacher(profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = profile_id and p.role = 'teacher' and p.status = 'active'
  );
$$;

revoke all on function public.get_active_teachers() from public, anon;
revoke all on function public.get_doubt_people() from public, anon;
revoke all on function public.is_active_teacher(uuid) from public, anon;
grant execute on function public.get_active_teachers() to authenticated;
grant execute on function public.get_doubt_people() to authenticated;
grant execute on function public.is_active_teacher(uuid) to authenticated;

create policy "Lost and found reports are publicly readable"
on public.lost_found_reports for select to anon, authenticated using (true);

create policy "Authenticated users can create lost and found reports"
on public.lost_found_reports for insert to authenticated
with check (auth.uid() = created_by);

create policy "Authors can update lost and found reports"
on public.lost_found_reports for update to authenticated
using (auth.uid() = created_by)
with check (auth.uid() = created_by);

create policy "Authors can delete lost and found reports"
on public.lost_found_reports for delete to authenticated
using (auth.uid() = created_by);

create policy "Authenticated users can read study materials"
on public.study_materials for select to authenticated using (true);

create policy "Active teachers can add study materials"
on public.study_materials for insert to authenticated
with check (
  auth.uid() = teacher_id
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher' and p.status = 'active')
);

create policy "Teachers can delete their study materials"
on public.study_materials for delete to authenticated
using (auth.uid() = teacher_id);

create policy "Authenticated users can read announcements"
on public.announcements for select to authenticated using (true);

create policy "Active teachers can create announcements"
on public.announcements for insert to authenticated
with check (
  auth.uid() = teacher_id
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher' and p.status = 'active')
);

create policy "Teachers can update their announcements"
on public.announcements for update to authenticated
using (auth.uid() = teacher_id)
with check (auth.uid() = teacher_id);

create policy "Teachers can delete their announcements"
on public.announcements for delete to authenticated
using (auth.uid() = teacher_id);

create policy "Events are readable"
on public.events for select to anon, authenticated using (true);

create policy "Companies are readable"
on public.companies for select to anon, authenticated using (true);

create policy "Subjects are readable"
on public.subjects for select to anon, authenticated using (true);

create policy "Timetable is readable"
on public.timetable_entries for select to anon, authenticated using (true);

create policy "Leaderboard demo is readable"
on public.leaderboard_demo_students for select to anon, authenticated using (true);

create policy "Quests are readable"
on public.quests for select to anon, authenticated using (true);

create policy "Students see and manage their event registrations"
on public.event_registrations for all to authenticated
using (auth.uid() = student_id)
with check (auth.uid() = student_id);

create policy "Students see and manage their quest completions"
on public.quest_completions for all to authenticated
using (auth.uid() = student_id)
with check (auth.uid() = student_id);

create policy "Students and assigned teachers see doubts"
on public.doubts for select to authenticated
using (auth.uid() = student_id or auth.uid() = teacher_id);

create policy "Active students can create doubts"
on public.doubts for insert to authenticated
with check (
  auth.uid() = student_id
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student' and p.status = 'active')
  and public.is_active_teacher(teacher_id)
);

create policy "Assigned teachers can reply to doubts"
on public.doubts for update to authenticated
using (auth.uid() = teacher_id)
with check (auth.uid() = teacher_id);

revoke all on public.lost_found_reports, public.study_materials, public.announcements,
  public.doubts, public.events, public.companies, public.subjects, public.timetable_entries,
  public.leaderboard_demo_students, public.quests, public.event_registrations,
  public.quest_completions from public, anon, authenticated;
grant select, insert, update, delete on public.lost_found_reports to authenticated;
grant select on public.lost_found_reports to anon;
grant select, insert, delete on public.study_materials to authenticated;
grant select, insert, update, delete on public.announcements to authenticated;
grant select on public.doubts to authenticated;
grant insert (student_id, teacher_id, question) on public.doubts to authenticated;
grant update (reply, status, resolved_at) on public.doubts to authenticated;
grant select on public.events, public.companies, public.subjects, public.timetable_entries,
  public.leaderboard_demo_students, public.quests to anon, authenticated;
grant select, insert, delete on public.event_registrations, public.quest_completions to authenticated;

create policy "Authenticated users can download study materials"
on storage.objects for select to authenticated
using (bucket_id = 'study-materials');

create policy "Teachers can upload their own study materials"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'study-materials'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'teacher' and p.status = 'active')
);

create policy "Teachers can delete their own study materials"
on storage.objects for delete to authenticated
using (bucket_id = 'study-materials' and (storage.foldername(name))[1] = auth.uid()::text);

grant usage on schema public to anon, authenticated;
grant usage on type public.campusquest_role, public.campusquest_account_status,
  public.campusquest_report_status to anon, authenticated;

insert into public.events (id, title, category, date, time, venue, organizer, description, emoji)
values
  ('e1', 'Campus Innovation Hackathon', 'Technology', '2026-11-07', '10:00 AM', 'Innovation Hub', 'Innovation Cell', 'Build practical solutions for campus life in a day-long team challenge.', '💡'),
  ('e2', 'AI & Machine Learning Workshop', 'Workshop', '2026-11-12', '11:00 AM', 'Seminar Hall', 'AI Club', 'Explore machine-learning fundamentals through guided, hands-on activities.', '🤖'),
  ('e3', 'Autumn Music Evening', 'Culture', '2026-11-16', '06:00 PM', 'Central Lawn', 'Cultural Society', 'An evening of student performances, food stalls, and campus community.', '🎸'),
  ('e4', 'CSS Department Tech Meet', 'Community', '2026-11-20', '12:00 PM', 'Block A', 'Computer Science Department', 'Meet students and faculty, and hear about upcoming projects and opportunities.', '🧑‍💻'),
  ('e5', 'Inter-college Basketball', 'Sports', '2026-11-25', '04:30 PM', 'Sports Arena', 'Athletics Council', 'Cheer on campus teams in the inter-college basketball series.', '🏀');

insert into public.companies (id, name, sector, visit_date, roles, eligibility, program, emoji, description)
values
  ('c1', 'Northstar Labs', 'Software', '2026-11-18', 'Frontend Engineer Intern', 'CS / IT · 7.0 CGPA', 'Internship · 12 weeks', '🌌', 'A product engineering studio building tools for modern teams. Meet the engineering team and learn about internship projects.'),
  ('c2', 'GreenGrid Energy', 'Clean technology', '2026-11-22', 'Data Analyst Intern', 'All branches · 6.5 CGPA', 'Internship · 10 weeks', '🌱', 'GreenGrid develops data-driven solutions for more efficient energy systems and sustainable cities.'),
  ('c3', 'Pixel & Form', 'Design', '2026-12-02', 'Product Design Intern', 'Design / CS · Portfolio', 'Internship · 8 weeks', '🎨', 'A collaborative digital product agency focused on accessible, human-centered experiences.'),
  ('c4', 'Orbit Finance', 'Fintech', '2026-12-08', 'Software Engineering Intern', 'CS / Mathematics · 7.5 CGPA', 'Internship · 12 weeks', '🪐', 'Orbit builds secure financial tools and offers students a chance to learn from its platform team.');

insert into public.subjects (code, name, instructor, credits, progress, grade)
values
  ('CS301', 'Data Structures & Algorithms', 'Prof. Sharma', 4, 72, 'A'),
  ('CS305', 'Database Management Systems', 'Prof. Singh', 4, 64, 'A-'),
  ('CS309', 'Web Application Engineering', 'Prof. Kumar', 3, 81, 'A'),
  ('CS311', 'Operating Systems', 'Prof. Iyer', 4, 57, 'B+'),
  ('MA203', 'Discrete Mathematics', 'Prof. Rao', 3, 68, 'A-');

insert into public.timetable_entries (day, position, class_time, title, room)
values
  ('Monday', 1, '09:00', 'Data Structures', 'Room 204'),
  ('Monday', 2, '11:00', 'Database Systems', 'Lab 3'),
  ('Monday', 3, '14:00', 'Web Engineering', 'Room 105'),
  ('Tuesday', 1, '09:00', 'Operating Systems', 'Room 201'),
  ('Tuesday', 2, '11:00', 'Discrete Mathematics', 'Room 108'),
  ('Tuesday', 3, '14:00', 'Project Studio', 'Innovation Lab'),
  ('Wednesday', 1, '09:00', 'Database Systems', 'Room 203'),
  ('Wednesday', 2, '11:00', 'Data Structures', 'Lab 1'),
  ('Wednesday', 3, '14:00', 'Web Engineering', 'Room 105'),
  ('Thursday', 1, '09:00', 'Discrete Mathematics', 'Room 108'),
  ('Thursday', 2, '11:00', 'Operating Systems', 'Lab 4'),
  ('Thursday', 3, '14:00', 'Faculty Office Hours', 'Block C'),
  ('Friday', 1, '09:00', 'Data Structures', 'Room 204'),
  ('Friday', 2, '11:00', 'Project Studio', 'Innovation Lab'),
  ('Friday', 3, '14:00', 'Computer Networks', 'Room 109');

insert into public.leaderboard_demo_students (id, name, branch, xp, avatar)
values
  ('demo-maya-chen', 'Maya Chen', 'Information Technology', 1420, 'MC'),
  ('demo-ishaan-kapoor', 'Ishaan Kapoor', 'Computer Science', 1280, 'IK'),
  ('demo-zoya-khan', 'Zoya Khan', 'Electrical Engineering', 1160, 'ZK'),
  ('demo-dev-patel', 'Dev Patel', 'Computer Science', 980, 'DP'),
  ('demo-anaya-das', 'Anaya Das', 'Design', 850, 'AD');

insert into public.quests (id, title, description, category, xp)
values
  ('q1', 'Complete your profile', 'Add a short bio and your study details.', 'Campus', 100),
  ('q2', 'Focus session', 'Spend 45 minutes on one academic goal.', 'Academic', 150),
  ('q3', 'Meet a new classmate', 'Introduce yourself to someone in your course.', 'Community', 100),
  ('q4', 'Explore the library', 'Find a new study spot or resource on campus.', 'Academic', 120),
  ('q5', 'Join a campus event', 'Register for an event that interests you.', 'Community', 130),
  ('q6', 'Help a fellow student', 'Share a useful resource or lend a hand.', 'Community', 150);

insert into public.lost_found_reports (title, status, category, description, date, location, contact)
values
  ('Blue water bottle', 'Lost', 'Accessories', 'Matte blue steel bottle, initials A.M. on the base.', '2026-10-22', 'Library, second floor', 'library desk'),
  ('Found: calculator', 'Found', 'Electronics', 'Scientific calculator left in the east lecture hall.', '2026-10-21', 'East Lecture Hall', 'student services'),
  ('Green notebook', 'Lost', 'Books', 'Spiral notebook with a green cover and lecture notes inside.', '2026-10-19', 'Cafeteria', 'campusquest@campus.edu'),
  ('Found: key ring', 'Found', 'Accessories', 'Three keys on a yellow fabric keychain.', '2026-10-18', 'North Gate', 'security desk'),
  ('Wireless earbuds case', 'Lost', 'Electronics', 'Small white charging case, no earbuds inside.', '2026-10-16', 'Sports Arena', 'campusquest@campus.edu'),
  ('Found: art portfolio', 'Found', 'Other', 'Black zip portfolio with sketch paper.', '2026-10-15', 'Arts Building', 'arts office'),
  ('Red campus lanyard', 'Lost', 'Accessories', 'Red lanyard with a student card sleeve.', '2026-10-14', 'Bus stop', 'campusquest@campus.edu');

insert into storage.buckets (id, name, public)
values ('study-materials', 'study-materials', false)
on conflict (id) do nothing;
