import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { DaySlot } from "../api/openMeteo";
import { useI18n } from "../i18n/I18nProvider";
import { formatTemperature } from "../utils/format";
import { getWindColor } from "../utils/theme";
import { getWeatherIcon } from "../utils/weatherCodes";
import { WindArrow } from "./WindArrow";

// Props are the component's "input parameters", like function arguments.
// The card does not remember by itself whether it is open: the parent tells it (expanded)
// and gets notified about taps (onPress). So the parent can keep only one day open at a time.
type DayCardProps = {
  label: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  slots: DaySlot[];
  expanded: boolean;
  onPress: () => void;
};

// One forecast row: day | icon and description | min / max
// When expanded, a row of columns every 4 hours appears below it.
export function DayCard({
  label,
  weatherCode,
  tempMax,
  tempMin,
  slots,
  expanded,
  onPress,
}: DayCardProps) {
  const { t } = useI18n();
  // Daily forecast always uses the daytime icon
  const icon = getWeatherIcon(weatherCode, true);
  const text = t.weather[weatherCode] ?? t.unknownWeather;

  // --- Opening animation ---
  // progress goes 0 (closed) → 1 (open). Animated.Value is not React state: changing it
  // does not re-render the component, Animated updates the view directly on every frame.
  // useState with a function creates the value once, on the first render.
  const [progress] = useState(() => new Animated.Value(expanded ? 1 : 0));
  // Natural height of the details block, measured after it is laid out (see onLayout below)
  const [contentHeight, setContentHeight] = useState(0);

  // Every time "expanded" changes, animate progress towards 1 or 0 over 250 ms.
  // Easing.out(cubic): starts fast and slows down at the end, it feels natural.
  // useNativeDriver: false, because height cannot be animated on the native side.
  useEffect(() => {
    Animated.timing(progress, {
      toValue: expanded ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [expanded, progress]);

  // interpolate maps progress to other values: 0 → 0 px, 1 → full height
  const height = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, contentHeight],
  });
  // The open day is highlighted: its background fades in and the divider fades out.
  // interpolate also works with colors: it blends them for values between 0 and 1.
  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["rgba(255, 255, 255, 0)", "rgba(255, 255, 255, 0.12)"],
  });
  const borderBottomColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["rgba(255, 255, 255, 0.3)", "rgba(255, 255, 255, 0)"],
  });

  return (
    <Animated.View style={[styles.card, { backgroundColor, borderBottomColor }]}>
      <Pressable
        onPress={onPress}
        // the row fades a little while the finger is on it
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        // for screen readers: this is a button that opens or closes details
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <View style={styles.weather}>
          <Text style={styles.icon}>{icon}</Text>
          <Text style={styles.text} numberOfLines={1}>
            {text}
          </Text>
        </View>
        <Text style={styles.tempMin}>{formatTemperature(tempMin)}</Text>
        <Text style={styles.tempMax}>{formatTemperature(tempMax)}</Text>
      </Pressable>

      {/* The outer block has the animated height and cuts off what does not fit (overflow).
          The inner block is positioned absolutely, so it always keeps its natural height:
          we measure it once and animate the outer block up to that height. */}
      <Animated.View
        style={[styles.details, { height, opacity: progress }]}
        // a closed day's details are invisible: hide them from screen readers too
        importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
      >
        <View
          style={styles.detailsContent}
          onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}
        >
          <View style={styles.slots}>
            {slots.map((slot) => {
              const windColor = getWindColor(slot.windSpeed);
              return (
                // flex: 1 on every column: they share the width equally
                <View key={slot.time} style={styles.slot}>
                  <Text style={styles.slotTime}>{slot.time.slice(11, 16)}</Text>
                  <Text style={styles.slotIcon}>
                    {getWeatherIcon(slot.weatherCode, slot.isDay)}
                  </Text>
                  <Text style={styles.slotTemp}>
                    {formatTemperature(slot.temperature)}
                  </Text>
                  <WindArrow direction={slot.windDirection} color={windColor} />
                  <Text
                    style={[styles.slotWind, { color: windColor }]}
                    numberOfLines={1}
                  >
                    {t.windValue(Math.round(slot.windSpeed))}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    // Negative margin + the same padding: the card is 12 px wider on both sides, but its
    // content stays in place. So the highlight of the open day has some room around the text.
    marginHorizontal: -12,
    paddingHorizontal: 12,
    borderRadius: 12,
    // thin divider line between days (its color is animated, see above)
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  rowPressed: {
    opacity: 0.6,
  },
  label: {
    // fixed width so the icons line up in a column; fits "Thu, Dec 10" and "Sâm, 12 dec"
    width: 104,
    fontSize: 16,
    color: "white",
  },
  weather: {
    flex: 1, // takes all the space between the day and the temperatures
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    fontSize: 22,
    marginRight: 8,
  },
  text: {
    flexShrink: 1, // long text gets truncated with "…" instead of pushing the temperatures out
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.75)",
  },
  tempMin: {
    width: 44,
    textAlign: "right",
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.6)",
  },
  tempMax: {
    width: 44,
    textAlign: "right",
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
  details: {
    overflow: "hidden",
  },
  detailsContent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: 12,
  },
  slots: {
    flexDirection: "row",
    paddingTop: 4,
  },
  slot: {
    flex: 1,
    alignItems: "center",
  },
  slotTime: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.75)",
  },
  slotIcon: {
    fontSize: 20,
    marginVertical: 4,
  },
  slotTemp: {
    fontSize: 14,
    fontWeight: "600",
    color: "white",
    marginBottom: 6,
  },
  slotWind: {
    marginTop: 2,
    fontSize: 10,
  },
});
