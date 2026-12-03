-- Question bank + tryouts + admin, with the answer key kept on the server.
-- Additive: the app version that still has the questions in its bundle keeps working.
--
-- - admins: who may open /admin/soal
-- - questions: the bank. tryout_id null = not used yet. Clients never read this table directly
--   (only admins); players get questions without keys through get_tryout().
-- - tryouts: one row per Tryout SKD #N. draft -> published (locked, never reshuffled).
-- - submit_attempt(): scores an attempt in the database.
-- - get_attempt_review(): answer key + explanations, only for the user's own finished attempt.

-- 1. Admins -------------------------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
create policy "Users can see whether they are admin"
  on public.admins for select to authenticated
  using ((select auth.uid()) = user_id);

insert into public.admins (user_id)
select id from auth.users where email = 'agungxdxp@gmail.com'
on conflict do nothing;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2. Tryouts ------------------------------------------------------------------------------
create table public.tryouts (
  id text primary key,                       -- 'skd-1'
  number integer not null unique check (number > 0),
  title text not null,
  min_plan text not null check (min_plan in ('gratis', 'persiapan', 'lengkap')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  duration_minutes integer not null check (duration_minutes > 0),
  thresholds jsonb not null,                 -- {"TWK": 11, "TIU": 12, "TKP": 19}
  correct_points integer not null default 5,
  created_at timestamptz not null default now(),
  published_at timestamptz
);
alter table public.tryouts enable row level security;
create policy "Anyone can see published tryouts"
  on public.tryouts for select to anon, authenticated
  using (status = 'published');
create policy "Admins can see all tryouts"
  on public.tryouts for select to authenticated
  using ((select public.is_admin()));
-- Changes only through the admin functions below.

-- 3. Questions ----------------------------------------------------------------------------
create table public.questions (
  id text primary key default gen_random_uuid()::text,
  subtes text not null check (subtes in ('TWK', 'TIU', 'TKP')),
  subtopic text not null,
  stem text not null,
  options jsonb not null,                    -- [{"label":"A","text":"…","points":5}] (points: TKP only)
  correct text check (correct in ('A', 'B', 'C', 'D', 'E')),
  explanation text not null default '',
  quick_tip text not null default '',
  image_url text,
  tryout_id text references public.tryouts (id),
  position integer,
  fingerprint text not null,                 -- md5 of normalised stem + options, for duplicate checks
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  constraint key_matches_subtes check ((subtes = 'TKP') = (correct is null))
);
create unique index questions_fingerprint_key on public.questions (fingerprint);
create index questions_unused_idx on public.questions (subtes) where tryout_id is null;
create index questions_tryout_idx on public.questions (tryout_id, position);
create index questions_created_by_idx on public.questions (created_by);
alter table public.questions enable row level security;
create policy "Admins can read the bank"
  on public.questions for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can delete unused questions"
  on public.questions for delete to authenticated
  using ((select public.is_admin()) and tryout_id is null);

create function public.question_fingerprint(p_stem text, p_options jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select md5(
    lower(regexp_replace(trim(p_stem), '\s+', ' ', 'g')) || '|' ||
    coalesce((select string_agg(lower(regexp_replace(trim(o ->> 'text'), '\s+', ' ', 'g')), '|' order by o ->> 'label')
              from jsonb_array_elements(p_options) o), '')
  );
$$;

-- 4. Import (admin) -----------------------------------------------------------------------
-- p_rows: [{"subtes","subtopic","stem","options","correct","explanation","quick_tip","image_url","row"}]
-- All or nothing. Returns {"inserted": n} or {"duplicates": [row numbers]} without inserting.
create function public.import_questions(p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  dupes jsonb;
  n integer;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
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

  insert into public.questions (subtes, subtopic, stem, options, correct, explanation, quick_tip, image_url, fingerprint)
  select x ->> 'subtes', x ->> 'subtopic', x ->> 'stem', x -> 'options', nullif(x ->> 'correct', ''),
         coalesce(x ->> 'explanation', ''), coalesce(x ->> 'quick_tip', ''), nullif(x ->> 'image_url', ''),
         public.question_fingerprint(x ->> 'stem', x -> 'options')
  from jsonb_array_elements(p_rows) x;
  get diagnostics n = row_count;
  return jsonb_build_object('inserted', n);
end;
$$;

-- 5. Generate / publish / discard a tryout (admin) ----------------------------------------
-- Picks unused questions per subtest, spread across subtopics, and saves them as a draft.
create function public.generate_tryout(
  p_number integer, p_twk integer, p_tiu integer, p_tkp integer,
  p_minutes integer, p_thresholds jsonb, p_correct_points integer default 5
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id text := 'skd-' || p_number;
  have record;
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  if exists (select 1 from public.tryouts where number = p_number) then
    raise exception 'Tryout SKD #% sudah ada', p_number;
  end if;

  select count(*) filter (where subtes = 'TWK') twk,
         count(*) filter (where subtes = 'TIU') tiu,
         count(*) filter (where subtes = 'TKP') tkp
  into have
  from public.questions where tryout_id is null;
  if have.twk < p_twk or have.tiu < p_tiu or have.tkp < p_tkp then
    raise exception 'Soal belum cukup: TWK %/%, TIU %/%, TKP %/%', have.twk, p_twk, have.tiu, p_tiu, have.tkp, p_tkp;
  end if;

  insert into public.tryouts (id, number, title, min_plan, status, duration_minutes, thresholds, correct_points)
  values (v_id, p_number, 'Tryout SKD #' || p_number,
          case when p_number = 1 then 'gratis' when p_number <= 6 then 'persiapan' else 'lengkap' end,
          'draft', p_minutes, p_thresholds, p_correct_points);

  -- Round-robin over subtopics: every subtopic's 1st pick, then every 2nd pick, and so on.
  with pick as (
    select id, subtes,
           row_number() over (partition by subtes, subtopic order by random()) rn,
           random() r
    from public.questions where tryout_id is null
  ), ranked as (
    select id, subtes, row_number() over (partition by subtes order by rn, r) k from pick
  ), chosen as (
    select id, subtes, k from ranked
    where (subtes = 'TWK' and k <= p_twk) or (subtes = 'TIU' and k <= p_tiu) or (subtes = 'TKP' and k <= p_tkp)
  )
  update public.questions q
  set tryout_id = v_id,
      position = case c.subtes when 'TWK' then 0 when 'TIU' then p_twk else p_twk + p_tiu end + c.k::int
  from chosen c
  where q.id = c.id;

  return v_id;
end;
$$;

create function public.publish_tryout(p_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update public.tryouts set status = 'published', published_at = now() where id = p_id and status = 'draft';
  if not found then
    raise exception 'Draf % tidak ditemukan', p_id;
  end if;
end;
$$;

create function public.discard_tryout(p_id text)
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
  update public.questions set tryout_id = null, position = null where tryout_id = p_id;
  delete from public.tryouts where id = p_id;
end;
$$;

-- 6. Player side --------------------------------------------------------------------------
create function public.plan_rank(p_plan text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select array_position(array['gratis', 'persiapan', 'lengkap'], p_plan);
$$;

-- A published tryout with its questions, without answer key, points or explanations.
create function public.get_tryout(p_tryout text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t public.tryouts;
  v_plan text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  select * into t from public.tryouts where id = p_tryout and status = 'published';
  if not found then
    return null;
  end if;
  select coalesce((select plan from public.user_plans where user_id = auth.uid()), 'gratis') into v_plan;
  if public.plan_rank(v_plan) < public.plan_rank(t.min_plan) then
    raise exception 'plan required: %', t.min_plan using errcode = '42501';
  end if;

  return jsonb_build_object(
    'id', t.id, 'number', t.number, 'title', t.title, 'min_plan', t.min_plan,
    'duration_minutes', t.duration_minutes, 'thresholds', t.thresholds, 'correct_points', t.correct_points,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'subtes', q.subtes, 'subtopic', q.subtopic, 'stem', q.stem, 'image_url', q.image_url,
        'options', (select jsonb_agg(jsonb_build_object('label', o ->> 'label', 'text', o ->> 'text') order by o ->> 'label')
                    from jsonb_array_elements(q.options) o)
      ) order by q.position)
      from public.questions q where q.tryout_id = t.id
    ), '[]'::jsonb)
  );
end;
$$;

-- Full questions (key, points, explanations) for the caller's own finished attempt.
create function public.get_attempt_review(p_attempt uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', q.id, 'subtes', q.subtes, 'subtopic', q.subtopic, 'stem', q.stem, 'image_url', q.image_url,
    'options', q.options, 'correct', q.correct, 'explanation', q.explanation, 'quick_tip', q.quick_tip
  ) order by q.position), '[]'::jsonb)
  from public.attempts a
  join public.questions q on q.tryout_id = a.tryout_id
  where a.id = p_attempt and a.user_id = (select auth.uid()) and a.status = 'finished';
$$;

-- New attempts: the server sets the clock and title from the tryout, so the client cannot extend time.
create function public.attempts_set_clock()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  t public.tryouts;
begin
  select * into t from public.tryouts where id = new.tryout_id and status = 'published';
  if not found then
    raise exception 'tryout % is not available', new.tryout_id using errcode = '42501';
  end if;
  if public.plan_rank(coalesce((select plan from public.user_plans where user_id = new.user_id), 'gratis'))
     < public.plan_rank(t.min_plan) then
    raise exception 'plan required: %', t.min_plan using errcode = '42501';
  end if;
  new.started_at := now();
  new.deadline := now() + make_interval(mins => t.duration_minutes);
  new.title := t.title;
  return new;
end;
$$;
create trigger attempts_set_clock
  before insert on public.attempts
  for each row execute function public.attempts_set_clock();

-- Scores the caller's open attempt in the database and closes it.
-- p_answers (optional) are the latest answers; accepted until 1 minute after the deadline.
create function public.submit_attempt(p_attempt uuid, p_answers jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.attempts;
  t public.tryouts;
  v_answers jsonb;
  v_sub jsonb;
  v_total integer;
  v_max integer;
  v_passed boolean;
begin
  select * into a from public.attempts where id = p_attempt and user_id = auth.uid() for update;
  if not found then
    raise exception 'attempt not found' using errcode = 'P0002';
  end if;
  if a.status = 'finished' then
    return jsonb_build_object('id', a.id, 'total', a.total);
  end if;
  select * into t from public.tryouts where id = a.tryout_id;
  if not found then
    raise exception 'tryout % not found', a.tryout_id;
  end if;

  v_answers := case
    when p_answers is not null and jsonb_typeof(p_answers) = 'object' and now() <= a.deadline + interval '1 minute'
      then p_answers
    else a.answers
  end;

  with scored as (
    select q.subtes,
           v_answers -> q.id ->> 'choice' as choice,
           case when q.subtes = 'TKP'
                then (select max((o ->> 'points')::int) from jsonb_array_elements(q.options) o)
                else t.correct_points end as maxp,
           case when (v_answers -> q.id ->> 'choice') is null then 0
                when q.subtes = 'TKP'
                  then coalesce((select (o ->> 'points')::int from jsonb_array_elements(q.options) o
                                 where o ->> 'label' = v_answers -> q.id ->> 'choice'), 0)
                when v_answers -> q.id ->> 'choice' = q.correct then t.correct_points
                else 0 end as pts
    from public.questions q
    where q.tryout_id = t.id
  ), agg as (
    select subtes,
           sum(pts)::int score, sum(maxp)::int max,
           count(*) filter (where choice is null)::int blank,
           count(*) filter (where choice is not null and pts = maxp)::int correct,
           count(*) filter (where choice is not null and pts < maxp)::int wrong
    from scored group by subtes
  ), rows as (
    select s.subtes, coalesce(agg.score, 0) score, coalesce(agg.max, 0) max,
           (t.thresholds ->> s.subtes)::int threshold,
           coalesce(agg.correct, 0) correct, coalesce(agg.wrong, 0) wrong, coalesce(agg.blank, 0) blank
    from (values ('TWK'), ('TIU'), ('TKP')) s(subtes) left join agg using (subtes)
  )
  select jsonb_object_agg(subtes, jsonb_build_object(
           'subtes', subtes, 'score', score, 'max', max, 'threshold', threshold,
           'passed', score >= threshold, 'correct', correct, 'wrong', wrong, 'blank', blank)),
         sum(score)::int, sum(max)::int, bool_and(score >= threshold)
  into v_sub, v_total, v_max, v_passed
  from rows;

  update public.attempts
  set status = 'finished', answers = v_answers, finished_at = least(now(), a.deadline),
      total = v_total, max_total = v_max, passed = v_passed, subtests = v_sub
  where id = a.id;

  return jsonb_build_object('id', a.id, 'total', v_total);
end;
$$;

-- 7. Grants -------------------------------------------------------------------------------
revoke execute on function public.import_questions(jsonb) from public, anon;
revoke execute on function public.generate_tryout(integer, integer, integer, integer, integer, jsonb, integer) from public, anon;
revoke execute on function public.publish_tryout(text) from public, anon;
revoke execute on function public.discard_tryout(text) from public, anon;
revoke execute on function public.get_tryout(text) from public, anon;
revoke execute on function public.get_attempt_review(uuid) from public, anon;
revoke execute on function public.submit_attempt(uuid, jsonb) from public, anon;
grant execute on function public.import_questions(jsonb) to authenticated;
grant execute on function public.generate_tryout(integer, integer, integer, integer, integer, jsonb, integer) to authenticated;
grant execute on function public.publish_tryout(text) to authenticated;
grant execute on function public.discard_tryout(text) to authenticated;
grant execute on function public.get_tryout(text) to authenticated;
grant execute on function public.get_attempt_review(uuid) to authenticated;
grant execute on function public.submit_attempt(uuid, jsonb) to authenticated;

-- 8. Seed -- Tryout SKD #1 (the original 15 questions) as the first published tryout.
insert into public.tryouts (id, number, title, min_plan, status, duration_minutes, thresholds, correct_points, published_at)
values ('skd-1', 1, 'Tryout SKD #1', 'gratis', 'published', 15, '{"TWK":11,"TIU":12,"TKP":19}', 5, now());

insert into public.questions (id, subtes, subtopic, stem, options, correct, explanation, quick_tip, tryout_id, position, fingerprint, created_by) values
  ('twk-1', 'TWK', 'Empat Konsensus Kebangsaan', 'Dalam rapat RT, warga berdiskusi untuk menentukan jadwal kerja bakti dan akhirnya menyepakati satu keputusan bersama. Sikap tersebut merupakan pengamalan Pancasila sila ke-…', '[{"label":"A","text":"Pertama"},{"label":"B","text":"Kedua"},{"label":"C","text":"Ketiga"},{"label":"D","text":"Keempat"},{"label":"E","text":"Kelima"}]'::jsonb, 'D', 'Sila keempat berbunyi “Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan”. Musyawarah untuk mencapai mufakat adalah inti dari sila ini.', 'Lihat kata kuncinya: musyawarah, mufakat, rapat, voting → selalu sila ke-4.', 'skd-1', 1, public.question_fingerprint('Dalam rapat RT, warga berdiskusi untuk menentukan jadwal kerja bakti dan akhirnya menyepakati satu keputusan bersama. Sikap tersebut merupakan pengamalan Pancasila sila ke-…', '[{"label":"A","text":"Pertama"},{"label":"B","text":"Kedua"},{"label":"C","text":"Ketiga"},{"label":"D","text":"Keempat"},{"label":"E","text":"Kelima"}]'::jsonb), null),
  ('twk-2', 'TWK', 'Bela Negara', 'Ketentuan bahwa setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara tercantum dalam UUD NRI Tahun 1945 pasal…', '[{"label":"A","text":"Pasal 27 ayat (3)"},{"label":"B","text":"Pasal 28A"},{"label":"C","text":"Pasal 29 ayat (2)"},{"label":"D","text":"Pasal 31 ayat (1)"},{"label":"E","text":"Pasal 33 ayat (3)"}]'::jsonb, 'A', 'Pasal 27 ayat (3) menyatakan: “Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.” Pasal 28A tentang hak hidup, 29 ayat (2) kebebasan beragama, 31 ayat (1) hak pendidikan, 33 ayat (3) penguasaan bumi, air, dan kekayaan alam.', 'Hafalkan pasangan: “bela negara” = 27(3), “pertahanan & keamanan” = 30(1).', 'skd-1', 2, public.question_fingerprint('Ketentuan bahwa setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara tercantum dalam UUD NRI Tahun 1945 pasal…', '[{"label":"A","text":"Pasal 27 ayat (3)"},{"label":"B","text":"Pasal 28A"},{"label":"C","text":"Pasal 29 ayat (2)"},{"label":"D","text":"Pasal 31 ayat (1)"},{"label":"E","text":"Pasal 33 ayat (3)"}]'::jsonb), null),
  ('twk-3', 'TWK', 'Nasionalisme', 'Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma yang ditulis oleh…', '[{"label":"A","text":"Mpu Prapanca"},{"label":"B","text":"Mpu Tantular"},{"label":"C","text":"Mpu Sedah"},{"label":"D","text":"Mpu Kanwa"},{"label":"E","text":"Mpu Panuluh"}]'::jsonb, 'B', 'Kitab Sutasoma ditulis oleh Mpu Tantular pada masa Kerajaan Majapahit. Mpu Prapanca menulis Negarakertagama, Mpu Kanwa menulis Arjunawiwaha, sedangkan Mpu Sedah dan Mpu Panuluh menulis Bharatayudha.', 'Jembatan keledai: “SuTAsoma – TAntular” (sama-sama ada “TA”).', 'skd-1', 3, public.question_fingerprint('Semboyan Bhinneka Tunggal Ika diambil dari kitab Sutasoma yang ditulis oleh…', '[{"label":"A","text":"Mpu Prapanca"},{"label":"B","text":"Mpu Tantular"},{"label":"C","text":"Mpu Sedah"},{"label":"D","text":"Mpu Kanwa"},{"label":"E","text":"Mpu Panuluh"}]'::jsonb), null),
  ('twk-4', 'TWK', 'Integritas', 'Seorang pegawai menemukan bahwa rekan satu timnya memanipulasi laporan perjalanan dinas. Sikap yang paling mencerminkan integritas adalah…', '[{"label":"A","text":"Diam saja karena bukan urusannya"},{"label":"B","text":"Ikut melakukan hal yang sama agar tidak dikucilkan"},{"label":"C","text":"Mengingatkan rekannya dan melaporkan melalui mekanisme pengaduan resmi bila tidak diperbaiki"},{"label":"D","text":"Menyebarkan masalah tersebut di media sosial"},{"label":"E","text":"Meminta bagian dari hasil manipulasi sebagai uang tutup mulut"}]'::jsonb, 'C', 'Integritas berarti keselarasan pikiran, perkataan, dan tindakan berdasarkan kejujuran dan tanggung jawab. Mengingatkan lalu menggunakan jalur resmi menjaga kejujuran tanpa melanggar etika (tidak mempermalukan di publik).', 'Pilih jawaban yang jujur + lewat jalur resmi. Hindari opsi pasif (diam) atau berlebihan (viral di medsos).', 'skd-1', 4, public.question_fingerprint('Seorang pegawai menemukan bahwa rekan satu timnya memanipulasi laporan perjalanan dinas. Sikap yang paling mencerminkan integritas adalah…', '[{"label":"A","text":"Diam saja karena bukan urusannya"},{"label":"B","text":"Ikut melakukan hal yang sama agar tidak dikucilkan"},{"label":"C","text":"Mengingatkan rekannya dan melaporkan melalui mekanisme pengaduan resmi bila tidak diperbaiki"},{"label":"D","text":"Menyebarkan masalah tersebut di media sosial"},{"label":"E","text":"Meminta bagian dari hasil manipulasi sebagai uang tutup mulut"}]'::jsonb), null),
  ('twk-5', 'TWK', 'Bahasa Indonesia', 'Penulisan kata baku yang benar sesuai KBBI adalah…', '[{"label":"A","text":"Resiko"},{"label":"B","text":"Apotik"},{"label":"C","text":"Praktik"},{"label":"D","text":"Kwalitas"},{"label":"E","text":"Nasehat"}]'::jsonb, 'C', 'Bentuk baku: risiko, apotek, praktik, kualitas, nasihat. Dari pilihan yang ada, hanya “praktik” yang ditulis dengan benar.', 'Pola cepat: serapan “-tik/-tek” biasanya praktik, apotek; “kw” dalam serapan hampir selalu menjadi “ku” (kualitas).', 'skd-1', 5, public.question_fingerprint('Penulisan kata baku yang benar sesuai KBBI adalah…', '[{"label":"A","text":"Resiko"},{"label":"B","text":"Apotik"},{"label":"C","text":"Praktik"},{"label":"D","text":"Kwalitas"},{"label":"E","text":"Nasehat"}]'::jsonb), null),
  ('tiu-1', 'TIU', 'Silogisme', 'Semua pegawai yang disiplin mendapat bonus. Sebagian pegawai bagian keuangan adalah pegawai yang disiplin. Kesimpulan yang tepat adalah…', '[{"label":"A","text":"Semua pegawai bagian keuangan mendapat bonus"},{"label":"B","text":"Sebagian pegawai bagian keuangan mendapat bonus"},{"label":"C","text":"Semua pegawai yang mendapat bonus bekerja di bagian keuangan"},{"label":"D","text":"Sebagian pegawai bagian keuangan tidak disiplin"},{"label":"E","text":"Tidak dapat ditarik kesimpulan"}]'::jsonb, 'B', 'Premis 1: Disiplin → bonus. Premis 2: Sebagian keuangan → disiplin. Maka sebagian pegawai keuangan (yang disiplin itu) pasti mendapat bonus. Opsi D tidak bisa dipastikan dari premis.', 'Rumus: “Semua A = B” + “Sebagian C = A” → “Sebagian C = B”. Kuantor ikut premis yang “sebagian”.', 'skd-1', 6, public.question_fingerprint('Semua pegawai yang disiplin mendapat bonus. Sebagian pegawai bagian keuangan adalah pegawai yang disiplin. Kesimpulan yang tepat adalah…', '[{"label":"A","text":"Semua pegawai bagian keuangan mendapat bonus"},{"label":"B","text":"Sebagian pegawai bagian keuangan mendapat bonus"},{"label":"C","text":"Semua pegawai yang mendapat bonus bekerja di bagian keuangan"},{"label":"D","text":"Sebagian pegawai bagian keuangan tidak disiplin"},{"label":"E","text":"Tidak dapat ditarik kesimpulan"}]'::jsonb), null),
  ('tiu-2', 'TIU', 'Deret Angka', '2, 5, 11, 23, 47, …', '[{"label":"A","text":"88"},{"label":"B","text":"94"},{"label":"C","text":"95"},{"label":"D","text":"96"},{"label":"E","text":"99"}]'::jsonb, 'C', 'Polanya ×2 lalu +1: 2→5→11→23→47→(47×2+1) = 95.', 'Selisihnya 3, 6, 12, 24 (dobel) → suku berikutnya 47 + 48 = 95. Cek selisih dulu sebelum mencari rumus.', 'skd-1', 7, public.question_fingerprint('2, 5, 11, 23, 47, …', '[{"label":"A","text":"88"},{"label":"B","text":"94"},{"label":"C","text":"95"},{"label":"D","text":"96"},{"label":"E","text":"99"}]'::jsonb), null),
  ('tiu-3', 'TIU', 'Berhitung', 'Hasil dari 25% × 480 + ¾ × 120 adalah…', '[{"label":"A","text":"180"},{"label":"B","text":"200"},{"label":"C","text":"210"},{"label":"D","text":"220"},{"label":"E","text":"240"}]'::jsonb, 'C', '25% × 480 = 120. ¾ × 120 = 90. Jumlahnya 120 + 90 = 210.', '25% = ¼, jadi cukup bagi 4: 480 ÷ 4 = 120. Ubah persen ke pecahan supaya tidak perlu kalkulasi panjang.', 'skd-1', 8, public.question_fingerprint('Hasil dari 25% × 480 + ¾ × 120 adalah…', '[{"label":"A","text":"180"},{"label":"B","text":"200"},{"label":"C","text":"210"},{"label":"D","text":"220"},{"label":"E","text":"240"}]'::jsonb), null),
  ('tiu-4', 'TIU', 'Perbandingan Kuantitatif', 'x = 15% dari 60, y = 60% dari 15. Hubungan x dan y yang benar adalah…', '[{"label":"A","text":"x > y"},{"label":"B","text":"x < y"},{"label":"C","text":"x = y"},{"label":"D","text":"2x = y"},{"label":"E","text":"Hubungan tidak dapat ditentukan"}]'::jsonb, 'C', 'x = 0,15 × 60 = 9 dan y = 0,60 × 15 = 9, sehingga x = y.', 'a% dari b selalu sama dengan b% dari a. Langsung pilih “x = y” tanpa menghitung.', 'skd-1', 9, public.question_fingerprint('x = 15% dari 60, y = 60% dari 15. Hubungan x dan y yang benar adalah…', '[{"label":"A","text":"x > y"},{"label":"B","text":"x < y"},{"label":"C","text":"x = y"},{"label":"D","text":"2x = y"},{"label":"E","text":"Hubungan tidak dapat ditentukan"}]'::jsonb), null),
  ('tiu-5', 'TIU', 'Soal Cerita', 'Andi dapat menyelesaikan sebuah pekerjaan dalam 6 hari, sedangkan Budi dalam 12 hari. Jika bekerja bersama, pekerjaan itu selesai dalam…', '[{"label":"A","text":"3 hari"},{"label":"B","text":"4 hari"},{"label":"C","text":"5 hari"},{"label":"D","text":"8 hari"},{"label":"E","text":"9 hari"}]'::jsonb, 'B', 'Per hari: Andi 1/6, Budi 1/12. Bersama 1/6 + 1/12 = 3/12 = 1/4 pekerjaan per hari, jadi selesai dalam 4 hari.', 'Rumus cepat dua orang: (a × b) ÷ (a + b) = (6 × 12) ÷ 18 = 4 hari.', 'skd-1', 10, public.question_fingerprint('Andi dapat menyelesaikan sebuah pekerjaan dalam 6 hari, sedangkan Budi dalam 12 hari. Jika bekerja bersama, pekerjaan itu selesai dalam…', '[{"label":"A","text":"3 hari"},{"label":"B","text":"4 hari"},{"label":"C","text":"5 hari"},{"label":"D","text":"8 hari"},{"label":"E","text":"9 hari"}]'::jsonb), null),
  ('tkp-1', 'TKP', 'Pelayanan Publik', 'Anda bertugas di loket pelayanan dan antrean sedang panjang. Seorang warga lanjut usia datang dan tampak kesulitan berdiri lama. Yang Anda lakukan…', '[{"label":"A","text":"Meminta beliau mengambil nomor antrean seperti warga lain","points":3},{"label":"B","text":"Mengarahkan beliau ke kursi/loket prioritas sesuai SOP dan segera melayaninya","points":5},{"label":"C","text":"Melayani beliau setelah jam istirahat agar antrean lain tidak protes","points":1},{"label":"D","text":"Mempersilakan beliau duduk sementara keluarganya mengantre untuk beliau","points":4},{"label":"E","text":"Menyarankan beliau datang lagi besok saat antrean sepi","points":2}]'::jsonb, null, 'Pelayanan publik yang baik ramah, cekatan, dan memperhatikan kelompok rentan sesuai prosedur. Mengarahkan ke layanan prioritas memenuhi kebutuhan beliau tanpa melanggar aturan antrean.', 'Di TKP pelayanan, nilai 5 biasanya: melayani langsung + sesuai SOP + empati. Opsi menunda/menolak bernilai rendah.', 'skd-1', 11, public.question_fingerprint('Anda bertugas di loket pelayanan dan antrean sedang panjang. Seorang warga lanjut usia datang dan tampak kesulitan berdiri lama. Yang Anda lakukan…', '[{"label":"A","text":"Meminta beliau mengambil nomor antrean seperti warga lain","points":3},{"label":"B","text":"Mengarahkan beliau ke kursi/loket prioritas sesuai SOP dan segera melayaninya","points":5},{"label":"C","text":"Melayani beliau setelah jam istirahat agar antrean lain tidak protes","points":1},{"label":"D","text":"Mempersilakan beliau duduk sementara keluarganya mengantre untuk beliau","points":4},{"label":"E","text":"Menyarankan beliau datang lagi besok saat antrean sepi","points":2}]'::jsonb), null),
  ('tkp-2', 'TKP', 'Jejaring Kerja', 'Anda pegawai baru dan ditugaskan dalam proyek lintas unit. Anda belum mengenal anggota tim dari unit lain. Sikap Anda…', '[{"label":"A","text":"Fokus menyelesaikan bagian sendiri tanpa perlu berkenalan","points":2},{"label":"B","text":"Menunggu anggota lain yang memulai komunikasi","points":1},{"label":"C","text":"Proaktif memperkenalkan diri, membuat grup koordinasi, dan menyepakati pembagian tugas","points":5},{"label":"D","text":"Berkenalan hanya dengan anggota yang seusia","points":3},{"label":"E","text":"Meminta atasan yang mengatur semua komunikasi","points":4}]'::jsonb, null, 'Jejaring kerja menuntut kemampuan membangun kolaborasi internal dan eksternal secara aktif. Inisiatif berkenalan dan menyepakati koordinasi mempercepat tujuan tim.', 'Kata kunci nilai 5 di jejaring kerja: proaktif, kolaborasi, koordinasi bersama.', 'skd-1', 12, public.question_fingerprint('Anda pegawai baru dan ditugaskan dalam proyek lintas unit. Anda belum mengenal anggota tim dari unit lain. Sikap Anda…', '[{"label":"A","text":"Fokus menyelesaikan bagian sendiri tanpa perlu berkenalan","points":2},{"label":"B","text":"Menunggu anggota lain yang memulai komunikasi","points":1},{"label":"C","text":"Proaktif memperkenalkan diri, membuat grup koordinasi, dan menyepakati pembagian tugas","points":5},{"label":"D","text":"Berkenalan hanya dengan anggota yang seusia","points":3},{"label":"E","text":"Meminta atasan yang mengatur semua komunikasi","points":4}]'::jsonb), null),
  ('tkp-3', 'TKP', 'Sosial Budaya', 'Rekan kerja Anda berasal dari suku dan agama yang berbeda. Saat ia merayakan hari besar keagamaannya, Anda…', '[{"label":"A","text":"Mengucapkan selamat dan menghormati perayaannya sesuai keyakinan Anda","points":5},{"label":"B","text":"Bersikap biasa saja dan tidak membahasnya","points":3},{"label":"C","text":"Menghindari berinteraksi dengannya selama perayaan","points":1},{"label":"D","text":"Hanya mengucapkan selamat jika rekan lain juga melakukannya","points":2},{"label":"E","text":"Menawarkan diri menggantikan tugasnya bila ia perlu cuti","points":4}]'::jsonb, null, 'Sosial budaya menilai kemampuan membangun hubungan positif dengan menghargai keragaman. Menghormati dan memberi selamat (sesuai keyakinan sendiri) adalah wujud toleransi paling langsung.', 'Pilih opsi yang menunjukkan toleransi aktif tanpa paksaan. Menghindar/ikut-ikutan = nilai rendah.', 'skd-1', 13, public.question_fingerprint('Rekan kerja Anda berasal dari suku dan agama yang berbeda. Saat ia merayakan hari besar keagamaannya, Anda…', '[{"label":"A","text":"Mengucapkan selamat dan menghormati perayaannya sesuai keyakinan Anda","points":5},{"label":"B","text":"Bersikap biasa saja dan tidak membahasnya","points":3},{"label":"C","text":"Menghindari berinteraksi dengannya selama perayaan","points":1},{"label":"D","text":"Hanya mengucapkan selamat jika rekan lain juga melakukannya","points":2},{"label":"E","text":"Menawarkan diri menggantikan tugasnya bila ia perlu cuti","points":4}]'::jsonb), null),
  ('tkp-4', 'TKP', 'Teknologi Informasi & Komunikasi', 'Kantor Anda mulai menggunakan aplikasi persuratan digital yang baru. Anda belum terbiasa menggunakannya. Sikap Anda…', '[{"label":"A","text":"Tetap memakai surat kertas sampai aplikasi lama tidak bisa dipakai","points":1},{"label":"B","text":"Meminta rekan yang paham untuk mengerjakan bagian Anda","points":2},{"label":"C","text":"Menunggu pelatihan resmi sebelum mencoba","points":3},{"label":"D","text":"Mempelajari panduan, mencoba langsung, dan bertanya bila menemui kendala","points":5},{"label":"E","text":"Mencoba fitur dasar yang dibutuhkan saja","points":4}]'::jsonb, null, 'Adaptasi TIK berarti menerima dan memanfaatkan teknologi secara bijak untuk mempermudah pekerjaan. Belajar mandiri sambil bertanya adalah sikap adaptif paling baik.', 'TKP TIK: pilih yang mau belajar dan memakai teknologi secara mandiri. Menolak/menunda = nilai rendah.', 'skd-1', 14, public.question_fingerprint('Kantor Anda mulai menggunakan aplikasi persuratan digital yang baru. Anda belum terbiasa menggunakannya. Sikap Anda…', '[{"label":"A","text":"Tetap memakai surat kertas sampai aplikasi lama tidak bisa dipakai","points":1},{"label":"B","text":"Meminta rekan yang paham untuk mengerjakan bagian Anda","points":2},{"label":"C","text":"Menunggu pelatihan resmi sebelum mencoba","points":3},{"label":"D","text":"Mempelajari panduan, mencoba langsung, dan bertanya bila menemui kendala","points":5},{"label":"E","text":"Mencoba fitur dasar yang dibutuhkan saja","points":4}]'::jsonb), null),
  ('tkp-5', 'TKP', 'Profesionalisme', 'Atasan memberi tugas mendesak, padahal Anda sedang menyelesaikan laporan lain dengan tenggat besok. Yang Anda lakukan…', '[{"label":"A","text":"Menolak tugas baru karena masih ada pekerjaan","points":1},{"label":"B","text":"Menerima, menyusun prioritas, lalu mengomunikasikan rencana penyelesaian kedua tugas kepada atasan","points":5},{"label":"C","text":"Mengerjakan tugas baru dan menunda laporan tanpa memberi tahu siapa pun","points":2},{"label":"D","text":"Menerima dan mengerjakan keduanya dengan lembur","points":4},{"label":"E","text":"Meminta rekan lain mengerjakan tugas mendesak tersebut","points":3}]'::jsonb, null, 'Profesionalisme menuntut komitmen dan akuntabilitas. Menyusun prioritas dan berkomunikasi transparan dengan atasan memastikan kedua tugas tetap terkendali.', 'Nilai 5 profesionalisme: terima tanggung jawab + atur prioritas + komunikasikan. Lembur saja = 4, karena kurang komunikasi.', 'skd-1', 15, public.question_fingerprint('Atasan memberi tugas mendesak, padahal Anda sedang menyelesaikan laporan lain dengan tenggat besok. Yang Anda lakukan…', '[{"label":"A","text":"Menolak tugas baru karena masih ada pekerjaan","points":1},{"label":"B","text":"Menerima, menyusun prioritas, lalu mengomunikasikan rencana penyelesaian kedua tugas kepada atasan","points":5},{"label":"C","text":"Mengerjakan tugas baru dan menunda laporan tanpa memberi tahu siapa pun","points":2},{"label":"D","text":"Menerima dan mengerjakan keduanya dengan lembur","points":4},{"label":"E","text":"Meminta rekan lain mengerjakan tugas mendesak tersebut","points":3}]'::jsonb), null);
