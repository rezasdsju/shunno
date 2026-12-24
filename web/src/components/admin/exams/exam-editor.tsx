"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  EyeIcon,
  PlusIcon,
  SaveIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import {
  Field,
  InfoRow,
  SegmentedControl,
} from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import { DifficultyBadge, StatusBadge } from "@/components/admin/ui/status-badge";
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
  formatNumber,
  fromDhakaDateTimeInput,
  localized,
  toDhakaDateTimeInput,
} from "@/lib/admin/format";
import { getExamQuestionMarks, getNodePath } from "@/lib/admin/selectors";
import { useAdminActor } from "@/lib/admin/use-admin-actor";
import { useAdminStore } from "@/lib/admin/store";
import type {
  Difficulty,
  Exam,
  ExamAccess,
  ExamStatus,
  ExamType,
  LocalizedText,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const SUBJECT_KINDS = new Set(["subject", "bcs", "department", "admission", "job"]);

type ExamFormErrors = {
  title?: string;
  questions?: string;
  schedule?: string;
  taxonomy?: string;
  duration?: string;
};

type SaveTarget = "draft" | "scheduled" | "live";

export function ExamEditor({ examId }: { examId?: string }) {
  const t = useTranslations("Admin.examEditor");
  const { hydrated, exams } = useAdminStore();
  const existing = examId
    ? exams.find((exam) => exam.id === examId)
    : undefined;

  if (!hydrated) {
    return <PageSkeleton />;
  }

  if (examId && !existing) {
    return (
      <Panel title={t("notFoundTitle")}>
        <EmptyState
          icon={EyeIcon}
          title={t("notFoundTitle")}
          description={t("notFoundDesc")}
          action={
            <Link
              href="/admin/exams"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "gap-1.5",
              })}
            >
              <ArrowLeftIcon aria-hidden="true" />
              {t("back")}
            </Link>
          }
        />
      </Panel>
    );
  }

  return <ExamEditorForm key={existing?.id ?? "new"} existing={existing} />;
}

