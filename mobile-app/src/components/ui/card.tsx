import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTheme } from "@/theme/theme-provider";

type CardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
  elevated?: boolean;
  accessibilityLabel?: string;
};

export function Card({
  children,
  style,
  onPress,
  padded = true,
  elevated = false,
  accessibilityLabel,
}: CardProps) {
  const { colors, radii, mode } = useTheme();
  const baseStyle: StyleProp<ViewStyle> = [
    styles.card,
    {
      backgroundColor: elevated ? colors.cardElevated : colors.card,
      borderColor: colors.cardBorder,
      borderRadius: radii.lg,
      padding: padded ? 16 : 0,
      shadowColor: colors.shadow,
      shadowOpacity: mode === "dark" ? 0.22 : 0.08,
    },
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [baseStyle, pressed && { opacity: 0.86, transform: [{ scale: 0.995 }] }]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={baseStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
});
