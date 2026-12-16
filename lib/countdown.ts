/** Time left until a deadline, split for a countdown. All zero once it has passed. */
export function timeLeft(deadline: number, now: number) {
  const total = Math.max(0, Math.floor((deadline - now) / 1000));
  return {
    total,
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3_600),
    minutes: Math.floor((total % 3_600) / 60),
    seconds: total % 60,
  };
}
