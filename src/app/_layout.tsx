import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

// Корневой layout: «рамка» вокруг всех экранов приложения.
// Stack — навигация стопкой экранов (как карточки, одна поверх другой).
export default function RootLayout() {
  return (
    <>
      {/* Светлые значки в строке состояния (часы, батарея) — на синем фоне */}
      <StatusBar style="light" />
      {/* headerShown: false — прячем стандартную шапку с названием экрана */}
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
