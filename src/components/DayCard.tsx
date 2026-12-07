import { StyleSheet, Text, View } from "react-native";

import { useI18n } from "../i18n/I18nProvider";
import { formatTemperature } from "../utils/format";
import { getWeatherIcon } from "../utils/weatherCodes";

// Props are the component's "input parameters", like function arguments.
// Usage: <DayCard label="Tomorrow" weatherCode={3} tempMax={2} tempMin={-5} />
type DayCardProps = {
  label: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
};

// One forecast row: day | icon and description | min / max
export function DayCard({ label, weatherCode, tempMax, tempMin }: DayCardProps) {
  const { t } = useI18n();
  // Daily forecast always uses the daytime icon
  const icon = getWeatherIcon(weatherCode, true);
  const text = t.weather[weatherCode] ?? t.unknownWeather;

  return (
    <View style={styles.row}>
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
});
