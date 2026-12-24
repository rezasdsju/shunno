"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AtSignIcon,
  Building2Icon,
  CameraIcon,
  CircleAlertIcon,
  GraduationCapIcon,
  ImageIcon,
  LoaderCircleIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  RefreshCwIcon,
  SaveIcon,
  Trash2Icon,
  UploadIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ApiError,
  fetchPublicClasses,
} from "@/lib/api/client";
import {
  fetchProfile,
  saveProfile,
  uploadProfileImage,
} from "@/lib/dashboard-api";
import type { ProfileView, PublicClass } from "@/lib/api/types";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const SELECT_CLASSNAMES =
  "border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none transition-colors focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50";

type FormState = {
  name: string;
  image: string;
  classId: string;
  institution: string;
  phone: string;
  bio: string;
};

function toForm(profile: ProfileView): FormState {
  return {
    name: profile.name,
    image: profile.image ?? "",
    classId: profile.classId ?? "",
    institution: profile.institution,
    phone: profile.phone,
    bio: profile.bio,
  };
}

async function loadAllClasses(signal: AbortSignal): Promise<PublicClass[]> {
  const first = await fetchPublicClasses(
    { page: 1, limit: 100 },
    { signal },
  );
  let classes = first.data;
  let page = first.meta.page;
  while (first.meta.hasNextPage && page < 5) {
    page += 1;
    const next = await fetchPublicClasses({ page, limit: 100 }, { signal });
    classes = [...classes, ...next.data];
  }
  return classes;
}

