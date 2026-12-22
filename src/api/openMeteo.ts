// Everything related to Open-Meteo requests: response types and the fetch function.
// Docs: https://open-meteo.com/en/docs

// Current weather: fields from the "current" block of the response
export type CurrentWeather = {
  time: string; // observation time in the city's time zone, "2026-12-01T14:15"
  temperature_2m: number; // temperature, °C
  apparent_temperature: number; // "feels like", °C
  relative_humidity_2m: number; // humidity, %
  weather_code: number; // WMO weather code (decoded in utils/weatherCodes.ts)
  is_day: number; // 1 = day, 0 = night
  wind_speed_10m: number; // wind speed, m/s
  pressure_msl: number; // mean sea level pressure, hPa
};

// Daily forecast in a convenient shape (one record = one day)
export type DayForecast = {
  date: string; // "2026-12-01"
  weatherCode: number;
  tempMax: number;
  tempMin: number;
};

// Hourly forecast
export type HourForecast = {
  time: string; // "2026-12-01T14:00"
  temperature: number;
  weatherCode: number;
  isDay: boolean;
  precipitationProbability: number; // chance of precipitation, %
  windSpeed: number; // m/s
  windDirection: number; // degrees, where the wind blows FROM (0 = north, 90 = east)
};

export type Forecast = {
  current: CurrentWeather;
  hourly: HourForecast[]; // next 24 hours, starting from the current one
  daily: DayForecast[];
};

// This is how the "daily" block looks in the server response: not a list of days,
// but separate arrays where the i-th element of each array belongs to the i-th day.
type DailyResponse = {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
};

// The "hourly" block works the same way: parallel arrays, one element per hour.
// Hours start at midnight today and run to the end of the forecast (7 days × 24 hours = 168).
type HourlyResponse = {
  time: string[];
  temperature_2m: number[];
  weather_code: number[];
  is_day: number[];
  // null when the forecast model has no value for that hour
  precipitation_probability: (number | null)[];
  wind_speed_10m: number[];
  wind_direction_10m: number[];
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
    hourly:
      "temperature_2m,weather_code,is_day,precipitation_probability,wind_speed_10m,wind_direction_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "7",
    wind_speed_unit: "ms", // km/h by default, m/s is more familiar to us
    timezone: "auto", // dates and times in the city's time zone
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  // fetch does not treat 4xx/5xx responses as errors, so we check ourselves
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data: ForecastResponse = await response.json();

  // "Transpose" the parallel arrays into a list of day objects.
  // map walks over the dates array and builds an object for each date (with index i).
  const daily = data.daily.time.map((date, i) => ({
    date,
    weatherCode: data.daily.weather_code[i],
    tempMax: data.daily.temperature_2m_max[i],
    tempMin: data.daily.temperature_2m_min[i],
  }));

  // Hours start at midnight, but we need them from the current hour.
  // Find the first hour later than the current time and take the one before it: that is "now".
  // Strings like "2026-12-01T14:00" can be compared as text: their order matches time order.
  const nextHourIndex = data.hourly.time.findIndex((t) => t > data.current.time);
  const startIndex = Math.max(nextHourIndex - 1, 0);

  const hourly = data.hourly.time
    .slice(startIndex, startIndex + 24) // slice takes a piece of the array: 24 elements from startIndex
    .map((time, i) => ({
      time,
      temperature: data.hourly.temperature_2m[startIndex + i],
      weatherCode: data.hourly.weather_code[startIndex + i],
      isDay: data.hourly.is_day[startIndex + i] === 1,
      // ?? replaces null (and undefined) with 0
      precipitationProbability: data.hourly.precipitation_probability[startIndex + i] ?? 0,
      windSpeed: data.hourly.wind_speed_10m[startIndex + i],
      windDirection: data.hourly.wind_direction_10m[startIndex + i],
    }));

  return { current: data.current, hourly, daily };
}
