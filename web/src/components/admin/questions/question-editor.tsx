"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  EyeIcon,
  PlusIcon,
  SaveIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { FilterSelect } from "@/components/admin/ui/filters";
import { Field, SegmentedControl, TagInput } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
  localized,
} from "@/lib/admin/format";
import { CURRENT_ADMIN } from "@/lib/admin/seed";
import { getNodePath } from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type {
  Difficulty,
  LocalizedText,
  Question,
  QuestionOption,
  QuestionStatus,
  QuestionType,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const SUBJECT_KINDS = new Set(["subject", "bcs", "department", "admission", "job"]);

type FormErrors = {
  prompt?: string;
  options?: string;
  answer?: string;
  taxonomy?: string;
};

function makeOption(text: LocalizedText = { en: "", bn: "" }, correct = false): QuestionOption {
  return {
    id: `opt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    correct,
  };
}

function createDefaultOptions(type: QuestionType): QuestionOption[] {
  if (type === "true-false") {
    return [
      makeOption({ en: "True", bn: "সত্য" }, true),
      makeOption({ en: "False", bn: "মিথ্যা" }, false),
    ];
  }
  return [
    makeOption({ en: "", bn: "" }, true),
    makeOption({ en: "", bn: "" }, false),
    makeOption({ en: "", bn: "" }, false),
    makeOption({ en: "", bn: "" }, false),
  ];
}

export function QuestionEditor({ questionId }: { questionId?: string }) {
  const t = useTranslations("Admin.questionEditor");
  const { hydrated, questions } = useAdminStore();
  const existing = questionId
    ? questions.find((question) => question.id === questionId)
    : undefined;

  if (!hydrated) {
    return <PageSkeleton />;
  }

  if (questionId && !existing) {
    return (
      <Panel title={t("notFoundTitle")}>
        <EmptyState
          icon={EyeIcon}
          title={t("notFoundTitle")}
          description={t("notFoundDesc")}
          action={
            <Link
              href="/admin/questions"
              className={buttonVariants({ variant: "outline", size: "sm", className: "gap-1.5" })}
            >
              <ArrowLeftIcon aria-hidden="true" />
              {t("back")}
            </Link>
          }
        />
      </Panel>
    );
  }

  return (
    <QuestionEditorForm
      key={existing?.id ?? "new"}
      existing={existing}
    />
  );
}

function QuestionEditorForm({ existing }: { existing?: Question }) {
  const t = useTranslations("Admin.questionEditor");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const tCommon = useTranslations("Admin.common");
  const locale = useLocale();
  const router = useRouter();
  const { questions, academicNodes, upsertQuestion } = useAdminStore();

  const [type, setType] = useState<QuestionType>(existing?.type ?? "single");
  const [prompt, setPrompt] = useState<LocalizedText>(
    existing?.prompt ?? { en: "", bn: "" },
  );
  const [options, setOptions] = useState<QuestionOption[]>(
    existing?.options ?? createDefaultOptions("single"),
  );
  const [explanation, setExplanation] = useState<LocalizedText>(
    existing?.explanation ?? { en: "", bn: "" },
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    existing?.difficulty ?? "medium",
  );
  const [marks, setMarks] = useState<number>(existing?.marks ?? 1);
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [levelId, setLevelId] = useState(existing?.levelId ?? "");
  const [classId, setClassId] = useState(existing?.classId ?? "");
  const [subjectId, setSubjectId] = useState(existing?.subjectId ?? "");
  const [chapterId, setChapterId] = useState(existing?.chapterId ?? "");
  const [topicId, setTopicId] = useState(existing?.topicId ?? "");
  const [examCategoryId, setExamCategoryId] = useState(existing?.examCategoryId ?? "");
  const [code, setCode] = useState(
    existing?.code ??
      `Q-${new Date().getFullYear()}-${String(questions.length + 1).padStart(3, "0")}`,
  );
  const [status] = useState<QuestionStatus>(existing?.status ?? "draft");
  const [errors, setErrors] = useState<FormErrors>({});
  const [previewOpen, setPreviewOpen] = useState(false);

  const levels = useMemo(
    () => academicNodes.filter((node) => node.kind === "level"),
    [academicNodes],
  );
  const classes = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          node.kind === "class" && (!levelId || node.parentId === levelId),
      ),
    [academicNodes, levelId],
  );
  const subjects = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          SUBJECT_KINDS.has(node.kind) &&
          (!levelId ||
            getNodePath(academicNodes, node.id).some((item) => item.id === levelId)),
      ),
    [academicNodes, levelId],
  );
  const chapters = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          node.kind === "chapter" &&
          (!subjectId ||
            getNodePath(academicNodes, node.id).some((item) => item.id === subjectId)),
      ),
    [academicNodes, subjectId],
  );
  const topics = useMemo(
    () =>
      academicNodes.filter(
        (node) => node.kind === "topic" && node.parentId === chapterId,
      ),
    [academicNodes, chapterId],
  );
  const examCategories = useMemo(
    () =>
      academicNodes.filter((node) =>
        ["admission", "job", "bcs"].includes(node.kind),
      ),
    [academicNodes],
  );

  const checklist = useMemo(
    () => [
      {
        key: "bilingual",
        label: t("checkPrompt"),
        done:
          prompt.en.trim().length > 0 &&
          prompt.bn.trim().length > 0 &&
          options.every((option) => option.text.en.trim() && option.text.bn.trim()),
      },
      { key: "options", label: t("checkOptions"), done: options.length >= 2 },
      {
        key: "answer",
        label: t("checkAnswer"),
        done: options.some((option) => option.correct),
      },
      {
        key: "explanation",
        label: t("checkExplanation"),
        done: explanation.en.trim().length > 0,
      },
      {
        key: "taxonomy",
        label: t("checkTaxonomy"),
        done: Boolean(levelId && subjectId),
      },
    ],
    [explanation.en, levelId, options, prompt.bn, prompt.en, subjectId, t],
  );
  const completedChecks = checklist.filter((item) => item.done).length;
  const readyToPublish = completedChecks === checklist.length;

  const handleTypeChange = (next: QuestionType) => {
    if (next === type) return;
    setType(next);
    setErrors((current) => ({ ...current, options: undefined, answer: undefined }));
    if (next === "true-false") {
      setOptions(createDefaultOptions("true-false"));
    } else if (type === "true-false") {
      setOptions(createDefaultOptions(next));
    } else if (next === "single") {
      setOptions((current) => {
        const first = Math.max(
          current.findIndex((option) => option.correct),
          0,
        );
        return current.map((option, index) => ({
          ...option,
          correct: index === first,
        }));
      });
    }
  };

  const toggleCorrect = (optionId: string) => {
    setOptions((current) =>
      current.map((option) => {
        if (type === "multiple") {
          return option.id === optionId
            ? { ...option, correct: !option.correct }
            : option;
        }
        return { ...option, correct: option.id === optionId };
      }),
    );
    setErrors((current) => ({ ...current, answer: undefined }));
  };

  const updateOptionText = (
    optionId: string,
    language: keyof LocalizedText,
    value: string,
  ) => {
    setOptions((current) =>
      current.map((option) =>
        option.id === optionId
          ? { ...option, text: { ...option.text, [language]: value } }
          : option,
      ),
    );
  };

  const addOption = () => {
    setOptions((current) => [...current, makeOption()]);
  };

  const removeOption = (optionId: string) => {
    if (options.length <= 2) return;
    setOptions((current) => current.filter((option) => option.id !== optionId));
  };

  const validate = () => {
    const nextErrors: FormErrors = {};
    if (!prompt.en.trim()) {
      nextErrors.prompt = t("validationPrompt");
    }
    if (
      options.length < 2 ||
      options.some((option) => !option.text.en.trim())
    ) {
      nextErrors.options = t("validationOptions");
    }
    if (!options.some((option) => option.correct)) {
      nextErrors.answer = t("validationAnswer");
    }
    if (!levelId || !subjectId) {
      nextErrors.taxonomy = t("validationTaxonomy");
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const save = (targetStatus: QuestionStatus) => {
    if (!validate()) {
      return;
    }
    const now = new Date().toISOString();
    let finalOptions = options.map((option) => ({
      ...option,
      text: {
        en: option.text.en.trim(),
        bn: option.text.bn.trim(),
      },
    }));
    if (type === "single" || type === "true-false") {
      const correctIndex = Math.max(
        finalOptions.findIndex((option) => option.correct),
        0,
      );
      finalOptions = finalOptions.map((option, index) => ({
        ...option,
        correct: index === correctIndex,
      }));
    }
    const id = existing?.id ?? `q-${Date.now().toString(36)}`;
    const nextQuestion: Question = {
      id,
      code: code.trim() || `Q-${Date.now().toString(36).toUpperCase()}`,
      type,
      prompt: { en: prompt.en.trim(), bn: prompt.bn.trim() },
      options: finalOptions,
      explanation: { en: explanation.en.trim(), bn: explanation.bn.trim() },
      difficulty,
      marks: Number.isFinite(marks) && marks > 0 ? marks : 1,
      tags,
      status: targetStatus,
      levelId,
      classId: classId || undefined,
      groupId: existing?.groupId,
      subjectId,
      chapterId: chapterId || undefined,
      topicId: topicId || undefined,
      examCategoryId: examCategoryId || undefined,
      author: existing?.author ?? CURRENT_ADMIN.name,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      stats: existing?.stats ?? { attempts: 0, correctRate: 0 },
    };
    upsertQuestion(nextQuestion);
    if (targetStatus === "published") {
      toast.success(t("publishSuccess"), { description: t("publishSuccessHint") });
    } else {
      toast.success(t("saveSuccess"), { description: t("saveSuccessHint") });
    }
    if (!existing) {
      router.replace(`/admin/questions/${id}`);
    } else {
      setErrors({});
    }
  };

  const correctAnswers = options.filter((option) => option.correct);

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:underline"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
          {t("back")}
        </Link>
      </div>

      <PageHeader
        eyebrow={existing ? t("eyebrowEdit") : t("eyebrowNew")}
        title={existing ? t("titleEdit") : t("titleNew")}
        description={existing ? t("descriptionEdit") : t("descriptionNew")}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setPreviewOpen(true)}
            >
              <EyeIcon aria-hidden="true" />
              {t("preview")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => save("draft")}
            >
              <SaveIcon aria-hidden="true" />
              {t("saveDraft")}
            </Button>
            <Button
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => save("published")}
            >
              <CheckCircle2Icon aria-hidden="true" />
              {t("publish")}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel title={t("detailsTitle")} description={t("detailsDesc")}>
            <div className="space-y-4">
              <Field label={t("typeLabel")}>
                <SegmentedControl<QuestionType>
                  value={type}
                  onChange={handleTypeChange}
                  ariaLabel={t("typeLabel")}
                  options={[
                    { value: "single", label: tEnums("questionType.single") },
                    { value: "multiple", label: tEnums("questionType.multiple") },
                    { value: "true-false", label: tEnums("questionType.true-false") },
                  ]}
                />
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {t("typeHelp")}
                </p>
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={t("promptEn")}
                  htmlFor="question-prompt-en"
                  required
                  error={errors.prompt}
                >
                  <Textarea
                    id="question-prompt-en"
                    value={prompt.en}
                    onChange={(event) => {
                      setPrompt((current) => ({ ...current, en: event.target.value }));
                      setErrors((current) => ({ ...current, prompt: undefined }));
                    }}
                    placeholder={t("promptPlaceholderEn")}
                    rows={4}
                    aria-invalid={Boolean(errors.prompt)}
                  />
                </Field>
                <Field label={t("promptBn")} htmlFor="question-prompt-bn">
                  <Textarea
                    id="question-prompt-bn"
                    value={prompt.bn}
                    onChange={(event) =>
                      setPrompt((current) => ({ ...current, bn: event.target.value }))
                    }
                    placeholder={t("promptPlaceholderBn")}
                    rows={4}
                  />
                </Field>
              </div>
            </div>
          </Panel>

          <Panel title={t("optionsTitle")} description={t("optionsDesc")}>
            <div className="space-y-3">
              <p className="text-[11px] text-muted-foreground">
                {type === "multiple" ? t("correctAnswers") : t("correctAnswer")}
                {" · "}
                {t("optionCorrectHint")}
              </p>
              <ul className="space-y-2.5">
                {options.map((option, index) => (
                  <li
                    key={option.id}
                    className={cn(
                      "rounded-xl border p-3 transition-colors",
                      option.correct
                        ? "border-emerald-500/40 bg-emerald-500/[0.05]"
                        : "border-border/70 bg-background/50",
                    )}
                  >
                    {type === "true-false" ? (
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          aria-pressed={option.correct}
                          onClick={() => toggleCorrect(option.id)}
                          className="flex flex-1 items-center gap-2.5 text-left text-sm font-medium outline-none focus-visible:underline"
                        >
                          <span
                            className={cn(
                              "inline-flex size-5 shrink-0 items-center justify-center rounded-full border",
                              option.correct
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-border bg-background text-transparent",
                            )}
                          >
                            <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
                          </span>
                          {index === 0 ? t("trueLabel") : t("falseLabel")}
                        </button>
                        {option.correct ? (
                          <span className="text-[10px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                            {t("correctAnswer")}
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
                        <button
                          type="button"
                          aria-pressed={option.correct}
                          aria-label={`${t("correctAnswer")} ${index + 1}`}
                          onClick={() => toggleCorrect(option.id)}
                          className={cn(
                            "mt-1 inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            type === "multiple" ? "rounded-md" : "rounded-full",
                            option.correct
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-border bg-background text-transparent hover:border-emerald-500/50",
                          )}
                        >
                          <CheckCircle2Icon aria-hidden="true" className="size-3.5" />
                        </button>
                        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                          <Input
                            value={option.text.en}
                            onChange={(event) =>
                              updateOptionText(option.id, "en", event.target.value)
                            }
                            placeholder={t("optionPlaceholder")}
                            aria-label={`${t("optionPlaceholder")} ${index + 1} (EN)`}
                          />
                          <Input
                            value={option.text.bn}
                            onChange={(event) =>
                              updateOptionText(option.id, "bn", event.target.value)
                            }
                            placeholder={t("optionPlaceholderBn")}
                            aria-label={`${t("optionPlaceholder")} ${index + 1} (BN)`}
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("removeOption")}
                          disabled={options.length <= 2}
                          onClick={() => removeOption(option.id)}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2Icon aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              {errors.options ? (
                <p className="text-xs text-destructive">{errors.options}</p>
              ) : null}
              {errors.answer ? (
                <p className="text-xs text-destructive">{errors.answer}</p>
              ) : null}

              {type !== "true-false" ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={addOption}>
                    <PlusIcon aria-hidden="true" />
                    {t("addOption")}
                  </Button>
                  <span className="text-[11px] text-muted-foreground">
                    {t("minimumOptions")}
                  </span>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title={t("explanationTitle")} description={t("explanationDesc")}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={t("promptEn")} htmlFor="question-explanation-en">
                <Textarea
                  id="question-explanation-en"
                  value={explanation.en}
                  onChange={(event) =>
                    setExplanation((current) => ({ ...current, en: event.target.value }))
                  }
                  placeholder={t("explanationPlaceholderEn")}
                  rows={3}
                />
              </Field>
              <Field label={t("promptBn")} htmlFor="question-explanation-bn">
                <Textarea
                  id="question-explanation-bn"
                  value={explanation.bn}
                  onChange={(event) =>
                    setExplanation((current) => ({ ...current, bn: event.target.value }))
                  }
                  placeholder={t("explanationPlaceholderBn")}
                  rows={3}
                />
              </Field>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t("organizationTitle")} description={t("organizationDesc")}>
            <div className="space-y-3.5">
              <Field label={t("levelLabel")} htmlFor="question-level" required>
                <FilterSelect
                  value={levelId}
                  onChange={(value) => {
                    setLevelId(value);
                    setClassId("");
                    setSubjectId("");
                    setChapterId("");
                    setTopicId("");
                    setErrors((current) => ({ ...current, taxonomy: undefined }));
                  }}
                  options={[
                    { value: "", label: t("selectLevel") },
                    ...levels.map((node) => ({
                      value: node.id,
                      label: localized(node.name, locale),
                    })),
                  ]}
                  ariaLabel={t("levelLabel")}
                  className="w-full"
                />
              </Field>
              <Field label={t("classLabel")} htmlFor="question-class">
                <FilterSelect
                  value={classId}
                  onChange={setClassId}
                  options={[
                    { value: "", label: t("noClass") },
                    ...classes.map((node) => ({
                      value: node.id,
                      label: localized(node.name, locale),
                    })),
                  ]}
                  ariaLabel={t("classLabel")}
                  className="w-full"
                />
              </Field>
              <Field label={t("subjectLabel")} htmlFor="question-subject" required>
                <FilterSelect
                  value={subjectId}
                  onChange={(value) => {
                    setSubjectId(value);
                    setChapterId("");
                    setTopicId("");
                    setErrors((current) => ({ ...current, taxonomy: undefined }));
                  }}
                  options={[
                    { value: "", label: t("selectSubject") },
                    ...subjects.map((node) => ({
                      value: node.id,
                      label: localized(node.name, locale),
                    })),
                  ]}
                  ariaLabel={t("subjectLabel")}
                  className="w-full"
                />
              </Field>
              <Field label={t("chapterLabel")} htmlFor="question-chapter">
                <FilterSelect
                  value={chapterId}
                  onChange={(value) => {
                    setChapterId(value);
                    setTopicId("");
                  }}
                  options={[
                    { value: "", label: t("noChapter") },
                    ...chapters.map((node) => ({
                      value: node.id,
                      label: localized(node.name, locale),
                    })),
                  ]}
                  ariaLabel={t("chapterLabel")}
                  className="w-full"
                />
              </Field>
              <Field label={t("topicLabel")} htmlFor="question-topic">
                <FilterSelect
                  value={topicId}
                  onChange={setTopicId}
                  options={[
                    { value: "", label: t("noTopic") },
                    ...topics.map((node) => ({
                      value: node.id,
                      label: localized(node.name, locale),
                    })),
                  ]}
                  ariaLabel={t("topicLabel")}
                  className="w-full"
                />
              </Field>
              <Field label={t("examCategoryLabel")} htmlFor="question-category">
                <FilterSelect
                  value={examCategoryId}
                  onChange={setExamCategoryId}
                  options={[
                    { value: "", label: t("noCategory") },
                    ...examCategories.map((node) => ({
                      value: node.id,
                      label: localized(node.name, locale),
                    })),
                  ]}
                  ariaLabel={t("examCategoryLabel")}
                  className="w-full"
                />
              </Field>
              {errors.taxonomy ? (
                <p className="text-xs text-destructive">{errors.taxonomy}</p>
              ) : null}
            </div>
          </Panel>

          <Panel>
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <Field label={t("marksLabel")} htmlFor="question-marks">
                  <Input
                    id="question-marks"
                    type="number"
                    min={1}
                    max={100}
                    value={marks}
                    onChange={(event) => setMarks(Number(event.target.value))}
                  />
                </Field>
                <Field label={t("codeLabel")} htmlFor="question-code">
                  <Input
                    id="question-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    spellCheck={false}
                  />
                </Field>
              </div>
              <Field label={t("difficultyLabel")}>
                <SegmentedControl<Difficulty>
                  value={difficulty}
                  onChange={setDifficulty}
                  ariaLabel={t("difficultyLabel")}
                  options={[
                    { value: "easy", label: tEnums("difficulty.easy") },
                    { value: "medium", label: tEnums("difficulty.medium") },
                    { value: "hard", label: tEnums("difficulty.hard") },
                  ]}
                />
              </Field>
              <Field label={t("tagsLabel")}>
                <TagInput
                  value={tags}
                  onChange={setTags}
                  placeholder={t("tagsPlaceholder")}
                  addLabel={t("tagsLabel")}
                />
              </Field>
            </div>
          </Panel>

          <Panel title={t("metadataTitle")} description={t("metadataDesc")}>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{t("statusLabel")}</dt>
                <dd>
                  <StatusBadge status={status} group="questionStatus" />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{t("authorLabel")}</dt>
                <dd className="text-right font-medium">{existing?.author ?? CURRENT_ADMIN.name}</dd>
              </div>
              {existing ? (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{t("createdLabel")}</dt>
                    <dd className="text-right font-medium">
                      {formatDateTime(existing.createdAt, locale)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{t("updatedLabel")}</dt>
                    <dd className="text-right font-medium">
                      {formatDateTime(existing.updatedAt, locale)}
                    </dd>
                  </div>
                </>
              ) : null}
            </dl>
          </Panel>

          <Panel title={t("checklistTitle")} description={t("checklistDesc")}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
                <div>
                  <p className="text-[11px] text-muted-foreground">{t("qualityScore")}</p>
                  <p className="text-sm font-semibold">
                    {readyToPublish ? t("excellent") : t("needsWork")}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    readyToPublish ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400",
                  )}
                >
                  {completedChecks}/{checklist.length}
                </span>
              </div>
              <ul className="space-y-2">
                {checklist.map((item) => (
                  <li key={item.key} className="flex items-start gap-2 text-xs">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full",
                        item.done
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {item.done ? (
                        <CheckCircle2Icon className="size-3" />
                      ) : (
                        <span className="size-1 rounded-full bg-current" />
                      )}
                    </span>
                    <span className={item.done ? "text-foreground" : "text-muted-foreground"}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="rounded-lg bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {t("reuseHint")}
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("previewTitle")}</DialogTitle>
            <DialogDescription>{t("previewDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                {tEnums(`questionType.${type}`)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {marks} {tCommon("marks").toLowerCase()} · {tEnums(`difficulty.${difficulty}`)}
              </span>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
              <p className="text-sm leading-relaxed font-medium">
                {prompt.en.trim() || t("promptPlaceholderEn")}
              </p>
              {prompt.bn.trim() ? (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {prompt.bn}
                </p>
              ) : null}
            </div>
            <ul className="space-y-2">
              {options.map((option, index) => (
                <li
                  key={option.id}
                  className="flex items-start gap-2.5 rounded-lg border border-border/70 px-3 py-2 text-sm"
                >
                  <span
                    className={cn(
                      "inline-flex size-5 shrink-0 items-center justify-center border text-[10px] font-semibold text-muted-foreground",
                      type === "multiple" ? "rounded-md" : "rounded-full",
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 leading-relaxed">
                    {type === "true-false"
                      ? localized(option.text, locale) || (index === 0 ? t("trueLabel") : t("falseLabel"))
                      : option.text[locale] || option.text.en || "—"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="space-y-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-3">
              <p className="text-[11px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                {type === "multiple" ? t("correctAnswers") : t("correctAnswer")}
              </p>
              <p className="text-xs leading-relaxed">
                {correctAnswers.length > 0
                  ? correctAnswers
                      .map((option) =>
                        type === "true-false"
                          ? localized(option.text, locale)
                          : option.text[locale] || option.text.en,
                      )
                      .join(" · ")
                  : "—"}
              </p>
              {explanation.en.trim() || explanation.bn.trim() ? (
                <p className="border-t border-emerald-500/20 pt-2 text-xs leading-relaxed text-muted-foreground">
                  {explanation[locale] || explanation.en}
                </p>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              {tActions("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
