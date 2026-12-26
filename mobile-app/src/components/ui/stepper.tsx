import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme/theme-provider";

type StepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hint?: string;
  onChange: (next: number) => void;
};

export function Stepper({ label, value, min, max, step = 1, suffix, hint, onChange }: StepperProps) {
  const { colors, radii } = useTheme();

  const adjust = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) {
      return;
    }
    void Haptics.selectionAsync().catch(() => undefined);
    onChange(next);
  };

  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.row,
          {
            backgroundColor: colors.inputBackground,
            borderColor: colors.border,
            borderRadius: radii.md,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          disabled={!canDecrease}
          onPress={() => adjust(-step)}
          style={[styles.stepButton, { opacity: canDecrease ? 1 : 0.35 }]}
        >
          <Ionicons name="remove" size={20} color={colors.text} />
        </Pressable>
        <View style={styles.valueWrap}>
          <Text style={[styles.value, { color: colors.text }]}>
            {value}
            {suffix ? ` ${suffix}` : ""}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          disabled={!canIncrease}
          onPress={() => adjust(step)}
          style={[styles.stepButton, { opacity: canIncrease ? 1 : 0.35 }]}
        >
          <Ionicons name="add" size={20} color={colors.text} />
        </Pressable>
      </View>
      {hint ? <Text style={[styles.hint, { color: colors.textFaint }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
  row: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  stepButton: {
    width: 52,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  valueWrap: {
    flex: 1,
    alignItems: "center",
  },
  value: {
    fontSize: 15,
    fontWeight: "800",
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
  },
});
