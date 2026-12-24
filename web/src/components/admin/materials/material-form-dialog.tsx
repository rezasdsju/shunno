"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2Icon, FileTextIcon, SaveIcon, UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { FilterSelect } from "@/components/admin/ui/filters";
import { Field, TagInput } from "@/components/admin/ui/form";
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
  formatFileSize,
  localized,
} from "@/lib/admin/format";
import { getNodePath } from "@/lib/admin/selectors";
import { useAdminActor } from "@/lib/admin/use-admin-actor";
import { useAdminStore } from "@/lib/admin/store";
import type {
  LocalizedText,
  Material,
  MaterialStatus,
  MaterialType,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const SUBJECT_KINDS = new Set(["subject", "bcs", "department", "admission", "job"]);

const MATERIAL_TYPES: MaterialType[] = ["pdf", "note", "slides", "video", "link"];

type FormErrors = {
  title?: string;
  taxonomy?: string;
  file?: string;
};

export function MaterialFormDialog({
  open,
  onOpenChange,
  material,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  material?: Material;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-2xl">
        {open ? (
          <MaterialForm
            key={material?.id ?? "new"}
            material={material}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}

function MaterialForm({
  material,
  onDone,
}: {
  material?: Material;
  onDone: () => void;
}) {
  const t = useTranslations("Admin.materials");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { academicNodes, upsertMaterial } = useAdminStore();
  const actor = useAdminActor();

  const [title, setTitle] = useState<LocalizedText>(
    material?.title ?? { en: "", bn: "" },
  );
  const [description, setDescription] = useState<LocalizedText>(
    material?.description ?? { en: "", bn: "" },
  );
  const [type, setType] = useState<MaterialType>(material?.type ?? "pdf");
  const [levelId, setLevelId] = useState(material?.levelId ?? "");
  const [subjectId, setSubjectId] = useState(material?.subjectId ?? "");
  const [chapterId, setChapterId] = useState(material?.chapterId ?? "");
  const [tags, setTags] = useState<string[]>(material?.tags ?? []);
  const [fileName, setFileName] = useState(material?.fileName ?? "");
  const [fileSizeMb, setFileSizeMb] = useState(material?.fileSizeMb ?? 0);
  const [errors, setErrors] = useState<FormErrors>({});

  const levels = useMemo(
    () => academicNodes.filter((node) => node.kind === "level"),
    [academicNodes],
  );
  const subjects = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          SUBJECT_KINDS.has(node.kind) &&
          (!levelId ||
            getNodePath(academicNodes, node.id).some(
              (item) => item.id === levelId,
            )),
      ),
    [academicNodes, levelId],
  );
  const chapters = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          node.kind === "chapter" &&
          Boolean(subjectId) &&
          getNodePath(academicNodes, node.id).some(
            (item) => item.id === subjectId,
          ),
      ),
    [academicNodes, subjectId],
  );

  const clearError = (key: keyof FormErrors) =>
    setErrors((current) =>
      current[key] ? { ...current, [key]: undefined } : current,
    );

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setFileSizeMb(
      Math.max(0.1, Math.round((file.size / (1024 * 1024)) * 10) / 10),
    );
    clearError("file");
  };

  const save = (targetStatus: MaterialStatus) => {
    const nextErrors: FormErrors = {};
    if (!title.en.trim() || !title.bn.trim()) {
      nextErrors.title = t("validationTitle");
    }
    if (!levelId || !subjectId) {
      nextErrors.taxonomy = t("validationTaxonomy");
    }
    if (!fileName) {
      nextErrors.file = t("validationFile");
    }
    setErrors(nextErrors);
    const firstError = Object.values(nextErrors).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }

    const now = new Date().toISOString();
    const isEdit = Boolean(material);
    const status = targetStatus;
    const next: Material = {
      id: material?.id ?? `mat-${Date.now().toString(36)}`,
      title: { en: title.en.trim(), bn: title.bn.trim() },
      description: {
        en: description.en.trim(),
        bn: description.bn.trim(),
      },
      type,
      status,
      levelId,
      subjectId,
      chapterId: chapterId || undefined,
      fileName,
      fileSizeMb: fileSizeMb || 0.1,
      pages: material?.pages,
      downloads: material?.downloads ?? 0,
      views: material?.views ?? 0,
      tags,
      author: material?.author ?? actor.name,
      createdAt: material?.createdAt ?? now,
      updatedAt: now,
      publishedAt:
        status === "published"
          ? (material?.publishedAt ?? now)
          : material?.publishedAt,
    };

    upsertMaterial(next);
    if (isEdit) {
      toast.success(t("updateSuccess"));
    } else {
      toast.success(t("uploadSuccess"), { description: t("uploadSuccessHint") });
    }
    onDone();
  };

  const isEdit = Boolean(material);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEdit ? t("editTitle") : t("uploadTitle")}</DialogTitle>
        <DialogDescription>
          {isEdit ? t("editDesc") : t("uploadDesc")}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={t("titleEn")}
            htmlFor="material-title-en"
            required
            error={errors.title}
          >
            <Input
              id="material-title-en"
              value={title.en}
              onChange={(event) => {
                setTitle((current) => ({ ...current, en: event.target.value }));
                clearError("title");
              }}
              placeholder={t("titlePlaceholderEn")}
              aria-invalid={Boolean(errors.title)}
            />
          </Field>
          <Field label={t("titleBn")} htmlFor="material-title-bn" required>
            <Input
              id="material-title-bn"
              value={title.bn}
              onChange={(event) => {
                setTitle((current) => ({ ...current, bn: event.target.value }));
                clearError("title");
              }}
              placeholder={t("titlePlaceholderBn")}
              aria-invalid={Boolean(errors.title)}
            />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t("descriptionEn")} htmlFor="material-desc-en">
            <Textarea
              id="material-desc-en"
              value={description.en}
              onChange={(event) =>
                setDescription((current) => ({
                  ...current,
                  en: event.target.value,
                }))
              }
              placeholder={t("descriptionPlaceholderEn")}
              rows={2}
            />
          </Field>
          <Field label={t("descriptionBn")} htmlFor="material-desc-bn">
            <Textarea
              id="material-desc-bn"
              value={description.bn}
              onChange={(event) =>
                setDescription((current) => ({
                  ...current,
                  bn: event.target.value,
                }))
              }
              placeholder={t("descriptionPlaceholderBn")}
              rows={2}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("typeLabel")} htmlFor="material-type">
            <FilterSelect
              value={type}
              onChange={(value) => setType(value as MaterialType)}
              options={MATERIAL_TYPES.map((value) => ({
                value,
                label: tEnums(`materialType.${value}`),
              }))}
              ariaLabel={t("typeLabel")}
              className="w-full"
            />
          </Field>
          <Field
            label={t("levelLabel")}
            htmlFor="material-level"
            required
            error={errors.taxonomy}
          >
            <FilterSelect
              value={levelId}
              onChange={(value) => {
                setLevelId(value);
                setSubjectId("");
                setChapterId("");
                clearError("taxonomy");
              }}
              options={[
                { value: "", label: tActions("select") },
                ...levels.map((node) => ({
                  value: node.id,
                  label: localized(node.name, locale),
                })),
              ]}
              ariaLabel={t("levelLabel")}
              className="w-full"
            />
          </Field>
          <Field label={t("subjectLabel")} htmlFor="material-subject" required>
            <FilterSelect
              value={subjectId}
              onChange={(value) => {
                setSubjectId(value);
                setChapterId("");
                clearError("taxonomy");
              }}
              options={[
                { value: "", label: tActions("select") },
                ...subjects.map((node) => ({
                  value: node.id,
                  label: localized(node.name, locale),
                })),
              ]}
              ariaLabel={t("subjectLabel")}
              className="w-full"
            />
          </Field>
          <Field label={t("chapterLabel")} htmlFor="material-chapter">
            <FilterSelect
              value={chapterId}
              onChange={setChapterId}
              options={[
                { value: "", label: tActions("select") },
                ...chapters.map((node) => ({
                  value: node.id,
                  label: localized(node.name, locale),
                })),
              ]}
              ariaLabel={t("chapterLabel")}
              className="w-full"
            />
          </Field>
        </div>

        <Field label={t("tagsLabel")} htmlFor="material-tags">
          <TagInput
            value={tags}
            onChange={setTags}
            placeholder={t("tagsPlaceholder")}
            addLabel={t("addTag")}
          />
        </Field>

        <Field
          label={t("fileLabel")}
          htmlFor="material-file"
          required
          error={errors.file}
          hint={t("fileHint")}
        >
          <label
            htmlFor="material-file"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              handleFile(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-5 text-center transition-colors",
              errors.file
                ? "border-destructive/50 bg-destructive/5"
                : "border-border hover:border-primary/40 hover:bg-muted/30",
            )}
          >
            <input
              id="material-file"
              type="file"
              className="sr-only"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />
            {fileName ? (
              <>
                <FileTextIcon
                  aria-hidden="true"
                  className="size-5 text-primary"
                />
                <span className="text-xs font-medium">
                  {t("fileSelected")}: {fileName}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {formatFileSize(fileSizeMb || 0.1, locale)} ·{" "}
                  {t("chooseFile")}
                </span>
              </>
            ) : (
              <>
                <UploadIcon
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                />
                <span className="text-xs font-medium">{t("chooseFile")}</span>
                <span className="text-[11px] text-muted-foreground">
                  {t("dropHint")}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {t("noFile")}
                </span>
              </>
            )}
          </label>
        </Field>

        <p className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {t("localOnlyHint")}
        </p>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {tActions("cancel")}
        </Button>
        {isEdit ? (
          <Button
            className="gap-1.5"
            onClick={() => save(material?.status ?? "draft")}
          >
            <SaveIcon aria-hidden="true" />
            {tActions("save")}
          </Button>
        ) : (
          <>
            <Button
              variant="outline"
              className="gap-1.5"
              onClick={() => save("draft")}
            >
              <SaveIcon aria-hidden="true" />
              {t("saveDraft")}
            </Button>
            <Button
              className="gap-1.5"
              onClick={() => save("published")}
            >
              <CheckCircle2Icon aria-hidden="true" />
              {t("publish")}
            </Button>
          </>
        )}
      </DialogFooter>
    </>
  );
}
