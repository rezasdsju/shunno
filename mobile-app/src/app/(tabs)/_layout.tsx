import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/i18n/i18n-provider";
import { useTheme } from "@/theme/theme-provider";

export default function TabsLayout() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          borderTopWidth: 0.6,
          height: 62 + Math.max(insets.bottom, 8),
          paddingTop: 7,
          paddingBottom: Math.max(insets.bottom, 8),
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
        sceneStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.home"),
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? "home" : "home-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="questions"
        options={{
          title: t("tabs.questions"),
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? "library" : "library-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: t("tabs.practice"),
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? "create" : "create-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="exams"
        options={{
          title: t("tabs.exams"),
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? "timer" : "timer-outline"} size={size} color={String(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: t("tabs.notes"),
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons name={focused ? "document-text" : "document-text-outline"} size={size} color={String(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
