"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarClockIcon,
  EyeIcon,
  SaveIcon,
  SendIcon,
} from "lucide-react";
import { toast } from "sonner";
import { FilterSelect } from "@/components/admin/ui/filters";
import { Field } from "@/components/admin/ui/form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  formatDateTime,
  formatNumber,
  fromDhakaDateTimeInput,
  localized,
  toDhakaDateTimeInput,
} from "@/lib/admin/format";
import { useAdminActor } from "@/lib/admin/use-admin-actor";
import { useAdminStore } from "@/lib/admin/store";
import type {
  Announcement,
  AnnouncementStatus,
  Audience,
  Channel,
  LocalizedText,
} from "@/lib/admin/types";

export const AUDIENCE_REACH: Record<Audience, number> = {
  all: 8420,
  ssc: 3120,
  hsc: 2150,
  admission: 1840,
  job: 960,
  bcs: 2140,
};

export const AUDIENCES: Audience[] = [
  "all",
  "ssc",
  "hsc",
  "admission",
  "job",
  "bcs",
];

export const CHANNELS: Channel[] = ["in_app", "email", "push", "all"];

type ComposerIntent = "draft" | "schedule" | "send";

type ComposerErrors = {
  title?: string;
  message?: string;
  schedule?: string;
};

export function AnnouncementComposer({
  open,
  onOpenChange,
  announcement,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  announcement?: Announcement;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-2xl">
        {open ? (
          <ComposerForm
            key={announcement?.id ?? "new"}
            announcement={announcement}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}

function ComposerForm({
  announcement,
  onDone,
}: {
  announcement?: Announcement;
  onDone: () => void;
}) {
  const t = useTranslations("Admin.announcements");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { upsertAnnouncement } = useAdminStore();
  const actor = useAdminActor();

  const isEdit = Boolean(announcement);
  const [title, setTitle] = useState<LocalizedText>(
    announcement?.title ?? { en: "", bn: "" },
  );
  const [message, setMessage] = useState<LocalizedText>(
    announcement?.message ?? { en: "", bn: "" },
  );
  const [audience, setAudience] = useState<Audience>(
    announcement?.audience ?? "all",
  );
  const [channel, setChannel] = useState<Channel>(
    announcement?.channel ?? "all",
  );
  const [scheduleAt, setScheduleAt] = useState(() =>
    toDhakaDateTimeInput(announcement?.scheduledAt),
  );
  const [errors, setErrors] = useState<ComposerErrors>({});

  const audienceSize = useMemo(() => AUDIENCE_REACH[audience], [audience]);

  const clearError = (key: keyof ComposerErrors) =>
    setErrors((current) =>
      current[key] ? { ...current, [key]: undefined } : current,
    );

  const submit = (intent: ComposerIntent) => {
    const nextErrors: ComposerErrors = {};
    if (!title.en.trim()) nextErrors.title = t("titleRequired");
    if (!message.en.trim()) nextErrors.message = t("messageRequired");

    let scheduledIso: string | undefined;
    if (intent === "schedule") {
      scheduledIso = fromDhakaDateTimeInput(scheduleAt);
      if (!scheduledIso || new Date(scheduledIso).getTime() <= Date.now()) {
        nextErrors.schedule = t("dateRequired");
      }
    }
    setErrors(nextErrors);
    const firstError = Object.values(nextErrors).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }

    const now = new Date().toISOString();
    const status: AnnouncementStatus =
      intent === "draft" ? "draft" : intent === "schedule" ? "scheduled" : "sent";
    const isSending = status === "sent";
    const next: Announcement = {
      id: announcement?.id ?? `ann-${Date.now().toString(36)}`,
      title: { en: title.en.trim(), bn: title.bn.trim() },
      message: { en: message.en.trim(), bn: message.bn.trim() },
      audience,
      channel,
      status,
      scheduledAt: status === "scheduled" ? scheduledIso : undefined,
      sentAt: isSending ? now : undefined,
      reach: isSending
        ? AUDIENCE_REACH[audience]
        : (announcement?.reach ?? 0),
      openRate: isSending ? 0 : (announcement?.openRate ?? 0),
      author: announcement?.author ?? actor.name,
      createdAt: announcement?.createdAt ?? now,
    };

    upsertAnnouncement(next);

    if (isEdit) {
      toast.success(t("updateSuccess"));
    } else if (status === "sent") {
      toast.success(t("sendSuccess"), { description: t("sendSuccessHint") });
    } else if (status === "scheduled" && next.scheduledAt) {
      toast.success(t("scheduleSuccess"), {
        description: t("scheduleSuccessHint", {
          date: formatDateTime(next.scheduledAt, locale),
        }),
      });
    } else {
      toast.success(t("draftSuccess"));
    }
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? t("editTitle") : t("composeTitle")}</DialogTitle>
        <DialogDescription>
          {isEdit ? t("editDesc") : t("composeDesc")}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={t("titleEn")}
            htmlFor="announcement-title-en"
            required
            error={errors.title}
          >
            <Input
              id="announcement-title-en"
              value={title.en}
              onChange={(event) => {
                setTitle((current) => ({ ...current, en: event.target.value }));
                clearError("title");
              }}
              placeholder={t("titlePlaceholderEn")}
              aria-invalid={Boolean(errors.title)}
            />
          </Field>
          <Field label={t("titleBn")} htmlFor="announcement-title-bn">
            <Input
              id="announcement-title-bn"
              value={title.bn}
              onChange={(event) =>
                setTitle((current) => ({ ...current, bn: event.target.value }))
              }
              placeholder={t("titlePlaceholderBn")}
            />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={t("messageEn")}
            htmlFor="announcement-message-en"
            required
            error={errors.message}
            hint={t("characters", {
              count: formatNumber(message.en.length, locale),
            })}
          >
            <Textarea
              id="announcement-message-en"
              value={message.en}
              onChange={(event) => {
                setMessage((current) => ({
                  ...current,
                  en: event.target.value,
                }));
                clearError("message");
              }}
              placeholder={t("messagePlaceholderEn")}
              rows={4}
              aria-invalid={Boolean(errors.message)}
            />
          </Field>
          <Field
            label={t("messageBn")}
            htmlFor="announcement-message-bn"
            hint={t("characters", {
              count: formatNumber(message.bn.length, locale),
            })}
          >
            <Textarea
              id="announcement-message-bn"
              value={message.bn}
              onChange={(event) =>
                setMessage((current) => ({
                  ...current,
                  bn: event.target.value,
                }))
              }
              placeholder={t("messagePlaceholderBn")}
              rows={4}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("audienceLabel")} htmlFor="announcement-audience">
            <FilterSelect
              value={audience}
              onChange={(value) => setAudience(value as Audience)}
              options={AUDIENCES.map((value) => ({
                value,
                label: tEnums(`audience.${value}`),
              }))}
              ariaLabel={t("audienceLabel")}
              className="w-full"
            />
          </Field>
          <Field label={t("channelLabel")} htmlFor="announcement-channel">
            <FilterSelect
              value={channel}
              onChange={(value) => setChannel(value as Channel)}
              options={CHANNELS.map((value) => ({
                value,
                label: tEnums(`channel.${value}`),
              }))}
              ariaLabel={t("channelLabel")}
              className="w-full"
            />
          </Field>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-2.5 text-xs">
          <span className="text-muted-foreground">{t("audienceSize")}:</span>
          <span className="font-semibold tabular-nums">
            {formatNumber(audienceSize, locale)}
          </span>
          <Badge variant="outline">{tEnums(`audience.${audience}`)}</Badge>
          <span className="text-[11px] text-muted-foreground sm:ms-auto">
            {t("targetedNote")}
          </span>
        </div>

        <Field
          label={t("scheduleLabel")}
          htmlFor="announcement-schedule"
          hint={t("scheduleHint")}
          error={errors.schedule}
        >
          <Input
            id="announcement-schedule"
            type="datetime-local"
            value={scheduleAt}
            onChange={(event) => {
              setScheduleAt(event.target.value);
              clearError("schedule");
            }}
            aria-invalid={Boolean(errors.schedule)}
          />
        </Field>

        <p className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {t("localOnlyHint")}
        </p>
      </div>

      <DialogFooter className="flex-wrap">
        <Button variant="outline" onClick={onDone}>
          {tActions("cancel")}
        </Button>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() => submit("draft")}
        >
          <SaveIcon aria-hidden="true" />
          {t("saveDraft")}
        </Button>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() => submit("schedule")}
        >
          <CalendarClockIcon aria-hidden="true" />
          {t("schedule")}
        </Button>
        <Button className="gap-1.5" onClick={() => submit("send")}>
          <SendIcon aria-hidden="true" />
          {t("send")}
        </Button>
      </DialogFooter>
    </>
  );
}

