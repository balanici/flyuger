// App colors. All text is white, so every background must be dark enough for it.

// Default color: loading screen, search, icon and splash screen
export const DEFAULT_BACKGROUND = "#3B82C4";

// --- Sky background of the main screen ---

// Kinds of sky we draw. A union of string literals: TypeScript only allows these values.
export type Sky =
  | "clearDay"
  | "cloudyDay"
  | "overcast"
  | "rain"
  | "snow"
  | "storm"
  | "clearNight"
  | "cloudyNight"
  | "dawn"
  | "dusk";

// Gradient colors from the top of the screen to the bottom.
// Each color keeps a contrast of at least 3:1 with white text (WCAG, large text);
// checked with the formula from https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
export const SKY_GRADIENTS: Record<Sky, [string, string, string]> = {
  clearDay: ["#1B5BB0", "#2F78C8", "#4A8FD4"], // deep blue at the top, lighter towards the horizon
  cloudyDay: ["#3A6591", "#4F7799", "#62849F"],
  overcast: ["#485A6C", "#566879", "#677785"], // also fog
  rain: ["#2C3C4C", "#3A4D5F", "#4B6073"], // also drizzle and showers
  snow: ["#56708C", "#66809A", "#7890A6"],
  storm: ["#1C1F33", "#2C3050", "#444A6C"],
  clearNight: ["#070B1F", "#121A3C", "#243263"],
  cloudyNight: ["#181D28", "#242B39", "#36404F"],
  dawn: ["#2E3E70", "#7A5E8E", "#C2705A"], // night blue → violet → warm orange
  dusk: ["#22284F", "#6A4675", "#B85F48"],
};

// How close to sunrise/sunset (minutes, both ways) the sky turns orange
const TWILIGHT_MINUTES = 40;

// Minutes between two local times like "2026-12-01T07:52".
// Both are in the city's time zone, so we parse them as UTC: the zone does not matter
// for the difference, and the phone's own time zone cannot shift anything.
function minutesBetween(a: string, b: string): number {
  return Math.abs(Date.parse(`${a}:00Z`) - Date.parse(`${b}:00Z`)) / 60000;
}

type SkyInput = {
  code: number; // WMO weather code
  isDay: boolean;
  time: string; // current local time of the city
  sunrise: string; // today's sunrise and sunset, local time of the city
  sunset: string;
};

// Pick the sky for the current weather and time of day
export function getSky({ code, isDay, time, sunrise, sunset }: SkyInput): Sky {
  // Dawn and dusk only when the sky is (mostly) clear: under rain clouds there is no sunset
  if (code <= 2) {
    if (minutesBetween(time, sunrise) <= TWILIGHT_MINUTES) return "dawn";
    if (minutesBetween(time, sunset) <= TWILIGHT_MINUTES) return "dusk";
  }
  if (code >= 95) return "storm";
  // At night any clouds, rain or snow look the same: dark
  if (!isDay) return code <= 1 ? "clearNight" : "cloudyNight";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 51) return "rain"; // drizzle, rain, freezing rain, showers
  if (code <= 1) return "clearDay";
  if (code === 2) return "cloudyDay";
  return "overcast"; // 3 = overcast, 45/48 = fog
}

// Wind from this speed (m/s) is highlighted: it is already hard to hold an umbrella
const STRONG_WIND = 10;

// Color of the wind arrow and speed: yellow for strong wind
export function getWindColor(speed: number): string {
  return speed >= STRONG_WIND ? "#FFD166" : "rgba(255, 255, 255, 0.75)";
}
