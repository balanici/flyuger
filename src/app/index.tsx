import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";

// Imports from our own modules. ".." goes one folder up (from app/ to src/)
import { fetchForecast, Forecast } from "../api/openMeteo";
import { DayCard } from "../components/DayCard";
import { HourCard } from "../components/HourCard";
import { Place, useCurrentLocation } from "../hooks/useCurrentLocation";
import { loadLastCity } from "../storage/cities";
import {
  formatDayLabel,
  formatHourLabel,
  formatTemperature,
  hPaToMmHg,
} from "../utils/format";
import { DEFAULT_BACKGROUND, getBackgroundColor } from "../utils/theme";
import { getWeatherInfo } from "../utils/weatherCodes";

// Fallback city when geolocation is unavailable
// const DEFAULT_CITY = { name: "Москва", latitude: 55.75, longitude: 37.62 };
const DEFAULT_CITY = { name: "Кишинёв", latitude: 47.0056, longitude: 28.8575 };

// Route params that the search screen sends back.
// Params always travel as strings (they are part of a URL like "/?name=Лондон&latitude=51.5"),
// so we convert numbers ourselves.
type IndexParams = {
  name?: string;
  latitude?: string;
  longitude?: string;
  myLocation?: string; // "1" when the user picked "Моё местоположение" in search
};

// Result of the last request: either a forecast or an error.
// "key" says which request it belongs to, "placeKey" which place (see below).
type LoadResult =
  | { key: string; placeKey: string; forecast: Forecast; error?: undefined }
  | { key: string; placeKey: string; error: string; forecast?: undefined };

// What we know about the city saved in storage
type StoredCity = { loaded: false } | { loaded: true; city: Place | null };

export default function Index() {
  // Read params of this route. Empty on app start, filled after a pick in search.
  const params = useLocalSearchParams<IndexParams>();
  // Our own hook: asks for permission and detects the current position (once, on startup)
  const location = useCurrentLocation();

  // The city shown last time (saved by the search screen), read once on startup
  const [stored, setStored] = useState<StoredCity>({ loaded: false });
  useEffect(() => {
    loadLastCity().then((city) => setStored({ loaded: true, city }));
  }, []);

  // Decide which place to show:
  // 1) a city just picked in search → it;
  // 2) app start → the city saved last time, if any;
  // 3) otherwise my location → once it is detected;
  // 4) location unavailable → the fallback city plus a short note why.
  let place: Place | null = null; // null = not decided yet (still reading storage / detecting)
  let isMyLocation = false;
  let locationNote: string | null = null;
  const wantsMyLocation = params.myLocation === "1";

  if (params.latitude && params.longitude) {
    place = {
      name: params.name ?? "",
      latitude: Number(params.latitude),
      longitude: Number(params.longitude),
    };
  } else if (!wantsMyLocation && !stored.loaded) {
    // wait for storage
  } else if (!wantsMyLocation && stored.loaded && stored.city) {
    place = stored.city;
  } else if (location.status === "ready") {
    place = location.place;
    isMyLocation = true;
  } else if (location.status === "unavailable") {
    place = DEFAULT_CITY;
    locationNote = location.reason;
  }

  // Plain numbers for the effect dependencies (an object would be "new" on every render)
  const latitude = place?.latitude;
  const longitude = place?.longitude;

  // Bumping this number forces a reload ("Retry" button and pull-to-refresh)
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);

  // placeKey identifies the place, requestKey a concrete request (place + reload counter).
  // Neither "loading" nor "refreshing" is stored separately; both are derived
  // from which request the last result belongs to ("derived state").
  const placeKey = place ? `${latitude},${longitude}` : null;
  const requestKey = placeKey ? `${placeKey},${reloadKey}` : null;

  // The effect re-runs whenever something in the dependency array changes:
  // when the place becomes known or changes, and on every reload.
  // setState is only called after the server responds.
  useEffect(() => {
    // Nothing to load until we know the place
    if (
      latitude === undefined ||
      longitude === undefined ||
      placeKey === null ||
      requestKey === null
    ) {
      return;
    }

    // If the place changes while a request is in flight, ignore the old response,
    // otherwise a slow answer for the previous city could overwrite the new one
    let cancelled = false;

    fetchForecast(latitude, longitude)
      .then((forecast) => {
        if (!cancelled) setResult({ key: requestKey, placeKey, forecast });
      })
      .catch((e: Error) => {
        if (!cancelled) setResult({ key: requestKey, placeKey, error: e.message });
      });

    // Cleanup runs before the next effect run
    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, placeKey, requestKey]);

  // "Retry" and pull-to-refresh: a new requestKey makes the effect load again
  function reload() {
    setReloadKey((k) => k + 1);
  }

  // Full-screen spinner: no place yet, nothing loaded yet, data is for another place,
  // or we are retrying after an error.
  // (written out instead of a separate variable so TypeScript knows "result" is not null below)
  if (
    !place ||
    !result ||
    result.placeKey !== placeKey ||
    (result.error !== undefined && result.key !== requestKey)
  ) {
    return (
      <SafeAreaView style={[styles.screen, styles.centered]}>
        <ActivityIndicator size="large" color="white" />
      </SafeAreaView>
    );
  }

  // Same place, newer request in flight: keep showing the old data with a small spinner on top
  const refreshing = result.key !== requestKey;

  // Error (no internet, server unavailable): message and a "Retry" button
  if (result.error !== undefined) {
    return (
      <SafeAreaView style={[styles.screen, styles.centered]}>
        <Text style={styles.description}>Не удалось загрузить погоду</Text>
        <Text style={styles.feelsLike}>{result.error}</Text>
        <Pressable style={styles.retryButton} onPress={reload}>
          <Text style={styles.retryText}>Повторить</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Data is here: decode the weather code and render
  const forecast = result.forecast;
  const weather = forecast.current;
  const info = getWeatherInfo(weather.weather_code, weather.is_day === 1);
  const backgroundColor = getBackgroundColor(weather.weather_code, weather.is_day === 1);

  // Top part of the screen: city, current weather, details.
  // It is plain JSX stored in a variable; we pass it to FlatList as the header.
  const header = (
    <View>
      {/* Tap the city name to open the search screen (src/app/search.tsx) */}
      <Pressable onPress={() => router.push("/search")} hitSlop={8}>
        <Text style={styles.city}>
          {isMyLocation ? "📍 " : ""}
          {place.name} 🔍
        </Text>
      </Pressable>
      {locationNote && <Text style={styles.locationNote}>{locationNote}</Text>}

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
    // An array of styles is merged left to right: the dynamic color overrides the default one
    <SafeAreaView style={[styles.screen, { backgroundColor }]}>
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
        // Below the list: data source. Open-Meteo's free license (CC BY 4.0) requires it.
        ListFooterComponent={
          <Pressable onPress={() => Linking.openURL("https://open-meteo.com/")}>
            <Text style={styles.attribution}>Данные о погоде: Open-Meteo.com</Text>
          </Pressable>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        // Pull-to-refresh: drag the list down to reload
        refreshing={refreshing}
        onRefresh={reload}
        progressViewOffset={24}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DEFAULT_BACKGROUND,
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
  locationNote: {
    marginTop: 4,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.75)",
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
  attribution: {
    marginTop: 24,
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.6)",
    textAlign: "center",
    textDecorationLine: "underline",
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
    color: DEFAULT_BACKGROUND,
  },
});
