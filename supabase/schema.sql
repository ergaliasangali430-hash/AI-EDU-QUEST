-- =====================================================================
--  AI Edu Quest — Supabase schema (ТЗ §22)
--  Run once in Supabase Dashboard → SQL Editor.
--  Learning content (topics / quests / levels / built-in questions) is
--  versioned in code (src/content/quests.ts); the tables below store
--  users, classes, progress, submissions, achievements and AI generations.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- users / students / teachers ----------
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  first_name  text not null default '',
  last_name   text not null default '',
  email       text,
  role        text check (role in ('student','teacher')),
  avatar      text not null default '🦊',
  created_at  timestamptz not null default now()
);

create table if not exists public.teachers (
  id       uuid primary key references public.users(id) on delete cascade,
  school   text,
  subject  text default 'Информатика'
);

create table if not exists public.classes (
  id                  uuid primary key default gen_random_uuid(),
  name                text not null,
  grade               int  not null check (grade between 5 and 11),
  teacher_id          uuid not null references public.teachers(id) on delete cascade,
  code                text not null unique,
  leaderboard_enabled boolean not null default true,
  hidden_quests       text[] not null default '{}',
  created_at          timestamptz not null default now()
);

create table if not exists public.students (
  id        uuid primary key references public.users(id) on delete cascade,
  grade     int check (grade between 5 and 11),
  school    text,
  class_id  uuid references public.classes(id) on delete set null
);

-- ---------- content (catalogue; app ships content in code) ----------
create table if not exists public.topics (
  id text primary key, grade int not null, title text not null, description text
);
create table if not exists public.quests (
  id text primary key, topic_id text references public.topics(id) on delete cascade, title text not null, description text
);
create table if not exists public.levels (
  id text primary key, quest_id text references public.quests(id) on delete cascade, title text not null, position int not null default 0, is_boss boolean not null default false
);

