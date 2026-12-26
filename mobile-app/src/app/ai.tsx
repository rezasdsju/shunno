import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppHeader } from "@/components/ui/app-header";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { useI18n } from "@/i18n/i18n-provider";
import { useToast } from "@/providers/toast-provider";
import { useTheme } from "@/theme/theme-provider";
import { chatWithShunnoAi } from "@/lib/api/public";
import { toApiErrorMessage } from "@/lib/api/http";
import type { AiChatMessage } from "@/lib/api/types";

const MAX_MESSAGES = 20;

export default function AiScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { showToast } = useToast();
  const { colors, radii } = useTheme();
  const insets = useSafeAreaInsets();

  const greeting = t("ai.greeting");
  const suggestions = useMemo(
    () => [t("ai.suggestion1"), t("ai.suggestion2"), t("ai.suggestion3")],
    [t],
  );

  const [conversation, setConversation] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  // The localized greeting stays current without storing it in state.
  const messages = useMemo<AiChatMessage[]>(
    () => [{ role: "assistant", content: greeting }, ...conversation],
    [conversation, greeting],
  );

  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  const sendText = async (raw: string) => {
    const text = raw.trim();
    if (!text || sending) {
      return;
    }
    setError(null);
    const history = messages.slice(-MAX_MESSAGES);
    const nextMessages: AiChatMessage[] = [...history, { role: "user", content: text }];
    setConversation((current) => [...current, { role: "user", content: text }]);
    setInput("");
    setSending(true);
    scrollToEnd();
    try {
      const result = await chatWithShunnoAi(
        nextMessages.map((message) => ({ role: message.role, content: message.content })),
      );
      setConversation((current) => [
        ...current,
        { role: "assistant", content: result.reply },
      ]);
      scrollToEnd();
    } catch (sendError: unknown) {
      const message = toApiErrorMessage(sendError, t("ai.error"));
      setError(message);
      showToast(message, "error");
    } finally {
      setSending(false);
    }
  };

  const clearChat = () => {
    if (sending) {
      return;
    }
    setError(null);
    setInput("");
    setConversation([]);
  };

  const showSuggestions = conversation.length === 0 && !sending;

  return (
    <Screen scroll={false} keyboardAvoiding edges={["top"]}>
      <AppHeader
        title={t("ai.title")}
        subtitle={t("ai.subtitle")}
        onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        right={
          conversation.length > 0 ? (
            <Button
              label={t("ai.clear")}
              icon="trash-outline"
              variant="ghost"
              size="sm"
              onPress={clearChat}
            />
          ) : undefined
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {messages.map((message, index) => {
            const isUser = message.role === "user";
            return (
              <View
                key={`${message.role}-${index}`}
                style={[
                  styles.messageRow,
                  isUser ? styles.messageRowUser : styles.messageRowAssistant,
                ]}
              >
                {!isUser ? (
                  <View
                    style={[
                      styles.aiAvatar,
                      { backgroundColor: colors.primaryDeep, borderRadius: radii.md },
                    ]}
                  >
                    <Ionicons name="sparkles" size={16} color="#ffffff" />
                  </View>
                ) : null}
                <View
                  style={[
                    styles.bubble,
                    isUser
                      ? {
                          backgroundColor: colors.primaryDeep,
                          borderBottomRightRadius: radii.sm,
                        }
                      : {
                          backgroundColor: colors.card,
                          borderColor: colors.cardBorder,
                          borderWidth: StyleSheet.hairlineWidth,
                          borderBottomLeftRadius: radii.sm,
                        },
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      { color: isUser ? colors.onPrimary : colors.text },
                    ]}
                    selectable
                  >
                    {message.content}
                  </Text>
                </View>
              </View>
            );
          })}

          {sending ? (
            <View style={[styles.messageRow, styles.messageRowAssistant]}>
              <View
                style={[
                  styles.aiAvatar,
                  { backgroundColor: colors.primaryDeep, borderRadius: radii.md },
                ]}
              >
                <Ionicons name="sparkles" size={16} color="#ffffff" />
              </View>
              <View
                style={[
                  styles.bubble,
                  styles.thinkingBubble,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.cardBorder,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderBottomLeftRadius: radii.sm,
                  },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.thinkingText, { color: colors.textMuted }]}>
                  {t("ai.thinking")}
                </Text>
              </View>
            </View>
          ) : null}

          {showSuggestions ? (
            <View style={styles.suggestions}>
              {suggestions.map((suggestion) => (
                <Pressable
                  key={suggestion}
                  accessibilityRole="button"
                  onPress={() => void sendText(suggestion)}
                  style={({ pressed }) => [
                    styles.suggestion,
                    {
                      backgroundColor: pressed ? colors.primarySoft : colors.inputBackground,
                      borderColor: colors.border,
                      borderRadius: radii.md,
                    },
                  ]}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.primary} />
                  <Text style={[styles.suggestionText, { color: colors.text }]}>{suggestion}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: colors.dangerSoft, borderRadius: radii.md },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            </View>
          ) : null}

          <Text style={[styles.disclaimer, { color: colors.textFaint }]}>
            {t("ai.disclaimer")}
          </Text>
        </ScrollView>

        <View
          style={[
            styles.composer,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 10) + 4,
            },
          ]}
        >
          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                borderRadius: radii.lg,
              },
            ]}
          >
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder={t("ai.placeholder")}
              placeholderTextColor={colors.textFaint}
              selectionColor={colors.primary}
              style={[styles.input, { color: colors.text }]}
              multiline
              maxLength={1500}
              editable={!sending}
              returnKeyType="send"
              blurOnSubmit={false}
              onSubmitEditing={() => {
                if (Platform.OS === "web") {
                  void sendText(input);
                }
              }}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("ai.send")}
              accessibilityState={{ disabled: sending || input.trim().length === 0 }}
              disabled={sending || input.trim().length === 0}
              onPress={() => void sendText(input)}
              style={[
                styles.sendButton,
                {
                  backgroundColor: colors.primaryDeep,
                  borderRadius: radii.md,
                  opacity: sending || input.trim().length === 0 ? 0.45 : 1,
                },
              ]}
            >
              {sending ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Ionicons name="send" size={17} color={colors.onPrimary} />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  messages: {
    gap: 12,
    paddingTop: 10,
    paddingBottom: 18,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  messageRowUser: {
    justifyContent: "flex-end",
  },
  messageRowAssistant: {
    justifyContent: "flex-start",
  },
  aiAvatar: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "84%",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  thinkingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  thinkingText: {
    fontSize: 13,
    fontWeight: "600",
  },
  suggestions: {
    gap: 8,
    marginTop: 2,
  },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  suggestionText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: "600",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 11,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "600",
  },
  disclaimer: {
    fontSize: 11.5,
    lineHeight: 16,
    textAlign: "center",
    paddingHorizontal: 8,
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    marginHorizontal: -18,
    paddingHorizontal: 14,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 6,
    paddingLeft: 14,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 20,
    maxHeight: 110,
    minHeight: 40,
    paddingVertical: 9,
  },
  sendButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
