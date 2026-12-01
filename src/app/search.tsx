import { router } from "expo-router";

import { City } from "../api/geocoding";
import { CitySearch } from "../components/CitySearch";

// Search screen. The file name defines the route: src/app/search.tsx → "/search".
export default function SearchScreen() {
  function handleSelect(city: City) {
    // Go back to the main screen (closing this one) and hand it the picked city.
    // dismissTo returns to the existing "/" screen instead of opening a second copy.
    router.dismissTo({
      pathname: "/",
      params: {
        name: city.name,
        latitude: String(city.latitude),
        longitude: String(city.longitude),
      },
    });
  }

  // Back to the main screen without params: it shows the current location again
  function handleSelectMyLocation() {
    router.dismissTo({ pathname: "/", params: {} });
  }

  // "Отмена" simply goes back, like the system Back button
  return (
    <CitySearch
      onSelect={handleSelect}
      onCancel={() => router.back()}
      onSelectMyLocation={handleSelectMyLocation}
    />
  );
}