-- ---------- AI generations & questions ----------
create table if not exists public.ai_generations (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid not null references public.teachers(id) on delete cascade,
  class_id    uuid references public.classes(id) on delete set null,
  title       text not null,
  params      jsonb not null,
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.questions (
  id              uuid primary key default gen_random_uuid(),
  generation_id   uuid references public.ai_generations(id) on delete cascade,
  level_id        text,
  position        int not null default 0,
  type            text not null,
  question        text not null,
  options         jsonb,
  correct_answer  jsonb,
  difficulty      text not null default 'medium',
  payload         jsonb not null
);

-- ---------- progress ----------
create table if not exists public.student_progress (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students(id) on delete cascade,
  quest_id    text not null,
  level_id    text not null,
  xp          int  not null default 0,
  score       int  not null default 0,
  completed   boolean not null default false,
  attempts    int  not null default 0,
  updated_at  timestamptz not null default now(),
  unique (student_id, quest_id, level_id)
);

create table if not exists public.submissions (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.students(id) on delete cascade,
  quest_id      text not null,
  level_id      text not null,
  question_id   text not null,
  question_text text,
  correct       boolean not null,
  time_ms       int not null default 0,
  created_at    timestamptz not null default now()
);
create index if not exists submissions_student_idx on public.submissions(student_id, created_at);

-- answers given by students (optional detail table)
create table if not exists public.answers (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid references public.submissions(id) on delete cascade,
  value          jsonb
);

-- ---------- achievements ----------
create table if not exists public.achievements (
  id text primary key, emoji text, title text not null, description text
);
insert into public.achievements (id, emoji, title, description) values
  ('first_step','👣','First Step','Алғашқы деңгейді аяқтады'),
  ('quest_master','🏆','Quest Master','Барлық Quest тапсырмаларын орындады'),
  ('python_beginner','🐍','Python Beginner','Python бойынша алғашқы деңгейлерді аяқтады'),
  ('cyber_defender','🔐','Cyber Defender','Киберқауіпсіздік бөлімін толық аяқтады'),
  ('logic_master','🧠','Logic Master','Логикалық тапсырмаларды жоғары нәтижемен орындады'),
  ('streak7','🔥','7 Day Streak','7 күн қатарынан платформада тапсырма орындады'),
  ('boss_slayer','⚔️','Boss Slayer','Алғашқы Boss деңгейін жеңді'),
  ('xp500','⭐','XP Hunter','500 XP жинады')
on conflict (id) do nothing;

create table if not exists public.student_achievements (
  student_id     uuid not null references public.students(id) on delete cascade,
  achievement_id text not null references public.achievements(id) on delete cascade,
  earned_at      timestamptz not null default now(),
  primary key (student_id, achievement_id)
);

-- =====================================================================
--  New auth user → users + students/teachers rows (from sign-up metadata)
-- =====================================================================
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := new.raw_user_meta_data;
  r text := m->>'role';
begin
  insert into public.users (id, first_name, last_name, email, role)
  values (new.id, coalesce(m->>'first_name', split_part(coalesce(m->>'full_name',''),' ',1)), coalesce(m->>'last_name', ''), new.email,
          case when r in ('student','teacher') then r else null end)
  on conflict (id) do nothing;
  if r = 'student' then
    insert into public.students (id, grade, school) values (new.id, nullif(m->>'grade','')::int, m->>'school') on conflict do nothing;
  elsif r = 'teacher' then
    insert into public.teachers (id, school, subject) values (new.id, m->>'school', coalesce(m->>'subject','Информатика')) on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
--  Helpers (security definer → no RLS recursion)
-- =====================================================================
create or replace function public.my_class_id() returns uuid
language sql stable security definer set search_path = public as $$
  select class_id from public.students where id = auth.uid()
$$;

create or replace function public.is_teacher_of(s uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.students st join public.classes c on c.id = st.class_id
                 where st.id = s and c.teacher_id = auth.uid())
$$;

create or replace function public.join_class(p_code text) returns setof public.classes
language plpgsql security definer set search_path = public as $$
declare c public.classes;
begin
  select * into c from public.classes where code = upper(trim(p_code));
  if not found then raise exception 'class_not_found'; end if;
  update public.students set class_id = c.id, grade = c.grade where id = auth.uid();
  return next c;
end $$;

create or replace function public.class_leaderboard(p_class uuid)
returns table (student_id uuid, first_name text, last_name text, avatar text, xp bigint)
language sql stable security definer set search_path = public as $$
  select u.id, u.first_name, u.last_name, u.avatar, coalesce(sum(p.xp), 0) as xp
  from public.students s
  join public.users u on u.id = s.id
  left join public.student_progress p on p.student_id = s.id
  where s.class_id = p_class
    and (public.my_class_id() = p_class
         or exists (select 1 from public.classes c where c.id = p_class and c.teacher_id = auth.uid()))
  group by u.id
  order by xp desc
$$;

-- =====================================================================
--  Row Level Security
-- =====================================================================
alter table public.users                enable row level security;
alter table public.students             enable row level security;
alter table public.teachers             enable row level security;
alter table public.classes              enable row level security;
alter table public.topics               enable row level security;
alter table public.quests               enable row level security;
alter table public.levels               enable row level security;
alter table public.ai_generations       enable row level security;
alter table public.questions            enable row level security;
alter table public.student_progress     enable row level security;
alter table public.submissions          enable row level security;
alter table public.answers              enable row level security;
alter table public.achievements         enable row level security;
alter table public.student_achievements enable row level security;

-- users
create policy "users: read own or my students" on public.users for select using (id = auth.uid() or public.is_teacher_of(id));
create policy "users: insert own" on public.users for insert with check (id = auth.uid());
create policy "users: update own" on public.users for update using (id = auth.uid());

-- students
create policy "students: read own or my students" on public.students for select using (id = auth.uid() or public.is_teacher_of(id) or class_id in (select id from public.classes where teacher_id = auth.uid()));
create policy "students: insert own" on public.students for insert with check (id = auth.uid());
create policy "students: update own" on public.students for update using (id = auth.uid());

-- teachers
create policy "teachers: own" on public.teachers for all using (id = auth.uid()) with check (id = auth.uid());

-- classes
create policy "classes: teacher manages" on public.classes for all using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy "classes: student reads own class" on public.classes for select using (id = public.my_class_id());

-- content catalogue: readable by everyone signed in
create policy "topics: read" on public.topics for select using (auth.role() = 'authenticated');
create policy "quests: read" on public.quests for select using (auth.role() = 'authenticated');
create policy "levels: read" on public.levels for select using (auth.role() = 'authenticated');
create policy "achievements: read" on public.achievements for select using (true);

-- AI generations & questions
create policy "gen: teacher manages" on public.ai_generations for all using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
create policy "gen: students read published" on public.ai_generations for select using (published and class_id = public.my_class_id());
create policy "questions: teacher manages" on public.questions for all
  using (exists (select 1 from public.ai_generations g where g.id = generation_id and g.teacher_id = auth.uid()))
  with check (exists (select 1 from public.ai_generations g where g.id = generation_id and g.teacher_id = auth.uid()));
create policy "questions: students read published" on public.questions for select
  using (exists (select 1 from public.ai_generations g where g.id = generation_id and g.published and g.class_id = public.my_class_id()));

-- progress / submissions / answers / achievements
create policy "progress: student own" on public.student_progress for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy "progress: teacher reads" on public.student_progress for select using (public.is_teacher_of(student_id));
create policy "subs: student own" on public.submissions for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy "subs: teacher reads" on public.submissions for select using (public.is_teacher_of(student_id));
create policy "answers: via submission" on public.answers for all
  using (exists (select 1 from public.submissions s where s.id = submission_id and (s.student_id = auth.uid() or public.is_teacher_of(s.student_id))));
create policy "sa: student own" on public.student_achievements for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy "sa: teacher reads" on public.student_achievements for select using (public.is_teacher_of(student_id));
