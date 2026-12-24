"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { ApiError, chatWithShunnoAi } from "@/lib/api/client";
import type { AiChatMessage } from "@/lib/api/types";
import { ShunnoAiSheet } from "@/components/ai/shunno-ai-sheet";

const MAX_REQUEST_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;

export type ShunnoAiUiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  model?: string;
  fallbackUsed?: boolean;
};

type ShunnoAiContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  openAi: (prompt?: string) => void;
  messages: ShunnoAiUiMessage[];
  input: string;
  setInput: (value: string) => void;
  isLoading: boolean;
  error: string | null;
  submit: (rawText?: string) => Promise<void>;
  retry: () => Promise<void>;
  reset: () => void;
};

const ShunnoAiContext = createContext<ShunnoAiContextValue | null>(null);

function createMessageId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function ShunnoAiProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("Ai");
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ShunnoAiUiMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const openAi = useCallback((prompt?: string) => {
    if (prompt !== undefined) {
      setInput(prompt.slice(0, MAX_MESSAGE_LENGTH));
    }
    setError(null);
    setOpen(true);
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setError(null);
    setMessages([]);
    setInput("");
  }, []);

  const describeError = useCallback(
    (cause: unknown) => {
      if (cause instanceof ApiError) {
        if (cause.code === "AI_NOT_CONFIGURED") {
          return t("errors.notConfigured");
        }
        if (cause.code === "RATE_LIMITED") {
          return t("errors.rateLimited");
        }
        if (cause.code === "REQUEST_TIMEOUT") {
          return t("errors.timeout");
        }
        if (
          cause.code === "NETWORK_ERROR" ||
          cause.code === "UPSTREAM_UNAVAILABLE" ||
          cause.code === "AI_UPSTREAM_ERROR"
        ) {
          return t("errors.network");
        }
        if (cause.code === "VALIDATION_ERROR") {
          return t("errors.invalidRequest");
        }
        if (cause.message) {
          return cause.message;
        }
      }
      return t("errors.generic");
    },
    [t],
  );

  const submit = useCallback(
    async (rawText?: string) => {
      const content = (rawText ?? input).trim();
      if (!content || isLoading) {
        return;
      }
      if (content.length > MAX_MESSAGE_LENGTH) {
        setError(t("errors.tooLong"));
        return;
      }

      const userMessage: ShunnoAiUiMessage = {
        id: createMessageId(),
        role: "user",
        content,
      };

      const nextDisplayMessages = [...messages, userMessage];
      let requestMessages: AiChatMessage[] = nextDisplayMessages.map(
        (message) => ({
          role: message.role,
          content: message.content,
        }),
      );

      if (requestMessages.length > MAX_REQUEST_MESSAGES) {
        requestMessages = requestMessages.slice(
          requestMessages.length - MAX_REQUEST_MESSAGES,
        );
      }
      while (
        requestMessages.length > 0 &&
        requestMessages[0]?.role !== "user"
      ) {
        requestMessages = requestMessages.slice(1);
      }

      setInput("");
      setError(null);
      setMessages(nextDisplayMessages);
      setIsLoading(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const result = await chatWithShunnoAi(requestMessages, {
          signal: controller.signal,
        });
        abortRef.current = null;
        setMessages((current) => [
          ...current,
          {
            id: createMessageId(),
            role: "assistant",
            content: result.reply,
            model: result.model,
            fallbackUsed: result.fallbackUsed,
          },
        ]);
      } catch (cause) {
        abortRef.current = null;
        if (cause instanceof DOMException && cause.name === "AbortError") {
          setMessages((current) =>
            current.filter((message) => message.id !== userMessage.id),
          );
          return;
        }
        setMessages((current) =>
          current.filter((message) => message.id !== userMessage.id),
        );
        setInput(content);
        setError(describeError(cause));
      } finally {
        setIsLoading(false);
      }
    },
    [describeError, input, isLoading, messages, t],
  );

  const retry = useCallback(async () => {
    if (!input.trim()) {
      return;
    }
    await submit(input);
  }, [input, submit]);

  const value = useMemo<ShunnoAiContextValue>(
    () => ({
      open,
      setOpen,
      openAi,
      messages,
      input,
      setInput,
      isLoading,
      error,
      submit,
      retry,
      reset,
    }),
    [
      error,
      input,
      isLoading,
      messages,
      open,
      openAi,
      reset,
      retry,
      submit,
    ],
  );

  return (
    <ShunnoAiContext.Provider value={value}>
      {children}
      <ShunnoAiSheet />
    </ShunnoAiContext.Provider>
  );
}

export function useShunnoAi(): ShunnoAiContextValue {
  const context = useContext(ShunnoAiContext);
  if (!context) {
    throw new Error("useShunnoAi must be used within a ShunnoAiProvider.");
  }
  return context;
}
