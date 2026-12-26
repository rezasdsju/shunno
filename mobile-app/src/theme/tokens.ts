export type ThemeMode = "dark" | "light";

export type ThemeColors = {
  background: string;
  backgroundAlt: string;
  card: string;
  cardElevated: string;
  cardBorder: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  border: string;
  inputBackground: string;
  overlay: string;
  tabBar: string;
  heroGradient: [string, string, string];
  shadow: string;
};

export const darkColors: ThemeColors = {
  background: "#08080c",
  backgroundAlt: "#0f1018",
  card: "#13141f",
  cardElevated: "#191b29",
  cardBorder: "rgba(255,255,255,0.09)",
  text: "#f4f4f8",
  textMuted: "#a6a7b8",
  textFaint: "#707286",
  primary: "#818cf8",
  primaryDeep: "#4f46e5",
  primarySoft: "rgba(99,102,241,0.16)",
  onPrimary: "#ffffff",
  accent: "#38bdf8",
  accentSoft: "rgba(56,189,248,0.14)",
  success: "#34d399",
  successSoft: "rgba(52,211,153,0.14)",
  warning: "#fbbf24",
  warningSoft: "rgba(251,191,36,0.14)",
  danger: "#fb7185",
  dangerSoft: "rgba(251,113,133,0.14)",
  border: "rgba(255,255,255,0.1)",
  inputBackground: "rgba(255,255,255,0.055)",
  overlay: "rgba(3,4,10,0.72)",
  tabBar: "#0d0e17",
  heroGradient: ["#1b1660", "#33257f", "#0c0d18"],
  shadow: "#000000",
};

export const lightColors: ThemeColors = {
  background: "#f6f7fb",
  backgroundAlt: "#eef0f8",
  card: "#ffffff",
  cardElevated: "#ffffff",
  cardBorder: "rgba(15,23,42,0.08)",
  text: "#0f172a",
  textMuted: "#586074",
  textFaint: "#8b93a7",
  primary: "#4f46e5",
  primaryDeep: "#4338ca",
  primarySoft: "rgba(79,70,229,0.1)",
  onPrimary: "#ffffff",
  accent: "#0284c7",
  accentSoft: "rgba(2,132,199,0.1)",
  success: "#059669",
  successSoft: "rgba(5,150,105,0.1)",
  warning: "#d97706",
  warningSoft: "rgba(217,119,6,0.12)",
  danger: "#e11d48",
  dangerSoft: "rgba(225,29,72,0.1)",
  border: "rgba(15,23,42,0.09)",
  inputBackground: "rgba(15,23,42,0.04)",
  overlay: "rgba(15,23,42,0.45)",
  tabBar: "#ffffff",
  heroGradient: ["#4338ca", "#6d28d9", "#1e1b4b"],
  shadow: "#1e293b",
};

export const radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
};
