"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  BellIcon,
  DatabaseIcon,
  GlobeIcon,
  KeyRoundIcon,
  LockIcon,
  MailIcon,
  RotateCcwIcon,
  SaveIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  UserCheckIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { FilterSelect } from "@/components/admin/ui/filters";
import { Field } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { PageSkeleton } from "@/components/admin/ui/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_SETTINGS } from "@/lib/admin/seed";
import { useAdminStore } from "@/lib/admin/store";
import type { Language, PlatformSettings } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type SettingsErrors = {
  platformName?: string;
  supportEmail?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clamp(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(Math.round(value), min), max);
}

function normalized(settings: PlatformSettings): PlatformSettings {
  return { ...DEFAULT_SETTINGS, ...settings };
}

export default function SettingsPage() {
  const { hydrated } = useAdminStore();

  if (!hydrated) {
    return <PageSkeleton />;
  }

  return <SettingsContent />;
}

function SettingsContent() {
  const t = useTranslations("Admin.settings");
  const tActions = useTranslations("Admin.actions");
  const tCommon = useTranslations("Admin.common");
  const { settings, updateSettings, resetDemoData } = useAdminStore();

  const [draft, setDraft] = useState<PlatformSettings>(() =>
    normalized(settings),
  );
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [resetOpen, setResetOpen] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(normalized(settings)),
    [draft, settings],
  );

  const update = <K extends keyof PlatformSettings>(
    key: K,
    value: PlatformSettings[K],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === "platformName" || key === "supportEmail") {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  };

  const save = () => {
    const nextErrors: SettingsErrors = {};
    if (!draft.platformName.trim()) {
      nextErrors.platformName = tCommon("requiredField");
    }
    if (!EMAIL_PATTERN.test(draft.supportEmail.trim())) {
      nextErrors.supportEmail = tCommon("requiredField");
    }
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      toast.error(tCommon("error"));
      return;
    }

    const next: PlatformSettings = {
      ...draft,
      platformName: draft.platformName.trim(),
      tagline: {
        en: draft.tagline.en.trim(),
        bn: draft.tagline.bn.trim(),
      },
      supportEmail: draft.supportEmail.trim(),
      supportPhone: draft.supportPhone.trim(),
      defaultDuration: clamp(draft.defaultDuration, 5, 240),
      defaultPassMark: clamp(draft.defaultPassMark, 0, 100),
      defaultAttempts: clamp(draft.defaultAttempts, 1, 10),
      sessionTimeout: clamp(draft.sessionTimeout, 1, 90),
      auditRetention: clamp(draft.auditRetention, 30, 730),
    };

    updateSettings(next);
    setDraft(next);
    toast.success(t("saved"), { description: t("savedHint") });
  };

  const handleReset = () => {
    resetDemoData();
    setDraft(DEFAULT_SETTINGS);
    setErrors({});
    setResetOpen(false);
    toast.success(t("resetSuccess"), {
      description: t("resetSuccessHint"),
    });
  };

  const integrations: Array<{
    key: "googleAuth" | "mongodb" | "emailProvider";
    hintKey: "googleAuthHint" | "mongodbHint" | "emailProviderHint";
    icon: LucideIcon;
    configured: boolean;
  }> = [
    {
      key: "googleAuth",
      hintKey: "googleAuthHint",
      icon: KeyRoundIcon,
      configured: true,
    },
    {
      key: "mongodb",
      hintKey: "mongodbHint",
      icon: DatabaseIcon,
      configured: true,
    },
    {
      key: "emailProvider",
      hintKey: "emailProviderHint",
      icon: MailIcon,
      configured: false,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <>
            {dirty ? (
              <Badge variant="warning" className="h-9 px-2.5">
                {t("unsaved")}
              </Badge>
            ) : null}
            <Button
              size="sm"
              className="h-9 gap-1.5"
              disabled={!dirty}
              onClick={save}
            >
              <SaveIcon aria-hidden="true" />
              {t("save")}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel
          title={t("generalTitle")}
          description={t("generalDesc")}
          action={
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <SettingsIcon aria-hidden="true" className="size-4" />
            </span>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("platformName")}
              htmlFor="settings-platform-name"
              hint={t("platformNameHint")}
              required
              error={errors.platformName}
              className="sm:col-span-2"
            >
              <Input
                id="settings-platform-name"
                value={draft.platformName}
                onChange={(event) => update("platformName", event.target.value)}
                aria-invalid={Boolean(errors.platformName)}
              />
            </Field>
            <Field label={t("taglineEn")} htmlFor="settings-tagline-en">
              <Input
                id="settings-tagline-en"
                value={draft.tagline.en}
                onChange={(event) =>
                  update("tagline", { ...draft.tagline, en: event.target.value })
                }
              />
            </Field>
            <Field label={t("taglineBn")} htmlFor="settings-tagline-bn">
              <Input
                id="settings-tagline-bn"
                value={draft.tagline.bn}
                onChange={(event) =>
                  update("tagline", { ...draft.tagline, bn: event.target.value })
                }
              />
            </Field>
            <Field
              label={t("supportEmail")}
              htmlFor="settings-support-email"
              required
              error={errors.supportEmail}
            >
              <Input
                id="settings-support-email"
                type="email"
                value={draft.supportEmail}
                onChange={(event) =>
                  update("supportEmail", event.target.value)
                }
                aria-invalid={Boolean(errors.supportEmail)}
              />
            </Field>
            <Field label={t("supportPhone")} htmlFor="settings-support-phone">
              <Input
                id="settings-support-phone"
                type="tel"
                value={draft.supportPhone}
                onChange={(event) =>
                  update("supportPhone", event.target.value)
                }
              />
            </Field>
            <Field label={t("academicYear")} htmlFor="settings-academic-year">
              <Input
                id="settings-academic-year"
                inputMode="numeric"
                value={draft.academicYear}
                onChange={(event) =>
                  update("academicYear", event.target.value)
                }
              />
            </Field>
          </div>
        </Panel>

        <Panel
          title={t("localizationTitle")}
          description={t("localizationDesc")}
          action={
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-300">
              <GlobeIcon aria-hidden="true" className="size-4" />
            </span>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={t("defaultLanguage")}
              htmlFor="settings-default-language"
              hint={t("defaultLanguageHint")}
            >
              <FilterSelect
                value={draft.defaultLanguage}
                onChange={(value) =>
                  update("defaultLanguage", value as Language)
                }
                options={[
                  { value: "en", label: t("languageEn") },
                  { value: "bn", label: t("languageBn") },
                ]}
                ariaLabel={t("defaultLanguage")}
                className="w-full"
              />
            </Field>
            <Field
              label={t("timezone")}
              htmlFor="settings-timezone"
              hint={t("timezoneHint")}
            >
              <FilterSelect
                value={draft.timezone}
                onChange={(value) => update("timezone", value)}
                options={[
                  { value: "Asia/Dhaka", label: t("timezoneDhaka") },
                ]}
                ariaLabel={t("timezone")}
                className="w-full"
              />
            </Field>
            <Field label={t("dateFormat")} htmlFor="settings-date-format">
              <FilterSelect
                value={draft.dateFormat}
                onChange={(value) =>
                  update("dateFormat", value as PlatformSettings["dateFormat"])
                }
                options={[
                  { value: "dmy", label: t("dateFormatDmy") },
                  { value: "mdy", label: t("dateFormatMdy") },
                ]}
                ariaLabel={t("dateFormat")}
                className="w-full"
              />
            </Field>
            <Field label={t("timeFormat")} htmlFor="settings-time-format">
              <FilterSelect
                value={draft.timeFormat}
                onChange={(value) =>
                  update("timeFormat", value as PlatformSettings["timeFormat"])
                }
                options={[
                  { value: "12", label: t("timeFormat12") },
                  { value: "24", label: t("timeFormat24") },
                ]}
                ariaLabel={t("timeFormat")}
                className="w-full"
              />
            </Field>
          </div>
        </Panel>

        <Panel
          title={t("examDefaultsTitle")}
          description={t("examDefaultsDesc")}
          action={
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
              <SlidersHorizontalIcon aria-hidden="true" className="size-4" />
            </span>
          }
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label={t("defaultDuration")}
              htmlFor="settings-default-duration"
              hint={t("unitMinutes")}
            >
              <Input
                id="settings-default-duration"
                type="number"
                min={5}
                max={240}
                value={draft.defaultDuration}
                onChange={(event) =>
                  update("defaultDuration", Number(event.target.value))
                }
              />
            </Field>
            <Field
              label={t("defaultPassMark")}
              htmlFor="settings-default-pass-mark"
              hint={t("unitPercent")}
            >
              <Input
                id="settings-default-pass-mark"
                type="number"
                min={0}
                max={100}
                value={draft.defaultPassMark}
                onChange={(event) =>
                  update("defaultPassMark", Number(event.target.value))
                }
              />
            </Field>
            <Field
              label={t("defaultAttempts")}
              htmlFor="settings-default-attempts"
              hint={t("unitAttempts")}
            >
              <Input
                id="settings-default-attempts"
                type="number"
                min={1}
                max={10}
                value={draft.defaultAttempts}
                onChange={(event) =>
                  update("defaultAttempts", Number(event.target.value))
                }
              />
            </Field>
          </div>
          <div className="mt-4 grid gap-2">
            <ToggleRow
              label={t("defaultShuffle")}
              hint={t("defaultShuffleHint")}
              checked={draft.defaultShuffle}
              onChange={(checked) => update("defaultShuffle", checked)}
            />
            <ToggleRow
              label={t("defaultNegativeMarking")}
              hint={t("defaultNegativeMarkingHint")}
              checked={draft.defaultNegativeMarking}
              onChange={(checked) => update("defaultNegativeMarking", checked)}
            />
            <ToggleRow
              label={t("defaultShowResult")}
              hint={t("defaultShowResultHint")}
              checked={draft.defaultShowResult}
              onChange={(checked) => update("defaultShowResult", checked)}
            />
          </div>
        </Panel>

        <Panel
          title={t("accessTitle")}
          description={t("accessDesc")}
          action={
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-300">
              <UserCheckIcon aria-hidden="true" className="size-4" />
            </span>
          }
        >
          <div className="grid gap-2">
            <ToggleRow
              label={t("registrationOpen")}
              hint={t("registrationOpenHint")}
              checked={draft.registrationOpen}
              onChange={(checked) => update("registrationOpen", checked)}
            />
            <ToggleRow
              label={t("maintenanceMode")}
              hint={t("maintenanceModeHint")}
              checked={draft.maintenanceMode}
              onChange={(checked) => update("maintenanceMode", checked)}
            />
            <ToggleRow
              label={t("contentReviewRequired")}
              hint={t("contentReviewRequiredHint")}
              checked={draft.contentReviewRequired}
              onChange={(checked) => update("contentReviewRequired", checked)}
            />
          </div>
        </Panel>

        <Panel
          title={t("notificationsTitle")}
          description={t("notificationsDesc")}
          action={
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300">
              <BellIcon aria-hidden="true" className="size-4" />
            </span>
          }
        >
          <div className="grid gap-2">
            <ToggleRow
              label={t("emailNotifications")}
              hint={t("emailNotificationsHint")}
              checked={draft.emailNotifications}
              onChange={(checked) => update("emailNotifications", checked)}
            />
            <ToggleRow
              label={t("adminDigest")}
              hint={t("adminDigestHint")}
              checked={draft.adminDigest}
              onChange={(checked) => update("adminDigest", checked)}
            />
            <ToggleRow
              label={t("moderationAlerts")}
              hint={t("moderationAlertsHint")}
              checked={draft.moderationAlerts}
              onChange={(checked) => update("moderationAlerts", checked)}
            />
            <ToggleRow
              label={t("weeklyReport")}
              hint={t("weeklyReportHint")}
              checked={draft.weeklyReport}
              onChange={(checked) => update("weeklyReport", checked)}
            />
          </div>
        </Panel>

        <Panel
          title={t("securityTitle")}
          description={t("securityDesc")}
          action={
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheckIcon aria-hidden="true" className="size-4" />
            </span>
          }
        >
          <div className="grid gap-2">
            <ToggleRow
              label={t("twoFactor")}
              hint={t("twoFactorHint")}
              checked={draft.twoFactor}
              onChange={(checked) => update("twoFactor", checked)}
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label={t("sessionTimeout")}
              htmlFor="settings-session-timeout"
              hint={t("sessionTimeoutHint")}
            >
              <Input
                id="settings-session-timeout"
                type="number"
                min={1}
                max={90}
                value={draft.sessionTimeout}
                onChange={(event) =>
                  update("sessionTimeout", Number(event.target.value))
                }
              />
            </Field>
            <Field
              label={t("auditRetention")}
              htmlFor="settings-audit-retention"
              hint={t("auditRetentionHint")}
            >
              <Input
                id="settings-audit-retention"
                type="number"
                min={30}
                max={730}
                value={draft.auditRetention}
                onChange={(event) =>
                  update("auditRetention", Number(event.target.value))
                }
              />
            </Field>
            <Field
              label={t("passwordPolicy")}
              htmlFor="settings-password-policy"
              hint={t("passwordPolicyHint")}
              className="sm:col-span-2"
            >
              <FilterSelect
                value={draft.passwordPolicy}
                onChange={(value) =>
                  update(
                    "passwordPolicy",
                    value as PlatformSettings["passwordPolicy"],
                  )
                }
                options={[
                  {
                    value: "standard",
                    label: t("passwordPolicyStandard"),
                  },
                  {
                    value: "strong",
                    label: t("passwordPolicyStrong"),
                  },
                ]}
                ariaLabel={t("passwordPolicy")}
                className="w-full"
              />
            </Field>
          </div>
        </Panel>
      </div>

      <Panel
        title={t("integrationsTitle")}
        description={t("integrationsDesc")}
        action={
          <Badge variant="outline" className="gap-1">
            <LockIcon aria-hidden="true" className="size-3" />
            {t("readOnly")}
          </Badge>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {integrations.map((integration) => {
            const Icon = integration.icon;
            return (
              <div
                key={integration.key}
                className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/20 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex size-8 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-border/70">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <Badge
                    variant={integration.configured ? "success" : "muted"}
                  >
                    {integration.configured
                      ? t("connected")
                      : t("notConfigured")}
                  </Badge>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold">{t(integration.key)}</p>
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {t(integration.hintKey)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {t("configNote")}
        </p>
      </Panel>

      <Panel
        title={t("resetTitle")}
        description={t("resetDesc")}
        action={
          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5"
            onClick={() => setResetOpen(true)}
          >
            <RotateCcwIcon aria-hidden="true" />
            {t("resetButton")}
          </Button>
        }
      >
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {t("adminOnly")}
        </p>
      </Panel>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={t("resetConfirmTitle")}
        description={t("resetConfirmDesc")}
        confirmLabel={t("resetButton")}
        cancelLabel={tActions("cancel")}
        destructive
        onConfirm={handleReset}
      />
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 rounded-xl border border-border/70 px-3.5 py-3",
        checked ? "bg-muted/25" : "bg-transparent",
      )}
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium">{label}</p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {hint}
        </p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        className="mt-0.5"
      />
    </div>
  );
}
