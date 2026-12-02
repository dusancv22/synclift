insert into public.exercises (
  canonical_name,
  aliases,
  description,
  status
)
values (
  'Lateral Burpees over the Bar',
  array[
    'Burpees over the Bar',
    'Lateral Burpees over bar',
    'Lateral Burpees over the bar'
  ]::text[],
  'Lateral burpee movement performed over a loaded or unloaded barbell.',
  'published'
)
on conflict (canonical_name) do update
set
  aliases = (
    select array_agg(alias_value order by lower(alias_value), alias_value)
    from (
      select distinct alias_value
      from unnest(
        coalesce(public.exercises.aliases, array[]::text[]) ||
        excluded.aliases
      ) as alias_value
      where trim(alias_value) <> ''
        and lower(trim(alias_value)) <> lower(excluded.canonical_name)
    ) merged
  ),
  description = coalesce(public.exercises.description, excluded.description),
  status = 'published',
  updated_at = timezone('utc', now());
