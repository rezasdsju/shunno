import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme-provider";

export type SelectOption = {
  value: string;
  label: string;
  subtitle?: string;
};

type SelectFieldProps = {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  disabled?: boolean;
  allowClear?: boolean;
  clearLabel?: string;
  modalTitle?: string;
  hint?: string;
};

export function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder,
  error,
  disabled = false,
  allowClear = false,
  clearLabel,
  modalTitle,
  hint,
}: SelectFieldProps) {
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);

  const selected = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const choose = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <View style={styles.field}>
      {label ? <Text style={[styles.label, { color: colors.text }]}>{label}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder ?? "Select an option"}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.inputBackground,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radii.md,
            opacity: disabled ? 0.55 : 1,
          },
        ]}
      >
        <Text
          style={[
            styles.triggerText,
            { color: selected ? colors.text : colors.textFaint },
          ]}
          numberOfLines={2}
        >
          {selected?.label ?? placeholder ?? label ?? ""}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: colors.textFaint }]}>{hint}</Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close selection"
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
            onPress={() => setOpen(false)}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.cardElevated,
                borderColor: colors.cardBorder,
                paddingBottom: Math.max(insets.bottom, 16) + 10,
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                {modalTitle ?? label ?? placeholder ?? ""}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={10}
                onPress={() => setOpen(false)}
                style={[styles.closeButton, { backgroundColor: colors.inputBackground, borderRadius: radii.pill }]}
              >
                <Ionicons name="close" size={19} color={colors.textMuted} />
              </Pressable>
            </View>
            <ScrollView
              style={styles.optionsScroll}
              contentContainerStyle={{ gap: 6 }}
              showsVerticalScrollIndicator={false}
            >
              {allowClear ? (
                <Pressable
                  onPress={() => choose("")}
                  style={[
                    styles.option,
                    {
                      backgroundColor: !value ? colors.primarySoft : colors.inputBackground,
                      borderRadius: radii.md,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionLabel,
                      { color: !value ? colors.primary : colors.text },
                    ]}
                  >
                    {clearLabel ?? "—"}
                  </Text>
                  {!value ? <Ionicons name="checkmark-circle" size={19} color={colors.primary} /> : null}
                </Pressable>
              ) : null}
              {options.map((option) => {
                const active = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => choose(option.value)}
                    style={[
                      styles.option,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.inputBackground,
                        borderRadius: radii.md,
                      },
                    ]}
                  >
                    <View style={styles.optionTextWrap}>
                      <Text
                        style={[
                          styles.optionLabel,
                          { color: active ? colors.primary : colors.text },
                        ]}
                      >
                        {option.label}
                      </Text>
                      {option.subtitle ? (
                        <Text style={[styles.optionSubtitle, { color: colors.textMuted }]}>
                          {option.subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {active ? <Ionicons name="checkmark-circle" size={19} color={colors.primary} /> : null}
                  </Pressable>
                );
              })}
              {options.length === 0 ? (
                <Text style={[styles.empty, { color: colors.textMuted, paddingVertical: spacing.lg }]}>
                  {placeholder ?? "—"}
                </Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
  trigger: {
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  triggerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  error: {
    fontSize: 12,
    lineHeight: 17,
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "78%",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },
  sheetTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "800",
  },
  closeButton: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsScroll: {
    maxHeight: 440,
  },
  option: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  optionTextWrap: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: 14.5,
    fontWeight: "600",
  },
  optionSubtitle: {
    fontSize: 12,
    lineHeight: 16,
  },
  empty: {
    textAlign: "center",
    fontSize: 14,
  },
});
