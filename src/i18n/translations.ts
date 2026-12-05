// All user-facing texts of the app in every supported language.
// Russian is the reference: its shape defines the Translations type, and TypeScript
// reports an error if English or Romanian is missing a key or has a wrong one.

export type Language = "ru" | "en" | "ro";

export const LANGUAGES: { code: Language; label: string }[] = [
  { code: "ru", label: "Русский" },
  { code: "en", label: "English" },
  { code: "ro", label: "Română" },
];

const ru = {
  // Main screen
  feelsLike: (temp: string) => `Ощущается как ${temp}`,
  wind: "Ветер",
  pressure: "Давление",
  humidity: "Влажность",
  windValue: (ms: number) => `${ms} м/с`,
  // Pressure is shown in mmHg in every language (the API returns hPa)
  pressureValue: (hPa: number) => `${Math.round(hPa * 0.750062)} мм`,
  hourly: "По часам",
  daily: "Прогноз на 7 дней",
  loadFailed: "Не удалось загрузить погоду",
  retry: "Повторить",
  attribution: "Данные о погоде: Open-Meteo.com",
  privacyPolicy: "Политика конфиденциальности",
  defaultCity: "Кишинёв",

  // Location
  myLocation: "Моё местоположение",
  locationDenied: "Нет доступа к геолокации",
  locationFailed: "Не удалось определить местоположение",

  // Search
  searchPlaceholder: "Название города",
  cancel: "Отмена",
  nothingFound: "Ничего не найдено",
  recent: "Недавние",

  // Dates
  now: "Сейчас",
  today: "Сегодня",
  tomorrow: "Завтра",
  weekdays: ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"],
  months: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  // "Чт, 4 дек"
  dayLabel: (weekday: string, day: number, month: string) => `${weekday}, ${day} ${month}`,

  // WMO weather codes
  unknownWeather: "Неизвестно",
  weather: {
    0: "Ясно",
    1: "Преимущественно ясно",
    2: "Переменная облачность",
    3: "Пасмурно",
    45: "Туман",
    48: "Туман с изморозью",
    51: "Слабая морось",
    53: "Морось",
    55: "Сильная морось",
    56: "Слабая ледяная морось",
    57: "Ледяная морось",
    61: "Небольшой дождь",
    63: "Дождь",
    65: "Сильный дождь",
    66: "Ледяной дождь",
    67: "Сильный ледяной дождь",
    71: "Небольшой снег",
    73: "Снег",
    75: "Сильный снег",
    77: "Снежная крупа",
    80: "Небольшой ливень",
    81: "Ливень",
    82: "Сильный ливень",
    85: "Небольшой снегопад",
    86: "Сильный снегопад",
    95: "Гроза",
    96: "Гроза с градом",
    99: "Сильная гроза с градом",
  } as Record<number, string>,
};

// The type of a translation is "the same shape as the Russian one"
export type Translations = typeof ru;

const en: Translations = {
  feelsLike: (temp) => `Feels like ${temp}`,
  wind: "Wind",
  pressure: "Pressure",
  humidity: "Humidity",
  windValue: (ms) => `${ms} m/s`,
  pressureValue: (hPa) => `${Math.round(hPa * 0.750062)} mmHg`,
  hourly: "Hourly",
  daily: "7-day forecast",
  loadFailed: "Couldn't load the weather",
  retry: "Retry",
  attribution: "Weather data: Open-Meteo.com",
  privacyPolicy: "Privacy policy",
  defaultCity: "Chișinău",

  myLocation: "My location",
  locationDenied: "No access to location",
  locationFailed: "Couldn't determine location",

  searchPlaceholder: "City name",
  cancel: "Cancel",
  nothingFound: "Nothing found",
  recent: "Recent",

  now: "Now",
  today: "Today",
  tomorrow: "Tomorrow",
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  // "Thu, Dec 4"
  dayLabel: (weekday, day, month) => `${weekday}, ${month} ${day}`,

  unknownWeather: "Unknown",
  weather: {
    0: "Clear",
    1: "Mostly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    56: "Light freezing drizzle",
    57: "Freezing drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    66: "Freezing rain",
    67: "Heavy freezing rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Light showers",
    81: "Showers",
    82: "Heavy showers",
    85: "Light snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm with hail",
  },
};

const ro: Translations = {
  feelsLike: (temp) => `Se simte ca ${temp}`,
  wind: "Vânt",
  pressure: "Presiune",
  humidity: "Umiditate",
  windValue: (ms) => `${ms} m/s`,
  pressureValue: (hPa) => `${Math.round(hPa * 0.750062)} mmHg`,
  hourly: "Pe ore",
  daily: "Prognoza pe 7 zile",
  loadFailed: "Nu s-a putut încărca vremea",
  retry: "Reîncearcă",
  attribution: "Date meteo: Open-Meteo.com",
  privacyPolicy: "Politica de confidențialitate",
  defaultCity: "Chișinău",

  myLocation: "Locația mea",
  locationDenied: "Fără acces la locație",
  locationFailed: "Nu s-a putut determina locația",

  searchPlaceholder: "Numele orașului",
  cancel: "Anulează",
  nothingFound: "Nimic găsit",
  recent: "Recente",

  now: "Acum",
  today: "Azi",
  tomorrow: "Mâine",
  weekdays: ["Dum", "Lun", "Mar", "Mie", "Joi", "Vin", "Sâm"],
  months: ["ian", "feb", "mar", "apr", "mai", "iun", "iul", "aug", "sep", "oct", "noi", "dec"],
  // "Joi, 4 dec"
  dayLabel: (weekday, day, month) => `${weekday}, ${day} ${month}`,

  unknownWeather: "Necunoscut",
  weather: {
    0: "Senin",
    1: "Predominant senin",
    2: "Parțial noros",
    3: "Înnorat",
    45: "Ceață",
    48: "Ceață cu chiciură",
    51: "Burniță slabă",
    53: "Burniță",
    55: "Burniță puternică",
    56: "Burniță înghețată slabă",
    57: "Burniță înghețată",
    61: "Ploaie slabă",
    63: "Ploaie",
    65: "Ploaie puternică",
    66: "Ploaie înghețată",
    67: "Ploaie înghețată puternică",
    71: "Ninsoare slabă",
    73: "Ninsoare",
    75: "Ninsoare puternică",
    77: "Grăunțe de zăpadă",
    80: "Averse slabe",
    81: "Averse",
    82: "Averse puternice",
    85: "Averse slabe de ninsoare",
    86: "Averse puternice de ninsoare",
    95: "Furtună",
    96: "Furtună cu grindină",
    99: "Furtună puternică cu grindină",
  },
};

export const TRANSLATIONS: Record<Language, Translations> = { ru, en, ro };
