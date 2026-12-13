-- Upepo Kiota database schema
-- -----------------------------------------------------------------------------
-- Runs in the same Supabase project as Upepo Labs, so one Upepo account signs
-- in to both sites. Every Kiota table is prefixed kiota_ and has row level
-- security on. Safe to run more than once.
--
-- Who can do what:
--   * Anyone:          read published cohorts and active mentors.
--   * Signed-in users: send applications, read their own, edit them while they
--                      are still "submitted", withdraw them.
--   * Founders:        (accepted applicants) read their venture, and manage its
--                      milestones and mentor sessions.
--   * Kiota staff:     read every application, score them, decide, manage
--                      cohorts, mentors and every venture.
-- The first staff member is added by hand in the SQL editor; after that, staff
-- add each other on /review/staff:
--   insert into public.kiota_staff (user_id) select id from auth.users where email = 'you@example.com';
-- -----------------------------------------------------------------------------

-- ---------- Types ----------
do $$ begin
  create type public.kiota_cohort_status as enum ('planned', 'open', 'running', 'completed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.kiota_app_status as enum ('submitted', 'reviewing', 'shortlisted', 'accepted', 'declined', 'withdrawn');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.kiota_project_stage as enum ('idea', 'prototype', 'first_users', 'regular_use');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.kiota_venture_stage as enum ('explore', 'build', 'validate', 'launch', 'graduated');
exception when duplicate_object then null; end $$;

-- ---------- Staff ----------
create table if not exists public.kiota_staff (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  added_at   timestamptz not null default now()
);
alter table public.kiota_staff enable row level security;
revoke all on public.kiota_staff from anon, authenticated;

create or replace function public.is_kiota_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.kiota_staff where user_id = auth.uid());
$$;
revoke all on function public.is_kiota_staff() from public;
grant execute on function public.is_kiota_staff() to anon, authenticated;

-- ---------- Cohorts ----------
create table if not exists public.kiota_cohorts (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  name           text not null check (length(name) between 2 and 80),
  summary        text not null default '' check (length(summary) <= 1000),
  status         public.kiota_cohort_status not null default 'planned',
  applications_open  date,
  applications_close date,
  starts_on      date,
  ends_on        date,
  seats          int check (seats is null or seats between 1 and 500),
  published      boolean not null default false,
  created_at     timestamptz not null default now()
);
alter table public.kiota_cohorts enable row level security;
revoke all on public.kiota_cohorts from anon, authenticated;
grant select on public.kiota_cohorts to anon, authenticated;
grant insert, update, delete on public.kiota_cohorts to authenticated;

drop policy if exists kiota_cohorts_read on public.kiota_cohorts;
create policy kiota_cohorts_read on public.kiota_cohorts
  for select using (published or public.is_kiota_staff());
drop policy if exists kiota_cohorts_staff_write on public.kiota_cohorts;
create policy kiota_cohorts_staff_write on public.kiota_cohorts
  for all to authenticated using (public.is_kiota_staff()) with check (public.is_kiota_staff());

-- ---------- Mentors ----------
create table if not exists public.kiota_mentors (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 2 and 80),
  role        text not null default '' check (length(role) <= 120),
  focus       text not null default '' check (length(focus) <= 300),
  link        text check (link is null or link ~ '^https://'),
  active      boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.kiota_mentors enable row level security;
revoke all on public.kiota_mentors from anon, authenticated;
grant select on public.kiota_mentors to anon, authenticated;
grant insert, update, delete on public.kiota_mentors to authenticated;

drop policy if exists kiota_mentors_read on public.kiota_mentors;
create policy kiota_mentors_read on public.kiota_mentors
  for select using (active or public.is_kiota_staff());
drop policy if exists kiota_mentors_staff_write on public.kiota_mentors;
create policy kiota_mentors_staff_write on public.kiota_mentors
  for all to authenticated using (public.is_kiota_staff()) with check (public.is_kiota_staff());

