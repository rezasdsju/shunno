import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { AppHeader } from "@/components/ui/app-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Screen } from "@/components/ui/screen";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";
import { TextField } from "@/components/ui/text-field";
import { useI18n } from "@/i18n/i18n-provider";
import type { Language } from "@/i18n/types";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import type { ThemeMode } from "@/theme/tokens";
import { useAppSession } from "@/lib/session";
import { authClient } from "@/lib/auth-client";
import {
  fetchProfile,
  saveProfile,
  uploadProfileImage,
} from "@/lib/api/authed";
import { fetchPublicClasses } from "@/lib/api/public";
import { toApiErrorMessage } from "@/lib/api/http";
import type { ProfileView, PublicClass } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

export default function ProfileScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useI18n();
  const { showToast } = useToast();
  const { colors, mode, setMode } = useTheme();
  const { user, role, isPending, refetch } = useAppSession();
  const signedIn = Boolean(user);
  const isAdmin = signedIn && role === "admin";

  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [classes, setClasses] = useState<PublicClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [classId, setClassId] = useState("");
  const [institution, setInstitution] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!signedIn) {
      return;
    }
    let active = true;
    Promise.all([
      fetchProfile(),
      fetchPublicClasses({ page: 1, limit: 100 }).catch(() => null),
    ])
      .then(([profileResult, classesResult]) => {
        if (!active) {
          return;
        }
        setProfile(profileResult);
        setName(profileResult.name);
        setImage(profileResult.image ?? "");
        setClassId(profileResult.classId ?? "");
        setInstitution(profileResult.institution);
        setPhone(profileResult.phone);
        setBio(profileResult.bio);
        setLoadError(null);
        if (classesResult) {
          setClasses(classesResult.data);
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        setLoadError(toApiErrorMessage(error, t("profile.loadError")));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey, signedIn, t]);

  const classOptions = useMemo<SelectOption[]>(
    () =>
      classes.map((item) => ({
        value: item.id,
        label: item.name,
        subtitle: item.code,
      })),
    [classes],
  );

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }, [router]);

  const pickImage = async () => {
    if (uploading) {
      return;
    }
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast(t("profile.saveError"), "error");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || result.assets.length === 0) {
      return;
    }
    const asset = result.assets[0];
    if (!asset) {
      return;
    }
    setUploading(true);
    try {
      const url = await uploadProfileImage(
        asset.uri,
        asset.fileName ?? "avatar.jpg",
        asset.mimeType ?? "image/jpeg",
      );
      setImage(url);
      showToast(t("profile.saveSuccess"), "info");
    } catch (error: unknown) {
      showToast(toApiErrorMessage(error, t("profile.saveError")), "error");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (saving) {
      return;
    }
    const trimmedName = name.trim();
    if (trimmedName.length < 1) {
      setSaveError(t("profile.nameRequired"));
      return;
    }
    setSaveError(null);
    setSaving(true);
    try {
      const updated = await saveProfile({
        name: trimmedName,
        image: image.trim() || null,
        classId: classId || null,
        institution: institution.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      });
      setProfile(updated);
      setImage(updated.image ?? "");
      void refetch();
      showToast(t("profile.saveSuccess"), "success");
    } catch (error: unknown) {
      setSaveError(toApiErrorMessage(error, t("profile.saveError")));
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(t("common.signOutTitle"), t("common.signOutMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.signOut"),
        style: "destructive",
        onPress: () => {
          if (signingOut) {
            return;
          }
          setSigningOut(true);
          authClient
            .signOut()
            .catch(() => undefined)
            .finally(() => {
              setSigningOut(false);
              router.replace("/");
            });
        },
      },
    ]);
  };

  if (isPending) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("profile.title")} onBack={goBack} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (!signedIn) {
    return (
      <Screen>
        <AppHeader title={t("profile.title")} subtitle={t("profile.subtitle")} onBack={goBack} />
        <EmptyState
          icon="person-circle-outline"
          title={t("common.authRequiredTitle")}
          description={t("common.authRequiredDesc")}
          actionLabel={t("common.signIn")}
          onAction={() => router.push("/auth/login")}
        />
      </Screen>
    );
  }

  if (loading && !profile) {
    return (
      <Screen scroll={false}>
        <AppHeader title={t("profile.title")} onBack={goBack} />
        <LoadingState label={t("common.loading")} />
      </Screen>
    );
  }

  if (loadError && !profile) {
    return (
      <Screen>
        <AppHeader title={t("profile.title")} onBack={goBack} />
        <ErrorState
          message={loadError}
          retryLabel={t("common.retry")}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setReloadKey((key) => key + 1);
          }}
        />
      </Screen>
    );
  }

  const displayName = profile?.name ?? user?.name ?? "";
  const displayImage = image.trim() || null;
  const shortcuts: {
    icon: React.ComponentProps<typeof Ionicons>["name"];
    label: string;
    onPress: () => void;
  }[] = [
    { icon: "notifications-outline", label: t("common.notifications"), onPress: () => router.push("/notifications") },
    { icon: "search-outline", label: t("common.search"), onPress: () => router.push("/search") },
    { icon: "sparkles-outline", label: t("common.ai"), onPress: () => router.push("/ai") },
  ];
  if (isAdmin) {
    shortcuts.unshift({
      icon: "shield-checkmark-outline",
      label: t("admin.title"),
      onPress: () => router.push("/admin"),
    });
  }

  return (
    <Screen keyboardAvoiding>
      <AppHeader title={t("profile.title")} subtitle={t("profile.subtitle")} onBack={goBack} />

      <Card style={{ gap: 14 }}>
        <View style={styles.identityRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("profile.changePhoto")}
            onPress={() => void pickImage()}
            style={styles.avatarWrap}
          >
            <Avatar name={displayName} uri={displayImage} size={72} />
            <View
              style={[
                styles.cameraBadge,
                { backgroundColor: colors.primaryDeep, borderColor: colors.card },
              ]}
            >
              <Ionicons name="camera" size={13} color={colors.onPrimary} />
            </View>
          </Pressable>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={[styles.identityName, { color: colors.text }]} numberOfLines={1}>
              {displayName || t("common.profile")}
            </Text>
            <Text style={[styles.identityEmail, { color: colors.textMuted }]} numberOfLines={1}>
              {profile?.email ?? user?.email ?? ""}
            </Text>
            <View style={styles.badgeRow}>
              <Badge label={isAdmin ? t("common.admin") : t("common.student")} tone={isAdmin ? "accent" : "primary"} />
              {profile?.className ? <Badge label={profile.className} tone="neutral" /> : null}
            </View>
          </View>
        </View>
        <Button
          label={uploading ? t("profile.uploading") : t("profile.changePhoto")}
          icon="camera-outline"
          variant="secondary"
          loading={uploading}
          onPress={() => void pickImage()}
        />
        {profile?.updatedAt ? (
          <Text style={[styles.updatedText, { color: colors.textFaint }]}>
            {formatDate(profile.updatedAt, language)}
          </Text>
        ) : null}
      </Card>

      <Card style={{ gap: 14 }}>
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t("profile.details")}
        </Text>
        <TextField
          label={t("profile.displayName")}
          value={name}
          onChangeText={setName}
          placeholder={t("auth.namePlaceholder")}
          icon="person-outline"
          autoCapitalize="words"
        />
        <TextField
          label={t("common.email")}
          value={profile?.email ?? user?.email ?? ""}
          editable={false}
          icon="mail-outline"
          hint={t("profile.account")}
        />
        <SelectField
          label={t("profile.classLabel")}
          value={classId}
          options={classOptions}
          placeholder={t("profile.noClass")}
          modalTitle={t("profile.classLabel")}
          allowClear
          clearLabel={t("profile.noClass")}
          onChange={setClassId}
        />
        <TextField
          label={t("profile.institution")}
          value={institution}
          onChangeText={setInstitution}
          placeholder={t("profile.institutionPlaceholder")}
          icon="school-outline"
        />
        <TextField
          label={t("profile.phone")}
          value={phone}
          onChangeText={setPhone}
          placeholder={t("profile.phonePlaceholder")}
          icon="call-outline"
          keyboardType="phone-pad"
        />
        <TextField
          label={t("profile.bio")}
          value={bio}
          onChangeText={setBio}
          placeholder={t("profile.bioPlaceholder")}
          multiline
          maxLength={240}
        />
        <TextField
          label={t("profile.imageUrl")}
          value={image}
          onChangeText={setImage}
          placeholder="https://..."
          icon="image-outline"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        {saveError ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{saveError}</Text>
        ) : null}
        <Button
          label={saving ? t("common.saving") : t("common.save")}
          icon="checkmark-outline"
          size="lg"
          fullWidth
          loading={saving}
          onPress={() => void handleSave()}
        />
      </Card>

      <Card style={{ gap: 14 }}>
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t("profile.preferences")}
        </Text>
        <View style={{ gap: 7 }}>
          <Text style={[styles.fieldLabel, { color: colors.text }]}>{t("common.theme")}</Text>
          <SegmentedControl
            value={mode}
            onChange={(next) => setMode(next as ThemeMode)}
            options={[
              { label: t("common.dark"), value: "dark", icon: "moon-outline" },
              { label: t("common.light"), value: "light", icon: "sunny-outline" },
            ]}
          />
        </View>
        <View style={{ gap: 7 }}>
          <Text style={[styles.fieldLabel, { color: colors.text }]}>{t("common.language")}</Text>
          <SegmentedControl
            value={language}
            onChange={(next) => setLanguage(next as Language)}
            options={[
              { label: t("common.english"), value: "en", icon: "language-outline" },
              { label: t("common.bangla"), value: "bn", icon: "language-outline" },
            ]}
          />
        </View>
      </Card>

      <Card padded={false} style={{ overflow: "hidden" }}>
        {shortcuts.map((item, index) => (
          <Pressable
            key={item.label}
            accessibilityRole="button"
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.shortcutRow,
              {
                backgroundColor: pressed ? colors.inputBackground : "transparent",
                borderTopWidth: index === 0 ? 0 : StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              },
            ]}
          >
            <View style={[styles.shortcutIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={item.icon} size={18} color={colors.primary} />
            </View>
            <Text style={[styles.shortcutLabel, { color: colors.text }]}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </Pressable>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t("profile.dangerZone")}
        </Text>
        <Button
          label={t("common.signOut")}
          icon="log-out-outline"
          variant="danger"
          fullWidth
          loading={signingOut}
          onPress={handleSignOut}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarWrap: {
    position: "relative",
  },
  cameraBadge: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  identityName: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  identityEmail: {
    fontSize: 12.5,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  updatedText: {
    fontSize: 11.5,
    fontWeight: "600",
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  errorText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  shortcutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  shortcutIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  shortcutLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
  },
});
