// Launch dates are stored as midnight in Vietnam or in UTC. Read in Vietnam time, both give the day meant.
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Format a stored launch date as YYYY-MM-DD. */
export function formatLaunchDate(value: Date | string) {
  return dateFormat.format(new Date(value));
}
