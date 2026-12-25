const jakarta = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Session start in Jakarta time wherever the visitor is, such as `25/12/2026 19:00 WIB`. */
export function formatSchedule(date: string): string {
  return `${jakarta.format(new Date(date)).replace(',', '')} WIB`
}
