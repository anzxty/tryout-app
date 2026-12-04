-- One upload = one tryout. The admin picks Tryout SKD #N and uploads its file; the questions are saved
-- as that tryout's draft in file order (TWK, then TIU, then TKP). Replaces generate_tryout's random pick
-- from a pool of unused questions (generate_tryout and import_questions stay for older app versions).

-- p_rows: [{"subtes","subtopic","stem","options","correct","explanation","quick_tip","image_url","row"}]
-- All or nothing. Returns {"id": "skd-N"} or {"duplicates": [row numbers]} without saving anything.
create function public.import_tryout(
  p_number integer, p_rows jsonb, p_twk integer, p_tiu integer, p_tkp integer,
  p_minutes integer, p_thresholds jsonb, p_correct_points integer default 5
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text := 'skd-' || p_number;
  have record;
  dupes jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if p_number < 1 then
    raise exception 'Nomor tryout tidak valid';
  end if;
  if exists (select 1 from public.tryouts where number = p_number) then
    raise exception 'Tryout SKD #% sudah ada. Batalkan drafnya dulu untuk mengunggah ulang.', p_number;
  end if;

  select count(*) filter (where x ->> 'subtes' = 'TWK') twk,
         count(*) filter (where x ->> 'subtes' = 'TIU') tiu,
         count(*) filter (where x ->> 'subtes' = 'TKP') tkp,
         count(*) total
  into have
  from jsonb_array_elements(p_rows) x;
  if have.twk <> p_twk or have.tiu <> p_tiu or have.tkp <> p_tkp or have.total <> p_twk + p_tiu + p_tkp then
    raise exception 'Satu tryout harus berisi % TWK, % TIU, % TKP (file: % TWK, % TIU, % TKP)',
      p_twk, p_tiu, p_tkp, have.twk, have.tiu, have.tkp;
  end if;

  with r as (
    select x, public.question_fingerprint(x ->> 'stem', x -> 'options') fp
    from jsonb_array_elements(p_rows) x
  )
  select jsonb_agg((x ->> 'row')::int order by (x ->> 'row')::int) into dupes
  from r
  where exists (select 1 from public.questions q where q.fingerprint = r.fp)
     or (select count(*) from r r2 where r2.fp = r.fp) > 1;
  if dupes is not null then
    return jsonb_build_object('duplicates', dupes);
  end if;

  insert into public.tryouts (id, number, title, min_plan, status, duration_minutes, thresholds, correct_points)
  values (v_id, p_number, 'Tryout SKD #' || p_number,
          case when p_number = 1 then 'gratis' when p_number <= 6 then 'persiapan' else 'lengkap' end,
          'draft', p_minutes, p_thresholds, p_correct_points);

  insert into public.questions (subtes, subtopic, stem, options, correct, explanation, quick_tip, image_url, fingerprint, tryout_id, position)
  select x ->> 'subtes', x ->> 'subtopic', x ->> 'stem', x -> 'options', nullif(x ->> 'correct', ''),
         coalesce(x ->> 'explanation', ''), coalesce(x ->> 'quick_tip', ''), nullif(x ->> 'image_url', ''),
         public.question_fingerprint(x ->> 'stem', x -> 'options'), v_id,
         row_number() over (order by case x ->> 'subtes' when 'TWK' then 1 when 'TIU' then 2 else 3 end, (x ->> 'row')::int)
  from jsonb_array_elements(p_rows) x;

  return jsonb_build_object('id', v_id);
end;
$$;

-- Cancelling a draft now deletes its questions (they came from that tryout's file), so the file can be
-- fixed and uploaded again. Questions from the old pool (tryout_id null) are not touched.
create or replace function public.discard_tryout(p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if not exists (select 1 from public.tryouts where id = p_id and status = 'draft') then
    raise exception 'Hanya draf yang bisa dibatalkan';
  end if;
  delete from public.questions where tryout_id = p_id;
  delete from public.tryouts where id = p_id;
end;
$$;

revoke execute on function public.import_tryout(integer, jsonb, integer, integer, integer, integer, jsonb, integer) from public, anon;
grant execute on function public.import_tryout(integer, jsonb, integer, integer, integer, integer, jsonb, integer) to authenticated;
