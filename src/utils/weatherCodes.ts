// Icons for WMO weather codes that Open-Meteo returns in the weather_code field.
// Code list: https://open-meteo.com/en/docs (section "WMO Weather interpretation codes")
// Texts for the codes live in i18n/translations.ts (they depend on the language).

type WeatherIcon = {
  icon: string; // daytime icon
  nightIcon?: string; // night icon, only where it differs
};

// Record<number, ...> is an object whose keys are numbers (codes) and values are icons
const WEATHER_ICONS: Record<number, WeatherIcon> = {
  0: { icon: "☀️", nightIcon: "🌙" },
  1: { icon: "🌤️", nightIcon: "🌙" },
  2: { icon: "⛅", nightIcon: "☁️" },
  3: { icon: "☁️" },

  45: { icon: "🌫️" },
  48: { icon: "🌫️" },

  51: { icon: "🌦️", nightIcon: "🌧️" },
  53: { icon: "🌧️" },
  55: { icon: "🌧️" },
  56: { icon: "🌧️" },
  57: { icon: "🌧️" },

  61: { icon: "🌦️", nightIcon: "🌧️" },
  63: { icon: "🌧️" },
  65: { icon: "🌧️" },
  66: { icon: "🌧️" },
  67: { icon: "🌧️" },

  71: { icon: "🌨️" },
  73: { icon: "❄️" },
  75: { icon: "❄️" },
  77: { icon: "🌨️" },

  80: { icon: "🌦️", nightIcon: "🌧️" },
  81: { icon: "🌧️" },
  82: { icon: "🌧️" },
  85: { icon: "🌨️" },
  86: { icon: "❄️" },

  95: { icon: "⛈️" },
  96: { icon: "⛈️" },
  99: { icon: "⛈️" },
};

// export makes the function available to other files via import
export function getWeatherIcon(code: number, isDay: boolean): string {
  const info = WEATHER_ICONS[code];

  // In case the server sends a code that is not in the table
  if (!info) return "❓";

  // ?? means "if the left side is undefined, take the right side"
  return isDay ? info.icon : (info.nightIcon ?? info.icon);
}
