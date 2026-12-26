export function lisbonDay(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Lisbon' }).format(
    now,
  );
}
// The database stores a civil date separately from the Lisbon wall time.
export function civilLabel(
  value: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'short' },
) {
  return new Intl.DateTimeFormat('pt-PT', {
    ...options,
    timeZone: 'UTC',
  }).format(new Date(value.slice(0, 10) + 'T00:00:00Z'));
}
export function shiftDay(day: string, delta: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}
export function monday(day: string) {
  return shiftDay(day, -((new Date(day).getUTCDay() + 6) % 7));
}
