import AsyncStorage from "@react-native-async-storage/async-storage";

import { translatePlace } from "../api/geocoding";
import { Place } from "../hooks/useCurrentLocation";

// AsyncStorage is a simple key → string store on the phone. Data survives app restarts
// (it is removed only when the app is uninstalled or its data is cleared).
// It stores strings only, so objects are converted with JSON.stringify / JSON.parse.

// Keys are prefixed with the app name to avoid clashes
const LAST_CITY_KEY = "flyuger:lastCity";
const HISTORY_KEY = "flyuger:history";

const MAX_HISTORY = 10;

// Read and parse JSON; any problem (no value, broken data) → null
async function readJson<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

// --- Last shown city ---

// null means "my location" (or nothing saved yet)
export async function loadLastCity(): Promise<Place | null> {
  return readJson<Place>(LAST_CITY_KEY);
}

export async function saveLastCity(city: Place | null): Promise<void> {
  if (city === null) {
    await AsyncStorage.removeItem(LAST_CITY_KEY);
  } else {
    await AsyncStorage.setItem(LAST_CITY_KEY, JSON.stringify(city));
  }
}

// --- History of picked cities (newest first) ---

// Two entries are the same city if their coordinates match
function sameCity(a: Place, b: Place): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude;
}

export async function loadHistory(): Promise<Place[]> {
  return (await readJson<Place[]>(HISTORY_KEY)) ?? [];
}

// Put the city on top: remove it if already present, then cut the list to MAX_HISTORY
export async function addToHistory(city: Place): Promise<Place[]> {
  const history = await loadHistory();
  const updated = [city, ...history.filter((c) => !sameCity(c, city))].slice(
    0,
    MAX_HISTORY,
  );
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}

// A place with its name in the given language. Network errors or no translation:
// the place is returned unchanged (and will be retried next time).
export async function translateIfNeeded(place: Place, language: string): Promise<Place> {
  if (place.language === language) return place;
  try {
    const translated = await translatePlace(place, language);
    if (translated) {
      return { ...place, id: translated.id, name: translated.name, language };
    }
  } catch {
    // keep the old name
  }
  return place;
}

// Bring all history entries to the given language and save the result
export async function translateHistory(language: string): Promise<Place[]> {
  const history = await loadHistory();
  // Promise.all runs all translations in parallel and waits for all of them
  const translated = await Promise.all(
    history.map((city) => translateIfNeeded(city, language)),
  );
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(translated));
  return translated;
}

export async function removeFromHistory(city: Place): Promise<Place[]> {
  const updated = (await loadHistory()).filter((c) => !sameCity(c, city));
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return updated;
}
