import { StyleSheet, Text, View } from "react-native";

import { formatTemperature } from "../utils/format";
import { getWeatherInfo } from "../utils/weatherCodes";

// Props — «входные параметры» компонента, как аргументы у функции.
// Использование: <DayCard label="Завтра" weatherCode={3} tempMax={2} tempMin={-5} />
type DayCardProps = {
  label: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
};

// Одна строка прогноза: день | иконка и описание | мин / макс
export function DayCard({ label, weatherCode, tempMax, tempMin }: DayCardProps) {
  // В дневном прогнозе всегда дневная иконка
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
    // тонкая линия-разделитель между днями
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.3)",
  },
  label: {
    width: 90, // фиксированная ширина, чтобы иконки выстроились в колонку
    fontSize: 16,
    color: "white",
  },
  weather: {
    flex: 1, // забирает всё место между днём и температурами
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    fontSize: 22,
    marginRight: 8,
  },
  text: {
    flexShrink: 1, // длинный текст обрежется «…», а не вытолкнет температуры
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
