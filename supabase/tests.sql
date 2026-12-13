-- Kiota schema tests. Run against a throwaway database AFTER schema.sql,
-- as a superuser, e.g.  psql -v ON_ERROR_STOP=1 -o /dev/null -f schema.sql -f tests.sql
-- Never run this on the live project: it creates and deletes test users.
-- Every check raises an exception on failure, so the script stops at the first problem.

begin;

-- Test people: one applicant, one other applicant, one staff member.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'founder@test.invalid'),
  ('00000000-0000-0000-0000-00000000000b', 'other@test.invalid'),
  ('00000000-0000-0000-0000-00000000000c', 'staff@test.invalid');
insert into public.kiota_staff (user_id) values ('00000000-0000-0000-0000-00000000000c');

insert into public.kiota_cohorts (id, slug, name, status, published) values
  ('10000000-0000-0000-0000-000000000001', 'test-open', 'Open test cohort', 'open', true),
  ('10000000-0000-0000-0000-000000000002', 'test-hidden', 'Hidden test cohort', 'open', false),
  ('10000000-0000-0000-0000-000000000003', 'test-planned', 'Planned test cohort', 'planned', true);
insert into public.kiota_mentors (name, active) values ('Shown Mentor', true), ('Hidden Mentor', false);

create function pg_temp.act_as(p_role text, p_uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true);
  execute format('set local role %I', p_role);
end $$;

create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAILED: %', what; end if;
  raise notice 'ok - %', what;
end $$;

