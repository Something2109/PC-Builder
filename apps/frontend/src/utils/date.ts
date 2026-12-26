// Launch dates are stored as midnight in Vietnam or in UTC. Read in Vietnam time, both give the day meant.
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Format a date as YYYY-MM-DD, the day it is in Vietnam. */
export function formatDate(value: Date | string) {
  return dateFormat.format(new Date(value));
}

/** Format a stored launch date as YYYY-MM-DD. */
export const formatLaunchDate = formatDate;
