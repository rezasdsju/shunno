import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/ui/screen";
import { AppHeader } from "@/components/ui/app-header";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import { authClient } from "@/lib/auth-client";
import { GOOGLE_AUTH_ENABLED } from "@/lib/config";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { showToast } = useToast();
  const { colors, radii } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const handleLogin = async () => {
    if (submitting) {
      return;
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError(t("auth.emailInvalid"));
      return;
    }
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await authClient.signIn.email({ email: trimmedEmail, password });
      if (result.error) {
        setError(result.error.message || t("auth.authError"));
        return;
      }
      showToast(t("auth.signInSuccess"), "success");
      router.replace("/");
    } catch {
      setError(t("auth.authError"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    if (!GOOGLE_AUTH_ENABLED) {
      showToast(t("auth.googleUnavailable"), "info");
      return;
    }
    if (googleSubmitting) {
      return;
    }
    setError(null);
    setGoogleSubmitting(true);
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
      if (result.error) {
        setError(result.error.message || t("auth.authError"));
      } else {
        router.replace("/");
      }
    } catch {
      setError(t("auth.authError"));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <Screen keyboardAvoiding edges={["top", "bottom"]}>
      <AppHeader
        title={t("auth.loginTitle")}
        subtitle={t("auth.loginSubtitle")}
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      />

      <Card style={styles.card}>
        <View style={styles.form}>
          <TextField
            label={t("common.email")}
            value={email}
            onChangeText={setEmail}
            placeholder={t("auth.emailPlaceholder")}
            icon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <TextField
            label={t("common.password")}
            value={password}
            onChangeText={setPassword}
            placeholder={t("auth.passwordPlaceholder")}
            icon="lock-closed-outline"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void handleLogin()}
          />
          {error ? (
            <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: radii.md }]}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}
          <Button
            label={submitting ? t("auth.signingIn") : t("common.signIn")}
            onPress={() => void handleLogin()}
            loading={submitting}
            size="lg"
            fullWidth
            icon="log-in-outline"
          />
          {GOOGLE_AUTH_ENABLED ? (
            <>
              <View style={styles.orRow}>
                <View style={[styles.orLine, { backgroundColor: colors.border }]} />
                <Text style={[styles.orText, { color: colors.textFaint }]}>{t("common.or")}</Text>
                <View style={[styles.orLine, { backgroundColor: colors.border }]} />
              </View>
              <Button
                label={t("auth.google")}
                onPress={() => void handleGoogle()}
                loading={googleSubmitting}
                variant="outline"
                size="lg"
                fullWidth
                icon="logo-google"
              />
            </>
          ) : null}
        </View>
      </Card>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: colors.textMuted }]}>{t("auth.noAccount")}</Text>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => router.replace("/auth/register")}
        >
          <Text style={[styles.link, { color: colors.primary }]}>{t("common.register")}</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 6,
  },
  form: {
    gap: 16,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  orText: {
    fontSize: 12,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 8,
  },
  footerText: {
    fontSize: 13.5,
  },
  link: {
    fontSize: 13.5,
    fontWeight: "800",
  },
});