-- ---------- Applications ----------
create table if not exists public.kiota_applications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cohort_id     uuid references public.kiota_cohorts (id) on delete set null,
  contact_name  text not null check (length(contact_name) between 2 and 100),
  contact_email text not null check (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(contact_email) <= 200),
  project_name  text not null check (length(project_name) between 2 and 100),
  one_liner     text not null check (length(one_liner) between 10 and 200),
  problem       text not null check (length(problem) between 30 and 3000),
  evidence      text not null default '' check (length(evidence) <= 3000),
  learning      text not null default '' check (length(learning) <= 3000),
  stage         public.kiota_project_stage not null,
  links         text not null default '' check (length(links) <= 1000),
  team_size     text not null check (team_size in ('1', '2', '3-5', '6+')),
  origin        text not null default '' check (length(origin) <= 200),
  consent       boolean not null check (consent),
  status        public.kiota_app_status not null default 'submitted',
  decision_note text not null default '' check (length(decision_note) <= 2000),
  decided_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists kiota_applications_user_idx on public.kiota_applications (user_id);
create index if not exists kiota_applications_status_idx on public.kiota_applications (status, created_at desc);
alter table public.kiota_applications enable row level security;

revoke all on public.kiota_applications from anon, authenticated;
grant select on public.kiota_applications to authenticated;
grant insert (cohort_id, contact_name, contact_email, project_name, one_liner, problem, evidence, learning,
              stage, links, team_size, origin, consent)
  on public.kiota_applications to authenticated;
grant update (cohort_id, contact_name, contact_email, project_name, one_liner, problem, evidence, learning,
              stage, links, team_size, origin)
  on public.kiota_applications to authenticated;

drop policy if exists kiota_app_read on public.kiota_applications;
create policy kiota_app_read on public.kiota_applications
  for select to authenticated using (user_id = auth.uid() or public.is_kiota_staff());

drop policy if exists kiota_app_insert on public.kiota_applications;
create policy kiota_app_insert on public.kiota_applications
  for insert to authenticated with check (user_id = auth.uid() and status = 'submitted');

-- Applicants may edit their own application only while nobody has started reviewing it.
drop policy if exists kiota_app_update_own on public.kiota_applications;
create policy kiota_app_update_own on public.kiota_applications
  for update to authenticated
  using (user_id = auth.uid() and status = 'submitted')
  with check (user_id = auth.uid() and status = 'submitted');

-- Applications must point at a cohort that is open (or none), keep timestamps
-- honest, and stop one account from flooding the inbox.
create or replace function public.kiota_app_guard()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  open_count int;
begin
  if new.cohort_id is not null
     and (tg_op = 'INSERT' or new.cohort_id is distinct from old.cohort_id)
     and not exists (select 1 from public.kiota_cohorts c
                     where c.id = new.cohort_id and c.published and c.status = 'open') then
    raise exception 'That cohort is not taking applications.' using errcode = 'check_violation';
  end if;

  if tg_op = 'INSERT' then
    select count(*) into open_count from public.kiota_applications
      where user_id = new.user_id and status in ('submitted', 'reviewing', 'shortlisted');
    if open_count >= 3 then
      raise exception 'You already have 3 applications being considered.' using errcode = 'check_violation';
    end if;
    new.created_at := now();
  end if;

  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists kiota_app_guard on public.kiota_applications;
create trigger kiota_app_guard before insert or update on public.kiota_applications
  for each row execute function public.kiota_app_guard();

