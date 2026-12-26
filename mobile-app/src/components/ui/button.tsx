import type { ComponentProps } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useAnimatedValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme/theme-provider";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ComponentProps<typeof Ionicons>["name"];
  iconRight?: ComponentProps<typeof Ionicons>["name"];
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const { colors, radii } = useTheme();
  const scale = useAnimatedValue(1);
  const isDisabled = disabled || loading;

  const palette = {
    primary: { bg: colors.primaryDeep, fg: colors.onPrimary, border: "transparent" },
    secondary: { bg: colors.primarySoft, fg: colors.primary, border: "transparent" },
    outline: { bg: "transparent", fg: colors.text, border: colors.border },
    ghost: { bg: "transparent", fg: colors.textMuted, border: "transparent" },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: "transparent" },
  }[variant];

  const dimensions = {
    sm: { height: 38, paddingHorizontal: 14, fontSize: 13 },
    md: { height: 46, paddingHorizontal: 18, fontSize: 14.5 },
    lg: { height: 52, paddingHorizontal: 22, fontSize: 15.5 },
  }[size];

  const animate = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      damping: 18,
      stiffness: 280,
      mass: 0.5,
    }).start();
  };

  const handlePress = () => {
    if (isDisabled) {
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    onPress?.();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, fullWidth && styles.fullWidth, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        disabled={isDisabled}
        onPress={handlePress}
        onPressIn={() => animate(0.97)}
        onPressOut={() => animate(1)}
        style={[
          styles.button,
          {
            height: dimensions.height,
            paddingHorizontal: dimensions.paddingHorizontal,
            backgroundColor: palette.bg,
            borderColor: palette.border,
            borderWidth: palette.border === "transparent" ? 0 : StyleSheet.hairlineWidth,
            borderRadius: radii.md,
            opacity: isDisabled ? 0.55 : 1,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={palette.fg} />
        ) : icon ? (
          <Ionicons name={icon} size={dimensions.fontSize + 3} color={palette.fg} />
        ) : null}
        <Text style={[styles.label, { color: palette.fg, fontSize: dimensions.fontSize }]}>
          {label}
        </Text>
        {!loading && iconRight ? (
          <Ionicons name={iconRight} size={dimensions.fontSize + 3} color={palette.fg} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    alignSelf: "stretch",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  label: {
    fontWeight: "700",
    letterSpacing: 0.1,
  },
});
