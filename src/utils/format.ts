// Форматирование чисел и дат для показа на экране.

// Округляем и ставим настоящий знак минуса «−» вместо дефиса «-»
export function formatTemperature(value: number): string {
  const rounded = Math.round(value);
  return rounded < 0 ? `−${Math.abs(rounded)}°` : `${rounded}°`;
}

// гПа → мм рт. ст. (привычные в России единицы)
export function hPaToMmHg(hPa: number): number {
  return Math.round(hPa * 0.750062);
}

const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const MONTHS = [
  "янв", "фев", "мар", "апр", "мая", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];

// Подпись дня в прогнозе: "Сегодня", "Завтра" или "Чт, 4 дек".
// index — номер дня в прогнозе (0 — сегодня в городе, 1 — завтра).
export function formatDayLabel(date: string, index: number): string {
  if (index === 0) return "Сегодня";
  if (index === 1) return "Завтра";

  // Разбираем "2026-12-04" вручную. new Date("2026-12-04") считал бы дату
  // в UTC, и в некоторых часовых поясах день недели «съехал» бы на соседний.
  const [year, month, day] = date.split("-").map(Number);
  const d = new Date(year, month - 1, day); // месяцы в JS считаются с 0
  return `${WEEKDAYS[d.getDay()]}, ${day} ${MONTHS[month - 1]}`;
}

// Подпись часа: "Сейчас" для первого, дальше "14:00".
// Время уже в часовом поясе города, поэтому просто вырезаем часы из строки.
export function formatHourLabel(time: string, index: number): string {
  if (index === 0) return "Сейчас";
  return time.slice(11, 16); // "2026-12-01T14:00" → "14:00"
}
