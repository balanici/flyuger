import { StyleSheet, Text, View } from "react-native";

import { formatTemperature } from "../utils/format";
import { getWeatherInfo } from "../utils/weatherCodes";

type HourCardProps = {
  label: string; // "Сейчас" или "14:00"
  weatherCode: number;
  isDay: boolean;
  temperature: number;
};

// Карточка одного часа: время, иконка, температура — столбиком
export function HourCard({ label, weatherCode, isDay, temperature }: HourCardProps) {
  // В отличие от прогноза по дням, здесь ночные часы получают ночные иконки
  const info = getWeatherInfo(weatherCode, isDay);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.icon}>{info.icon}</Text>
      <Text style={styles.temperature}>{formatTemperature(temperature)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 64,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
  },
  label: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.75)",
  },
  icon: {
    fontSize: 24,
    marginVertical: 8,
  },
  temperature: {
    fontSize: 16,
    fontWeight: "600",
    color: "white",
  },
});
