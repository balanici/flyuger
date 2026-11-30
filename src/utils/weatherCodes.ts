// Расшифровка кодов погоды WMO, которые присылает Open-Meteo в поле weather_code.
// Список кодов: https://open-meteo.com/en/docs (раздел «WMO Weather interpretation codes»)

type WeatherDescription = {
  text: string;
  icon: string; // иконка днём
  nightIcon?: string; // иконка ночью — только там, где она отличается
};

// Record<number, ...> — объект, где ключи — числа (коды), а значения — описания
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

// export — делает функцию доступной в других файлах через import
export function getWeatherInfo(
  code: number,
  isDay: boolean,
): { text: string; icon: string } {
  const info = WEATHER_CODES[code];

  // На случай, если сервер пришлёт код, которого нет в таблице
  if (!info) {
    return { text: "Неизвестно", icon: "❓" };
  }

  // ?? — «если слева undefined, взять то, что справа»
  const icon = isDay ? info.icon : (info.nightIcon ?? info.icon);
  return { text: info.text, icon };
}
