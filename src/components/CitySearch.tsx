import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { City, searchCities } from "../api/geocoding";
import { Place } from "../hooks/useCurrentLocation";
import { useI18n } from "../i18n/I18nProvider";
import { DEFAULT_BACKGROUND } from "../utils/theme";

type CitySearchProps = {
  history: Place[]; // recently picked cities, newest first
  // Called when the user taps a city (from search results or history).
  // A City has more fields than a Place, but TypeScript accepts it: it has all Place fields.
  onSelect: (city: Place) => void;
  onRemoveFromHistory: (city: Place) => void;
  onCancel: () => void; // called when the user taps "Cancel"
  onSelectMyLocation: () => void; // called when the user taps "My location"
};

// Search requests start from this many characters
const MIN_QUERY_LENGTH = 2;
// Debounce: wait this long after the last keystroke before sending a request
const DEBOUNCE_MS = 400;

export function CitySearch({
  history,
  onSelect,
  onRemoveFromHistory,
  onCancel,
  onSelectMyLocation,
}: CitySearchProps) {
  const { t, language } = useI18n();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The query the current results belong to. Until the server answers,
  // we should not say "nothing found" for what the user is still typing.
  const [resultsQuery, setResultsQuery] = useState("");

  const trimmed = query.trim();
  const tooShort = trimmed.length < MIN_QUERY_LENGTH;

  // Runs every time the query changes
  useEffect(() => {
    if (tooShort) return;

    // AbortController can cancel a fetch that is still in flight
    const controller = new AbortController();

    // Do not send a request on every keystroke: wait for a pause in typing
    const timer = setTimeout(() => {
      setLoading(true);
      searchCities(trimmed, language, controller.signal)
        .then((cities) => {
          setResults(cities);
          setResultsQuery(trimmed);
          setError(null);
        })
        .catch((e: Error) => {
          // A cancelled request is not an error worth showing
          if (e.name !== "AbortError") setError(e.message);
        })
        .finally(() => setLoading(false));
    }, DEBOUNCE_MS);

    // Cleanup: runs before the next effect (the user typed another letter)
    // and when the component disappears. Cancels the timer and the old request,
    // so a slow old response can't overwrite results for the new query.
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, tooShort, language]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery} // called on every keystroke
          placeholder={t.searchPlaceholder}
          placeholderTextColor="rgba(255, 255, 255, 0.6)"
          autoFocus // open the keyboard right away
          autoCorrect={false}
          returnKeyType="search"
        />
        <Pressable onPress={onCancel} hitSlop={8}>
          <Text style={styles.cancel}>{t.cancel}</Text>
        </Pressable>
      </View>

      {/* Until the user starts typing: "my location" and the history of picked cities */}
      {tooShort && (
        <FlatList
          data={history}
          keyExtractor={(city) => `${city.latitude},${city.longitude}`}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <>
              <Pressable style={styles.result} onPress={onSelectMyLocation}>
                <Text style={styles.resultName}>📍 {t.myLocation}</Text>
              </Pressable>
              {history.length > 0 && (
                <Text style={styles.sectionTitle}>{t.recent}</Text>
              )}
            </>
          }
          renderItem={({ item }) => (
            <View style={styles.historyRow}>
              <Pressable style={styles.historyCity} onPress={() => onSelect(item)}>
                <Text style={styles.resultName}>{item.name}</Text>
              </Pressable>
              <Pressable onPress={() => onRemoveFromHistory(item)} hitSlop={12}>
                <Text style={styles.remove}>✕</Text>
              </Pressable>
            </View>
          )}
        />
      )}

      {loading && <ActivityIndicator style={styles.spinner} color="white" />}
      {error && <Text style={styles.message}>{error}</Text>}

      {/* Short query: show nothing, even if old results are still in state */}
      {!tooShort && (
        <FlatList
          data={results}
          keyExtractor={(city) => String(city.id)}
          // Without this, the first tap only closes the keyboard
          // and the user has to tap the city a second time
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable style={styles.result} onPress={() => onSelect(item)}>
              <Text style={styles.resultName}>{item.name}</Text>
              <Text style={styles.resultRegion}>
                {/* filter(Boolean) drops missing parts so we don't get ", , " */}
                {[item.admin1, item.country].filter(Boolean).join(", ")}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            resultsQuery === trimmed && !loading && !error ? (
              <Text style={styles.message}>{t.nothingFound}</Text>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: DEFAULT_BACKGROUND,
    paddingHorizontal: 24,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 17,
    color: "white",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  cancel: {
    fontSize: 16,
    color: "white",
  },
  spinner: {
    marginTop: 16,
  },
  message: {
    marginTop: 24,
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.75)",
    textAlign: "center",
  },
  result: {
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.3)",
  },
  resultName: {
    fontSize: 17,
    color: "white",
  },
  sectionTitle: {
    marginTop: 24,
    marginBottom: 4,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "rgba(255, 255, 255, 0.75)",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.3)",
  },
  historyCity: {
    flex: 1, // the whole row except the ✕ is tappable
    paddingVertical: 14,
  },
  remove: {
    paddingHorizontal: 4,
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.6)",
  },
  resultRegion: {
    marginTop: 2,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.7)",
  },
});
