// City search via the Open-Meteo Geocoding API.
// Docs: https://open-meteo.com/en/docs/geocoding-api
import { LANGUAGES } from "../i18n/translations";

export type City = {
  id: number; // geocoding id: lets us fetch the same city later in another language
  name: string;
  latitude: number;
  longitude: number;
  country?: string; // "?" means the field may be missing
  admin1?: string; // region / state
};

type GeocodingResponse = {
  // When nothing is found, the server omits "results" entirely
  results?: City[];
};

// language: in which language to return city and country names ("ru", "en", "ro").
// signal lets the caller cancel the request (e.g. when the user keeps typing)
export async function searchCities(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<City[]> {
  const params = new URLSearchParams({
    name: query,
    count: "10",
    language,
  });

  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data: GeocodingResponse = await response.json();
  return data.results ?? [];
}

// Approximate distance between two points on Earth in km (haversine formula)
function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

// Of the found cities, the one closest to the coordinates, but not farther than 50 km
// (the same name far away is a different place). null if there is none.
function nearestCity(cities: City[], latitude: number, longitude: number): City | null {
  const MAX_DISTANCE_KM = 50;
  let best: City | null = null;
  let bestDistance = Infinity;
  for (const city of cities) {
    const d = distanceKm(latitude, longitude, city.latitude, city.longitude);
    if (d < bestDistance) {
      best = city;
      bestDistance = d;
    }
  }
  return bestDistance <= MAX_DISTANCE_KM ? best : null;
}

// The phone names places in the system language (e.g. "Chișinău" on a Romanian phone).
// To keep names in the same language as the app UI, look the name up in Open-Meteo
// in that language and take the match closest to our coordinates.
// Returns null if nothing suitable is found.
export async function localizeCityName(
  localName: string,
  latitude: number,
  longitude: number,
  language: string,
): Promise<string | null> {
  const cities = await searchCities(localName, language);
  return nearestCity(cities, latitude, longitude)?.name ?? null;
}

// One city by its geocoding id, with names in the given language. null if not found.
export async function getCityById(id: number, language: string): Promise<City | null> {
  const params = new URLSearchParams({ id: String(id), language });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/get?${params}`);
  return response.ok ? ((await response.json()) as City) : null;
}

type PlaceToTranslate = { id?: number; name: string; latitude: number; longitude: number };

// Name of a saved place in another language.
// Search only matches names in the language of the request ("Лондон" isn't found
// with language=en), so we go through the city id: id → city in the new language.
// Places saved before ids were stored have no id: find it once by name, trying every
// supported language. Returns the id too, so the caller can save it. null if not found.
export async function translatePlace(
  place: PlaceToTranslate,
  language: string,
): Promise<{ id: number; name: string } | null> {
  let id = place.id;
  if (id === undefined) {
    for (const { code } of LANGUAGES) {
      const found = nearestCity(
        await searchCities(place.name, code),
        place.latitude,
        place.longitude,
      );
      if (found) {
        id = found.id;
        break;
      }
    }
  }
  if (id === undefined) return null;

  const city = await getCityById(id, language);
  return city ? { id, name: city.name } : null;
}