export function AnnouncementPreviewBody({
  announcement,
}: {
  announcement: Announcement;
}) {
  const t = useTranslations("Admin.announcements");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();

  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-xl border border-border/70 bg-muted/25 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            {tEnums(`audience.${announcement.audience}`)}
          </Badge>
          <Badge variant="info">
            {tEnums(`channel.${announcement.channel}`)}
          </Badge>
        </div>
        <h3 className="text-base font-semibold">
          {localized(announcement.title, locale)}
        </h3>
        <p className="text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
          {localized(announcement.message, locale) || t("noMessage")}
        </p>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-border/70 px-3.5 py-3 text-xs">
        <EyeIcon aria-hidden="true" className="size-4 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{t("previewTitle")}</p>
          <p className="text-[11px] text-muted-foreground">
            {announcement.status === "scheduled" && announcement.scheduledAt
              ? t("scheduledFor", {
                  date: formatDateTime(announcement.scheduledAt, locale),
                })
              : announcement.status === "sent" && announcement.sentAt
                ? t("publishedAt", {
                    date: formatDateTime(announcement.sentAt, locale),
                  })
                : t("localOnlyHint")}
          </p>
        </div>
        <span className="font-semibold tabular-nums">
          {formatNumber(
            announcement.reach || AUDIENCE_REACH[announcement.audience],
            locale,
          )}
        </span>
      </div>

      <p className="text-[11px] text-muted-foreground">
        {t("createdBy")}: {announcement.author}
      </p>
    </div>
  );
}
