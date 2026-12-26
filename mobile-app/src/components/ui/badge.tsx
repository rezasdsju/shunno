import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";

type BadgeTone = "primary" | "success" | "warning" | "danger" | "neutral" | "accent";

type BadgeProps = {
  label: string;
  tone?: BadgeTone;
  icon?: string;
};

export function Badge({ label, tone = "primary" }: BadgeProps) {
  const { colors, radii } = useTheme();
  const palette = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    accent: { bg: colors.accentSoft, fg: colors.accent },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    neutral: { bg: colors.inputBackground, fg: colors.textMuted },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg, borderRadius: radii.pill }]}>
      <Text style={[styles.text, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  text: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
