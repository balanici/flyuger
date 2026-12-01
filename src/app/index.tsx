import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Импорты из наших модулей. ".." — подняться на папку выше (из app/ в src/)
import { fetchForecast, Forecast } from "../api/openMeteo";
import { DayCard } from "../components/DayCard";
import { HourCard } from "../components/HourCard";
import {
  formatDayLabel,
  formatHourLabel,
  formatTemperature,
  hPaToMmHg,
} from "../utils/format";
import { getWeatherInfo } from "../utils/weatherCodes";

// Пока город захардкожен. На этапе 6 сделаем поиск, на этапе 8 — геолокацию.
// const CITY = { name: "Москва", latitude: 55.75, longitude: 37.62 };
const CITY = { name: "Кишинёв", latitude: 47.0056, longitude: 28.8575 };

export default function Index() {
  // useState — «память» компонента. При изменении состояния экран перерисовывается.
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Запрос и сохранение результата. setState вызывается только в .then/.catch/.finally —
  // то есть уже после ответа сервера, а не сразу.
  function loadForecast() {
    fetchForecast(CITY.latitude, CITY.longitude)
      .then((data) => {
        setForecast(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }

  // useEffect с пустым массивом [] — выполнить один раз, когда экран появился
  useEffect(() => {
    loadForecast();
  }, []);

  // Кнопка «Повторить»: снова показать крутилку и загрузить заново
  function retry() {
    setLoading(true);
    setError(null);
    loadForecast();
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
  if (error || !forecast) {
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
  const weather = forecast.current;
  const info = getWeatherInfo(weather.weather_code, weather.is_day === 1);

  // Верхняя часть экрана: город, текущая погода, показатели.
  // Это обычный JSX, сохранённый в переменную, — передадим его в FlatList как «шапку».
  const header = (
    <View>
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

      <Text style={styles.sectionTitle}>По часам</Text>
      {/* Горизонтальный список внутри вертикального — так можно */}
      <FlatList
        horizontal // прокрутка влево-вправо
        data={forecast.hourly}
        keyExtractor={(hour) => hour.time}
        renderItem={({ item, index }) => (
          <HourCard
            label={formatHourLabel(item.time, index)}
            weatherCode={item.weatherCode}
            isDay={item.isDay}
            temperature={item.temperature}
          />
        )}
        showsHorizontalScrollIndicator={false}
        style={styles.hourlyList}
        contentContainerStyle={styles.hourlyContent}
      />

      <Text style={styles.sectionTitle}>Прогноз на 7 дней</Text>
    </View>
  );

  // FlatList — прокручиваемый список. Весь экран теперь прокручивается:
  // сверху «шапка» с текущей погодой, ниже — строки по дням.
  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={forecast.daily} // массив данных
        keyExtractor={(day) => day.date} // уникальный ключ каждой строки
        // как нарисовать один элемент списка
        renderItem={({ item, index }) => (
          <DayCard
            label={formatDayLabel(item.date, index)}
            weatherCode={item.weatherCode}
            tempMax={item.tempMax}
            tempMin={item.tempMin}
          />
        )}
        ListHeaderComponent={header}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#3B82C4",
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  city: {
    marginTop: 24,
    fontSize: 28,
    fontWeight: "600",
    color: "white",
    textAlign: "center",
  },
  main: {
    // Внутри прокручиваемого списка flex: 1 не работает (высота не ограничена),
    // поэтому вместо «занять всё место» — просто отступы сверху и снизу
    alignItems: "center",
    paddingVertical: 32,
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
  sectionTitle: {
    marginTop: 32,
    marginBottom: 4,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "rgba(255, 255, 255, 0.75)",
  },
  hourlyList: {
    // Отрицательный отступ «вытягивает» список за поля экрана,
    // чтобы карточки уезжали до самого края, а не обрезались на полях
    marginHorizontal: -24,
  },
  hourlyContent: {
    paddingHorizontal: 24, // а в начале и конце списка поля возвращаем
    gap: 8, // расстояние между карточками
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
