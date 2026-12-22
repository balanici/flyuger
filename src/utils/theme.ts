// App colors. All text is white, so every background must be dark enough for it.

// Default color: loading screen, search, icon and splash screen
export const DEFAULT_BACKGROUND = "#3B82C4";

// Background of the main screen depending on the weather (WMO code) and time of day
export function getBackgroundColor(code: number, isDay: boolean): string {
  if (!isDay) {
    // Night: dark blue; a bit lighter and grayer when it's cloudy
    return code <= 1 ? "#1C2541" : "#2B3447";
  }
  if (code <= 1) return DEFAULT_BACKGROUND; // clear: sky blue
  if (code <= 48) return "#5B7A99"; // partly cloudy, overcast, fog: gray-blue
  if (code >= 95) return "#3A3F5C"; // thunderstorm: dark violet-gray
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return "#6F8BA6"; // snow: light cold blue-gray
  }
  return "#4A6378"; // drizzle, rain, showers: dark slate
}

// Wind from this speed (m/s) is highlighted: it is already hard to hold an umbrella
const STRONG_WIND = 10;

// Color of the wind arrow and speed: yellow for strong wind
export function getWindColor(speed: number): string {
  return speed >= STRONG_WIND ? "#FFD166" : "rgba(255, 255, 255, 0.75)";
}
