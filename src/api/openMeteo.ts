// Всё, что связано с запросами к Open-Meteo: типы ответа и функция загрузки.
// Документация: https://open-meteo.com/en/docs

// Текущая погода — поля из блока "current" ответа
export type CurrentWeather = {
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

export type Forecast = {
  current: CurrentWeather;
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

type ForecastResponse = {
  current: CurrentWeather;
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

  return { current: data.current, daily };
}
