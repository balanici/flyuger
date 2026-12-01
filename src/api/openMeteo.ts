// Всё, что связано с запросами к Open-Meteo: типы ответа и функция загрузки.
// Документация: https://open-meteo.com/en/docs

// Текущая погода — поля из блока "current" ответа
export type CurrentWeather = {
  time: string; // время замера в часовом поясе города, "2026-12-01T14:15"
  temperature_2m: number; // температура, °C
  apparent_temperature: number; // «ощущается как», °C
  relative_humidity_2m: number; // влажность, %
  weather_code: number; // код погоды WMO (расшифровка — в utils/weatherCodes.ts)
  is_day: number; // 1 — день, 0 — ночь
  wind_speed_10m: number; // скорость ветра, м/с
  pressure_msl: number; // давление на уровне моря, гПа
};

// Прогноз на день — в удобном для нас виде (одна запись = один день)
export type DayForecast = {
  date: string; // "2026-12-01"
  weatherCode: number;
  tempMax: number;
  tempMin: number;
};

// Прогноз на час
export type HourForecast = {
  time: string; // "2026-12-01T14:00"
  temperature: number;
  weatherCode: number;
  isDay: boolean;
};

export type Forecast = {
  current: CurrentWeather;
  hourly: HourForecast[]; // ближайшие 24 часа, начиная с текущего
  daily: DayForecast[];
};

// Так блок "daily" выглядит в ответе сервера: не список дней,
// а отдельные массивы, где i-й элемент каждого массива относится к i-му дню.
type DailyResponse = {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
};

// Блок "hourly" устроен так же: параллельные массивы, по элементу на каждый час.
// Часы идут с полуночи сегодняшнего дня и до конца прогноза (7 дней × 24 часа = 168).
type HourlyResponse = {
  time: string[];
  temperature_2m: number[];
  weather_code: number[];
  is_day: number[];
};

type ForecastResponse = {
  current: CurrentWeather;
  hourly: HourlyResponse;
  daily: DailyResponse;
};

export async function fetchForecast(
  latitude: number,
  longitude: number,
): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,pressure_msl",
    hourly: "temperature_2m,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "7",
    wind_speed_unit: "ms", // по умолчанию км/ч, нам привычнее м/с
    timezone: "auto", // даты и время — в часовом поясе города
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  // fetch не считает ошибкой ответы 4xx/5xx — проверяем сами
  if (!response.ok) {
    throw new Error(`Сервер ответил ${response.status}`);
  }
  const data: ForecastResponse = await response.json();

  // «Переворачиваем» параллельные массивы в список объектов-дней.
  // map проходит по массиву дат и для каждой даты (с индексом i) собирает объект.
  const daily = data.daily.time.map((date, i) => ({
    date,
    weatherCode: data.daily.weather_code[i],
    tempMax: data.daily.temperature_2m_max[i],
    tempMin: data.daily.temperature_2m_min[i],
  }));

  // Часы приходят с полуночи, а нам нужны с текущего часа.
  // Ищем первый час, который позже текущего времени, и берём предыдущий — это «сейчас».
  // Строки вида "2026-12-01T14:00" можно сравнивать как текст: порядок совпадает с порядком времени.
  const nextHourIndex = data.hourly.time.findIndex((t) => t > data.current.time);
  const startIndex = Math.max(nextHourIndex - 1, 0);

  const hourly = data.hourly.time
    .slice(startIndex, startIndex + 24) // slice — кусок массива: 24 элемента от startIndex
    .map((time, i) => ({
      time,
      temperature: data.hourly.temperature_2m[startIndex + i],
      weatherCode: data.hourly.weather_code[startIndex + i],
      isDay: data.hourly.is_day[startIndex + i] === 1,
    }));

  return { current: data.current, hourly, daily };
}
