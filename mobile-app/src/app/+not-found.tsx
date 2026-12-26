import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { useI18n } from "@/i18n/i18n-provider";
import { useTheme } from "@/theme/theme-provider";

export default function NotFoundScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { colors } = useTheme();

  return (
    <Screen scroll={false} padded={false}>
      <View style={styles.center}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="compass-outline" size={38} color={colors.primary} />
        </View>
        <Text style={[styles.code, { color: colors.primary }]}>404</Text>
        <Text style={[styles.title, { color: colors.text }]}>{t("notFound.title")}</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {t("notFound.subtitle")}
        </Text>
        <Button
          label={t("notFound.home")}
          icon="home-outline"
          size="lg"
          onPress={() => router.replace("/")}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 28,
  },
  iconWrap: {
    width: 84,
    height: 84,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  code: {
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 8,
    maxWidth: 300,
  },
});
