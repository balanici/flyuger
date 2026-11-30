import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Главный экран. Пока данные выдуманные — на этапе 2 подставим настоящие из Open-Meteo.
export default function Index() {
  return (
    // SafeAreaView — отступы, чтобы контент не залез под строку состояния и вырез камеры
    <SafeAreaView style={styles.screen}>
      {/* Верх: город */}
      <Text style={styles.city}>Москва</Text>

      {/* Центр: иконка, температура, описание */}
      <View style={styles.main}>
        <Text style={styles.icon}>☁️</Text>
        <Text style={styles.temperature}>−6°</Text>
        <Text style={styles.description}>Облачно</Text>
        <Text style={styles.feelsLike}>Ощущается как −11°</Text>
      </View>

      {/* Низ: три показателя в ряд */}
      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue}>3 м/с</Text>
          <Text style={styles.detailLabel}>Ветер</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue}>778 мм</Text>
          <Text style={styles.detailLabel}>Давление</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailValue}>80%</Text>
          <Text style={styles.detailLabel}>Влажность</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

// Стили похожи на CSS, но: имена в camelCase, числа без "px",
// и flexbox включён везде по умолчанию (направление — сверху вниз).
const styles = StyleSheet.create({
  screen: {
    flex: 1, // занять весь экран
    backgroundColor: "#3B82C4",
    paddingHorizontal: 24,
  },
  city: {
    marginTop: 24,
    fontSize: 28,
    fontWeight: "600",
    color: "white",
    textAlign: "center",
  },
  main: {
    flex: 1, // забирает всё свободное место между городом и показателями
    alignItems: "center", // по горизонтали — по центру
    justifyContent: "center", // по вертикали — по центру
  },
  icon: {
    fontSize: 80,
  },
  temperature: {
    fontSize: 96,
    fontWeight: "200",
    color: "white",
  },
  description: {
    fontSize: 24,
    color: "white",
  },
  feelsLike: {
    marginTop: 4,
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.75)",
  },
  details: {
    flexDirection: "row", // дети в ряд, а не столбиком
    justifyContent: "space-between",
    marginBottom: 32,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.15)", // полупрозрачная «карточка»
  },
  detailItem: {
    flex: 1, // три элемента делят ширину поровну
    alignItems: "center",
  },
  detailValue: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
  detailLabel: {
    marginTop: 4,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.75)",
  },
});
