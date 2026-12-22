import { ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

import { HourForecast } from "../api/openMeteo";
import { useI18n } from "../i18n/I18nProvider";
import { formatHourLabel, formatTemperature } from "../utils/format";
import { getWeatherIcon } from "../utils/weatherCodes";
import { WindArrow } from "./WindArrow";

// Every hour gets a column of the same width; the whole chart scrolls horizontally
const COLUMN_WIDTH = 56;

// Temperature chart area
const CHART_HEIGHT = 90;
const CHART_TOP = 22; // room above the highest point for its label
const CHART_BOTTOM = 10; // room below the lowest point for the dot

// Precipitation bars
const BAR_AREA_HEIGHT = 28;
const BAR_WIDTH = 20;

// From this speed (m/s) the wind is highlighted: it is already hard to hold an umbrella
const STRONG_WIND = 10;
const STRONG_WIND_COLOR = "#FFD166";

type HourlyChartProps = {
  hours: HourForecast[];
};

type Point = { x: number; y: number };

// Build an SVG path through the points as a smooth curve.
// Each segment is a cubic Bezier curve "C c1 c2 end". Both control points are put halfway
// between the neighbors horizontally, at the height of their own end. The curve then leaves
// and enters every point horizontally: no sharp corners, and it never overshoots
// above the maximum or below the minimum (what plain "smoothing" often does).
function smoothPath(points: Point[]): string {
  let d = `M ${points[0].x} ${points[0].y}`; // M = move the pen to the first point
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const midX = (prev.x + cur.x) / 2;
    d += ` C ${midX} ${prev.y} ${midX} ${cur.y} ${cur.x} ${cur.y}`;
  }
  return d;
}

// Hourly forecast: time and icon on top, temperature curve in the middle,
// chance of precipitation as bars, and wind (arrow + speed) at the bottom.
export function HourlyChart({ hours }: HourlyChartProps) {
  const { t } = useI18n();
  const width = hours.length * COLUMN_WIDTH;

  // --- Data → pixels ---
  // In SVG the y axis points DOWN: y = 0 is the top edge. So the warmest hour gets the
  // smallest y (top of the chart) and the coldest one the largest y (bottom).
  const temps = hours.map((h) => h.temperature);
  const min = Math.min(...temps); // "..." spreads the array into separate arguments
  const max = Math.max(...temps);
  const range = max - min || 1; // all hours equal → avoid division by zero
  const plotHeight = CHART_HEIGHT - CHART_TOP - CHART_BOTTOM;

  const points: Point[] = hours.map((h, i) => ({
    x: i * COLUMN_WIDTH + COLUMN_WIDTH / 2, // center of the column
    y: CHART_TOP + ((max - h.temperature) / range) * plotHeight,
  }));

  const linePath = smoothPath(points);
  // The filled area: the same curve, then down to the bottom edge, back left, and close (Z)
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x} ${CHART_HEIGHT} L ${points[0].x} ${CHART_HEIGHT} Z`;

  return (
    // Negative margin + padding: the chart scrolls to the screen edges (same trick as before)
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <View style={{ width }}>
        {/* Row of times and row of icons: plain Views, one per column */}
        <View style={styles.row}>
          {hours.map((h, i) => (
            <Text key={h.time} style={[styles.column, styles.time]}>
              {formatHourLabel(h.time, i, t)}
            </Text>
          ))}
        </View>
        <View style={styles.row}>
          {hours.map((h) => (
            <Text key={h.time} style={[styles.column, styles.icon]}>
              {getWeatherIcon(h.weatherCode, h.isDay)}
            </Text>
          ))}
        </View>

        {/* Temperature curve */}
        <Svg width={width} height={CHART_HEIGHT}>
          <Defs>
            {/* Vertical gradient (x stays, y goes 0 → 1): white at the top, transparent at the bottom */}
            <LinearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="white" stopOpacity={0.3} />
              <Stop offset="1" stopColor="white" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {/* Order matters: later elements are drawn on top of earlier ones */}
          <Path d={areaPath} fill="url(#tempFill)" />
          <Path d={linePath} stroke="white" strokeWidth={2} fill="none" />
          {points.map((p, i) => (
            <Circle key={hours[i].time} cx={p.x} cy={p.y} r={3} fill="white" />
          ))}
          {points.map((p, i) => (
            <SvgText
              key={hours[i].time}
              x={p.x}
              y={p.y - 9} // a bit above the dot
              fontSize={14}
              fontWeight="600"
              fill="white"
              textAnchor="middle" // x is the center of the text, not its left edge
            >
              {formatTemperature(hours[i].temperature)}
            </SvgText>
          ))}
        </Svg>

        {/* Chance of precipitation: bar height is proportional to the percentage */}
        <Svg width={width} height={BAR_AREA_HEIGHT}>
          {hours.map((h, i) => {
            const barHeight = (h.precipitationProbability / 100) * BAR_AREA_HEIGHT;
            return (
              <Rect
                key={h.time}
                x={i * COLUMN_WIDTH + (COLUMN_WIDTH - BAR_WIDTH) / 2}
                y={BAR_AREA_HEIGHT - barHeight} // bars grow up from the bottom edge
                width={BAR_WIDTH}
                height={barHeight}
                rx={3} // rounded corners
                fill="#9FD3FF"
                opacity={0.8}
              />
            );
          })}
        </Svg>
        <View style={styles.row}>
          {hours.map((h) => (
            <Text key={h.time} style={[styles.column, styles.precipitation]}>
              {/* Empty when there is no chance of rain: less noise */}
              {h.precipitationProbability > 0 ? `${h.precipitationProbability}%` : ""}
            </Text>
          ))}
        </View>

        {/* Wind: arrow shows where it blows, number is the speed */}
        <View style={styles.row}>
          {hours.map((h) => {
            const color = h.windSpeed >= STRONG_WIND ? STRONG_WIND_COLOR : "rgba(255, 255, 255, 0.75)";
            return (
              <View key={h.time} style={[styles.column, styles.wind]}>
                <WindArrow direction={h.windDirection} color={color} />
                <Text style={[styles.windSpeed, { color }]}>{t.windValue(Math.round(h.windSpeed))}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    marginHorizontal: -24,
  },
  content: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255, 255, 255, 0.3)",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255, 255, 255, 0.3)",
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  row: {
    flexDirection: "row",
  },
  column: {
    width: COLUMN_WIDTH,
    textAlign: "center",
  },
  time: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.75)",
  },
  icon: {
    fontSize: 22,
    marginVertical: 6,
  },
  precipitation: {
    marginTop: 2,
    fontSize: 11,
    color: "#9FD3FF",
  },
  wind: {
    alignItems: "center",
    marginTop: 8,
  },
  windSpeed: {
    marginTop: 2,
    fontSize: 11,
  },
});
