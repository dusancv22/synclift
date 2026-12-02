-- SyncLift demo seed
-- Idempotent demo data for local development and manual QA. All people are invented.
-- Safe to re-run: all rows use fixed UUIDs and ON CONFLICT upserts.

begin;

-- Default group used by every seeded row. Created here so the seed also works on a fresh database.
insert into public.groups (slug, name, timezone, is_default)
values ('synclift-crew', 'SyncLift Crew', 'Europe/Belgrade', true)
on conflict (slug) do nothing;

insert into auth.users (
  id,
  aud,
  role,
  email,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_sso_user,
  is_anonymous,
  created_at,
  updated_at
)
values
  ('11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'admin@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Dev Admin"}', false, false, now(), now()),
  ('22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'member@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Dev Member"}', false, false, now(), now()),
  ('33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'maya@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Maya Okafor"}', false, false, now(), now()),
  ('44444444-4444-4444-8444-444444444444', 'authenticated', 'authenticated', 'jordan@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Jordan Reyes"}', false, false, now(), now()),
  ('55555555-5555-4555-8555-555555555555', 'authenticated', 'authenticated', 'priya@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Priya Natarajan"}', false, false, now(), now()),
  ('66666666-6666-4666-8666-666666666666', 'authenticated', 'authenticated', 'theo@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Theo Lindqvist"}', false, false, now(), now()),
  ('77777777-7777-4777-8777-777777777777', 'authenticated', 'authenticated', 'lena@synclift.local', now(), '{"provider":"email","providers":["email"]}', '{"display_name":"Lena Hartmann"}', false, false, now(), now())
on conflict (id) do update
set
  email = excluded.email,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

-- Supabase Auth only finds users with the default instance id, and fails on NULL token columns.
-- Set both so the seeded accounts can request magic links like normally created users.
update auth.users
set
  instance_id = coalesce(instance_id, '00000000-0000-0000-0000-000000000000'),
  confirmation_token = coalesce(confirmation_token, ''),
  recovery_token = coalesce(recovery_token, ''),
  email_change_token_new = coalesce(email_change_token_new, ''),
  email_change = coalesce(email_change, '')
where id in (
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
  '55555555-5555-4555-8555-555555555555',
  '66666666-6666-4666-8666-666666666666',
  '77777777-7777-4777-8777-777777777777'
);

-- Core profiles used for seeded admin/member testing.
insert into public.profiles (id, email, display_name, avatar_url, is_active)
values
  ('11111111-1111-4111-8111-111111111111', 'admin@synclift.local', 'Dev Admin', null, true),
  ('22222222-2222-4222-8222-222222222222', 'member@synclift.local', 'Dev Member', null, true),
  ('33333333-3333-4333-8333-333333333333', 'maya@synclift.local', 'Maya Okafor', null, true),
  ('44444444-4444-4444-8444-444444444444', 'jordan@synclift.local', 'Jordan Reyes', null, true),
  ('55555555-5555-4555-8555-555555555555', 'priya@synclift.local', 'Priya Natarajan', null, true),
  ('66666666-6666-4666-8666-666666666666', 'theo@synclift.local', 'Theo Lindqvist', null, true),
  ('77777777-7777-4777-8777-777777777777', 'lena@synclift.local', 'Lena Hartmann', null, false)
on conflict (id) do update
set
  email = excluded.email,
  display_name = excluded.display_name,
  avatar_url = excluded.avatar_url,
  is_active = excluded.is_active,
  updated_at = now();

insert into public.group_members (id, group_id, profile_id, role, status, joined_at)
values
  ('81111111-1111-4111-8111-111111111111', (select id from public.groups where slug = 'synclift-crew'), '11111111-1111-4111-8111-111111111111', 'admin', 'active', '2026-03-01T09:00:00Z'),
  ('82222222-2222-4222-8222-222222222222', (select id from public.groups where slug = 'synclift-crew'), '22222222-2222-4222-8222-222222222222', 'member', 'active', '2026-03-01T09:15:00Z'),
  ('83333333-3333-4333-8333-333333333333', (select id from public.groups where slug = 'synclift-crew'), '33333333-3333-4333-8333-333333333333', 'member', 'active', '2026-03-01T09:30:00Z'),
  ('84444444-4444-4444-8444-444444444444', (select id from public.groups where slug = 'synclift-crew'), '44444444-4444-4444-8444-444444444444', 'member', 'active', '2026-03-01T09:45:00Z'),
  ('85555555-5555-4555-8555-555555555555', (select id from public.groups where slug = 'synclift-crew'), '55555555-5555-4555-8555-555555555555', 'member', 'active', '2026-03-01T10:00:00Z'),
  ('86666666-6666-4666-8666-666666666666', (select id from public.groups where slug = 'synclift-crew'), '66666666-6666-4666-8666-666666666666', 'member', 'active', '2026-03-01T10:15:00Z'),
  ('87777777-7777-4777-8777-777777777777', (select id from public.groups where slug = 'synclift-crew'), '77777777-7777-4777-8777-777777777777', 'member', 'inactive', '2026-03-01T10:30:00Z')
on conflict (id) do update
set
  role = excluded.role,
  status = excluded.status,
  joined_at = excluded.joined_at,
  updated_at = now();

insert into public.workouts (
  id,
  group_id,
  workout_date,
  title,
  description,
  raw_text,
  source_type,
  status,
  published_at,
  created_by,
  updated_by
)
values
  (
    '90000000-0000-4000-8000-000000000001',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-09',
    'Ponedeljak',
    'Partner chipper with running, synchro sit ups, and thrusters.',
    E'Partner WOD\\n3 rounds for time\\n800m Team Run\\n50 Synchro Abmat Sit Ups\\n24 Thrusters 50/35 kg\\nTC 30',
    'ocr',
    'published',
    '2026-03-08T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000002',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-10',
    'Utorak',
    'Upper-body intervals into rounds and reps scoring.',
    E'On the 3:00 x 4 sets\\n4 Close-Grip Bench Press + 8 Bench Press\\nAMRAP 3 x 5 sets\\n3 Bar Muscle Ups\\n30 Single Under Crossovers\\n9 KB Swings 32/24 kg\\nScore: Total Rounds + Reps',
    'ocr',
    'published',
    '2026-03-09T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000003',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-11',
    'Sreda',
    'Heavy lower-body day with a back squat focus.',
    E'Find a heavy Back Squat in 20 minutes\\nThen 5 x 3 Front Squat at 80%',
    'manual',
    'published',
    '2026-03-10T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000004',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-12',
    'Cetvrtak',
    'Mixed conditioning sprint with bike, gymnastics, and front squat volume.',
    E'For time\\n21 Cal Echo Bike\\n15 Chest to Bar Pull Ups\\n12 Front Squats 50/35 kg\\n12 Lateral Burpees over the bar\\nTC 20',
    'ocr',
    'published',
    '2026-03-11T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000005',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-13',
    'Petak',
    'Long AMRAP with deadlifts, devil press, and running.',
    E'AMRAP 15\\n8 Sumo Deadlifts 100/70 kg\\n10 Devil Press\\n400m Run',
    'manual',
    'published',
    '2026-03-12T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000006',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-14',
    'Subota',
    'Team grinder with row, box step overs, and run volume.',
    E'Team of 2\\n1000m Row\\n40 Dumbbell Box Step Overs\\n40 Running Lunges\\nBuy in: 400m Run',
    'manual',
    'published',
    '2026-03-13T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000007',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-05',
    'Open Prep',
    'Archived interval piece from the prior week.',
    E'EMOM 12\\n3 Power Clean & Jerks\\n6 Chest to Bar Pull Ups',
    'imported',
    'archived',
    '2026-03-04T20:00:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '90000000-0000-4000-8000-000000000008',
    (select id from public.groups where slug = 'synclift-crew'),
    '2026-03-16',
    'Monday Preview',
    'Draft workout for the next training week.',
    E'3 rounds\\n20 Front Squats\\n15 Cal Echo Bike\\n400m Run',
    'manual',
    'draft',
    null,
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  )
on conflict (id) do update
set
  workout_date = excluded.workout_date,
  title = excluded.title,
  description = excluded.description,
  raw_text = excluded.raw_text,
  source_type = excluded.source_type,
  status = excluded.status,
  published_at = excluded.published_at,
  created_by = excluded.created_by,
  updated_by = excluded.updated_by,
  updated_at = now();

insert into public.workout_exercises (id, workout_id, exercise_id, sort_order, notes)
values
  ('a0000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', (select id from public.exercises where canonical_name = 'Running'), 1, '800m per round'),
  ('a0000000-0000-4000-8000-000000000002', '90000000-0000-4000-8000-000000000001', (select id from public.exercises where canonical_name = 'Abmat Sit Ups'), 2, '50 synchro reps'),
  ('a0000000-0000-4000-8000-000000000003', '90000000-0000-4000-8000-000000000001', (select id from public.exercises where canonical_name = 'Thrusters'), 3, '24 reps at 50/35 kg'),
  ('a0000000-0000-4000-8000-000000000004', '90000000-0000-4000-8000-000000000002', (select id from public.exercises where canonical_name = 'Bench Press'), 1, 'Close-grip + regular bench'),
  ('a0000000-0000-4000-8000-000000000005', '90000000-0000-4000-8000-000000000002', (select id from public.exercises where canonical_name = 'Bar Muscle Ups'), 2, '3 reps per set'),
  ('a0000000-0000-4000-8000-000000000006', '90000000-0000-4000-8000-000000000002', (select id from public.exercises where canonical_name = 'Single Under Crossovers'), 3, '30 reps'),
  ('a0000000-0000-4000-8000-000000000007', '90000000-0000-4000-8000-000000000002', (select id from public.exercises where canonical_name = 'Kettlebell Swings'), 4, '32/24 kg'),
  ('a0000000-0000-4000-8000-000000000008', '90000000-0000-4000-8000-000000000003', (select id from public.exercises where canonical_name = 'Back Squat'), 1, 'Heavy single'),
  ('a0000000-0000-4000-8000-000000000009', '90000000-0000-4000-8000-000000000003', (select id from public.exercises where canonical_name = 'Front Squat'), 2, '5 x 3 at 80%'),
  ('a0000000-0000-4000-8000-000000000010', '90000000-0000-4000-8000-000000000004', (select id from public.exercises where canonical_name = 'Echo Bike'), 1, '21 calories'),
  ('a0000000-0000-4000-8000-000000000011', '90000000-0000-4000-8000-000000000004', (select id from public.exercises where canonical_name = 'Chest to Bar Pull Ups'), 2, '15 reps'),
  ('a0000000-0000-4000-8000-000000000012', '90000000-0000-4000-8000-000000000004', (select id from public.exercises where canonical_name = 'Front Squat'), 3, '12 reps at 50/35 kg'),
  ('a0000000-0000-4000-8000-000000000013', '90000000-0000-4000-8000-000000000005', (select id from public.exercises where canonical_name = 'Sumo Deadlift'), 1, '100/70 kg'),
  ('a0000000-0000-4000-8000-000000000014', '90000000-0000-4000-8000-000000000005', (select id from public.exercises where canonical_name = 'Devil Press'), 2, '10 reps'),
  ('a0000000-0000-4000-8000-000000000015', '90000000-0000-4000-8000-000000000005', (select id from public.exercises where canonical_name = 'Running'), 3, '400m'),
  ('a0000000-0000-4000-8000-000000000016', '90000000-0000-4000-8000-000000000006', (select id from public.exercises where canonical_name = 'Rowing'), 1, '1000m team effort'),
  ('a0000000-0000-4000-8000-000000000017', '90000000-0000-4000-8000-000000000006', (select id from public.exercises where canonical_name = 'Dumbbell Box Step Overs'), 2, '40 total reps'),
  ('a0000000-0000-4000-8000-000000000018', '90000000-0000-4000-8000-000000000006', (select id from public.exercises where canonical_name = 'Running'), 3, '400m buy in'),
  ('a0000000-0000-4000-8000-000000000019', '90000000-0000-4000-8000-000000000007', (select id from public.exercises where canonical_name = 'Power Clean & Jerk'), 1, '3 reps EMOM'),
  ('a0000000-0000-4000-8000-000000000020', '90000000-0000-4000-8000-000000000007', (select id from public.exercises where canonical_name = 'Chest to Bar Pull Ups'), 2, '6 reps EMOM'),
  ('a0000000-0000-4000-8000-000000000021', '90000000-0000-4000-8000-000000000008', (select id from public.exercises where canonical_name = 'Front Squat'), 1, '20 reps per round'),
  ('a0000000-0000-4000-8000-000000000022', '90000000-0000-4000-8000-000000000008', (select id from public.exercises where canonical_name = 'Echo Bike'), 2, '15 calories'),
  ('a0000000-0000-4000-8000-000000000023', '90000000-0000-4000-8000-000000000008', (select id from public.exercises where canonical_name = 'Running'), 3, '400m per round')
on conflict (id) do update
set
  workout_id = excluded.workout_id,
  exercise_id = excluded.exercise_id,
  sort_order = excluded.sort_order,
  notes = excluded.notes;

insert into public.result_entries (
  id,
  workout_id,
  profile_id,
  score_type,
  score_display,
  primary_value,
  secondary_value,
  notes,
  submitted_at
)
values
  ('b0000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', 'time', '13:24', 804, null, 'Felt smooth on the thrusters.', '2026-03-09T18:40:00Z'),
  ('b0000000-0000-4000-8000-000000000002', '90000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'time', '12:48', 768, null, null, '2026-03-09T18:25:00Z'),
  ('b0000000-0000-4000-8000-000000000003', '90000000-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', 'time', '13:10', 790, null, 'Lost time on the second run.', '2026-03-09T18:32:00Z'),
  ('b0000000-0000-4000-8000-000000000004', '90000000-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555555', 'time', '14:02', 842, null, null, '2026-03-09T18:46:00Z'),
  ('b0000000-0000-4000-8000-000000000005', '90000000-0000-4000-8000-000000000001', '66666666-6666-4666-8666-666666666666', 'time', '12:59', 779, null, null, '2026-03-09T18:28:00Z'),

  ('b0000000-0000-4000-8000-000000000006', '90000000-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222', 'rounds_reps', '5 + 18', 5, 18, 'Bench felt heavy but crossovers stayed unbroken.', '2026-03-10T18:55:00Z'),
  ('b0000000-0000-4000-8000-000000000007', '90000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'rounds_reps', '6 + 4', 6, 4, null, '2026-03-10T18:42:00Z'),
  ('b0000000-0000-4000-8000-000000000008', '90000000-0000-4000-8000-000000000002', '44444444-4444-4444-8444-444444444444', 'rounds_reps', '5 + 20', 5, 20, null, '2026-03-10T18:50:00Z'),
  ('b0000000-0000-4000-8000-000000000009', '90000000-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555555', 'rounds_reps', '4 + 26', 4, 26, 'Ring muscle ups broke me today.', '2026-03-10T19:04:00Z'),
  ('b0000000-0000-4000-8000-000000000010', '90000000-0000-4000-8000-000000000002', '66666666-6666-4666-8666-666666666666', 'rounds_reps', '5 + 11', 5, 11, null, '2026-03-10T18:48:00Z'),

  ('b0000000-0000-4000-8000-000000000011', '90000000-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'weight', '92.5 kg', 92.5, null, 'Tied a lifetime PR.', '2026-03-11T19:10:00Z'),
  ('b0000000-0000-4000-8000-000000000012', '90000000-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'weight', '85 kg', 85, null, null, '2026-03-11T18:41:00Z'),
  ('b0000000-0000-4000-8000-000000000013', '90000000-0000-4000-8000-000000000003', '44444444-4444-4444-8444-444444444444', 'weight', '105 kg', 105, null, null, '2026-03-11T18:49:00Z'),
  ('b0000000-0000-4000-8000-000000000014', '90000000-0000-4000-8000-000000000003', '55555555-5555-4555-8555-555555555555', 'weight', '77.5 kg', 77.5, null, null, '2026-03-11T18:58:00Z'),
  ('b0000000-0000-4000-8000-000000000015', '90000000-0000-4000-8000-000000000003', '66666666-6666-4666-8666-666666666666', 'weight', '115 kg', 115, null, 'Finally moved confidently under the bar.', '2026-03-11T19:05:00Z'),

  ('b0000000-0000-4000-8000-000000000016', '90000000-0000-4000-8000-000000000004', '22222222-2222-4222-8222-222222222222', 'time', '11:32', 692, null, null, '2026-03-12T18:33:00Z'),
  ('b0000000-0000-4000-8000-000000000017', '90000000-0000-4000-8000-000000000004', '33333333-3333-4333-8333-333333333333', 'time', '10:58', 658, null, null, '2026-03-12T18:25:00Z'),
  ('b0000000-0000-4000-8000-000000000018', '90000000-0000-4000-8000-000000000004', '44444444-4444-4444-8444-444444444444', 'time', '10:41', 641, null, 'Bike pace felt great.', '2026-03-12T18:22:00Z'),
  ('b0000000-0000-4000-8000-000000000019', '90000000-0000-4000-8000-000000000004', '55555555-5555-4555-8555-555555555555', 'time', '12:25', 745, null, null, '2026-03-12T18:44:00Z'),

  ('b0000000-0000-4000-8000-000000000020', '90000000-0000-4000-8000-000000000005', '22222222-2222-4222-8222-222222222222', 'rounds_reps', '4 + 12', 4, 12, 'Deadlifts stayed unbroken.', '2026-03-13T18:52:00Z'),
  ('b0000000-0000-4000-8000-000000000021', '90000000-0000-4000-8000-000000000005', '33333333-3333-4333-8333-333333333333', 'rounds_reps', '5 + 1', 5, 1, null, '2026-03-13T18:41:00Z'),
  ('b0000000-0000-4000-8000-000000000022', '90000000-0000-4000-8000-000000000005', '44444444-4444-4444-8444-444444444444', 'rounds_reps', '4 + 20', 4, 20, null, '2026-03-13T18:49:00Z'),
  ('b0000000-0000-4000-8000-000000000023', '90000000-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555555', 'rounds_reps', '4 + 8', 4, 8, null, '2026-03-13T18:58:00Z'),
  ('b0000000-0000-4000-8000-000000000024', '90000000-0000-4000-8000-000000000005', '66666666-6666-4666-8666-666666666666', 'rounds_reps', '5 + 0', 5, 0, null, '2026-03-13T18:37:00Z'),

  ('b0000000-0000-4000-8000-000000000025', '90000000-0000-4000-8000-000000000006', '22222222-2222-4222-8222-222222222222', 'points', '212 pts', 212, null, null, '2026-03-14T12:12:00Z'),
  ('b0000000-0000-4000-8000-000000000026', '90000000-0000-4000-8000-000000000006', '33333333-3333-4333-8333-333333333333', 'points', '235 pts', 235, null, null, '2026-03-14T11:58:00Z'),
  ('b0000000-0000-4000-8000-000000000027', '90000000-0000-4000-8000-000000000006', '44444444-4444-4444-8444-444444444444', 'points', '220 pts', 220, null, null, '2026-03-14T12:03:00Z'),
  ('b0000000-0000-4000-8000-000000000028', '90000000-0000-4000-8000-000000000006', '55555555-5555-4555-8555-555555555555', 'points', '198 pts', 198, null, 'Pacing got rough after the row.', '2026-03-14T12:17:00Z'),
  ('b0000000-0000-4000-8000-000000000029', '90000000-0000-4000-8000-000000000006', '66666666-6666-4666-8666-666666666666', 'points', '240 pts', 240, null, null, '2026-03-14T11:54:00Z'),

  ('b0000000-0000-4000-8000-000000000030', '90000000-0000-4000-8000-000000000007', '22222222-2222-4222-8222-222222222222', 'time', '9:40', 580, null, null, '2026-03-05T18:24:00Z'),
  ('b0000000-0000-4000-8000-000000000031', '90000000-0000-4000-8000-000000000007', '44444444-4444-4444-8444-444444444444', 'time', '8:55', 535, null, null, '2026-03-05T18:18:00Z'),
  ('b0000000-0000-4000-8000-000000000032', '90000000-0000-4000-8000-000000000007', '55555555-5555-4555-8555-555555555555', 'time', '10:12', 612, null, null, '2026-03-05T18:31:00Z')
on conflict (id) do update
set
  workout_id = excluded.workout_id,
  profile_id = excluded.profile_id,
  score_type = excluded.score_type,
  score_display = excluded.score_display,
  primary_value = excluded.primary_value,
  secondary_value = excluded.secondary_value,
  notes = excluded.notes,
  submitted_at = excluded.submitted_at,
  updated_at = now();

insert into public.ocr_import_runs (
  id,
  group_id,
  import_mode,
  source_ref,
  parser_version,
  status,
  source_payload,
  started_at,
  completed_at,
  created_by,
  updated_by
)
values
  (
    '88000000-0000-4000-8000-000000000001',
    (select id from public.groups where slug = 'synclift-crew'),
    'manual_upload_folder',
    'uploads/story-screenshots/2026-03-02',
    'story-ocr-v1',
    'processed',
    jsonb_build_object('source', 'seed', 'note', 'Processed demo import run'),
    '2026-03-02T09:00:00Z',
    '2026-03-02T09:03:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  ),
  (
    '88000000-0000-4000-8000-000000000002',
    (select id from public.groups where slug = 'synclift-crew'),
    'manual_upload_folder',
    'uploads/story-screenshots/2026-02-23',
    'story-ocr-v1',
    'failed',
    jsonb_build_object('source', 'seed', 'error', 'OCR quality below threshold'),
    '2026-02-23T08:40:00Z',
    '2026-02-23T08:41:00Z',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111'
  )
on conflict (id) do update
set
  status = excluded.status,
  source_ref = excluded.source_ref,
  parser_version = excluded.parser_version,
  source_payload = excluded.source_payload,
  started_at = excluded.started_at,
  completed_at = excluded.completed_at,
  updated_by = excluded.updated_by,
  updated_at = now();

insert into public.admin_activity_events (
  id,
  group_id,
  actor_profile_id,
  event_type,
  entity_type,
  entity_id,
  payload,
  created_at
)
values
  (
    'cc000000-0000-4000-8000-000000000001',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'draft_mappings_refreshed',
    'workout_draft',
    'cd1f9ef4-666b-4023-b3ed-fc0137c83857',
    jsonb_build_object('refreshed_count', 4),
    '2026-03-15T08:20:00Z'
  ),
  (
    'cc000000-0000-4000-8000-000000000002',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'draft_mapping_updated',
    'workout_draft',
    'cd1f9ef4-666b-4023-b3ed-fc0137c83857',
    jsonb_build_object('source_text', 'Lateral Burpees over the bar', 'mapping_status', 'unresolved'),
    '2026-03-15T08:35:00Z'
  ),
  (
    'cc000000-0000-4000-8000-000000000003',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'workout_updated',
    'workout',
    '90000000-0000-4000-8000-000000000005',
    jsonb_build_object('title', 'Petak'),
    '2026-03-14T20:10:00Z'
  ),
  (
    'cc000000-0000-4000-8000-000000000004',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'workout_created',
    'workout',
    '90000000-0000-4000-8000-000000000008',
    jsonb_build_object('title', 'Monday Preview'),
    '2026-03-14T18:00:00Z'
  ),
  (
    'cc000000-0000-4000-8000-000000000005',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'workout_status_changed',
    'workout',
    '90000000-0000-4000-8000-000000000007',
    jsonb_build_object('previous_status', 'published', 'status', 'archived'),
    '2026-03-13T18:30:00Z'
  ),
  (
    'cc000000-0000-4000-8000-000000000006',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'exercise_updated',
    'exercise',
    (select id from public.exercises where canonical_name = 'Thrusters'),
    jsonb_build_object('canonical_name', 'Thrusters'),
    '2026-03-13T10:15:00Z'
  ),
  (
    'cc000000-0000-4000-8000-000000000007',
    (select id from public.groups where slug = 'synclift-crew'),
    '11111111-1111-4111-8111-111111111111',
    'member_status_updated',
    'group_member',
    '87777777-7777-4777-8777-777777777777',
    jsonb_build_object('previous_status', 'active', 'next_status', 'inactive'),
    '2026-03-12T16:05:00Z'
  )
on conflict (id) do update
set
  actor_profile_id = excluded.actor_profile_id,
  event_type = excluded.event_type,
  entity_type = excluded.entity_type,
  entity_id = excluded.entity_id,
  payload = excluded.payload,
  created_at = excluded.created_at;

commit;