-- A statement that must fail.
create function pg_temp.must_fail(sql text, what text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'ok - % (%)', what, sqlerrm;
    return;
  end;
  raise exception 'FAILED (it was allowed): %', what;
end $$;

grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------- Visitors ----------
select pg_temp.act_as('anon', null);
select pg_temp.expect((select count(*) from public.kiota_cohorts) = 2, 'visitors see published cohorts only');
select pg_temp.expect((select count(*) from public.kiota_mentors) = 1, 'visitors see active mentors only');
select pg_temp.must_fail($$select * from public.kiota_applications$$, 'visitors cannot read applications');
select pg_temp.must_fail($$insert into public.kiota_applications (contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('Anon', 'a@b.co', 'Anon project', 'A ten char line', repeat('x', 40), 'idea', '1', true)$$, 'visitors cannot apply');
select pg_temp.must_fail($$insert into public.kiota_cohorts (slug, name) values ('x', 'Hack')$$, 'visitors cannot add cohorts');
reset role;

-- ---------- Applicant ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
insert into public.kiota_applications (cohort_id, contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('10000000-0000-0000-0000-000000000001', 'Founder A', 'founder@test.invalid',
          'Maji Alert', 'Water outage alerts by SMS', repeat('Real problem text. ', 3), 'prototype', '2', true);
-- Give it a fixed id so later checks can name it (the id column is not writable by applicants).
reset role;
update public.kiota_applications set id = '20000000-0000-0000-0000-000000000001' where project_name = 'Maji Alert';
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select status::text from public.kiota_applications where id = '20000000-0000-0000-0000-000000000001') = 'submitted', 'applicant can apply to an open cohort');
select pg_temp.must_fail($$insert into public.kiota_applications (cohort_id, contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('10000000-0000-0000-0000-000000000002', 'Founder A', 'founder@test.invalid', 'Hidden', 'A ten char line', repeat('x', 40), 'idea', '1', true)$$,
  'cannot apply to a hidden cohort');
select pg_temp.must_fail($$insert into public.kiota_applications (cohort_id, contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('10000000-0000-0000-0000-000000000003', 'Founder A', 'founder@test.invalid', 'Planned', 'A ten char line', repeat('x', 40), 'idea', '1', true)$$,
  'cannot apply to a cohort that is not open');
select pg_temp.must_fail($$insert into public.kiota_applications (contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('Founder A', 'founder@test.invalid', 'No consent', 'A ten char line', repeat('x', 40), 'idea', '1', false)$$, 'consent is required');
select pg_temp.must_fail($$insert into public.kiota_applications (contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent, status)
  values ('Founder A', 'founder@test.invalid', 'Self accept', 'A ten char line', repeat('x', 40), 'idea', '1', true, 'accepted')$$, 'applicant cannot set their own status');
select pg_temp.must_fail($$insert into public.kiota_applications (user_id, contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('00000000-0000-0000-0000-00000000000b', 'Founder A', 'founder@test.invalid', 'Spoof', 'A ten char line', repeat('x', 40), 'idea', '1', true)$$, 'applicant cannot apply as someone else');
-- Two more are fine (no cohort), the fourth open one is refused.
insert into public.kiota_applications (contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('Founder A', 'founder@test.invalid', 'Second idea', 'A ten char line', repeat('x', 40), 'idea', '1', true),
         ('Founder A', 'founder@test.invalid', 'Third idea', 'A ten char line', repeat('x', 40), 'idea', '1', true);
select pg_temp.must_fail($$insert into public.kiota_applications (contact_name, contact_email, project_name, one_liner, problem, stage, team_size, consent)
  values ('Founder A', 'founder@test.invalid', 'Fourth idea', 'A ten char line', repeat('x', 40), 'idea', '1', true)$$, 'at most 3 open applications');
update public.kiota_applications set one_liner = 'SMS alerts before the water goes off' where id = '20000000-0000-0000-0000-000000000001';
select pg_temp.expect((select one_liner from public.kiota_applications where id = '20000000-0000-0000-0000-000000000001') like 'SMS alerts%', 'applicant can edit while submitted');
select pg_temp.must_fail($$update public.kiota_applications set status = 'accepted' where id = '20000000-0000-0000-0000-000000000001'$$, 'applicant cannot change status');
select pg_temp.expect(not public.is_kiota_staff(), 'applicant is not staff');
select pg_temp.must_fail($$select public.kiota_decide('20000000-0000-0000-0000-000000000001', 'accepted', '')$$, 'applicant cannot decide');
select pg_temp.must_fail($$insert into public.kiota_reviews (application_id, problem_score, works_score, learning_score) values ('20000000-0000-0000-0000-000000000001', 5, 5, 5)$$, 'applicant cannot score');
select pg_temp.expect((select count(*) from public.kiota_review_counts()) = 0, 'applicant gets no review counts');
reset role;

-- ---------- Another applicant ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.kiota_applications) = 0, 'applicants cannot see each other''s applications');
update public.kiota_applications set project_name = 'Hijacked' where id = '20000000-0000-0000-0000-000000000001';
select pg_temp.must_fail($$select public.kiota_withdraw_application('20000000-0000-0000-0000-000000000001')$$, 'cannot withdraw someone else''s application');
reset role;
select pg_temp.expect((select project_name from public.kiota_applications where id = '20000000-0000-0000-0000-000000000001') = 'Maji Alert', 'other applicant''s update changed nothing');

-- ---------- Staff ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
select pg_temp.expect((select count(*) from public.kiota_applications) = 3, 'staff see every application');
select pg_temp.expect((select count(*) from public.kiota_cohorts) = 3, 'staff see hidden cohorts');
insert into public.kiota_reviews (application_id, problem_score, works_score, learning_score, note)
  values ('20000000-0000-0000-0000-000000000001', 4, 3, 5, 'Good evidence');
insert into public.kiota_reviews (application_id, problem_score, works_score, learning_score)
  values ('20000000-0000-0000-0000-000000000001', 5, 4, 5)
  on conflict (application_id, reviewer_id) do update set problem_score = excluded.problem_score;
select pg_temp.expect((select problem_score from public.kiota_reviews) = 5, 'staff can score and re-score');
select pg_temp.must_fail($$insert into public.kiota_reviews (application_id, reviewer_id, problem_score, works_score, learning_score)
  values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 1, 1, 1)$$, 'staff cannot score as someone else');
select pg_temp.must_fail($$insert into public.kiota_reviews (application_id, problem_score, works_score, learning_score) values ('20000000-0000-0000-0000-000000000001', 6, 1, 1)$$, 'scores stay 1-5');
select public.kiota_decide('20000000-0000-0000-0000-000000000001', 'reviewing', '');
reset role;

select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
update public.kiota_applications set project_name = 'Late edit' where id = '20000000-0000-0000-0000-000000000001';
select pg_temp.expect((select project_name from public.kiota_applications where id = '20000000-0000-0000-0000-000000000001') = 'Maji Alert', 'applicant cannot edit once review starts');
select pg_temp.expect((select count(*) from public.kiota_reviews) = 0, 'applicant cannot read reviews');
reset role;

select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
select pg_temp.must_fail($$select public.kiota_decide('20000000-0000-0000-0000-000000000001', 'withdrawn', '')$$, 'staff cannot set withdrawn');
select pg_temp.expect(public.kiota_decide('20000000-0000-0000-0000-000000000001', 'accepted', 'Welcome to Kiota') is not null, 'accepting returns a venture id');
select pg_temp.expect((select count(*) from public.kiota_ventures where application_id = '20000000-0000-0000-0000-000000000001') = 1, 'accepting creates one venture');
select public.kiota_decide('20000000-0000-0000-0000-000000000001', 'accepted', 'Welcome to Kiota');
select pg_temp.expect((select count(*) from public.kiota_ventures) = 1, 'accepting twice does not duplicate the venture');
select pg_temp.expect((select decided_at is not null and decision_note = 'Welcome to Kiota' from public.kiota_applications where id = '20000000-0000-0000-0000-000000000001'), 'decision note and date saved');
select pg_temp.expect((select total from public.kiota_review_counts() where status = 'accepted') = 1, 'staff get review counts');
update public.kiota_ventures set stage = 'build' where application_id = '20000000-0000-0000-0000-000000000001';
select pg_temp.expect((select stage::text from public.kiota_ventures) = 'build', 'staff can move a venture stage');
insert into public.kiota_mentors (name) values ('New Mentor');
select pg_temp.expect((select count(*) from public.kiota_mentors) = 3, 'staff can add mentors and see hidden ones');
reset role;

-- ---------- Founder workspace ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.kiota_ventures) = 1, 'founder sees their venture');
update public.kiota_ventures set stage = 'graduated';
select pg_temp.expect((select stage::text from public.kiota_ventures) = 'build', 'founder cannot move their own stage');
insert into public.kiota_milestones (venture_id, title, stage) select id, 'Talk to 20 households', 'build' from public.kiota_ventures;
update public.kiota_milestones set done_at = now();
select pg_temp.expect((select count(*) from public.kiota_milestones where done_at is not null) = 1, 'founder can add and complete milestones');
insert into public.kiota_sessions (venture_id, mentor_name, scheduled_at, topic) select id, 'New Mentor', now() + interval '2 days', 'Pricing' from public.kiota_ventures;
select pg_temp.expect((select count(*) from public.kiota_sessions) = 1, 'founder can log mentor sessions');
select pg_temp.must_fail($$select public.kiota_withdraw_application('20000000-0000-0000-0000-000000000001')$$, 'cannot withdraw after acceptance');
reset role;

select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.kiota_ventures) = 0, 'others cannot see the venture');
select pg_temp.expect((select count(*) from public.kiota_milestones) = 0, 'others cannot see milestones');
select pg_temp.must_fail($$insert into public.kiota_milestones (venture_id, title, stage) values ((select id from public.kiota_ventures limit 1), 'Spam', 'build')$$, 'others cannot add milestones');
reset role;

