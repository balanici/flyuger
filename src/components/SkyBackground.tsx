import { StyleSheet } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Sky, SKY_GRADIENTS } from "../utils/theme";

type SkyBackgroundProps = {
  sky: Sky;
};

type Star = { x: number; y: number; r: number; opacity: number };

// Star positions are computed once, when the module loads, and are the same on every start.
// Math.random() would move the stars on every render, so we use a tiny "pseudo-random"
// generator: the same seed always gives the same sequence of numbers.
function makeStars(count: number): Star[] {
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647; // classic Park–Miller generator
    return seed / 2147483647; // a number between 0 and 1
  };
  return Array.from({ length: count }, () => ({
    x: next() * 100, // percent of the width
    y: next() * 55, // only in the upper 55% of the screen, the sky is darker there
    r: 0.6 + next() * 1.1,
    opacity: 0.3 + next() * 0.6,
  }));
}

const STARS = makeStars(60);

// Full-screen gradient behind the content of the main screen.
// absoluteFill stretches it over the whole parent, including the areas under the status bar
// and the navigation bar, so they get the same colors.
export function SkyBackground({ sky }: SkyBackgroundProps) {
  const [top, middle, bottom] = SKY_GRADIENTS[sky];
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="0.5" stopColor={middle} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#sky)" />
      {sky === "clearNight" &&
        STARS.map((star, i) => (
          <Circle
            key={i} // the list never changes, so the index is a fine key
            cx={`${star.x}%`}
            cy={`${star.y}%`}
            r={star.r}
            fill="white"
            opacity={star.opacity}
          />
        ))}
    </Svg>
  );
}
