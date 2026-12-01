// Formatting numbers and dates for display.
import { Translations } from "../i18n/translations";

// Round and use a real minus sign "−" instead of a hyphen "-"
export function formatTemperature(value: number): string {
  const rounded = Math.round(value);
  return rounded < 0 ? `−${Math.abs(rounded)}°` : `${rounded}°`;
}

// Day label in the forecast: "Today", "Tomorrow" or e.g. "Thu, Dec 4" (in the current language).
// index is the day number in the forecast (0 = today in the city, 1 = tomorrow).
export function formatDayLabel(date: string, index: number, t: Translations): string {
  if (index === 0) return t.today;
  if (index === 1) return t.tomorrow;

  // Parse "2026-12-04" manually. new Date("2026-12-04") would treat the date
  // as UTC, and in some time zones the weekday would shift to the neighboring day.
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(year, month - 1, day); // months in JS are 0-based
  return t.dayLabel(t.weekdays[d.getDay()], day, t.months[month - 1]);
}

// Hour label: "Now" for the first one, then "14:00".
// The time is already in the city's time zone, so we just cut the hours out of the string.
export function formatHourLabel(time: string, index: number, t: Translations): string {
  if (index === 0) return t.now;
  return time.slice(11, 16); // "2026-12-01T14:00" → "14:00"
}
