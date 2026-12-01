import { router } from "expo-router";
import { useEffect, useState } from "react";

import { CitySearch } from "../components/CitySearch";
import { Place } from "../hooks/useCurrentLocation";
import {
  addToHistory,
  loadHistory,
  removeFromHistory,
  saveLastCity,
} from "../storage/cities";

// Search screen. The file name defines the route: src/app/search.tsx → "/search".
export default function SearchScreen() {
  const [history, setHistory] = useState<Place[]>([]);

  // Read the history from storage when the screen opens
  useEffect(() => {
    loadHistory().then(setHistory);
  }, []);

  function handleSelect(city: Place) {
    // Keep only the fields we need (a City from search has extra ones like country)
    const place: Place = {
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
    };

    // Save in the background: we don't wait for it before closing the screen.
    // catch() so a storage failure doesn't become an unhandled error.
    saveLastCity(place).catch(() => {});
    addToHistory(place).catch(() => {});

    // Go back to the main screen (closing this one) and hand it the picked city.
    // dismissTo returns to the existing "/" screen instead of opening a second copy.
    router.dismissTo({
      pathname: "/",
      params: {
        name: place.name,
        latitude: String(place.latitude),
        longitude: String(place.longitude),
      },
    });
  }

  // Back to the main screen showing the current location; remember that choice too
  function handleSelectMyLocation() {
    saveLastCity(null).catch(() => {});
    router.dismissTo({ pathname: "/", params: { myLocation: "1" } });
  }

  function handleRemove(city: Place) {
    removeFromHistory(city)
      .then(setHistory)
      .catch(() => {});
  }

  // "Отмена" simply goes back, like the system Back button
  return (
    <CitySearch
      history={history}
      onSelect={handleSelect}
      onRemoveFromHistory={handleRemove}
      onCancel={() => router.back()}
      onSelectMyLocation={handleSelectMyLocation}
    />
  );
}
