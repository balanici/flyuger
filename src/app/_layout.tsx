import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

// Root layout: the "frame" around all screens of the app.
// Stack is stack navigation (screens pushed on top of each other like cards).
export default function RootLayout() {
  return (
    <>
      {/* Light status bar icons (clock, battery) on the blue background */}
      <StatusBar style="light" />
      {/* headerShown: false hides the default header with the screen title */}
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
