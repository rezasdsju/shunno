import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/theme/theme-provider";

export type AnswerVisualState = "default" | "selected" | "correct" | "incorrect";

type AnswerOptionProps = {
  index: number;
  text: string;
  state?: AnswerVisualState;
  onPress?: () => void;
  disabled?: boolean;
};

const LETTERS = ["A", "B", "C", "D", "E", "F"];

export function AnswerOption({
  index,
  text,
  state = "default",
  onPress,
  disabled = false,
}: AnswerOptionProps) {
  const { colors, radii } = useTheme();

  const palette = {
    default: { bg: colors.card, border: colors.cardBorder, fg: colors.text, badgeBg: colors.inputBackground, badgeFg: colors.textMuted },
    selected: { bg: colors.primarySoft, border: colors.primary, fg: colors.text, badgeBg: colors.primaryDeep, badgeFg: colors.onPrimary },
    correct: { bg: colors.successSoft, border: colors.success, fg: colors.text, badgeBg: colors.success, badgeFg: "#04130d" },
    incorrect: { bg: colors.dangerSoft, border: colors.danger, fg: colors.text, badgeBg: colors.danger, badgeFg: "#1b0408" },
  }[state];

  return (
    <Pressable
      accessibilityRole={onPress ? "radio" : undefined}
      accessibilityState={{ selected: state === "selected" || state === "correct" }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderRadius: radii.md,
          opacity: disabled && state === "default" ? 0.72 : pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={[styles.letter, { backgroundColor: palette.badgeBg, borderRadius: radii.sm }]}>
        <Text style={[styles.letterText, { color: palette.badgeFg }]}>{LETTERS[index] ?? index + 1}</Text>
      </View>
      <Text style={[styles.text, { color: palette.fg }]}>{text}</Text>
      {state === "correct" ? (
        <Ionicons name="checkmark-circle" size={21} color={colors.success} />
      ) : state === "incorrect" ? (
        <Ionicons name="close-circle" size={21} color={colors.danger} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderWidth: 1.2,
  },
  letter: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  letterText: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  text: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 21,
    fontWeight: "500",
  },
});
