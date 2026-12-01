// Formatting numbers and dates for display.

// Round and use a real minus sign "−" instead of a hyphen "-"
export function formatTemperature(value: number): string {
  const rounded = Math.round(value);
  return rounded < 0 ? `−${Math.abs(rounded)}°` : `${rounded}°`;
}

// hPa → mmHg (the unit people are used to in Russia)
export function hPaToMmHg(hPa: number): number {
  return Math.round(hPa * 0.750062);
}

const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS = [
  "янв", "фев", "мар", "апр", "мая", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];

// Day label in the forecast: "Сегодня" (today), "Завтра" (tomorrow) or "Чт, 4 дек".
// index is the day number in the forecast (0 = today in the city, 1 = tomorrow).
export function formatDayLabel(date: string, index: number): string {
  if (index === 0) return "Сегодня";
  if (index === 1) return "Завтра";

  // Parse "2026-12-04" manually. new Date("2026-12-04") would treat the date
  // as UTC, and in some time zones the weekday would shift to the neighboring day.
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(year, month - 1, day); // months in JS are 0-based
  return `${WEEKDAYS[d.getDay()]}, ${day} ${MONTHS[month - 1]}`;
}

// Hour label: "Сейчас" (now) for the first one, then "14:00".
// The time is already in the city's time zone, so we just cut the hours out of the string.
export function formatHourLabel(time: string, index: number): string {
  if (index === 0) return "Сейчас";
  return time.slice(11, 16); // "2026-12-01T14:00" → "14:00"
}