-- Applicant withdraws their own application (any state before a decision).
create or replace function public.kiota_withdraw_application(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  update public.kiota_applications
     set status = 'withdrawn'
   where id = p_id and user_id = auth.uid()
     and status in ('submitted', 'reviewing', 'shortlisted');
  if not found then
    raise exception 'This application can no longer be withdrawn.' using errcode = 'check_violation';
  end if;
end;
$$;
revoke all on function public.kiota_withdraw_application(uuid) from public;
grant execute on function public.kiota_withdraw_application(uuid) to authenticated;

-- ---------- Reviews (staff only) ----------
create table if not exists public.kiota_reviews (
  application_id uuid not null references public.kiota_applications (id) on delete cascade,
  reviewer_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  problem_score  int not null check (problem_score between 1 and 5),
  works_score    int not null check (works_score between 1 and 5),
  learning_score int not null check (learning_score between 1 and 5),
  note           text not null default '' check (length(note) <= 2000),
  updated_at     timestamptz not null default now(),
  primary key (application_id, reviewer_id)
);
alter table public.kiota_reviews enable row level security;
revoke all on public.kiota_reviews from anon, authenticated;
grant select, insert, update, delete on public.kiota_reviews to authenticated;

drop policy if exists kiota_reviews_staff_read on public.kiota_reviews;
create policy kiota_reviews_staff_read on public.kiota_reviews
  for select to authenticated using (public.is_kiota_staff());
drop policy if exists kiota_reviews_staff_write on public.kiota_reviews;
create policy kiota_reviews_staff_write on public.kiota_reviews
  for all to authenticated
  using (public.is_kiota_staff() and reviewer_id = auth.uid())
  with check (public.is_kiota_staff() and reviewer_id = auth.uid());

-- ---------- Ventures (accepted projects) ----------
create table if not exists public.kiota_ventures (
  id              uuid primary key default gen_random_uuid(),
  application_id  uuid unique references public.kiota_applications (id) on delete set null,
  user_id         uuid not null references auth.users (id) on delete cascade,
  cohort_id       uuid references public.kiota_cohorts (id) on delete set null,
  name            text not null check (length(name) between 2 and 100),
  stage           public.kiota_venture_stage not null default 'explore',
  created_at      timestamptz not null default now()
);
create index if not exists kiota_ventures_user_idx on public.kiota_ventures (user_id);
alter table public.kiota_ventures enable row level security;
revoke all on public.kiota_ventures from anon, authenticated;
grant select on public.kiota_ventures to authenticated;
grant update (stage, cohort_id, name) on public.kiota_ventures to authenticated;

drop policy if exists kiota_ventures_read on public.kiota_ventures;
create policy kiota_ventures_read on public.kiota_ventures
  for select to authenticated using (user_id = auth.uid() or public.is_kiota_staff());
-- Only staff move a venture between stages.
drop policy if exists kiota_ventures_staff_update on public.kiota_ventures;
create policy kiota_ventures_staff_update on public.kiota_ventures
  for update to authenticated using (public.is_kiota_staff()) with check (public.is_kiota_staff());

create or replace function public.kiota_owns_venture(p_venture uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.kiota_ventures v
                 where v.id = p_venture and (v.user_id = auth.uid() or public.is_kiota_staff()));
$$;
revoke all on function public.kiota_owns_venture(uuid) from public;
grant execute on function public.kiota_owns_venture(uuid) to authenticated;

-- ---------- Milestones ----------
create table if not exists public.kiota_milestones (
  id          uuid primary key default gen_random_uuid(),
  venture_id  uuid not null references public.kiota_ventures (id) on delete cascade,
  title       text not null check (length(title) between 2 and 200),
  stage       public.kiota_venture_stage not null,
  due_on      date,
  done_at     timestamptz,
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists kiota_milestones_venture_idx on public.kiota_milestones (venture_id);
alter table public.kiota_milestones enable row level security;
revoke all on public.kiota_milestones from anon, authenticated;
grant select, delete on public.kiota_milestones to authenticated;
grant insert (venture_id, title, stage, due_on) on public.kiota_milestones to authenticated;
grant update (title, stage, due_on, done_at) on public.kiota_milestones to authenticated;

drop policy if exists kiota_milestones_owner on public.kiota_milestones;
create policy kiota_milestones_owner on public.kiota_milestones
  for all to authenticated
  using (public.kiota_owns_venture(venture_id))
  with check (public.kiota_owns_venture(venture_id));

-- ---------- Mentor sessions ----------
create table if not exists public.kiota_sessions (
  id            uuid primary key default gen_random_uuid(),
  venture_id    uuid not null references public.kiota_ventures (id) on delete cascade,
  mentor_name   text not null check (length(mentor_name) between 2 and 100),
  scheduled_at  timestamptz not null,
  topic         text not null default '' check (length(topic) <= 300),
  notes         text not null default '' check (length(notes) <= 4000),
  created_by    uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists kiota_sessions_venture_idx on public.kiota_sessions (venture_id, scheduled_at);
alter table public.kiota_sessions enable row level security;
revoke all on public.kiota_sessions from anon, authenticated;
grant select, delete on public.kiota_sessions to authenticated;
grant insert (venture_id, mentor_name, scheduled_at, topic, notes) on public.kiota_sessions to authenticated;
grant update (mentor_name, scheduled_at, topic, notes) on public.kiota_sessions to authenticated;

drop policy if exists kiota_sessions_owner on public.kiota_sessions;
create policy kiota_sessions_owner on public.kiota_sessions
  for all to authenticated
  using (public.kiota_owns_venture(venture_id))
  with check (public.kiota_owns_venture(venture_id));

-- ---------- Staff decisions ----------
-- Moves an application to a new status, records the note the applicant sees,
-- and creates the venture workspace when it is accepted.
create or replace function public.kiota_decide(p_id uuid, p_status public.kiota_app_status, p_note text default '')
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  app public.kiota_applications;
  v_id uuid;
begin
  if not public.is_kiota_staff() then
    raise exception 'Only Kiota staff can decide on applications.' using errcode = 'insufficient_privilege';
  end if;
  if p_status in ('submitted', 'withdrawn') then
    raise exception 'Choose reviewing, shortlisted, accepted or declined.' using errcode = 'check_violation';
  end if;
  if length(coalesce(p_note, '')) > 2000 then
    raise exception 'The note is too long.' using errcode = 'check_violation';
  end if;

  select * into app from public.kiota_applications where id = p_id for update;
  if not found then
    raise exception 'Application not found.' using errcode = 'no_data_found';
  end if;
  if app.status = 'withdrawn' then
    raise exception 'The applicant withdrew this application.' using errcode = 'check_violation';
  end if;

  update public.kiota_applications
     set status = p_status,
         decision_note = coalesce(p_note, ''),
         decided_at = case when p_status in ('accepted', 'declined') then now() else decided_at end
   where id = p_id;

  if p_status = 'accepted' then
    insert into public.kiota_ventures (application_id, user_id, cohort_id, name)
    values (app.id, app.user_id, app.cohort_id, app.project_name)
    on conflict (application_id) do update set cohort_id = excluded.cohort_id
    returning id into v_id;
  end if;
  return v_id;
end;
$$;
revoke all on function public.kiota_decide(uuid, public.kiota_app_status, text) from public;
grant execute on function public.kiota_decide(uuid, public.kiota_app_status, text) to authenticated;

-- Application counts by status for the review dashboard.
create or replace function public.kiota_review_counts()
returns table (status public.kiota_app_status, total bigint)
language sql stable security definer set search_path = public
as $$
  select a.status, count(*) from public.kiota_applications a
   where public.is_kiota_staff()
   group by a.status;
$$;
revoke all on function public.kiota_review_counts() from public;
grant execute on function public.kiota_review_counts() to authenticated;

-- =============================================================================
-- Added after launch: staff management, mentor sign-ups, demo day, graduation
-- hand-off, outcomes, participant agreement and data retention.
-- =============================================================================

-- ---------- Staff management ----------
alter table public.kiota_staff add column if not exists added_by uuid references auth.users (id) on delete set null;

-- Staff list with emails (auth.users is not readable from the site).
create or replace function public.kiota_list_staff()
returns table (user_id uuid, email text, added_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select s.user_id, u.email::text, s.added_at
    from public.kiota_staff s join auth.users u on u.id = s.user_id
   where public.is_kiota_staff()
   order by s.added_at;
$$;
revoke all on function public.kiota_list_staff() from public;
grant execute on function public.kiota_list_staff() to authenticated;

-- Adds a staff member by email. They must have signed in to an Upepo site once.
create or replace function public.kiota_add_staff(p_email text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  uid uuid;
begin
  if not public.is_kiota_staff() then
    raise exception 'Only Kiota staff can add staff.' using errcode = 'insufficient_privilege';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then
    raise exception 'No Upepo account uses that email yet. Ask them to sign in once first.' using errcode = 'no_data_found';
  end if;
  insert into public.kiota_staff (user_id, added_by) values (uid, auth.uid()) on conflict (user_id) do nothing;
  return uid;
end;
$$;
revoke all on function public.kiota_add_staff(text) from public;
grant execute on function public.kiota_add_staff(text) to authenticated;

-- Removes a staff member. You can't remove yourself, so the team never locks itself out.
create or replace function public.kiota_remove_staff(p_user uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_kiota_staff() then
    raise exception 'Only Kiota staff can remove staff.' using errcode = 'insufficient_privilege';
  end if;
  if p_user = auth.uid() then
    raise exception 'You can''t remove yourself. Ask another staff member.' using errcode = 'check_violation';
  end if;
  delete from public.kiota_staff where user_id = p_user;
end;
$$;
revoke all on function public.kiota_remove_staff(uuid) from public;
grant execute on function public.kiota_remove_staff(uuid) to authenticated;

-- ---------- Mentor sign-ups ----------
do $$ begin
  create type public.kiota_mentor_app_status as enum ('new', 'approved', 'declined');
exception when duplicate_object then null; end $$;

create table if not exists public.kiota_mentor_applications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (length(name) between 2 and 80),
  email         text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  role          text not null check (length(role) between 2 and 120),
  focus         text not null check (length(focus) between 2 and 300),
  experience    text not null check (length(experience) between 30 and 2000),
  link          text check (link is null or link ~ '^https://'),
  availability  text not null check (availability in ('1h-month', '2h-month', '4h-month')),
  list_publicly boolean not null default false,
  agreed        boolean not null check (agreed),
  status        public.kiota_mentor_app_status not null default 'new',
  mentor_id     uuid references public.kiota_mentors (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists kiota_mentor_apps_status_idx on public.kiota_mentor_applications (status, created_at desc);
alter table public.kiota_mentor_applications enable row level security;
revoke all on public.kiota_mentor_applications from anon, authenticated;
grant select on public.kiota_mentor_applications to authenticated;
grant insert (name, email, role, focus, experience, link, availability, list_publicly, agreed)
  on public.kiota_mentor_applications to authenticated;

drop policy if exists kiota_mentor_apps_read on public.kiota_mentor_applications;
create policy kiota_mentor_apps_read on public.kiota_mentor_applications
  for select to authenticated using (user_id = auth.uid() or public.is_kiota_staff());
drop policy if exists kiota_mentor_apps_insert on public.kiota_mentor_applications;
create policy kiota_mentor_apps_insert on public.kiota_mentor_applications
  for insert to authenticated with check (user_id = auth.uid() and status = 'new');

-- One open mentor sign-up per account.
create or replace function public.kiota_mentor_app_guard()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if exists (select 1 from public.kiota_mentor_applications where user_id = new.user_id and status = 'new') then
    raise exception 'You already have a mentor sign-up waiting for the Kiota team.' using errcode = 'check_violation';
  end if;
  new.created_at := now();
  return new;
end;
$$;
drop trigger if exists kiota_mentor_app_guard on public.kiota_mentor_applications;
create trigger kiota_mentor_app_guard before insert on public.kiota_mentor_applications
  for each row execute function public.kiota_mentor_app_guard();

-- Staff approve (adds them to the mentor roster) or decline a sign-up.
-- They appear on the public page only if they said they may be listed.
create or replace function public.kiota_decide_mentor(p_id uuid, p_status public.kiota_mentor_app_status)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  m public.kiota_mentor_applications;
  new_id uuid;
begin
  if not public.is_kiota_staff() then
    raise exception 'Only Kiota staff can decide on mentor sign-ups.' using errcode = 'insufficient_privilege';
  end if;
  if p_status = 'new' then
    raise exception 'Choose approved or declined.' using errcode = 'check_violation';
  end if;
  select * into m from public.kiota_mentor_applications where id = p_id for update;
  if not found then
    raise exception 'Mentor sign-up not found.' using errcode = 'no_data_found';
  end if;
  if p_status = 'approved' and m.mentor_id is null then
    insert into public.kiota_mentors (name, role, focus, link, active)
    values (m.name, m.role, m.focus, m.link, m.list_publicly)
    returning id into new_id;
  end if;
  update public.kiota_mentor_applications
     set status = p_status, mentor_id = coalesce(new_id, mentor_id)
   where id = p_id;
  return coalesce(new_id, m.mentor_id);
end;
$$;
revoke all on function public.kiota_decide_mentor(uuid, public.kiota_mentor_app_status) from public;
grant execute on function public.kiota_decide_mentor(uuid, public.kiota_mentor_app_status) to authenticated;

-- ---------- Demo day ----------
alter table public.kiota_cohorts add column if not exists demo_day date;
alter table public.kiota_cohorts add column if not exists demo_day_details text not null default '';
do $$ begin
  alter table public.kiota_cohorts add constraint kiota_cohorts_demo_details_len check (length(demo_day_details) <= 1000);
exception when duplicate_object then null; end $$;

-- ---------- Graduation hand-off and outcomes (staff set these) ----------
do $$ begin
  create type public.kiota_next_step as enum ('ventures', 'studio', 'independent', 'paused');
exception when duplicate_object then null; end $$;

alter table public.kiota_ventures add column if not exists next_step public.kiota_next_step;
alter table public.kiota_ventures add column if not exists handoff_note text not null default '';
alter table public.kiota_ventures add column if not exists handoff_at timestamptz;
alter table public.kiota_ventures add column if not exists demo_link text;
alter table public.kiota_ventures add column if not exists prototype_built boolean not null default false;
alter table public.kiota_ventures add column if not exists launched boolean not null default false;
alter table public.kiota_ventures add column if not exists users_reached int;
alter table public.kiota_ventures add column if not exists funding_raised_kes bigint;
alter table public.kiota_ventures add column if not exists outcome_note text not null default '';
alter table public.kiota_ventures add column if not exists agreement_version text;
alter table public.kiota_ventures add column if not exists agreement_accepted_at timestamptz;
do $$ begin
  alter table public.kiota_ventures add constraint kiota_ventures_outcome_checks check (
    length(handoff_note) <= 2000 and length(outcome_note) <= 2000
    and (demo_link is null or demo_link ~ '^https://')
    and (users_reached is null or users_reached >= 0)
    and (funding_raised_kes is null or funding_raised_kes >= 0));
exception when duplicate_object then null; end $$;

-- Staff-only columns (the update policy already limits updates to staff).
grant update (next_step, handoff_note, handoff_at, demo_link, prototype_built, launched,
              users_reached, funding_raised_kes, outcome_note)
  on public.kiota_ventures to authenticated;

-- ---------- Participant agreement ----------
-- The founder accepts the current version of the agreement in their workspace.
create or replace function public.kiota_accept_agreement(p_venture uuid, p_version text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_version is null or length(p_version) not between 1 and 20 then
    raise exception 'Unknown agreement version.' using errcode = 'check_violation';
  end if;
  update public.kiota_ventures
     set agreement_version = p_version, agreement_accepted_at = now()
   where id = p_venture and user_id = auth.uid();
  if not found then
    raise exception 'Only the founder can accept the agreement for this venture.' using errcode = 'insufficient_privilege';
  end if;
end;
$$;
revoke all on function public.kiota_accept_agreement(uuid, text) from public;
grant execute on function public.kiota_accept_agreement(uuid, text) to authenticated;

-- ---------- Outcomes by cohort (staff) ----------
create or replace function public.kiota_outcomes()
returns table (cohort_id uuid, ventures bigint, graduated bigint, prototypes bigint, launched bigint,
               to_ventures bigint, users_reached bigint, funding_raised_kes bigint)
language sql stable security definer set search_path = public
as $$
  select v.cohort_id,
         count(*),
         count(*) filter (where v.stage = 'graduated'),
         count(*) filter (where v.prototype_built),
         count(*) filter (where v.launched),
         count(*) filter (where v.next_step = 'ventures'),
         coalesce(sum(v.users_reached), 0)::bigint,
         coalesce(sum(v.funding_raised_kes), 0)::bigint
    from public.kiota_ventures v
   where public.is_kiota_staff()
   group by v.cohort_id;
$$;
revoke all on function public.kiota_outcomes() from public;
grant execute on function public.kiota_outcomes() to authenticated;

-- ---------- Data retention ----------
-- Unsuccessful and withdrawn applications are deleted once they are older than
-- the retention period (counted from the decision, or the last change).
-- Accepted applications stay with their venture.
create or replace function public.kiota_expired_applications(p_months int)
returns bigint
language sql stable security definer set search_path = public
as $$
  select count(*) from public.kiota_applications a
   where public.is_kiota_staff()
     and a.status in ('declined', 'withdrawn')
     and coalesce(a.decided_at, a.updated_at) < now() - make_interval(months => greatest(p_months, 1));
$$;
revoke all on function public.kiota_expired_applications(int) from public;
grant execute on function public.kiota_expired_applications(int) to authenticated;

create or replace function public.kiota_purge_applications(p_months int)
returns bigint
language plpgsql security definer set search_path = public
as $$
declare
  n bigint;
begin
  if not public.is_kiota_staff() then
    raise exception 'Only Kiota staff can delete old applications.' using errcode = 'insufficient_privilege';
  end if;
  if p_months is null or p_months < 1 then
    raise exception 'The retention period must be at least one month.' using errcode = 'check_violation';
  end if;
  delete from public.kiota_applications a
   where a.status in ('declined', 'withdrawn')
     and coalesce(a.decided_at, a.updated_at) < now() - make_interval(months => p_months);
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.kiota_purge_applications(int) from public;
grant execute on function public.kiota_purge_applications(int) to authenticated;
