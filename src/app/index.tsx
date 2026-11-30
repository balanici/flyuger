import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Импорт из нашего модуля. ".." — подняться на папку выше (из app/ в src/)
import { getWeatherInfo } from "../utils/weatherCodes";

// Пока город захардкожен. На этапе 6 сделаем поиск, на этапе 8 — геолокацию.
// const CITY = { name: "Москва", latitude: 55.75, longitude: 37.62 };
const CITY = { name: "Кишинёв", latitude: 47.0056, longitude: 28.8575 };

// Описываем форму ответа Open-Meteo, чтобы TypeScript подсказывал поля и ловил опечатки.
// Здесь только те поля, которые мы запрашиваем.
type CurrentWeather = {
  temperature_2m: number; // температура, °C
  apparent_temperature: number; // «ощущается как», °C
  relative_humidity_2m: number; // влажность, %
  weather_code: number; // код погоды WMO (расшифровка — в utils/weatherCodes.ts)
  is_day: number; // 1 — день, 0 — ночь
  wind_speed_10m: number; // скорость ветра, м/с
  pressure_msl: number; // давление на уровне моря, гПа
};

type ForecastResponse = {
  current: CurrentWeather;
};

// Загрузка текущей погоды. async-функция возвращает Promise — «обещание» результата в будущем.
async function fetchCurrentWeather(
  latitude: number,
  longitude: number,
): Promise<CurrentWeather> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m,pressure_msl",
    wind_speed_unit: "ms", // по умолчанию км/ч, нам привычнее м/с
    timezone: "auto",
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  // fetch не считает ошибкой ответы 4xx/5xx — проверяем сами
  if (!response.ok) {
    throw new Error(`Сервер ответил ${response.status}`);
  }
  const data: ForecastResponse = await response.json();
  return data.current;
}

// гПа → мм рт. ст. (привычные в России единицы)
function hPaToMmHg(hPa: number): number {
  return Math.round(hPa * 0.750062);
}

// Округляем и ставим настоящий знак минуса «−» вместо дефиса «-»
function formatTemperature(value: number): string {
  const rounded = Math.round(value);
  return rounded < 0 ? `−${Math.abs(rounded)}°` : `${rounded}°`;
}

export default function Index() {
  // useState — «память» компонента. При изменении состояния экран перерисовывается.
  const [weather, setWeather] = useState<CurrentWeather | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Запрос и сохранение результата. setState вызывается только в .then/.catch/.finally —
  // то есть уже после ответа сервера, а не сразу.
  function loadWeather() {
    fetchCurrentWeather(CITY.latitude, CITY.longitude)
      .then((data) => {
        setWeather(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }

  // useEffect с пустым массивом [] — выполнить один раз, когда экран появился
  useEffect(() => {
    loadWeather();
  }, []);

  // Кнопка «Повторить»: снова показать крутилку и загрузить заново
  function retry() {
    setLoading(true);
    setError(null);
    loadWeather();
  }

  // Пока грузим — крутилка
  if (loading) {
    return (
      <SafeAreaView style={[styles.screen, styles.centered]}>
        <ActivityIndicator size="large" color="white" />
      </SafeAreaView>
    );
  }

  // Ошибка (нет интернета, сервер недоступен) — сообщение и кнопка «Повторить»
  if (error || !weather) {
    return (
      <SafeAreaView style={[styles.screen, styles.centered]}>
        <Text style={styles.description}>Не удалось загрузить погоду</Text>
        <Text style={styles.feelsLike}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={retry}>
          <Text style={styles.retryText}>Повторить</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Данные есть — расшифровываем код погоды и показываем
  const info = getWeatherInfo(weather.weather_code, weather.is_day === 1);

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.city}>{CITY.name}</Text>

      <View style={styles.main}>
        <Text style={styles.icon}>{info.icon}</Text>
        <Text style={styles.temperature}>
          {formatTemperature(weather.temperature_2m)}
        </Text>
        <Text style={styles.description}>{info.text}</Text>
        <Text style={styles.feelsLike}>
          Ощущается как {formatTemperature(weather.apparent_temperature)}
        </Text>
      </View>

      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue}>
            {Math.round(weather.wind_speed_10m)} м/с
          </Text>
          <Text style={styles.detailLabel}>Ветер</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue}>
            {hPaToMmHg(weather.pressure_msl)} мм
          </Text>
          <Text style={styles.detailLabel}>Давление</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue}>
            {weather.relative_humidity_2m}%
          </Text>
          <Text style={styles.detailLabel}>Влажность</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#3B82C4",
    paddingHorizontal: 24,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  city: {
    marginTop: 24,
    fontSize: 28,
    fontWeight: "600",
    color: "white",
    textAlign: "center",
  },
  main: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    fontSize: 80,
  },
  temperature: {
    fontSize: 96,
    fontWeight: "200",
    color: "white",
  },
  description: {
    fontSize: 24,
    color: "white",
    textAlign: "center",
  },
  feelsLike: {
    marginTop: 4,
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.75)",
    textAlign: "center",
  },
  details: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 32,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
  },
  detailItem: {
    flex: 1,
    alignItems: "center",
  },
  detailValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
  detailLabel: {
    marginTop: 4,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.75)",
  },
  retryButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 24,
    backgroundColor: "white",
  },
  retryText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3B82C4",
  },
});
