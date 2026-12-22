import Svg, { Path } from "react-native-svg";

type WindArrowProps = {
  direction: number; // degrees, as Open-Meteo gives it: where the wind blows FROM (0 = north, 90 = east)
  size?: number;
  color?: string;
};

// Arrow that shows where the wind blows TO.
// The shape is drawn pointing up (north) in a 24×24 box. Meteorologists give the direction
// the wind comes FROM, so we add 180°: a north wind (0°) blows south and the arrow points down.
export function WindArrow({ direction, size = 14, color = "white" }: WindArrowProps) {
  const angle = (direction + 180) % 360;
  return (
    // viewBox: we draw in 24×24 "units", and SVG scales them to any size
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        // Arrowhead with a notch at the bottom: top point → right corner → notch → left corner
        d="M 12 2 L 20 21 L 12 16 L 4 21 Z"
        fill={color}
        // rotate(angle cx cy): turn around the center of the box, not around the corner (0, 0)
        transform={`rotate(${angle} 12 12)`}
      />
    </Svg>
  );
}
