import { Image, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@/theme/theme-provider";
import { initialsOf } from "@/lib/format";

export function Avatar({
  name,
  uri,
  size = 44,
}: {
  name?: string | null;
  uri?: string | null;
  size?: number;
}) {
  const { colors } = useTheme();
  const radius = size * 0.34;
  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: radius, backgroundColor: colors.inputBackground }}
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: colors.primaryDeep,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={[styles.initials, { color: colors.onPrimary, fontSize: size * 0.36 }]}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  initials: {
    fontWeight: "800",
  },
});
