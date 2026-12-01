import { StyleSheet, Text, View } from "react-native";

import { formatTemperature } from "../utils/format";
import { getWeatherInfo } from "../utils/weatherCodes";

// Props are the component's "input parameters", like function arguments.
// Usage: <DayCard label="Завтра" weatherCode={3} tempMax={2} tempMin={-5} />
type DayCardProps = {
  label: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
};

// One forecast row: day | icon and description | min / max
export function DayCard({ label, weatherCode, tempMax, tempMin }: DayCardProps) {
  // Daily forecast always uses the daytime icon
  const info = getWeatherInfo(weatherCode, true);

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.weather}>
        <Text style={styles.icon}>{info.icon}</Text>
        <Text style={styles.text} numberOfLines={1}>
          {info.text}
        </Text>
      </View>
      <Text style={styles.tempMin}>{formatTemperature(tempMin)}</Text>
      <Text style={styles.tempMax}>{formatTemperature(tempMax)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    // thin divider line between days
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.3)",
  },
  label: {
    width: 90, // fixed width so the icons line up in a column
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
});
