/** Date formatting for the French UI, in Algeria's time zone. */
const TZ = "Africa/Algiers";

const dateFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
});

const dateTimeFmt = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});

/** ISO date ("2026-12-02") or datetime -> "2 déc. 2026". */
export function formatDate(iso: string): string {
  // Plain dates are calendar days: format them at noon UTC to avoid shifting a day.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return dateFmt.format(d);
}

/** ISO datetime -> "10 déc., 09:42". */
export function formatDateTime(iso: string): string {
  return dateTimeFmt.format(new Date(iso));
}
