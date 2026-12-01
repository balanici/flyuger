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

// Imports from our own modules. ".." goes one folder up (from app/ to src/)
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

// The city is hardcoded for now. Search comes in stage 6, geolocation in stage 8.
// const CITY = { name: "Москва", latitude: 55.75, longitude: 37.62 };
const CITY = { name: "Кишинёв", latitude: 47.0056, longitude: 28.8575 };

export default function Index() {
  // useState is the component's "memory". When state changes, the screen re-renders.
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch and store the result. setState is only called in .then/.catch/.finally,
  // i.e. after the server responds, not synchronously.
  function loadForecast() {
    fetchForecast(CITY.latitude, CITY.longitude)
      .then((data) => {
        setForecast(data);
        setError(null);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }

  // useEffect with an empty array [] runs once, when the screen appears
  useEffect(() => {
    loadForecast();
  }, []);

  // "Retry" button: show the spinner again and reload
  function retry() {
    setLoading(true);
    setError(null);
    loadForecast();
  }

  // Loading: show a spinner
  if (loading) {
    return (
      <SafeAreaView style={[styles.screen, styles.centered]}>
        <ActivityIndicator size="large" color="white" />
      </SafeAreaView>
    );
  }

  // Error (no internet, server unavailable): message and a "Retry" button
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

  // Data is here: decode the weather code and render
  const weather = forecast.current;
  const info = getWeatherInfo(weather.weather_code, weather.is_day === 1);

  // Top part of the screen: city, current weather, details.
  // It is plain JSX stored in a variable; we pass it to FlatList as the header.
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
      {/* A horizontal list inside a vertical one is fine */}
      <FlatList
        horizontal // scroll left-right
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

  // FlatList is a scrollable list. The whole screen scrolls now:
  // the header with current weather on top, daily rows below.
  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={forecast.daily} // data array
        keyExtractor={(day) => day.date} // unique key for each row
        // how to render one list item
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
    // flex: 1 does not work inside a scrollable list (height is unbounded),
    // so instead of "take all the space" we just use vertical padding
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
    // Negative margin pulls the list out past the screen padding
    // so the cards scroll to the very edge instead of being clipped
    marginHorizontal: -24,
  },
  hourlyContent: {
    paddingHorizontal: 24, // and restore the padding at the start and end of the list
    gap: 8, // spacing between cards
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
