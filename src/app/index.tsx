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
import { HourlyChart } from "../components/HourlyChart";
import { SkyBackground } from "../components/SkyBackground";
import { Place, useCurrentLocation } from "../hooks/useCurrentLocation";
import { useI18n } from "../i18n/I18nProvider";
import { LANGUAGES } from "../i18n/translations";
import { loadLastCity, saveLastCity, translateIfNeeded } from "../storage/cities";
import { formatDayLabel, formatTemperature } from "../utils/format";
import { DEFAULT_BACKGROUND, getSky } from "../utils/theme";
import { getWeatherIcon } from "../utils/weatherCodes";

// Fallback city when geolocation is unavailable (its name comes from translations)
// const DEFAULT_CITY = { latitude: 55.75, longitude: 37.62 }; // Moscow
const DEFAULT_CITY = { latitude: 47.0056, longitude: 28.8575 }; // Chișinău

// Privacy policy page (docs/privacy.md, published with GitHub Pages).
// The "#ru" / "#en" / "#ro" anchor opens the section in the current language.
const PRIVACY_POLICY_URL = "https://balanici.github.io/flyuger/privacy.html";

// Route params that the search screen sends back.
// Params always travel as strings (they are part of a URL like "/?name=London&latitude=51.5"),
// so we convert numbers ourselves.
type IndexParams = {
  name?: string;
  latitude?: string;
  longitude?: string;
  id?: string; // geocoding id of the city
  language?: string; // language of "name"
  myLocation?: string; // "1" when the user picked "My location" in search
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
  // Current language, its texts and a function to switch it
  const { t, language, setLanguage } = useI18n();
  // Our own hook: asks for permission and detects the current position (once, on startup)
  const location = useCurrentLocation(language);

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
      id: params.id ? Number(params.id) : undefined,
      language: params.language,
    };
  } else if (!wantsMyLocation && !stored.loaded) {
    // wait for storage
  } else if (!wantsMyLocation && stored.loaded && stored.city) {
    place = stored.city;
  } else if (location.status === "ready") {
    place = location.place;
    isMyLocation = true;
  } else if (location.status === "unavailable") {
    // "..." copies all fields of the object. The name comes from translations,
    // so it is always in the current language and needs no translating.
    place = { name: t.defaultCity, ...DEFAULT_CITY, language };
    locationNote = location.reason === "denied" ? t.locationDenied : t.locationFailed;
  }

  // Plain values for the effect dependencies (an object would be "new" on every render)
  const latitude = place?.latitude;
  const longitude = place?.longitude;
  const placeId = place?.id;
  const placeName = place?.name;
  const placeLanguage = place?.language;

  // The city name may be in another language (picked before the language was switched).
  // Then fetch its name in the current language. The result is remembered together with
  // the place and language it belongs to, so it's ignored once those change.
  const [translated, setTranslated] = useState<{ key: string; name: string } | null>(null);
  const translationKey = `${latitude},${longitude},${language}`;

  useEffect(() => {
    if (
      isMyLocation || // the location hook already names it in the current language
      latitude === undefined ||
      longitude === undefined ||
      placeName === undefined ||
      placeLanguage === language
    ) {
      return;
    }
    let cancelled = false;
    const current: Place = {
      name: placeName,
      latitude,
      longitude,
      id: placeId,
      language: placeLanguage,
    };
    translateIfNeeded(current, language).then((result) => {
      if (cancelled || result === current) return;
      setTranslated({ key: translationKey, name: result.name });
      // The city on screen is always the last picked one: save it with the new name
      saveLastCity(result).catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, [isMyLocation, latitude, longitude, placeId, placeName, placeLanguage, language, translationKey]);

  const displayName =
    translated?.key === translationKey ? translated.name : (place?.name ?? "");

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

  // Which day of the 7-day list is expanded (its date), null = all collapsed.
  // The state lives here, in the parent, not in each DayCard: that way opening one day
  // closes the other ("lifting state up").
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  // The opening animation itself is inside DayCard
  function toggleDay(date: string) {
    setExpandedDate((current) => (current === date ? null : date));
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
        <Text style={styles.description}>{t.loadFailed}</Text>
        <Text style={styles.feelsLike}>{result.error}</Text>
        <Pressable style={styles.retryButton} onPress={reload}>
          <Text style={styles.retryText}>{t.retry}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Data is here: decode the weather code and render
  const forecast = result.forecast;
  const weather = forecast.current;
  const icon = getWeatherIcon(weather.weather_code, weather.is_day === 1);
  const weatherText = t.weather[weather.weather_code] ?? t.unknownWeather;
  const today = forecast.daily[0];
  const sky = getSky({
    code: weather.weather_code,
    isDay: weather.is_day === 1,
    time: weather.time,
    sunrise: today.sunrise,
    sunset: today.sunset,
  });

  // Top part of the screen: city, current weather, details.
  // It is plain JSX stored in a variable; we pass it to FlatList as the header.
  const header = (
    <View>
      {/* Tap the city name to open the search screen (src/app/search.tsx) */}
      <Pressable onPress={() => router.push("/search")} hitSlop={8}>
        <Text style={styles.city}>
          {isMyLocation ? "📍 " : ""}
          {displayName || t.myLocation} 🔍
        </Text>
      </Pressable>
      {locationNote && <Text style={styles.locationNote}>{locationNote}</Text>}

      <View style={styles.main}>
        <Text style={styles.icon}>{icon}</Text>
        <Text style={styles.temperature}>
          {formatTemperature(weather.temperature_2m)}
        </Text>
        <Text style={styles.description}>{weatherText}</Text>
        <Text style={styles.feelsLike}>
          {t.feelsLike(formatTemperature(weather.apparent_temperature))}
        </Text>
      </View>

      {/* numberOfLines + adjustsFontSizeToFit: a long value ("780 mmHg") shrinks a little
          instead of wrapping to a second line */}
      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue} numberOfLines={1} adjustsFontSizeToFit>
            {t.windValue(Math.round(weather.wind_speed_10m))}
          </Text>
          <Text style={styles.detailLabel}>{t.wind}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue} numberOfLines={1} adjustsFontSizeToFit>
            {t.pressureValue(weather.pressure_msl)}
          </Text>
          <Text style={styles.detailLabel}>{t.pressure}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue} numberOfLines={1} adjustsFontSizeToFit>
            {weather.relative_humidity_2m}%
          </Text>
          <Text style={styles.detailLabel}>{t.humidity}</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>{t.hourly}</Text>
      {/* Temperature curve + chance of precipitation, scrolls horizontally */}
      <HourlyChart hours={forecast.hourly} />

      <Text style={styles.sectionTitle}>{t.daily}</Text>
    </View>
  );

  // FlatList is a scrollable list. The whole screen scrolls now:
  // the header with current weather on top, daily rows below.
  return (
    <SafeAreaView style={styles.screen}>
      {/* Drawn first, so it stays behind the list */}
      <SkyBackground sky={sky} />
      <FlatList
        data={forecast.daily} // data array
        keyExtractor={(day) => day.date} // unique key for each row
        // FlatList skips re-rendering rows when "data" stays the same;
        // extraData tells it that rows also depend on this value
        extraData={expandedDate}
        // how to render one list item
        renderItem={({ item, index }) => (
          <DayCard
            label={formatDayLabel(item.date, index, t)}
            weatherCode={item.weatherCode}
            tempMax={item.tempMax}
            tempMin={item.tempMin}
            slots={item.slots}
            expanded={item.date === expandedDate}
            onPress={() => toggleDay(item.date)}
          />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={
          <>
            {/* Language switcher; the choice is saved and survives restarts */}
            <View style={styles.languages}>
              {LANGUAGES.map((lang) => (
                <Pressable key={lang.code} onPress={() => setLanguage(lang.code)} hitSlop={8}>
                  <Text
                    style={[
                      styles.language,
                      lang.code === language && styles.languageActive,
                    ]}
                  >
                    {lang.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {/* Data source. Open-Meteo's free license (CC BY 4.0) requires it. */}
            <Pressable onPress={() => Linking.openURL("https://open-meteo.com/")}>
              <Text style={styles.attribution}>{t.attribution}</Text>
            </Pressable>
            <Pressable onPress={() => Linking.openURL(`${PRIVACY_POLICY_URL}#${language}`)}>
              <Text style={styles.attribution}>{t.privacyPolicy}</Text>
            </Pressable>
          </>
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
  languages: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 24,
    paddingBottom: 16,
    borderBottomColor: "rgba(255, 255, 255, 0.15)",
    borderBottomWidth: 1,
  },
  language: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.6)",
  },
  languageActive: {
    color: "white",
    fontWeight: "700",
  },
  attribution: {
    marginTop: 16,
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
