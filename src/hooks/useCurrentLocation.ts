import * as Location from "expo-location";
import { useEffect, useState } from "react";

import { localizeCityName } from "../api/geocoding";

export type Place = {
  name: string; // "" = no name known (the UI shows "My location" instead)
  latitude: number;
  longitude: number;
  id?: number; // geocoding id, if the place came from search (used to translate the name)
  language?: string; // language the name is in
};

// Three possible states: still detecting, found, or unavailable (no permission, GPS off, ...)
export type LocationState =
  | { status: "loading" }
  | { status: "ready"; place: Place }
  // reason is a code, the UI turns it into text in the current language
  | { status: "unavailable"; reason: "denied" | "failed" };

// A custom hook: a function whose name starts with "use" and which uses other hooks inside.
// It hides all the location logic, so a screen just calls useCurrentLocation(language).
// language: in which language to name the city; when it changes, the hook runs again.
export function useCurrentLocation(language: string): LocationState {
  const [state, setState] = useState<LocationState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    // useEffect itself can't be async, so we define an async function and call it right away
    async function detect() {
      try {
        // 1. Ask for permission. Android shows the system dialog the first time;
        //    after that it remembers the answer and returns it immediately.
        const permission = await Location.requestForegroundPermissionsAsync();
        if (permission.status !== "granted") {
          if (!cancelled) {
            setState({ status: "unavailable", reason: "denied" });
          }
          return;
        }

        // 2. Coordinates. A recent cached position is instant; GPS can take a few seconds.
        //    City-level accuracy is enough for weather, so "Balanced" (saves battery) is fine.
        const position =
          (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 })) ??
          (await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }));
        const { latitude, longitude } = position.coords;

        // 3. Coordinates → city name ("reverse geocoding", done by the phone itself).
        //    If it fails, we still show the weather, just without a name.
        let name = "";
        try {
          const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
          const localName = address?.city ?? address?.subregion ?? address?.region;
          if (localName) {
            // 4. The phone answers in the system language; translate the name
            //    into the app language via Open-Meteo, falling back to the phone's version
            name =
              (await localizeCityName(localName, latitude, longitude, language)) ??
              localName;
          }
        } catch {
          // keep the empty name
        }

        if (!cancelled) {
          setState({ status: "ready", place: { name, latitude, longitude } });
        }
      } catch {
        // e.g. location services are turned off in the phone settings
        if (!cancelled) {
          setState({ status: "unavailable", reason: "failed" });
        }
      }
    }

    detect();

    return () => {
      cancelled = true;
    };
  }, [language]);

  return state;
}