export function ProfileSettings() {
  const t = useTranslations("Profile");
  const locale = useLocale();
  const router = useRouter();
  const session = authClient.useSession();

  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [reloadKey, setReloadKey] = useState(0);
  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [form, setForm] = useState<FormState>({
    name: "",
    image: "",
    classId: "",
    institution: "",
    phone: "",
    bio: "",
  });
  const [classes, setClasses] = useState<PublicClass[]>([]);
  const [classesFailed, setClassesFailed] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const loaded = await fetchProfile();
        if (controller.signal.aborted) {
          return;
        }
        setProfile(loaded);
        setForm(toForm(loaded));
        setStatus("ready");
        setClassesFailed(false);

        try {
          const loadedClasses = await loadAllClasses(controller.signal);
          if (!controller.signal.aborted) {
            setClasses(loadedClasses);
          }
        } catch {
          if (!controller.signal.aborted) {
            setClassesFailed(true);
          }
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus("error");
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [reloadKey]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError(null);
  }

  function startEditing() {
    if (!profile) {
      return;
    }
    setForm(toForm(profile));
    setFieldErrors({});
    setFormError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    if (profile) {
      setForm(toForm(profile));
    }
    setFieldErrors({});
    setFormError(null);
    setIsEditing(false);
  }

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {};
    const name = form.name.trim();
    if (!name) {
      errors.name = t("validationName");
    } else if (name.length > 120) {
      errors.name = t("validationNameLength");
    }

    const imageUrl = form.image.trim();
    if (imageUrl) {
      if (imageUrl.length > 2048) {
        errors.image = t("validationImageUrl");
      } else {
        try {
          const parsed = new URL(imageUrl);
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            errors.image = t("validationImageUrl");
          }
        } catch {
          errors.image = t("validationImageUrl");
        }
      }
    }

    if (form.institution.trim().length > 200) {
      errors.institution = t("validationInstitution");
    }
    if (form.phone.trim().length > 30) {
      errors.phone = t("validationPhone");
    }
    if (form.bio.trim().length > 500) {
      errors.bio = t("validationBio");
    }
    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || isUploading) {
      return;
    }

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(t("validationSummary"));
      return;
    }

    setIsSaving(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const saved = await saveProfile({
        name: form.name.trim(),
        image: form.image.trim() || null,
        classId: form.classId || null,
        institution: form.institution.trim(),
        phone: form.phone.trim(),
        bio: form.bio.trim(),
      });
      setProfile(saved);
      setForm(toForm(saved));
      setIsEditing(false);
      toast.success(t("saved"));
      void session.refetch?.();
      router.refresh();
    } catch (cause) {
      if (cause instanceof ApiError) {
        const detailErrors: Record<string, string> = {};
        for (const detail of cause.details ?? []) {
          const key = detail.path.split(".")[0] ?? detail.path;
          detailErrors[key] = detail.message;
        }
        if (Object.keys(detailErrors).length > 0) {
          setFieldErrors(detailErrors);
        }
        setFormError(cause.message || t("saveError"));
      } else {
        setFormError(t("saveError"));
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isUploading) {
      return;
    }
    if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
      setFormError(t("imageInvalidType"));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFormError(t("imageTooLarge"));
      return;
    }

    setIsUploading(true);
    setFormError(null);
    try {
      const url = await uploadProfileImage(file);
      updateField("image", url);
      toast.success(t("imageUploaded"));
    } catch (cause) {
      toast.error(t("imageUploadError"), {
        description: cause instanceof Error ? cause.message : undefined,
      });
    } finally {
      setIsUploading(false);
    }
  }

  if (status === "loading") {
    return (
      <Card className="flex min-h-72 flex-col items-center justify-center gap-3 text-center">
        <LoaderCircleIcon
          aria-hidden="true"
          className="size-6 animate-spin text-primary"
        />
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      </Card>
    );
  }

  if (status === "error" || !profile) {
    return (
      <Card className="flex min-h-72 flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="bg-destructive/10 text-destructive flex size-12 items-center justify-center rounded-2xl">
          <CircleAlertIcon aria-hidden="true" className="size-6" />
        </span>
        <h1 className="text-lg font-semibold tracking-tight">
          {t("loadErrorTitle")}
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {t("loadErrorDescription")}
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-1 gap-2"
          onClick={() => {
            setStatus("loading");
            setReloadKey((current) => current + 1);
          }}
        >
          <RefreshCwIcon aria-hidden="true" className="size-3.5" />
          {t("retry")}
        </Button>
      </Card>
    );
  }

  const roleLabel =
    profile.role === "admin" ? t("roles.admin") : t("roles.student");
  const previewImage = form.image.trim() || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            <UserRoundIcon aria-hidden="true" className="size-3.5 text-primary" />
            {t("eyebrow")}
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
        </div>
        {isEditing ? null : (
          <Button
            type="button"
            onClick={startEditing}
            className="w-fit gap-2 rounded-xl"
          >
            <PencilIcon aria-hidden="true" className="size-4" />
            {t("edit")}
          </Button>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("image")}</CardTitle>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("imageHint")}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    key={previewImage ?? "no-image"}
                    name={form.name || profile.name}
                    email={profile.email}
                    image={previewImage}
                    size="lg"
                    className="size-20 text-lg shadow-md shadow-primary/15"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-semibold">{t("preview")}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {profile.email || t("noEmail")}
                    </p>
                    {previewImage ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="gap-1.5 px-0 text-destructive hover:bg-transparent hover:text-destructive/80"
                        onClick={() => updateField("image", "")}
                      >
                        <Trash2Icon aria-hidden="true" className="size-3" />
                        {t("removeImage")}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <ImageIcon aria-hidden="true" className="size-3" />
                        {t("noImage")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-image-url" className="text-xs font-medium">
                    {t("imageUrl")}
                  </label>
                  <Input
                    id="profile-image-url"
                    type="url"
                    inputMode="url"
                    value={form.image}
                    onChange={(event) =>
                      updateField("image", event.target.value)
                    }
                    placeholder={t("imageUrlPlaceholder")}
                    aria-invalid={Boolean(fieldErrors.image)}
                  />
                  {fieldErrors.image ? (
                    <p className="text-xs text-destructive">{fieldErrors.image}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium">{t("uploadImage")}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="profile-image-file"
                      className={cn(
                        "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-muted focus-within:ring-2 focus-within:ring-ring",
                        isUploading && "pointer-events-none opacity-60",
                      )}
                    >
                      {isUploading ? (
                        <LoaderCircleIcon
                          aria-hidden="true"
                          className="size-4 animate-spin"
                        />
                      ) : (
                        <UploadIcon aria-hidden="true" className="size-4" />
                      )}
                      {isUploading ? t("uploading") : t("chooseFile")}
                    </label>
                    <input
                      id="profile-image-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                      className="sr-only"
                      onChange={(event) => void handleFileChange(event)}
                      disabled={isUploading}
                    />
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <CameraIcon aria-hidden="true" className="size-3" />
                      {t("uploadConstraints")}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("personalInfo")}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="profile-name" className="text-xs font-medium">
                    {t("name")}
                  </label>
                  <Input
                    id="profile-name"
                    value={form.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    placeholder={t("namePlaceholder")}
                    maxLength={120}
                    required
                    aria-invalid={Boolean(fieldErrors.name)}
                  />
                  {fieldErrors.name ? (
                    <p className="text-xs text-destructive">{fieldErrors.name}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className="text-xs font-medium">
                    {t("email")}
                  </label>
                  <div className="relative">
                    <MailIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="profile-email"
                      type="email"
                      value={profile.email}
                      readOnly
                      disabled
                      className="pl-8"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {t("emailHint")}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-phone" className="text-xs font-medium">
                    {t("phone")}
                  </label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(event) => updateField("phone", event.target.value)}
                    placeholder={t("phonePlaceholder")}
                    maxLength={30}
                    aria-invalid={Boolean(fieldErrors.phone)}
                  />
                  {fieldErrors.phone ? (
                    <p className="text-xs text-destructive">{fieldErrors.phone}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="profile-class" className="text-xs font-medium">
                    {t("class")}
                  </label>
                  <select
                    id="profile-class"
                    value={form.classId}
                    onChange={(event) =>
                      updateField("classId", event.target.value)
                    }
                    className={SELECT_CLASSNAMES}
                    disabled={classesFailed}
                  >
                    <option value="">{t("classNone")}</option>
                    {profile.classId &&
                    !classes.some((item) => item.id === profile.classId) &&
                    profile.className ? (
                      <option value={profile.classId}>{profile.className}</option>
                    ) : null}
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.classId ? (
                    <p className="text-xs text-destructive">
                      {fieldErrors.classId}
                    </p>
                  ) : classesFailed ? (
                    <p className="text-xs text-destructive">
                      {t("classLoadError")}
                    </p>
                  ) : (
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {t("classHint")}
                    </p>
                  )}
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
                      updateField("institution", event.target.value)
                    }
                    placeholder={t("institutionPlaceholder")}
                    maxLength={200}
                    aria-invalid={Boolean(fieldErrors.institution)}
                  />
                  {fieldErrors.institution ? (
                    <p className="text-xs text-destructive">
                      {fieldErrors.institution}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="profile-bio" className="text-xs font-medium">
                    {t("bio")}
                  </label>
                  <Textarea
                    id="profile-bio"
                    rows={4}
                    value={form.bio}
                    onChange={(event) => updateField("bio", event.target.value)}
                    placeholder={t("bioPlaceholder")}
                    maxLength={500}
                    aria-invalid={Boolean(fieldErrors.bio)}
                    className="min-h-24"
                  />
                  <div className="flex items-center justify-between gap-2">
                    {fieldErrors.bio ? (
                      <p className="text-xs text-destructive">
                        {fieldErrors.bio}
                      </p>
                    ) : (
                      <span />
                    )}
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {form.bio.length}/500
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <CircleAlertIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
              />
              <p className="min-w-0 flex-1 leading-relaxed">{formError}</p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="gap-2 rounded-xl"
              onClick={cancelEditing}
              disabled={isSaving || isUploading}
            >
              <XIcon aria-hidden="true" className="size-4" />
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              className="gap-2 rounded-xl"
              disabled={isSaving || isUploading}
            >
              {isSaving ? (
                <LoaderCircleIcon
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
              ) : (
                <SaveIcon aria-hidden="true" className="size-4" />
              )}
              {isSaving ? t("saving") : t("save")}
            </Button>
          </div>
        </form>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <Card className="overflow-hidden">
            <div className="relative h-24 bg-gradient-to-br from-primary/20 via-violet-500/15 to-sky-500/15">
              <div
                aria-hidden="true"
                className="absolute -top-10 -right-8 size-32 rounded-full bg-primary/20 blur-2xl"
              />
            </div>
            <CardContent className="-mt-10 space-y-3 p-5">
              <UserAvatar
                key={profile.image ?? "no-image"}
                name={profile.name}
                email={profile.email}
                image={profile.image}
                size="lg"
                className="size-20 text-lg ring-4 ring-background shadow-md shadow-primary/15"
              />
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  {profile.name}
                </h2>
                <p className="text-sm text-muted-foreground">{profile.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  <UserRoundIcon aria-hidden="true" className="size-3" />
                  {roleLabel}
                </span>
                {profile.className ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-foreground">
                    <GraduationCapIcon aria-hidden="true" className="size-3 text-primary" />
                    {profile.className}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border/80 px-2.5 py-1 text-[11px] text-muted-foreground">
                    <GraduationCapIcon aria-hidden="true" className="size-3" />
                    {t("noClass")}
                  </span>
                )}
              </div>
              <div className="border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                {profile.updatedAt
                  ? t("updatedAtValue", {
                      date: new Intl.DateTimeFormat(locale, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(profile.updatedAt)),
                    })
                  : t("neverUpdated")}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{t("personalInfo")}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <DetailRow
                  icon={AtSignIcon}
                  label={t("name")}
                  value={profile.name}
                />
                <DetailRow
                  icon={MailIcon}
                  label={t("email")}
                  value={profile.email || t("notSet")}
                />
                <DetailRow
                  icon={GraduationCapIcon}
                  label={t("class")}
                  value={profile.className || t("notSet")}
                />
                <DetailRow
                  icon={PhoneIcon}
                  label={t("phone")}
                  value={profile.phone || t("notSet")}
                />
                <div className="sm:col-span-2">
                  <DetailRow
                    icon={Building2Icon}
                    label={t("institution")}
                    value={profile.institution || t("notSet")}
                  />
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {t("bio")}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                    {profile.bio || t("notSet")}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-dashed bg-muted/20">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">{t("account")}</p>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
                    {t("accountDescription")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-fit shrink-0 gap-2 rounded-xl"
                  onClick={startEditing}
                >
                  <PencilIcon aria-hidden="true" className="size-4" />
                  {t("edit")}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof AtSignIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
        <Icon aria-hidden="true" className="size-3 text-primary" />
        {label}
      </p>
      <p className="mt-1.5 text-sm break-words text-foreground">{value}</p>
    </div>
  );
}
