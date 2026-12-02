insert into public.exercises (canonical_name, aliases, description, tutorial_url, status)
values
  (
    'Front Squat',
    array['fs', 'front squat'],
    'Elbows tall, full-foot drive, and a stable brace through the bottom position.',
    'https://www.youtube.com/watch?v=example-front-squat',
    'published'
  ),
  (
    'Hang Clean',
    array['hang clean', 'power clean from hang'],
    'Stay over the bar, finish vertically, and whip the elbows through fast.',
    'https://www.youtube.com/watch?v=example-hang-clean',
    'published'
  ),
  (
    'Kettlebell Swing',
    array['kb swing', 'american swing'],
    'Use a crisp hinge and let the hips drive the bell instead of the shoulders.',
    'https://www.youtube.com/watch?v=example-kb-swing',
    'published'
  )
on conflict (canonical_name) do update
  set aliases = excluded.aliases,
      description = excluded.description,
      tutorial_url = excluded.tutorial_url,
      status = excluded.status,
      updated_at = timezone('utc', now());
