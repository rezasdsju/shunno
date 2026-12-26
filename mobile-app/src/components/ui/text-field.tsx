import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/theme/theme-provider";

type TextFieldProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string | null;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  optionalLabel?: string;
};

export function TextField({
  label,
  hint,
  error,
  icon,
  optionalLabel,
  secureTextEntry,
  multiline,
  style,
  ...rest
}: TextFieldProps) {
  const { colors, radii } = useTheme();
  const [secretHidden, setSecretHidden] = useState(true);

  return (
    <View style={styles.field}>
      {label ? (
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
          {optionalLabel ? (
            <Text style={[styles.optional, { color: colors.textFaint }]}>{optionalLabel}</Text>
          ) : null}
        </View>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.inputBackground,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radii.md,
            alignItems: multiline ? "flex-start" : "center",
          },
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={colors.textFaint}
            style={multiline ? styles.multilineIcon : undefined}
          />
        ) : null}
        <TextInput
          {...rest}
          multiline={multiline}
          secureTextEntry={secureTextEntry ? secretHidden : false}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.primary}
          style={[
            styles.input,
            {
              color: colors.text,
              minHeight: multiline ? 96 : 46,
              textAlignVertical: multiline ? "top" : "center",
              paddingTop: multiline ? 12 : 0,
            },
            style,
          ]}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={secretHidden ? "Show password" : "Hide password"}
            hitSlop={8}
            onPress={() => setSecretHidden((current) => !current)}
          >
            <Ionicons
              name={secretHidden ? "eye-outline" : "eye-off-outline"}
              size={19}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: colors.textFaint }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 7,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
  },
  optional: {
    fontSize: 11,
  },
  inputWrap: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 13,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  multilineIcon: {
    marginTop: 13,
  },
  error: {
    fontSize: 12,
    lineHeight: 17,
  },
  hint: {
    fontSize: 12,
    lineHeight: 17,
  },
});
