/**
 * Each attempt has its own question order, chosen by the database when the attempt starts
 * (attempts.question_order, migration 0017): subtest blocks stay TWK, TIU, TKP and the questions
 * inside each block are shuffled. This puts the tryout's questions in that order.
 */
export function orderQuestions<T extends { id: string }>(questions: T[], order: string[] | null | undefined): T[] {
  if (!order?.length) return questions;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const ordered = order.flatMap((id) => {
    const q = byId.get(id);
    if (!q) return [];
    byId.delete(id);
    return [q];
  });
  // Questions missing from the stored order (never expected) still appear, at the end.
  return byId.size ? [...ordered, ...byId.values()] : ordered;
}
