# Flyuger (Флюгер)

A simple weather forecast app for Android, built with React Native and Expo while learning
the framework step by step (see [plan.md](plan.md), in Russian).

- Current weather, 24-hour temperature chart with chance of precipitation, 7-day forecast
- Weather for the current location (approximate) or any city via search; recent cities
- Russian, English and Romanian; no ads, no sign-up, no analytics

Weather data: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
Privacy policy: <https://balanici.github.io/flyuger/privacy.html>

## Stack

Expo SDK 58, React Native, TypeScript, Expo Router, react-native-svg,
expo-location, expo-localization, AsyncStorage.

## Development

```bash
npm install
npx expo start        # open in Expo Go on the phone
npx tsc --noEmit      # typecheck
npx expo lint         # lint
```

## Builds

Cloud builds with [EAS](https://docs.expo.dev/build/introduction/):

```bash
npx eas-cli@latest build -p android --profile preview      # installable APK
npx eas-cli@latest build -p android --profile production   # AAB for Google Play
```

Local release build: `npx expo prebuild --platform android`, then
`cd android && ./gradlew assembleRelease`. The `android/` folder is generated
from `app.json` and is not committed.

## Project layout

- `src/app/` — screens (Expo Router)
- `src/components/` — UI components
- `src/api/` — Open-Meteo forecast and geocoding requests
- `src/hooks/`, `src/storage/`, `src/i18n/`, `src/utils/`
- `docs/` — GitHub Pages site (privacy policy)
- `scripts/make_icons.py` — generates the app icon and splash images