-- ---------- Withdraw ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select public.kiota_withdraw_application(id) from public.kiota_applications where project_name = 'Second idea';
select pg_temp.expect((select status::text from public.kiota_applications where project_name = 'Second idea') = 'withdrawn', 'applicant can withdraw');
reset role;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
select pg_temp.must_fail($$select public.kiota_decide((select id from public.kiota_applications where project_name = 'Second idea'), 'accepted', '')$$, 'staff cannot decide a withdrawn application');
reset role;

-- ---------- Staff management ----------
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000d', 'new.staff@test.invalid');
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select pg_temp.must_fail($$select public.kiota_add_staff('founder@test.invalid')$$, 'non-staff cannot add staff');
select pg_temp.expect((select count(*) from public.kiota_list_staff()) = 0, 'non-staff cannot list staff');
select pg_temp.must_fail($$select * from public.kiota_staff$$, 'the staff table is not readable directly');
reset role;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
select public.kiota_add_staff('NEW.staff@test.invalid');
select pg_temp.expect((select count(*) from public.kiota_list_staff()) = 2, 'staff can add staff by email (any case)');
select pg_temp.must_fail($$select public.kiota_add_staff('nobody@test.invalid')$$, 'adding an unknown email fails');
select pg_temp.must_fail($$select public.kiota_remove_staff('00000000-0000-0000-0000-00000000000c')$$, 'staff cannot remove themselves');
select public.kiota_remove_staff('00000000-0000-0000-0000-00000000000d');
select pg_temp.expect((select count(*) from public.kiota_list_staff()) = 1, 'staff can remove another staff member');
reset role;

