-- Canonical learner operation log. The v1 learner table and RPC remain independent.
begin;

create table public.nota_learning_operations (
  sequence bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  operation_id uuid not null,
  payload jsonb not null,
  unique (user_id, operation_id)
);

create index nota_learning_operations_user_sequence
  on public.nota_learning_operations (user_id, sequence);

alter table public.nota_learning_operations enable row level security;
revoke all on table public.nota_learning_operations from public, anon, authenticated;
grant select on table public.nota_learning_operations to authenticated;

create policy "Learners read their own operations"
  on public.nota_learning_operations for select to authenticated
  using ((select auth.uid()) = user_id and coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') = 'false');

create function public.nota_append_learning_operation(p_operation_id uuid, p_payload jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  learner_id uuid := auth.uid();
  saved_sequence bigint;
  saved_payload jsonb;
begin
  if learner_id is null or coalesce(auth.jwt() ->> 'is_anonymous', 'false') <> 'false' then
    raise exception 'An authenticated learner is required' using errcode = '42501';
  end if;
  if p_operation_id is null or p_payload is null or jsonb_typeof(p_payload) <> 'object'
    or p_payload -> 'version' is distinct from '1'::jsonb
    or coalesce(p_payload ->> 'kind', '') not in ('lesson', 'preferences', 'history', 'credit')
    or octet_length(p_payload::text) > 2097152
  then
    raise exception 'Invalid learner operation' using errcode = '22023';
  end if;

  -- Sequence allocation and commit order must agree for each learner's pull cursor.
  perform pg_advisory_xact_lock(hashtextextended('nota-learning:' || learner_id::text, 0));
  select sequence, payload into saved_sequence, saved_payload
    from public.nota_learning_operations
    where user_id = learner_id and operation_id = p_operation_id;
  if found then
    if saved_payload is distinct from p_payload then
      raise exception 'Operation identifier was reused with a different payload' using errcode = '22023';
    end if;
    return saved_sequence;
  end if;

  insert into public.nota_learning_operations (user_id, operation_id, payload)
    values (learner_id, p_operation_id, p_payload)
    returning sequence into saved_sequence;
  return saved_sequence;
end;
$$;

revoke all on function public.nota_append_learning_operation(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.nota_append_learning_operation(uuid, jsonb) to authenticated;

commit;
