-- Figural questions often share the same text and options ("Gambar A" … "Gambar E") and differ only in
-- their image. Questions with an image now include the image URL in their fingerprint, so they are not
-- treated as duplicates of each other. Questions without an image keep the old fingerprint.

create function public.question_fingerprint(p_stem text, p_options jsonb, p_image_url text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when nullif(trim(p_image_url), '') is null then public.question_fingerprint(p_stem, p_options)
    else md5(public.question_fingerprint(p_stem, p_options) || '|' || trim(p_image_url))
  end;
$$;

create or replace function public.import_tryout(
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
    select x, public.question_fingerprint(x ->> 'stem', x -> 'options', x ->> 'image_url') fp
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
         public.question_fingerprint(x ->> 'stem', x -> 'options', x ->> 'image_url'), v_id,
         row_number() over (order by case x ->> 'subtes' when 'TWK' then 1 when 'TIU' then 2 else 3 end, (x ->> 'row')::int)
  from jsonb_array_elements(p_rows) x;

  return jsonb_build_object('id', v_id);
end;
$$;
