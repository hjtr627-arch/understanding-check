-- Supabase SQL Editor에서 실행한 내용(기록용). 이미 실행했으므로 다시 돌릴 필요는 없다.

-- 1) 이번 주 시간표: 학생은 읽기만, 선생님만 올리기
create table public.weeks (
  id bigint generated always as identity primary key,
  title text not null,
  lessons jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.weeks enable row level security;
create policy "누구나 시간표 읽기" on public.weeks for select to anon, authenticated using (true);
create policy "선생님만 시간표 올리기" on public.weeks for insert to authenticated with check (true);

-- 2) 학생 기록: 이름 없이 번호만. 보기·지우기는 선생님만
create table public.answers (
  id bigint generated always as identity primary key,
  student_number int not null check (student_number between 1 and 40),
  lesson_id text not null,
  week_title text not null,
  day text not null,
  period int not null,
  subject text not null,
  unit text,
  lesson text,
  content text not null,
  score int not null check (score between 1 and 5),
  question text not null default '' check (char_length(question) <= 300),
  saved_at timestamptz not null default now(),
  unique (student_number, lesson_id)
);
alter table public.answers enable row level security;
create policy "선생님만 기록 보기" on public.answers for select to authenticated using (true);
create policy "선생님만 기록 지우기" on public.answers for delete to authenticated using (true);

-- 3) 학생은 이 함수로만 저장(같은 시간을 다시 누르면 덮어쓰기)
create or replace function public.save_answer(
  p_student_number int, p_lesson_id text, p_week_title text, p_day text, p_period int,
  p_subject text, p_unit text, p_lesson text, p_content text, p_score int, p_question text
) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.answers (student_number, lesson_id, week_title, day, period, subject, unit, lesson, content, score, question)
  values (p_student_number, p_lesson_id, p_week_title, p_day, p_period, p_subject, p_unit, p_lesson, p_content, p_score, coalesce(p_question, ''))
  on conflict (student_number, lesson_id)
  do update set score = excluded.score, question = excluded.question, saved_at = now();
$$;
revoke all on function public.save_answer from public;
grant execute on function public.save_answer to anon, authenticated;

-- 4) 표 권한(최근 Supabase는 자동으로 주지 않는다)
grant usage on schema public to anon, authenticated;
grant select on public.weeks to anon, authenticated;
grant insert on public.weeks to authenticated;
grant select, delete on public.answers to authenticated;

-- 함께 정한 설정: Authentication > Sign In / Providers 에서 「Allow new users to sign up」 끄기(선생님 계정만 로그인).