-- ---------- Mentor sign-ups ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000b');
insert into public.kiota_mentor_applications (name, email, role, focus, experience, link, availability, list_publicly, agreed)
  values ('Mentor B', 'other@test.invalid', 'Cloud engineer', 'Costs and security', repeat('Built things. ', 4), 'https://example.com/b', '2h-month', true, true);
select pg_temp.expect((select count(*) from public.kiota_mentor_applications) = 1, 'signed-in users can sign up to mentor');
select pg_temp.must_fail($$insert into public.kiota_mentor_applications (name, email, role, focus, experience, availability, agreed)
  values ('Mentor B', 'other@test.invalid', 'Again', 'Again', repeat('Built things. ', 4), '1h-month', true)$$, 'only one open mentor sign-up per account');
select pg_temp.must_fail($$update public.kiota_mentor_applications set status = 'approved'$$, 'mentors cannot approve themselves');
select pg_temp.must_fail($$select public.kiota_decide_mentor((select id from public.kiota_mentor_applications limit 1), 'approved')$$, 'non-staff cannot approve mentors');
reset role;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select pg_temp.must_fail($$insert into public.kiota_mentor_applications (name, email, role, focus, experience, availability, agreed)
  values ('Mentor A', 'founder@test.invalid', 'Role', 'Focus', repeat('Built things. ', 4), '1h-month', false)$$, 'the mentor agreement must be accepted');
select pg_temp.expect((select count(*) from public.kiota_mentor_applications) = 0, 'others cannot read mentor sign-ups');
reset role;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
select public.kiota_decide_mentor((select id from public.kiota_mentor_applications limit 1), 'approved');
select public.kiota_decide_mentor((select id from public.kiota_mentor_applications limit 1), 'approved');
select pg_temp.expect((select count(*) from public.kiota_mentors where name = 'Mentor B' and active) = 1, 'approving adds the mentor to the roster once, listed as they chose');
reset role;

-- ---------- Demo day, hand-off, outcomes ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
update public.kiota_cohorts set demo_day = '2027-06-30', demo_day_details = 'Nairobi' where slug = 'test-open';
update public.kiota_ventures set stage = 'graduated', next_step = 'ventures', handoff_at = now(), prototype_built = true,
  users_reached = 120, funding_raised_kes = 50000;
select pg_temp.expect((select graduated = 1 and to_ventures = 1 and users_reached = 120 and funding_raised_kes = 50000 from public.kiota_outcomes()), 'staff record outcomes and see totals');
reset role;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
update public.kiota_ventures set funding_raised_kes = 999999999;
select pg_temp.expect((select funding_raised_kes from public.kiota_ventures) = 50000, 'founders cannot change their outcomes');
select pg_temp.expect((select count(*) from public.kiota_outcomes()) = 0, 'founders cannot read outcome totals');
select pg_temp.expect((select demo_day = '2027-06-30' from public.kiota_cohorts where slug = 'test-open'), 'visitors see the demo day');
reset role;

-- ---------- Participant agreement ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000b');
select pg_temp.must_fail($$select public.kiota_accept_agreement((select id from public.kiota_ventures limit 1), '2026-12')$$, 'others cannot accept the agreement for a venture');
reset role;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select public.kiota_accept_agreement(id, '2026-12') from public.kiota_ventures;
select pg_temp.expect((select agreement_version = '2026-12' and agreement_accepted_at is not null from public.kiota_ventures), 'founder can accept the participant agreement');
reset role;

-- ---------- Data retention ----------
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select pg_temp.must_fail($$select public.kiota_purge_applications(12)$$, 'non-staff cannot delete old applications');
reset role;
-- The guard trigger resets updated_at, so age it with the trigger off.
alter table public.kiota_applications disable trigger kiota_app_guard;
update public.kiota_applications set updated_at = now() - interval '13 months' where project_name = 'Second idea';
alter table public.kiota_applications enable trigger kiota_app_guard;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000c');
select pg_temp.expect(public.kiota_expired_applications(12) = 1, 'staff see how many applications are past retention');
select pg_temp.expect(public.kiota_purge_applications(12) = 1, 'staff can delete withdrawn applications past retention');
select pg_temp.expect((select count(*) from public.kiota_applications where id = '20000000-0000-0000-0000-000000000001') = 1, 'accepted applications are kept');
reset role;

rollback;
