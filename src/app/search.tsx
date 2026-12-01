import { router } from "expo-router";
import { useEffect, useState } from "react";

import { CitySearch } from "../components/CitySearch";
import { Place } from "../hooks/useCurrentLocation";
import { useI18n } from "../i18n/I18nProvider";
import {
  addToHistory,
  loadHistory,
  removeFromHistory,
  saveLastCity,
  translateHistory,
} from "../storage/cities";

// Search screen. The file name defines the route: src/app/search.tsx → "/search".
export default function SearchScreen() {
  const { language } = useI18n();
  const [history, setHistory] = useState<Place[]>([]);

  // When the screen opens: show the saved history right away, then bring names
  // saved in another language to the current one (this needs the network)
  useEffect(() => {
    loadHistory()
      .then((saved) => {
        setHistory(saved);
        return translateHistory(language);
      })
      .then(setHistory)
      .catch(() => {});
  }, [language]);

  function handleSelect(city: Place) {
    // Keep only the fields we need (a City from search has extra ones like country).
    // A city from search is named in the current language; a history entry knows its own.
    const place: Place = {
      name: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
      id: city.id,
      language: city.language ?? language,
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
        // optional params: undefined values are simply left out of the URL
        id: place.id !== undefined ? String(place.id) : undefined,
        language: place.language,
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

  // "Cancel" simply goes back, like the system Back button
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