function ExamEditorForm({ existing }: { existing?: Exam }) {
  const t = useTranslations("Admin.examEditor");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const tCommon = useTranslations("Admin.common");
  const locale = useLocale();
  const router = useRouter();
  const {
    questions,
    academicNodes,
    settings,
    upsertExam,
  } = useAdminStore();
  const actor = useAdminActor();

  const [title, setTitle] = useState<LocalizedText>(
    existing?.title ?? { en: "", bn: "" },
  );
  const [description, setDescription] = useState<LocalizedText>(
    existing?.description ?? { en: "", bn: "" },
  );
  const [instructions, setInstructions] = useState<LocalizedText>(
    existing?.instructions ?? { en: "", bn: "" },
  );
  const [type, setType] = useState<ExamType>(existing?.type ?? "academic");
  const [levelId, setLevelId] = useState(existing?.levelId ?? "");
  const [classId, setClassId] = useState(existing?.classId ?? "");
  const [subjectId, setSubjectId] = useState(existing?.subjectId ?? "");
  const [examCategoryId, setExamCategoryId] = useState(
    existing?.examCategoryId ?? "",
  );
  const [durationMinutes, setDurationMinutes] = useState(
    existing?.durationMinutes ?? settings.defaultDuration,
  );
  const [passMark, setPassMark] = useState(
    existing?.passMark ?? settings.defaultPassMark,
  );
  const [attemptsAllowed, setAttemptsAllowed] = useState(
    existing?.attemptsAllowed ?? settings.defaultAttempts,
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    existing?.shuffleQuestions ?? settings.defaultShuffle,
  );
  const [negativeMarking, setNegativeMarking] = useState(
    existing?.negativeMarking ?? settings.defaultNegativeMarking,
  );
  const [showResult, setShowResult] = useState(
    existing?.showResult ?? settings.defaultShowResult,
  );
  const [access, setAccess] = useState<ExamAccess>(
    existing?.access ?? "authenticated",
  );
  const [start, setStart] = useState(
    toDhakaDateTimeInput(existing?.availability?.start),
  );
  const [end, setEnd] = useState(
    toDhakaDateTimeInput(existing?.availability?.end),
  );
  const [selectionMode, setSelectionMode] = useState<"auto" | "manual">(
    existing?.selectionMode ?? "manual",
  );
  const [questionIds, setQuestionIds] = useState<string[]>(
    existing?.questionIds ?? [],
  );

  const [autoLevelId, setAutoLevelId] = useState("all");
  const [autoSubjectId, setAutoSubjectId] = useState("all");
  const [autoDifficulty, setAutoDifficulty] = useState<"all" | Difficulty>("all");
  const [autoCount, setAutoCount] = useState(5);

  const [errors, setErrors] = useState<ExamFormErrors>({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectorSearch, setSelectorSearch] = useState("");
  const [selectorLevelId, setSelectorLevelId] = useState("all");
  const [selectorSubjectId, setSelectorSubjectId] = useState("all");
  const [selectorDifficulty, setSelectorDifficulty] = useState("all");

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
  const examCategories = useMemo(
    () =>
      academicNodes.filter((node) => {
        if (type === "admission") return node.kind === "admission";
        if (type === "job") return node.kind === "job";
        if (type === "bcs") return node.kind === "bcs";
        return false;
      }),
    [academicNodes, type],
  );

  const autoSubjects = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          SUBJECT_KINDS.has(node.kind) &&
          (autoLevelId === "all" ||
            getNodePath(academicNodes, node.id).some(
              (item) => item.id === autoLevelId,
            )),
      ),
    [academicNodes, autoLevelId],
  );

  const publishedQuestions = useMemo(
    () => questions.filter((question) => question.status === "published"),
    [questions],
  );

  const autoMatches = useMemo(() => {
    return publishedQuestions.filter((question) => {
      if (autoLevelId !== "all" && question.levelId !== autoLevelId) return false;
      if (
        autoSubjectId !== "all" &&
        !getNodePath(academicNodes, question.subjectId).some(
          (item) => item.id === autoSubjectId,
        )
      ) {
        return false;
      }
      if (autoDifficulty !== "all" && question.difficulty !== autoDifficulty) {
        return false;
      }
      return true;
    });
  }, [
    academicNodes,
    autoDifficulty,
    autoLevelId,
    autoSubjectId,
    publishedQuestions,
  ]);

  const selectorQuestions = useMemo(() => {
    const query = selectorSearch.trim().toLocaleLowerCase();
    return publishedQuestions.filter((question) => {
      if (selectorLevelId !== "all" && question.levelId !== selectorLevelId) {
        return false;
      }
      if (
        selectorSubjectId !== "all" &&
        !getNodePath(academicNodes, question.subjectId).some(
          (item) => item.id === selectorSubjectId,
        )
      ) {
        return false;
      }
      if (
        selectorDifficulty !== "all" &&
        question.difficulty !== selectorDifficulty
      ) {
        return false;
      }
      if (
        query &&
        !`${question.code} ${question.prompt.en} ${question.prompt.bn} ${question.tags.join(" ")}`
          .toLocaleLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [
    academicNodes,
    publishedQuestions,
    selectorDifficulty,
    selectorLevelId,
    selectorSearch,
    selectorSubjectId,
  ]);

  const selectorLevels = levels;
  const selectorSubjects = useMemo(
    () =>
      academicNodes.filter(
        (node) =>
          SUBJECT_KINDS.has(node.kind) &&
          (selectorLevelId === "all" ||
            getNodePath(academicNodes, node.id).some(
              (item) => item.id === selectorLevelId,
            )),
      ),
    [academicNodes, selectorLevelId],
  );

  const selectedQuestions = useMemo(
    () =>
      questionIds
        .map((id) => questions.find((question) => question.id === id))
        .filter((question): question is NonNullable<typeof question> =>
          Boolean(question),
        ),
    [questionIds, questions],
  );
  const totalMarks = getExamQuestionMarks(questions, questionIds);

  const autoCountSafe = Math.min(Math.max(Math.floor(autoCount) || 0, 0), 50);

  const clearError = (key: keyof ExamFormErrors) => {
    setErrors((current) =>
      current[key] ? { ...current, [key]: undefined } : current,
    );
  };

  const handleTypeChange = (next: ExamType) => {
    setType(next);
    setExamCategoryId("");
  };

  const applyAutoQuestions = () => {
    const picked = autoMatches.slice(0, autoCountSafe).map((question) => question.id);
    setQuestionIds(picked);
    clearError("questions");
    toast.success(t("autoPreview", { count: picked.length }));
  };

  const toggleQuestion = (id: string) => {
    setQuestionIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
    clearError("questions");
  };

  const validate = (targetStatus: SaveTarget) => {
    const next: ExamFormErrors = {};
    if (!title.en.trim()) {
      next.title = t("validationTitle");
    }
    if (questionIds.length === 0) {
      next.questions = t("validationQuestions");
    }
    if (!levelId) {
      next.taxonomy = t("validationTaxonomy");
    }
    const duration = Number(durationMinutes);
    if (!Number.isFinite(duration) || duration < 5) {
      next.duration = t("validationDuration");
    }
    const hasStart = Boolean(start.trim());
    const hasEnd = Boolean(end.trim());
    if (targetStatus === "scheduled" && (!hasStart || !hasEnd)) {
      next.schedule = t("validationSchedulePair");
    } else if (hasStart !== hasEnd) {
      next.schedule = t("validationSchedulePair");
    } else if (hasStart && hasEnd) {
      const startIso = fromDhakaDateTimeInput(start);
      const endIso = fromDhakaDateTimeInput(end);
      if (!startIso || !endIso || new Date(endIso) <= new Date(startIso)) {
        next.schedule = t("validationSchedule");
      }
    }
    setErrors(next);
    return next;
  };

  const save = (targetStatus: SaveTarget) => {
    const nextErrors = validate(targetStatus);
    const firstError = Object.values(nextErrors).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }

    const now = new Date().toISOString();
    const id = existing?.id ?? `exam-${Date.now().toString(36)}`;
    const startIso = fromDhakaDateTimeInput(start);
    const endIso = fromDhakaDateTimeInput(end);
    const nextExam: Exam = {
      id,
      title: { en: title.en.trim(), bn: title.bn.trim() || title.en.trim() },
      description: {
        en: description.en.trim(),
        bn: description.bn.trim(),
      },
      instructions: {
        en: instructions.en.trim(),
        bn: instructions.bn.trim(),
      },
      status: targetStatus as ExamStatus,
      type,
      levelId,
      classId: classId || undefined,
      subjectId: subjectId || undefined,
      examCategoryId: examCategoryId || undefined,
      durationMinutes: Math.round(Number(durationMinutes)),
      totalMarks,
      passMark: Math.min(Math.max(Number(passMark) || 0, 0), 100),
      negativeMarking,
      shuffleQuestions,
      showResult,
      questionIds,
      selectionMode,
      access,
      attemptsAllowed: Math.max(Math.floor(Number(attemptsAllowed)) || 1, 1),
      availability:
        startIso && endIso ? { start: startIso, end: endIso } : null,
      participants: existing?.participants ?? 0,
      submitted: existing?.submitted ?? 0,
      avgScore: existing?.avgScore ?? 0,
      passRate: existing?.passRate ?? 0,
      suspicious: existing?.suspicious ?? 0,
      author: existing?.author ?? actor.name,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    upsertExam(nextExam);
    setErrors({});

    if (targetStatus === "draft") {
      toast.success(t("saveSuccess"), { description: t("saveSuccessHint") });
    } else {
      toast.success(t("publishSuccess"), { description: t("publishSuccessHint") });
    }

    if (!existing) {
      router.replace(`/admin/exams/${id}`);
    }
  };

  const displayStatus = existing?.status ?? "draft";
  const totalQuestionCount = questions.length;

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/admin/exams"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:underline"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
          {t("back")}
        </Link>
      </div>

      <PageHeader
        eyebrow={t("eyebrow")}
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
              onClick={() => save("live")}
            >
              <CheckCircle2Icon aria-hidden="true" />
              {t("publish")}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel title={t("basicsTitle")} description={t("basicsDesc")}>
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={t("titleEn")}
                  htmlFor="exam-title-en"
                  required
                  error={errors.title}
                >
                  <Input
                    id="exam-title-en"
                    value={title.en}
                    onChange={(event) => {
                      setTitle((current) => ({ ...current, en: event.target.value }));
                      clearError("title");
                    }}
                    placeholder={t("titlePlaceholderEn")}
                    aria-invalid={Boolean(errors.title)}
                  />
                </Field>
                <Field label={t("titleBn")} htmlFor="exam-title-bn">
                  <Input
                    id="exam-title-bn"
                    value={title.bn}
                    onChange={(event) =>
                      setTitle((current) => ({ ...current, bn: event.target.value }))
                    }
                    placeholder={t("titlePlaceholderBn")}
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label={t("descriptionEn")} htmlFor="exam-desc-en">
                  <Textarea
                    id="exam-desc-en"
                    value={description.en}
                    onChange={(event) =>
                      setDescription((current) => ({
                        ...current,
                        en: event.target.value,
                      }))
                    }
                    placeholder={t("descriptionPlaceholderEn")}
                    rows={3}
                  />
                </Field>
                <Field label={t("descriptionBn")} htmlFor="exam-desc-bn">
                  <Textarea
                    id="exam-desc-bn"
                    value={description.bn}
                    onChange={(event) =>
                      setDescription((current) => ({
                        ...current,
                        bn: event.target.value,
                      }))
                    }
                    placeholder={t("descriptionPlaceholderBn")}
                    rows={3}
                  />
                </Field>
              </div>

              <Field label={t("typeLabel")}>
                <SegmentedControl<ExamType>
                  value={type}
                  onChange={handleTypeChange}
                  ariaLabel={t("typeLabel")}
                  options={[
                    { value: "academic", label: tEnums("examType.academic") },
                    { value: "admission", label: tEnums("examType.admission") },
                    { value: "job", label: tEnums("examType.job") },
                    { value: "bcs", label: tEnums("examType.bcs") },
                  ]}
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={t("levelLabel")}
                  htmlFor="exam-level"
                  required
                  error={errors.taxonomy}
                >
                  <FilterSelect
                    value={levelId}
                    onChange={(value) => {
                      setLevelId(value);
                      setClassId("");
                      setSubjectId("");
                      clearError("taxonomy");
                    }}
                    options={[
                      { value: "", label: t("noneOption") },
                      ...levels.map((node) => ({
                        value: node.id,
                        label: localized(node.name, locale),
                      })),
                    ]}
                    ariaLabel={t("levelLabel")}
                    className="w-full"
                  />
                </Field>

                {type === "academic" ? (
                  <>
                    <Field label={t("classLabel")} htmlFor="exam-class">
                      <FilterSelect
                        value={classId}
                        onChange={setClassId}
                        options={[
                          { value: "", label: t("noneOption") },
                          ...classes.map((node) => ({
                            value: node.id,
                            label: localized(node.name, locale),
                          })),
                        ]}
                        ariaLabel={t("classLabel")}
                        className="w-full"
                      />
                    </Field>
                    <Field
                      label={t("subjectLabel")}
                      htmlFor="exam-subject"
                      className="md:col-span-2"
                    >
                      <FilterSelect
                        value={subjectId}
                        onChange={setSubjectId}
                        options={[
                          { value: "", label: t("noneOption") },
                          ...subjects.map((node) => ({
                            value: node.id,
                            label: localized(node.name, locale),
                          })),
                        ]}
                        ariaLabel={t("subjectLabel")}
                        className="w-full"
                      />
                    </Field>
                  </>
                ) : (
                  <Field
                    label={t("examCategoryLabel")}
                    htmlFor="exam-category"
                  >
                    <FilterSelect
                      value={examCategoryId}
                      onChange={setExamCategoryId}
                      options={[
                        { value: "", label: t("noneOption") },
                        ...examCategories.map((node) => ({
                          value: node.id,
                          label: localized(node.name, locale),
                        })),
                      ]}
                      ariaLabel={t("examCategoryLabel")}
                      className="w-full"
                    />
                  </Field>
                )}
              </div>
            </div>
          </Panel>

          <Panel title={t("instructionsTitle")} description={t("instructionsDesc")}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={t("instructionsEn")} htmlFor="exam-instructions-en">
                <Textarea
                  id="exam-instructions-en"
                  value={instructions.en}
                  onChange={(event) =>
                    setInstructions((current) => ({
                      ...current,
                      en: event.target.value,
                    }))
                  }
                  placeholder={t("instructionsPlaceholderEn")}
                  rows={4}
                />
              </Field>
              <Field label={t("instructionsBn")} htmlFor="exam-instructions-bn">
                <Textarea
                  id="exam-instructions-bn"
                  value={instructions.bn}
                  onChange={(event) =>
                    setInstructions((current) => ({
                      ...current,
                      bn: event.target.value,
                    }))
                  }
                  placeholder={t("instructionsPlaceholderBn")}
                  rows={4}
                />
              </Field>
            </div>
          </Panel>

          <Panel title={t("scheduleTitle")} description={t("scheduleDesc")}>
            <div className="space-y-3">
              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={t("startDate")}
                  htmlFor="exam-start"
                  error={errors.schedule}
                >
                  <Input
                    id="exam-start"
                    type="datetime-local"
                    value={start}
                    onChange={(event) => {
                      setStart(event.target.value);
                      clearError("schedule");
                    }}
                    aria-invalid={Boolean(errors.schedule)}
                  />
                </Field>
                <Field label={t("endDate")} htmlFor="exam-end">
                  <Input
                    id="exam-end"
                    type="datetime-local"
                    value={end}
                    onChange={(event) => {
                      setEnd(event.target.value);
                      clearError("schedule");
                    }}
                    aria-invalid={Boolean(errors.schedule)}
                  />
                </Field>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {t("availabilityHint")}
              </p>
            </div>
          </Panel>

          <Panel title={t("selectionTitle")} description={t("selectionDesc")}>
            <div className="space-y-4">
              <SegmentedControl<"auto" | "manual">
                value={selectionMode}
                onChange={setSelectionMode}
                ariaLabel={t("selectionMode")}
                options={[
                  { value: "auto", label: t("selectionAuto") },
                  { value: "manual", label: t("selectionManual") },
                ]}
              />

              {selectionMode === "auto" ? (
                <div className="space-y-3 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {t("autoHint")}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label={t("autoLevel")} htmlFor="auto-level">
                      <FilterSelect
                        value={autoLevelId}
                        onChange={(value) => {
                          setAutoLevelId(value);
                          setAutoSubjectId("all");
                        }}
                        options={[
                          { value: "all", label: tCommon("allLevels") },
                          ...levels.map((node) => ({
                            value: node.id,
                            label: localized(node.name, locale),
                          })),
                        ]}
                        ariaLabel={t("autoLevel")}
                        className="w-full"
                      />
                    </Field>
                    <Field label={t("autoSubject")} htmlFor="auto-subject">
                      <FilterSelect
                        value={autoSubjectId}
                        onChange={setAutoSubjectId}
                        options={[
                          { value: "all", label: tCommon("allSubjects") },
                          ...autoSubjects.map((node) => ({
                            value: node.id,
                            label: localized(node.name, locale),
                          })),
                        ]}
                        ariaLabel={t("autoSubject")}
                        className="w-full"
                      />
                    </Field>
                    <Field label={t("autoDifficulty")} htmlFor="auto-difficulty">
                      <FilterSelect
                        value={autoDifficulty}
                        onChange={(value) =>
                          setAutoDifficulty(value as "all" | Difficulty)
                        }
                        options={[
                          { value: "all", label: tCommon("allDifficulties") },
                          { value: "easy", label: tEnums("difficulty.easy") },
                          { value: "medium", label: tEnums("difficulty.medium") },
                          { value: "hard", label: tEnums("difficulty.hard") },
                        ]}
                        ariaLabel={t("autoDifficulty")}
                        className="w-full"
                      />
                    </Field>
                    <Field label={t("autoCount")} htmlFor="auto-count">
                      <Input
                        id="auto-count"
                        type="number"
                        min={1}
                        max={50}
                        value={autoCount}
                        onChange={(event) =>
                          setAutoCount(Number(event.target.value))
                        }
                      />
                    </Field>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                    <p className="text-xs text-muted-foreground">
                      {t("autoPreview", { count: autoMatches.length })}
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5"
                      onClick={applyAutoQuestions}
                      disabled={autoMatches.length === 0 || autoCountSafe === 0}
                    >
                      <PlusIcon aria-hidden="true" />
                      {t("autoAdd")}
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {t("manualHint")}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{t("selectedQuestions")}</h3>
                  <p className="text-[11px] text-muted-foreground">
                    {t("selectedQuestionsDesc", {
                      count: selectedQuestions.length,
                      marks: totalMarks,
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedQuestions.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1.5 text-muted-foreground"
                      onClick={() => setQuestionIds([])}
                    >
                      <Trash2Icon aria-hidden="true" />
                      {t("removeAll")}
                    </Button>
                  ) : null}
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5"
                    onClick={() => setSelectorOpen(true)}
                  >
                    <SearchIcon aria-hidden="true" />
                    {t("selectQuestions")}
                  </Button>
                </div>
              </div>

              {errors.questions ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                  {errors.questions}
                </p>
              ) : null}

              {selectedQuestions.length === 0 ? (
                <EmptyState
                  icon={SearchIcon}
                  title={t("noSelectedQuestions")}
                  description={t("noSelectedQuestionsHint")}
                  className="rounded-xl border border-dashed border-border/70 py-8"
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setSelectorOpen(true)}
                    >
                      <PlusIcon aria-hidden="true" />
                      {t("selectQuestions")}
                    </Button>
                  }
                />
              ) : (
                <ol className="space-y-2">
                  {selectedQuestions.map((question, index) => (
                    <li
                      key={question.id}
                      className="flex items-start gap-3 rounded-xl border border-border/70 bg-background/50 p-3"
                    >
                      <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
                            {question.code}
                          </span>
                          <span>{tEnums(`questionType.${question.type}`)}</span>
                          <span>·</span>
                          <span>{t("questionMarks", { marks: question.marks })}</span>
                          {question.status !== "published" ? (
                            <StatusBadge
                              status={question.status}
                              group="questionStatus"
                            />
                          ) : null}
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed font-medium">
                          {localized(question.prompt, locale)}
                        </p>
                      </div>
                      <DifficultyBadge
                        difficulty={question.difficulty}
                        className="mt-0.5 shrink-0"
                      />
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                        aria-label={t("removeQuestion")}
                        onClick={() => toggleQuestion(question.id)}
                      >
                        <Trash2Icon aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title={t("scoringTitle")} description={t("scoringDesc")}>
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label={t("durationLabel")}
                    htmlFor="exam-duration"
                    hint={t("durationHint")}
                    error={errors.duration}
                  >
                    <Input
                      id="exam-duration"
                      type="number"
                      min={5}
                      value={durationMinutes}
                      onChange={(event) => {
                        setDurationMinutes(Number(event.target.value));
                        clearError("duration");
                      }}
                      aria-invalid={Boolean(errors.duration)}
                    />
                  </Field>
                  <Field
                    label={t("passMarkLabel")}
                    htmlFor="exam-pass-mark"
                    hint={t("passMarkHint")}
                  >
                    <Input
                      id="exam-pass-mark"
                      type="number"
                      min={0}
                      max={100}
                      value={passMark}
                      onChange={(event) => setPassMark(Number(event.target.value))}
                    />
                  </Field>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5">
                  <div>
                    <p className="text-xs font-medium">{t("totalMarks")}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {t("summaryQuestions")}: {selectedQuestions.length}
                    </p>
                  </div>
                  <span className="text-lg font-semibold tabular-nums">
                    {totalMarks}
                  </span>
                </div>
                <div className="space-y-2">
                  <ToggleRow
                    label={t("negativeMarkingLabel")}
                    hint={t("negativeMarkingHint")}
                    checked={negativeMarking}
                    onChange={setNegativeMarking}
                  />
                  <ToggleRow
                    label={t("shuffleLabel")}
                    hint={t("shuffleHint")}
                    checked={shuffleQuestions}
                    onChange={setShuffleQuestions}
                  />
                  <ToggleRow
                    label={t("showResultLabel")}
                    hint={t("showResultHint")}
                    checked={showResult}
                    onChange={setShowResult}
                  />
                </div>
              </div>
            </Panel>

            <Panel title={t("accessTitle")} description={t("accessDesc")}>
              <div className="space-y-4">
                <div className="space-y-2">
                  {(
                    [
                      {
                        value: "public" as const,
                        label: t("accessPublic"),
                        hint: t("accessPublicHint"),
                      },
                      {
                        value: "authenticated" as const,
                        label: t("accessAuthenticated"),
                        hint: t("accessAuthenticatedHint"),
                      },
                      {
                        value: "assigned" as const,
                        label: t("accessAssigned"),
                        hint: t("accessAssignedHint"),
                      },
                    ]
                  ).map((option) => {
                    const active = access === option.value;
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                          active
                            ? "border-primary/40 bg-primary/[0.05]"
                            : "border-border/70 hover:border-primary/25",
                        )}
                      >
                        <input
                          type="radio"
                          name="exam-access"
                          value={option.value}
                          checked={active}
                          onChange={() => setAccess(option.value)}
                          className="mt-0.5 size-3.5 cursor-pointer accent-primary"
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-medium">
                            {option.label}
                          </span>
                          <span className="block text-[11px] leading-relaxed text-muted-foreground">
                            {option.hint}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <Field
                  label={t("attemptsLabel")}
                  htmlFor="exam-attempts"
                  hint={t("attemptsAllowed", { count: attemptsAllowed })}
                >
                  <Input
                    id="exam-attempts"
                    type="number"
                    min={1}
                    max={20}
                    value={attemptsAllowed}
                    onChange={(event) =>
                      setAttemptsAllowed(Number(event.target.value))
                    }
                  />
                </Field>
              </div>
            </Panel>
          </div>
        </div>

        <div className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          <Panel title={t("summaryTitle")} description={t("summaryDesc")}>
            <dl className="space-y-0 divide-y divide-border/50">
              <InfoRow label={t("summaryQuestions")}>
                {selectedQuestions.length} / {totalQuestionCount}
              </InfoRow>
              <InfoRow label={t("summaryMarks")}>{totalMarks}</InfoRow>
              <InfoRow label={t("summaryDuration")}>
                {formatNumber(Number(durationMinutes) || 0, locale)}{" "}
                {tCommon("minutes")}
              </InfoRow>
              <InfoRow label={t("summaryPassMark")}>
                {formatNumber(Number(passMark) || 0, locale)}%
              </InfoRow>
              <InfoRow label={t("summaryAccess")}>
                {tEnums(`access.${access}`)}
              </InfoRow>
              <InfoRow label={t("summaryStatus")}>
                <StatusBadge status={displayStatus} group="examStatus" />
              </InfoRow>
            </dl>

            <div className="mt-4 space-y-2">
              <Button
                variant="outline"
                className="w-full gap-1.5"
                onClick={() => save("draft")}
              >
                <SaveIcon aria-hidden="true" />
                {t("saveDraft")}
              </Button>
              <Button
                variant="outline"
                className="w-full gap-1.5"
                onClick={() => save("scheduled")}
              >
                <CalendarIcon aria-hidden="true" />
                {t("schedule")}
              </Button>
              <Button className="w-full gap-1.5" onClick={() => save("live")}>
                <CheckCircle2Icon aria-hidden="true" />
                {t("publish")}
              </Button>
            </div>
          </Panel>

          <Panel title={t("availabilityWindow")}>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{t("startDate")}</span>
                <span className="text-right font-medium">
                  {start
                    ? localized(
                        { en: start.replace("T", " "), bn: start.replace("T", " ") },
                        locale,
                      )
                    : t("availabilityAlways")}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{t("endDate")}</span>
                <span className="text-right font-medium">
                  {end ? end.replace("T", " ") : t("availabilityAlways")}
                </span>
              </div>
              <p className="pt-1 text-[11px] text-muted-foreground">
                {t("availabilityHint")}
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("preview")}</DialogTitle>
            <DialogDescription>{t("summaryDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={displayStatus} group="examStatus" />
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                  {tEnums(`examType.${type}`)}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {tEnums(`access.${access}`)}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold">
                {localized(title, locale) || t("titlePlaceholderEn")}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {localized(description, locale) || t("descriptionPlaceholderEn")}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border/70 p-3 sm:grid-cols-4">
              <div>
                <dt className="text-[10px] text-muted-foreground">
                  {t("summaryQuestions")}
                </dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {selectedQuestions.length}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">
                  {t("summaryMarks")}
                </dt>
                <dd className="text-sm font-semibold tabular-nums">{totalMarks}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">
                  {t("summaryDuration")}
                </dt>
                <dd className="text-sm font-semibold tabular-nums">
                  {durationMinutes} {tCommon("minutes")}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">
                  {t("summaryPassMark")}
                </dt>
                <dd className="text-sm font-semibold tabular-nums">{passMark}%</dd>
              </div>
            </dl>
            {localized(instructions, locale) ? (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {t("instructionsTitle")}
                </p>
                <p className="rounded-lg border border-border/70 bg-background/50 p-3 text-xs leading-relaxed">
                  {localized(instructions, locale)}
                </p>
              </div>
            ) : null}
            {selectedQuestions.length > 0 ? (
              <ol className="max-h-56 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
                {selectedQuestions.map((question, index) => (
                  <li
                    key={question.id}
                    className="flex items-start gap-2 rounded-lg border border-border/60 px-2.5 py-2 text-xs"
                  >
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {index + 1}.
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {localized(question.prompt, locale)}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {t("questionType")}:{" "}
                        {tEnums(`questionType.${question.type}`)} ·{" "}
                        {t("questionMarks", { marks: question.marks })}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>
              {tActions("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      <Dialog open={selectorOpen} onOpenChange={setSelectorOpen}>
        <DialogPopup className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("selectQuestions")}</DialogTitle>
            <DialogDescription>{t("manualHint")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <SearchInput
                value={selectorSearch}
                onChange={setSelectorSearch}
                placeholder={t("searchQuestions")}
                className="sm:w-56"
              />
              <FilterSelect
                value={selectorLevelId}
                onChange={(value) => {
                  setSelectorLevelId(value);
                  setSelectorSubjectId("all");
                }}
                options={[
                  { value: "all", label: tCommon("allLevels") },
                  ...selectorLevels.map((node) => ({
                    value: node.id,
                    label: localized(node.name, locale),
                  })),
                ]}
                ariaLabel={t("autoLevel")}
                className="w-full sm:w-36"
              />
              <FilterSelect
                value={selectorSubjectId}
                onChange={setSelectorSubjectId}
                options={[
                  { value: "all", label: tCommon("allSubjects") },
                  ...selectorSubjects.map((node) => ({
                    value: node.id,
                    label: localized(node.name, locale),
                  })),
                ]}
                ariaLabel={t("autoSubject")}
                className="w-full sm:w-40"
              />
              <FilterSelect
                value={selectorDifficulty}
                onChange={setSelectorDifficulty}
                options={[
                  { value: "all", label: tCommon("allDifficulties") },
                  { value: "easy", label: tEnums("difficulty.easy") },
                  { value: "medium", label: tEnums("difficulty.medium") },
                  { value: "hard", label: tEnums("difficulty.hard") },
                ]}
                ariaLabel={t("autoDifficulty")}
                className="w-full sm:w-32"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">
              <span className="text-xs font-medium tabular-nums">
                {t("selectedCount", { count: questionIds.length })}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="xs"
                  className="gap-1"
                  disabled={selectorQuestions.length === 0}
                  onClick={() => {
                    setQuestionIds((current) => {
                      const merged = new Set(current);
                      for (const question of selectorQuestions) {
                        merged.add(question.id);
                      }
                      return [...merged];
                    });
                    clearError("questions");
                  }}
                >
                  <PlusIcon aria-hidden="true" />
                  {t("selectAll")}
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={questionIds.length === 0}
                  onClick={() => setQuestionIds([])}
                >
                  {t("clearSelection")}
                </Button>
              </div>
            </div>

            <div className="max-h-80 space-y-1.5 overflow-y-auto rounded-xl border border-border/70 p-1.5 [scrollbar-width:thin]">
              {selectorQuestions.length === 0 ? (
                <EmptyState
                  icon={SearchIcon}
                  title={t("noQuestionsMatch")}
                  description={t("noSelectedQuestionsHint")}
                  className="py-8"
                />
              ) : (
                selectorQuestions.map((question) => {
                  const checked = questionIds.includes(question.id);
                  return (
                    <label
                      key={question.id}
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-lg border px-2.5 py-2 transition-colors",
                        checked
                          ? "border-primary/40 bg-primary/[0.05]"
                          : "border-transparent hover:bg-muted/50",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleQuestion(question.id)}
                        className="mt-1 size-3.5 shrink-0 cursor-pointer accent-primary"
                      />
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
                            {question.code}
                          </span>
                          <span>{tEnums(`questionType.${question.type}`)}</span>
                          <span>·</span>
                          <span>{t("questionMarks", { marks: question.marks })}</span>
                        </span>
                        <span className="block text-xs leading-relaxed font-medium">
                          {localized(question.prompt, locale)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <DifficultyBadge difficulty={question.difficulty} />
                        </span>
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectorOpen(false)}>
              {tActions("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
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
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border/70 bg-background/50 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-medium">{label}</p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
      </div>
      <SwitchControl checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function SwitchControl({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-label={label}
        className="peer sr-only"
      />
      <span className="bg-input peer-checked:bg-primary peer-focus-visible:ring-ring relative inline-flex h-5 w-9 items-center rounded-full border border-transparent shadow-xs transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2">
        <span className="bg-background block size-4 translate-x-0.5 rounded-full shadow-sm transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}
