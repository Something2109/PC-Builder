import type { Locale } from "@/i18n/locale";

// Launch dates are stored as midnight in Vietnam or in UTC. Read in Vietnam time, both give the day meant.
const createFormat = (language: string) =>
  new Intl.DateTimeFormat(language, {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

const formats: Record<Locale, Intl.DateTimeFormat> = {
  en: createFormat("en-CA"),
  vi: createFormat("vi-VN"),
};

/** Format a date as YYYY-MM-DD, or DD/MM/YYYY in Vietnamese: the day it is in Vietnam. */
export function formatDate(value: Date | string, locale: Locale = "en") {
  return formats[locale].format(new Date(value));
}

/** Format a stored launch date, as the other dates. */
export const formatLaunchDate = formatDate;
