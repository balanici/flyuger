// Decoding of WMO weather codes that Open-Meteo returns in the weather_code field.
// Code list: https://open-meteo.com/en/docs (section "WMO Weather interpretation codes")

type WeatherDescription = {
  text: string;
  icon: string; // daytime icon
  nightIcon?: string; // night icon, only where it differs
};

// Record<number, ...> is an object whose keys are numbers (codes) and values are descriptions
const WEATHER_CODES: Record<number, WeatherDescription> = {
  0: { text: "Ясно", icon: "☀️", nightIcon: "🌙" },
  1: { text: "Преимущественно ясно", icon: "🌤️", nightIcon: "🌙" },
  2: { text: "Переменная облачность", icon: "⛅", nightIcon: "☁️" },
  3: { text: "Пасмурно", icon: "☁️" },

  45: { text: "Туман", icon: "🌫️" },
  48: { text: "Туман с изморозью", icon: "🌫️" },

  51: { text: "Слабая морось", icon: "🌦️", nightIcon: "🌧️" },
  53: { text: "Морось", icon: "🌧️" },
  55: { text: "Сильная морось", icon: "🌧️" },
  56: { text: "Слабая ледяная морось", icon: "🌧️" },
  57: { text: "Ледяная морось", icon: "🌧️" },

  61: { text: "Небольшой дождь", icon: "🌦️", nightIcon: "🌧️" },
  63: { text: "Дождь", icon: "🌧️" },
  65: { text: "Сильный дождь", icon: "🌧️" },
  66: { text: "Ледяной дождь", icon: "🌧️" },
  67: { text: "Сильный ледяной дождь", icon: "🌧️" },

  71: { text: "Небольшой снег", icon: "🌨️" },
  73: { text: "Снег", icon: "❄️" },
  75: { text: "Сильный снег", icon: "❄️" },
  77: { text: "Снежная крупа", icon: "🌨️" },

  80: { text: "Небольшой ливень", icon: "🌦️", nightIcon: "🌧️" },
  81: { text: "Ливень", icon: "🌧️" },
  82: { text: "Сильный ливень", icon: "🌧️" },
  85: { text: "Небольшой снегопад", icon: "🌨️" },
  86: { text: "Сильный снегопад", icon: "❄️" },

  95: { text: "Гроза", icon: "⛈️" },
  96: { text: "Гроза с градом", icon: "⛈️" },
  99: { text: "Сильная гроза с градом", icon: "⛈️" },
};

// export makes the function available to other files via import
export function getWeatherInfo(
  code: number,
  isDay: boolean,
): { text: string; icon: string } {
  const info = WEATHER_CODES[code];

  // In case the server sends a code that is not in the table
  if (!info) {
    return { text: "Неизвестно", icon: "❓" };
  }

  // ?? means "if the left side is undefined, take the right side"
  const icon = isDay ? info.icon : (info.nightIcon ?? info.icon);
  return { text: info.text, icon };
}
