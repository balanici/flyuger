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
