import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const { colors, radii } = useTheme();
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { backgroundColor: colors.inputBackground, borderRadius: radii.pill }]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            backgroundColor: color ?? colors.primary,
            borderRadius: radii.pill,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
});
