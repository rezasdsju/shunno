"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/student/ui/page-header";
import { ConfirmDialog } from "@/components/student/dialogs/confirm-dialog";
import { useStudentData } from "@/lib/student/store";
import type {
  NotificationPreferences,
  StudentProfile,
} from "@/lib/student/types";

const LEVELS = [
  "class-1",
  "class-2",
  "class-3",
  "class-4",
  "class-5",
  "class-6",
  "class-7",
  "class-8",
  "class-9",
  "class-10",
  "class-11",
  "class-12",
  "higher-secondary",
  "university",
  "admission",
  "bcs",
  "job",
] as const;

const BOARDS = [
  "dhaka",
  "chatogram",
  "rajshahi",
  "khulna",
  "barishal",
  "sylhet",
  "rangpur",
  "mymensingh",
  "other",
] as const;

const STREAMS = ["science", "arts", "commerce"] as const;

type FormState = {
  name: string;
  email: string;
  academicLevel: string;
  board: string;
  stream: string;
  institution: string;
  goals: string;
  interests: string;
  preferences: NotificationPreferences;
};

function ProfileForm({
  profile,
  onSave,
}: {
  profile: StudentProfile;
  onSave: (profile: StudentProfile) => void;
}) {
  const t = useTranslations("Student.profile");
  const tLevels = useTranslations("Student.profile.levels") as (
    key: string,
  ) => string;
  const tBoards = useTranslations("Student.profile.boards") as (
    key: string,
  ) => string;
  const tStreams = useTranslations("Student.profile.streams") as (
    key: string,
  ) => string;

  const [form, setForm] = useState<FormState>({
    name: profile.name,
    email: profile.email,
    academicLevel: profile.academicLevel,
    board: profile.board,
    stream: profile.stream,
    institution: profile.institution,
    goals: profile.goals.join(", "),
    interests: profile.interests.join(", "),
    preferences: profile.preferences,
  });
  const [error, setError] = useState("");

  const update = (
    key: Exclude<keyof FormState, "preferences">,
    value: string,
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const updatePreference = (
    key: keyof NotificationPreferences,
    value: boolean,
  ) => {
    setForm((current) => ({
      ...current,
      preferences: { ...current.preferences, [key]: value },
    }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
    ) {
      setError(t("saveError"));
      return;
    }

    setError("");
    onSave({
      name: form.name.trim(),
      email: form.email.trim(),
      academicLevel: form.academicLevel,
      board: form.board,
      stream: form.stream,
      institution: form.institution.trim(),
      goals: form.goals
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      interests: form.interests
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
      preferences: form.preferences,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {t("personalInfo")}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="text-xs font-medium">
                {t("name")}
              </label>
              <Input
                id="profile-name"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="profile-email" className="text-xs font-medium">
                {t("email")}
              </label>
              <Input
                id="profile-email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="profile-institution"
                className="text-xs font-medium"
              >
                {t("institution")}
              </label>
              <Input
                id="profile-institution"
                value={form.institution}
                onChange={(event) =>
                  update("institution", event.target.value)
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {t("academicPreferences")}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="profile-level"
                className="text-xs font-medium"
              >
                {t("academicLevel")}
              </label>
              <select
                id="profile-level"
                value={form.academicLevel}
                onChange={(event) =>
                  update("academicLevel", event.target.value)
                }
                className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
              >
                {LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {tLevels(value)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="profile-board" className="text-xs font-medium">
                {t("board")}
              </label>
              <select
                id="profile-board"
                value={form.board}
                onChange={(event) => update("board", event.target.value)}
                className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
              >
                {BOARDS.map((value) => (
                  <option key={value} value={value}>
                    {tBoards(value)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="profile-stream" className="text-xs font-medium">
                {t("stream")}
              </label>
              <select
                id="profile-stream"
                value={form.stream}
                onChange={(event) => update("stream", event.target.value)}
                className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
              >
                {STREAMS.map((value) => (
                  <option key={value} value={value}>
                    {tStreams(value)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="profile-goals" className="text-xs font-medium">
                {t("goals")}
              </label>
              <Textarea
                id="profile-goals"
                rows={3}
                value={form.goals}
                onChange={(event) => update("goals", event.target.value)}
                placeholder={t("goalsPlaceholder")}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="profile-interests" className="text-xs font-medium">
                {t("interests")}
              </label>
              <Textarea
                id="profile-interests"
                rows={3}
                value={form.interests}
                onChange={(event) =>
                  update("interests", event.target.value)
                }
                placeholder={t("interestsPlaceholder")}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {t("notificationPreferences")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{t("examAlerts")}</p>
              <p className="text-xs text-muted-foreground">
                {t("descriptionAlerts")}
              </p>
            </div>
            <Switch
              checked={form.preferences.examAlerts}
              onCheckedChange={(checked) =>
                updatePreference("examAlerts", checked)
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{t("announcements")}</p>
              <p className="text-xs text-muted-foreground">
                {t("descriptionAlerts")}
              </p>
            </div>
            <Switch
              checked={form.preferences.announcements}
              onCheckedChange={(checked) =>
                updatePreference("announcements", checked)
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{t("messages")}</p>
              <p className="text-xs text-muted-foreground">
                {t("descriptionAlerts")}
              </p>
            </div>
            <Switch
              checked={form.preferences.messages}
              onCheckedChange={(checked) =>
                updatePreference("messages", checked)
              }
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">{t("email")}</p>
              <p className="text-xs text-muted-foreground">
                {t("descriptionAlerts")}
              </p>
            </div>
            <Switch
              checked={form.preferences.email}
              onCheckedChange={(checked) =>
                updatePreference("email", checked)
              }
            />
          </div>
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit">{t("save")}</Button>
      </div>
    </form>
  );
}

export default function ProfilePage() {
  const { data, actions } = useStudentData();
  const router = useRouter();
  const t = useTranslations("Student.profile");
  const tActions = useTranslations("Student.actions");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const handleSignOut = async () => {
    try {
      await authClient.signOut();
      toast.success(tActions("signOutSuccess"));
      router.replace("/");
      router.refresh();
    } catch {
      toast.error(tActions("signOutError"), {
        description: tActions("signOutErrorHint"),
      });
    }
  };

  const handleReset = () => {
    actions.resetDemoData();
    setResetKey((current) => current + 1);
    toast.success(t("resetSuccess"));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("account")}
        title={t("title")}
        description={t("description")}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfileForm
            key={resetKey}
            profile={data.profile}
            onSave={(profile) => {
              actions.saveProfile(profile);
              toast.success(t("saved"));
            }}
          />
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("account")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("accountDescription")}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("storageNote")}
            </p>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetOpen(true)}
              >
                {t("resetDemo")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void handleSignOut();
                }}
              >
                {t("signOut")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title={t("resetConfirm")}
        description={t("resetConfirmDescription")}
        confirmLabel={t("resetDemo")}
        cancelLabel={t("cancel")}
        onConfirm={handleReset}
      />
    </div>
  );
}