-- Latihan per Kategori (Paket Lengkap): practise one subtest with questions from all published tryouts.
-- Questions come without the key; the key and explanations are sent per question, when the user asks.

create function public.get_practice_questions(p_subtes text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if public.plan_rank(public.my_plan()) < public.plan_rank('lengkap') then
    raise exception 'plan required: lengkap' using errcode = '42501';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', q.id, 'subtes', q.subtes, 'subtopic', q.subtopic, 'stem', q.stem, 'image_url', q.image_url,
      'tryout_number', t.number,
      'options', (select jsonb_agg(jsonb_build_object('label', o ->> 'label', 'text', o ->> 'text') order by o ->> 'label')
                  from jsonb_array_elements(q.options) o)
    ) order by t.number, q.position)
    from public.questions q
    join public.tryouts t on t.id = q.tryout_id and t.status = 'published'
    where q.subtes = upper(p_subtes)
  ), '[]'::jsonb);
end;
$$;

create function public.get_practice_answer(p_question text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if public.plan_rank(public.my_plan()) < public.plan_rank('lengkap') then
    raise exception 'plan required: lengkap' using errcode = '42501';
  end if;

  select jsonb_build_object('id', q.id, 'options', q.options, 'correct', q.correct,
                            'explanation', q.explanation, 'quick_tip', q.quick_tip)
  into r
  from public.questions q
  join public.tryouts t on t.id = q.tryout_id and t.status = 'published'
  where q.id = p_question;
  return r;
end;
$$;

revoke execute on function public.get_practice_questions(text) from public, anon;
revoke execute on function public.get_practice_answer(text) from public, anon;
grant execute on function public.get_practice_questions(text) to authenticated;
grant execute on function public.get_practice_answer(text) to authenticated;
