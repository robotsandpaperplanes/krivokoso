begin;

create schema nota_private;
revoke all on schema nota_private from public, anon, authenticated;

create table public.nota_learner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  revision integer not null check (revision > 0),
  document jsonb not null
);

alter table public.nota_learner_state enable row level security;
revoke all on public.nota_learner_state from public, anon, authenticated;
grant select on public.nota_learner_state to authenticated;

create policy learner_reads_own_state on public.nota_learner_state
  for select to authenticated using ((select auth.uid()) = user_id);

create function nota_private.object_keys_fit(value jsonb, allowed text[])
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(value) = 'object' then value - allowed = '{}'::jsonb else false end
$$;

create function nota_private.uint_between(value jsonb, lower_bound numeric, upper_bound numeric)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(value) = 'number' then
    value::numeric between lower_bound and upper_bound and trunc(value::numeric) = value::numeric
    else false end
$$;

create function nota_private.stamp(value text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(value ~ '^[0-9]{13}:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$', false)
$$;

create function nota_private.id_array(value jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(value) = 'array' then not exists (
    select from jsonb_array_elements(value) item
    where jsonb_typeof(item) <> 'string' or (item #>> '{}') !~ '^[a-z0-9][a-z0-9-]{0,95}$'
  ) else false end
$$;

create function nota_private.answer(value jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select case jsonb_typeof(value)
    when 'string' then length(value #>> '{}') <= 256
    when 'null' then true
    when 'array' then jsonb_array_length(value) <= 128 and not exists (
      select from jsonb_array_elements(value) item where not nota_private.uint_between(item, 0, 127)
    )
    else false end
$$;

create function nota_private.attempt(value jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select nota_private.object_keys_fit(value, array['blockId','exerciseId','attempt','hintsUsed','correct','answer'])
    and coalesce(value->>'blockId' ~ '^[a-z0-9][a-z0-9-]{0,95}$', false)
    and coalesce(value->>'exerciseId' ~ '^[a-z0-9][a-z0-9-]{0,95}$', false)
    and nota_private.uint_between(value->'attempt', 1, 9007199254740991)
    and nota_private.uint_between(value->'hintsUsed', 0, 9007199254740991)
    and jsonb_typeof(value->'correct') = 'boolean'
    and nota_private.answer(value->'answer')
$$;

create function nota_private.assessment(value jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select nota_private.object_keys_fit(value, array['correct','total','percent','passed'])
    and nota_private.uint_between(value->'total', 1, 9007199254740991)
    and nota_private.uint_between(value->'correct', 0, 9007199254740991)
    and value->'correct' <= value->'total'
    and jsonb_typeof(value->'percent') = 'number'
    and value->'percent' between '0'::jsonb and '100'::jsonb
    and jsonb_typeof(value->'passed') = 'boolean'
$$;

create function nota_private.valid_session(value jsonb, lesson_id text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  item jsonb;
  block jsonb;
  exercise jsonb;
begin
  if not nota_private.object_keys_fit(value, array['stateVersion','lessonId','contentVersion','index','completedBlockIds','states','attempts'])
      or value->'stateVersion' is distinct from '1'::jsonb
      or value->>'lessonId' is distinct from lesson_id
      or coalesce(value->>'contentVersion', '') !~ '^[A-Za-z0-9][A-Za-z0-9.+-]{0,63}$'
      or not nota_private.uint_between(value->'index', 0, 9007199254740991)
      or not nota_private.id_array(value->'completedBlockIds')
      or jsonb_typeof(value->'states') is distinct from 'array'
      or jsonb_typeof(value->'attempts') is distinct from 'array' then return false; end if;
  for item in select jsonb_array_elements(value->'states') loop
    if jsonb_typeof(item) <> 'array' then return false; end if;
    if jsonb_array_length(item) <> 2 or coalesce(item->>0, '') !~ '^[a-z0-9][a-z0-9-]{0,95}$' then return false; end if;
    block := item->1;
    if not nota_private.object_keys_fit(block, array['exercise','seen','value']) then return false; end if;
    if block ? 'value' and not nota_private.uint_between(block->'value', 0, 12) then return false; end if;
    if block ? 'seen' and (jsonb_typeof(block->'seen') is distinct from 'array'
        or not block->'seen' <@ '[0,1]'::jsonb) then return false; end if;
    if block ? 'exercise' then
      exercise := block->'exercise';
      if not nota_private.object_keys_fit(exercise, array['answer','attempts','correct','hintsUsed','checked'])
        or not nota_private.answer(exercise->'answer')
        or not nota_private.uint_between(exercise->'attempts', 0, 9007199254740991)
        or not nota_private.uint_between(exercise->'hintsUsed', 0, 9007199254740991)
        or jsonb_typeof(exercise->'correct') is distinct from 'boolean'
        or jsonb_typeof(exercise->'checked') is distinct from 'boolean' then return false; end if;
    end if;
  end loop;
  return not exists (
    select from jsonb_array_elements(value->'attempts') as attempt_rows(attempt_value)
    where nota_private.attempt(attempt_rows.attempt_value) is not true
  );
end;
$$;

create function nota_private.valid_expansion(record jsonb, lesson_id text)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  value jsonb := record->'value';
  item jsonb;
  item_key text;
  uuid_pattern constant text := '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$';
begin
  if not nota_private.object_keys_fit(record, array['value','stamp','history','outcomes','imported'])
      or not nota_private.object_keys_fit(value, array['seed','complete','state','runId','runStartedAt','attemptIds','assessment'])
      or not nota_private.uint_between(value->'seed', 0, 9007199254740991)
      or jsonb_typeof(value->'complete') is distinct from 'boolean'
      or (record ? 'imported' and record->'imported' <> 'true'::jsonb)
      or (value ? 'runId' and coalesce(value->>'runId', '') !~ uuid_pattern)
      or (value ? 'runStartedAt' and not nota_private.uint_between(value->'runStartedAt', 0, 9007199254740991))
      or (value ? 'assessment' and nota_private.assessment(value->'assessment') is not true)
      or jsonb_typeof(record->'history') is distinct from 'object'
      or jsonb_typeof(record->'outcomes') is distinct from 'object' then return false; end if;
  if value ? 'state' and not nota_private.valid_session(value->'state', lesson_id) then return false; end if;
  if value ? 'attemptIds' then
    if jsonb_typeof(value->'attemptIds') <> 'array' or not value ? 'state' then return false; end if;
    if jsonb_array_length(value->'attemptIds') <> jsonb_array_length(value->'state'->'attempts') or exists (
      select from jsonb_array_elements(value->'attemptIds') id
      where id <> 'null'::jsonb and (jsonb_typeof(id) <> 'string' or (id #>> '{}') !~ uuid_pattern)
    ) then return false; end if;
  end if;
  for item_key, item in select * from jsonb_each(record->'history') loop
    if (item_key !~ uuid_pattern and item_key !~ '^legacy:[0-9]+:[A-Za-z0-9.+-]+:[0-9]+:[0-9a-f]{16}$')
      or not nota_private.object_keys_fit(item, array['stamp','seed','contentVersion','runId','attempt'])
      or not nota_private.stamp(item->>'stamp')
      or not nota_private.uint_between(item->'seed', 0, 9007199254740991)
      or coalesce(item->>'contentVersion', '') !~ '^[A-Za-z0-9][A-Za-z0-9.+-]{0,63}$'
      or (item ? 'runId' and coalesce(item->>'runId', '') !~ uuid_pattern)
      or nota_private.attempt(item->'attempt') is not true then return false; end if;
  end loop;
  for item_key, item in select * from jsonb_each(record->'outcomes') loop
    if item_key !~ '^run:[0-9]+:[A-Za-z0-9.+-]+:(legacy|[0-9a-f-]{36})$'
      or not nota_private.object_keys_fit(item, array['seed','contentVersion','runId','completedBlockIds','assessment'])
      or not nota_private.uint_between(item->'seed', 0, 9007199254740991)
      or coalesce(item->>'contentVersion', '') !~ '^[A-Za-z0-9][A-Za-z0-9.+-]{0,63}$'
      or (item ? 'runId' and coalesce(item->>'runId', '') !~ uuid_pattern)
      or not nota_private.id_array(item->'completedBlockIds')
      or (item ? 'assessment' and nota_private.assessment(item->'assessment') is not true) then return false; end if;
  end loop;
  return true;
end;
$$;

create function nota_private.valid_legacy(value jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  resume jsonb := value->'resume';
  rhythm jsonb := value->'rhythmResult';
begin
  if not nota_private.object_keys_fit(value, array['completed','activity','notesPlayed','resume','rhythmResult']) then return false; end if;
  if value ? 'completed' and (jsonb_typeof(value->'completed') <> 'array'
      or not value->'completed' <@ '["notes","intervals","chords","rhythm"]'::jsonb) then return false; end if;
  if value ? 'activity' then
    if jsonb_typeof(value->'activity') <> 'array' then return false; end if;
    if exists (select from jsonb_array_elements(value->'activity') day
      where jsonb_typeof(day) <> 'string' or (day #>> '{}') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$') then return false; end if;
  end if;
  if value ? 'notesPlayed' and not nota_private.uint_between(value->'notesPlayed', 0, 9007199254740991) then return false; end if;
  if resume <> 'null'::jsonb and (
      not nota_private.object_keys_fit(resume, array['lessonId','step','complete','chord','frets'])
      or coalesce(resume->>'lessonId', '') not in ('notes','intervals','chords','rhythm')
      or not nota_private.uint_between(resume->'step', 0, case when resume->>'lessonId' = 'rhythm' then 0 else 2 end)
      or jsonb_typeof(resume->'complete') is distinct from 'boolean'
  ) then return false; end if;
  if resume ? 'chord' then
    if resume->>'lessonId' <> 'chords' or jsonb_typeof(resume->'chord') <> 'array' then return false; end if;
    if jsonb_array_length(resume->'chord') > 3 or exists (
      select from jsonb_array_elements(resume->'chord') note where not nota_private.uint_between(note, 0, 127)
    ) then return false; end if;
  end if;
  if resume ? 'frets' then
    if resume->>'lessonId' <> 'chords' or jsonb_typeof(resume->'frets') <> 'array' then return false; end if;
    if jsonb_array_length(resume->'frets') > 3 or exists (
      select from jsonb_array_elements(resume->'frets') fret
      where jsonb_typeof(fret) <> 'string' or (fret #>> '{}') !~ '^[0-5]-[0-8]$'
    ) then return false; end if;
  end if;
  if value ? 'rhythmResult' and (
      not nota_private.object_keys_fit(rhythm, array['accuracy','hits','total','taps'])
      or not nota_private.uint_between(rhythm->'accuracy', 0, 100)
      or not nota_private.uint_between(rhythm->'hits', 0, 9007199254740991)
      or not nota_private.uint_between(rhythm->'total', 0, 9007199254740991)
      or not nota_private.uint_between(rhythm->'taps', 0, 9007199254740991)
      or rhythm->'hits' > rhythm->'total' or rhythm->'hits' > rhythm->'taps'
  ) then return false; end if;
  return true;
end;
$$;

create function nota_private.valid_document(document jsonb)
returns boolean language plpgsql immutable set search_path = '' as $$
declare
  record_key text;
  record jsonb;
  value jsonb;
  field text;
  setting jsonb;
  allowed_preferences constant text[] := array['language','notation','instrument','muted','labels','feedback','volume','tone','bpm'];
  expansion_id constant text := '^exp-[a-z0-9-]{1,92}$';
begin
  if not nota_private.object_keys_fit(document, array['version','records'])
      or document->'version' is distinct from '1'::jsonb
      or jsonb_typeof(document->'records') is distinct from 'object' then return false; end if;
  for record_key, record in select * from jsonb_each(document->'records') loop
    value := record->'value';
    if not nota_private.stamp(record->>'stamp') or jsonb_typeof(value) is distinct from 'object' then return false; end if;
    if record_key in ('preferences', 'legacy') then
      if not nota_private.object_keys_fit(record, array['value','stamp','fields'])
        or not nota_private.object_keys_fit(record->'fields',
          case when record_key = 'preferences' then allowed_preferences else array['resume','rhythmResult'] end)
        or exists (select from jsonb_each_text(record->'fields') entry where not nota_private.stamp(entry.value))
        then return false; end if;
    end if;
    case record_key
      when 'preferences' then
        if not nota_private.object_keys_fit(value, allowed_preferences) then return false; end if;
        for field, setting in select * from jsonb_each(value) loop
          if (case field
            when 'language' then setting <@ '["en","ru","es"]'::jsonb and jsonb_typeof(setting) = 'string'
            when 'notation' then setting <@ '["letters","solfege"]'::jsonb and jsonb_typeof(setting) = 'string'
            when 'instrument' then setting <@ '["piano","guitar"]'::jsonb and jsonb_typeof(setting) = 'string'
            when 'muted' then jsonb_typeof(setting) = 'boolean'
            when 'labels' then jsonb_typeof(setting) = 'boolean'
            when 'feedback' then jsonb_typeof(setting) = 'boolean'
            when 'bpm' then nota_private.uint_between(setting, 40, 180)
            else jsonb_typeof(setting) = 'number' and setting between '0'::jsonb and '100'::jsonb
          end) is not true then return false; end if;
        end loop;
      when 'legacy' then
        if not nota_private.valid_legacy(value) then return false; end if;
      when 'expansion-resume' then
        if not nota_private.object_keys_fit(record, array['value','stamp'])
          or not nota_private.object_keys_fit(value, array['lessonId'])
          or coalesce(value->>'lessonId', '') !~ expansion_id then return false; end if;
      else
        if left(record_key, 10) <> 'expansion:' or substring(record_key from 11) !~ expansion_id
          or not nota_private.valid_expansion(record, substring(record_key from 11)) then return false; end if;
    end case;
  end loop;
  return true;
end;
$$;

create function public.get_nota_learner_state()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(
    (select jsonb_build_object('revision', revision, 'document', document)
      from public.nota_learner_state where user_id = (select auth.uid())),
    '{"revision":0,"document":{"version":1,"records":{}}}'::jsonb
  )
$$;

create function public.save_nota_learner_state(expected_revision integer, next_document jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  saved_revision integer;
begin
  if caller is null then raise insufficient_privilege using message = 'Authentication required'; end if;
  if expected_revision is null or expected_revision < 0 or next_document is null
      or octet_length(next_document::text) > 2097152
      or not nota_private.valid_document(next_document) then
    raise invalid_parameter_value using message = 'Invalid learner state';
  end if;

  if expected_revision = 0 then
    insert into public.nota_learner_state (user_id, revision, document)
      values (caller, 1, next_document) on conflict (user_id) do nothing returning revision into saved_revision;
  else
    update public.nota_learner_state as state set revision = state.revision + 1, document = next_document
      where state.user_id = caller and state.revision = expected_revision returning state.revision into saved_revision;
  end if;
  if saved_revision is null then return null; end if;
  return jsonb_build_object('revision', saved_revision, 'document', next_document);
end;
$$;

revoke all on function public.get_nota_learner_state() from public, anon, authenticated;
revoke all on function public.save_nota_learner_state(integer, jsonb) from public, anon, authenticated;
grant execute on function public.get_nota_learner_state() to authenticated;
grant execute on function public.save_nota_learner_state(integer, jsonb) to authenticated;

commit;
