// City search via the Open-Meteo Geocoding API.
// Docs: https://open-meteo.com/en/docs/geocoding-api

export type City = {
  id: number;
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

// signal lets the caller cancel the request (e.g. when the user keeps typing)
export async function searchCities(
  query: string,
  signal?: AbortSignal,
): Promise<City[]> {
  const params = new URLSearchParams({
    name: query,
    count: "10",
    language: "ru", // city and country names in Russian
  });

  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Сервер ответил ${response.status}`);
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

// The phone names places in the system language (e.g. "Chișinău" on a Romanian phone).
// To keep names in the same language as the rest of the app, look the name up in
// Open-Meteo (which answers in Russian) and take the match closest to our coordinates.
// Returns null if nothing suitable is found.
// TODO: when the app gets i18n, pass the UI language instead of the hardcoded "ru".
export async function localizeCityName(
  localName: string,
  latitude: number,
  longitude: number,
): Promise<string | null> {
  const cities = await searchCities(localName);
  const MAX_DISTANCE_KM = 50; // same name far away is a different place

  let best: City | null = null;
  let bestDistance = Infinity;
  for (const city of cities) {
    const d = distanceKm(latitude, longitude, city.latitude, city.longitude);
    if (d < bestDistance) {
      best = city;
      bestDistance = d;
    }
  }
  return best && bestDistance <= MAX_DISTANCE_KM ? best.name : null;
}
