import * as Location from "expo-location";
import { useEffect, useState } from "react";

import { localizeCityName } from "../api/geocoding";

export type Place = {
  name: string;
  latitude: number;
  longitude: number;
};

// Three possible states: still detecting, found, or unavailable (no permission, GPS off, ...)
export type LocationState =
  | { status: "loading" }
  | { status: "ready"; place: Place }
  | { status: "unavailable"; reason: string };

// A custom hook: a function whose name starts with "use" and which uses other hooks inside.
// It hides all the location logic, so a screen just calls useCurrentLocation().
export function useCurrentLocation(): LocationState {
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
            setState({ status: "unavailable", reason: "Нет доступа к геолокации" });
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
        //    If it fails, we still show the weather, just with a generic name.
        let name = "Моё местоположение";
        try {
          const [address] = await Location.reverseGeocodeAsync({ latitude, longitude });
          const localName = address?.city ?? address?.subregion ?? address?.region;
          if (localName) {
            // 4. The phone answers in the system language; translate the name
            //    via Open-Meteo, falling back to the phone's version
            name =
              (await localizeCityName(localName, latitude, longitude)) ?? localName;
          }
        } catch {
          // keep the generic name
        }

        if (!cancelled) {
          setState({ status: "ready", place: { name, latitude, longitude } });
        }
      } catch {
        // e.g. location services are turned off in the phone settings
        if (!cancelled) {
          setState({ status: "unavailable", reason: "Не удалось определить местоположение" });
        }
      }
    }

    detect();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
