"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  EyeIcon,
  PlusIcon,
  RefreshCwIcon,
  RotateCcwIcon,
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
import { QuestionMetaBadges } from "@/components/shared/question-meta-badges";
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
import { formatDateTime } from "@/lib/admin/format";
import type {
  AdminAcademics,
  AdminQuestion,
  AdminQuestionInput,
  AdminQuestionStatus,
  Difficulty,
  QuestionType,
} from "@/lib/api/types";
import {
  DashboardApiError,
  createAdminAcademicChapter,
  createAdminAcademicSubject,
  createAdminQuestion,
  fetchAdminAcademics,
  fetchAdminQuestion,
  updateAdminQuestion,
} from "@/lib/dashboard-api";
import {
  VoiceLanguageBar,
  VoiceMicButton,
} from "@/components/admin/questions/voice-input-controls";
import {
  appendRecognizedText,
  useSpeechRecognition,
} from "@/hooks/use-speech-recognition";
import { cn } from "@/lib/utils";

const QUESTION_TYPES: QuestionType[] = [
  "mcq",
  "single_choice",
  "multiple_choice",
  "true_false",
];

const OPTION_LETTERS = "ABCDEF";

type OptionRule = {
  fixedCount?: number;
  minOptions: number;
  maxOptions: number;
  singleAnswer: boolean;
};

function getOptionRule(type: QuestionType): OptionRule {
  if (type === "true_false") {
    return {
      fixedCount: 2,
      minOptions: 2,
      maxOptions: 2,
      singleAnswer: true,
    };
  }
  if (type === "multiple_choice") {
    return { minOptions: 2, maxOptions: 6, singleAnswer: false };
  }
  return { fixedCount: 4, minOptions: 4, maxOptions: 4, singleAnswer: true };
}

type AnswerState = {
  options: string[];
  correctIndexes: number[];
};

type FormErrors = {
  question?: string;
  options?: string;
  answer?: string;
  explanation?: string;
  marks?: string;
  code?: string;
  tags?: string;
  examSources?: string;
  taxonomy?: string;
  form?: string;
};

type SaveTarget = "save" | "draft" | "publish";

function createAnswerState(
  type: QuestionType,
  existing?: AdminQuestion,
): AnswerState {
  if (existing) {
    return {
      options:
        existing.options.length > 0
          ? [...existing.options]
          : type === "true_false"
            ? ["True", "False"]
            : ["", "", "", ""],
      correctIndexes: [...existing.correctIndexes],
    };
  }
  return {
    options: type === "true_false" ? ["True", "False"] : ["", "", "", ""],
    correctIndexes: [],
  };
}

export function QuestionEditor({ questionId }: { questionId?: string }) {
  const t = useTranslations("Admin.questionEditor");
  const tActions = useTranslations("Admin.actions");
  const [academics, setAcademics] = useState<AdminAcademics | null>(null);
  const [academicsFailed, setAcademicsFailed] = useState(false);
  const [question, setQuestion] = useState<AdminQuestion | null>(null);
  const [questionFailure, setQuestionFailure] = useState<
    "error" | "not_found" | null
  >(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAdminAcademics()
      .then((result) => {
        if (cancelled) return;
        setAcademics(result);
        setAcademicsFailed(false);
      })
      .catch(() => {
        if (!cancelled) setAcademicsFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!questionId) {
      return;
    }
    let cancelled = false;
    fetchAdminQuestion(questionId)
      .then((result) => {
        if (cancelled) return;
        setQuestion(result);
        setQuestionFailure(null);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (
          error instanceof DashboardApiError &&
          (error.status === 404 || error.code === "NOT_FOUND")
        ) {
          setQuestionFailure("not_found");
        } else {
          setQuestionFailure("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [questionId, reloadKey]);

  const retry = () => {
    setAcademicsFailed(false);
    setQuestionFailure(null);
    setReloadKey((current) => current + 1);
  };

  if (questionId && questionFailure === "not_found" && !question) {
    return (
      <Panel title={t("notFoundTitle")}>
        <EmptyState
          icon={EyeIcon}
          title={t("notFoundTitle")}
          description={t("notFoundDesc")}
          action={
            <Link
              href="/admin/questions"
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

  if (questionId && questionFailure === "error" && !question) {
    return (
      <Panel title={t("loadErrorTitle")}>
        <EmptyState
          icon={CircleAlertIcon}
          title={t("loadErrorTitle")}
          description={t("loadErrorDesc")}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={retry}
              >
                <RefreshCwIcon aria-hidden="true" />
                {tActions("retry")}
              </Button>
              <Link
                href="/admin/questions"
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "gap-1.5",
                })}
              >
                <ArrowLeftIcon aria-hidden="true" />
                {t("back")}
              </Link>
            </div>
          }
        />
      </Panel>
    );
  }

  if (questionId && !question) {
    return <PageSkeleton />;
  }

  if (!academics && academicsFailed) {
    return (
      <Panel title={t("academicsErrorTitle")}>
        <EmptyState
          icon={CircleAlertIcon}
          title={t("academicsErrorTitle")}
          description={t("academicsErrorDesc")}
          action={
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={retry}
            >
              <RefreshCwIcon aria-hidden="true" />
              {tActions("retry")}
            </Button>
          }
        />
      </Panel>
    );
  }

  if (!academics) {
    return <PageSkeleton />;
  }

  if (academics.classes.length === 0) {
    return (
      <Panel title={t("academicsEmptyTitle")}>
        <EmptyState
          icon={CircleAlertIcon}
          title={t("academicsEmptyTitle")}
          description={t("academicsEmptyDesc")}
          action={
            <Link
              href="/admin/academics"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "gap-1.5",
              })}
            >
              {t("manageAcademics")}
            </Link>
          }
        />
      </Panel>
    );
  }

  return (
    <QuestionEditorForm
      key={question?.id ?? "new"}
      existing={question ?? undefined}
      academics={academics}
      onSaved={setQuestion}
    />
  );
}

function QuestionEditorForm({
  existing,
  academics: initialAcademics,
  onSaved,
}: {
  existing?: AdminQuestion;
  academics: AdminAcademics;
  onSaved: (question: AdminQuestion) => void;
}) {
  const t = useTranslations("Admin.questionEditor");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const tCommon = useTranslations("Admin.common");
  const locale = useLocale();
  const router = useRouter();

  const [academics, setAcademics] = useState(initialAcademics);
  const [type, setType] = useState<QuestionType>(existing?.type ?? "mcq");
  const [questionText, setQuestionText] = useState(existing?.question ?? "");
  const [answer, setAnswer] = useState<AnswerState>(() =>
    createAnswerState(existing?.type ?? "mcq", existing),
  );
  const [explanation, setExplanation] = useState(existing?.explanation ?? "");
  const [difficulty, setDifficulty] = useState<Difficulty>(
    existing?.difficulty ?? "medium",
  );
  const [marksInput, setMarksInput] = useState(
    String(existing?.marks ?? 1),
  );
  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [examSources, setExamSources] = useState<string[]>(
    existing?.examSources ?? [],
  );
  const [classId, setClassId] = useState(existing?.classId ?? "");
  const [subjectId, setSubjectId] = useState(existing?.subjectId ?? "");
  const [chapterId, setChapterId] = useState(existing?.chapterId ?? "");
  const [code, setCode] = useState(existing?.code ?? "");
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState<SaveTarget | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [creatingSubject, setCreatingSubject] = useState(false);
  const [showNewChapter, setShowNewChapter] = useState(false);
  const [newChapterName, setNewChapterName] = useState("");
  const [creatingChapter, setCreatingChapter] = useState(false);

  const speech = useSpeechRecognition(locale === "bn" ? "bn-BD" : "en-US");

  const rule = getOptionRule(type);

  const classes = useMemo(() => academics.classes, [academics.classes]);
  const subjects = useMemo(
    () => academics.subjects.filter((subject) => subject.classId === classId),
    [academics.subjects, classId],
  );
  const chapters = useMemo(
    () =>
      academics.chapters.filter((chapter) => chapter.subjectId === subjectId),
    [academics.chapters, subjectId],
  );

  const resetForm = () => {
    speech.stop();
    speech.clearError();
    const defaultType: QuestionType = existing?.type ?? "mcq";
    setType(defaultType);
    setQuestionText(existing?.question ?? "");
    setAnswer(createAnswerState(defaultType, existing));
    setExplanation(existing?.explanation ?? "");
    setDifficulty(existing?.difficulty ?? "medium");
    setMarksInput(String(existing?.marks ?? 1));
    setTags(existing?.tags ?? []);
    setExamSources(existing?.examSources ?? []);
    setClassId(existing?.classId ?? "");
    setSubjectId(existing?.subjectId ?? "");
    setChapterId(existing?.chapterId ?? "");
    setCode(existing?.code ?? "");
    setErrors({});
    setPreviewOpen(false);
    setShowNewSubject(false);
    setNewSubjectName("");
    setShowNewChapter(false);
    setNewChapterName("");
    toast.success(tActions("reset"));
  };

  const clearError = (key: keyof FormErrors) => {
    setErrors((current) =>
      current[key] || current.form
        ? { ...current, [key]: undefined, form: undefined }
        : current,
    );
  };

  const handleTypeChange = (nextType: QuestionType) => {
    if (nextType === type) return;
    setType(nextType);
    setAnswer((current) => {
      if (nextType === "true_false") {
        return {
          options: ["True", "False"],
          correctIndexes: current.correctIndexes.slice(0, 1),
        };
      }
      if (nextType === "multiple_choice") {
        const options =
          current.options.length >= 2 ? [...current.options] : ["", "", "", ""];
        return {
          options: options.slice(0, 6),
          correctIndexes: current.correctIndexes.filter(
            (index) => index < Math.min(options.length, 6),
          ),
        };
      }
      const options =
        type === "true_false"
          ? ["", "", "", ""]
          : [...current.options.slice(0, 4)];
      while (options.length < 4) {
        options.push("");
      }
      const first =
        current.correctIndexes.find((index) => index < options.length) ?? -1;
      return {
        options,
        correctIndexes: first >= 0 ? [first] : [],
      };
    });
    clearError("options");
    clearError("answer");
  };

  const toggleCorrect = (index: number) => {
    setAnswer((current) => {
      if (rule.singleAnswer) {
        return { ...current, correctIndexes: [index] };
      }
      const next = new Set(current.correctIndexes);
      if (next.has(index)) {
        if (next.size > 1) {
          next.delete(index);
        }
      } else {
        next.add(index);
      }
      return {
        ...current,
        correctIndexes: [...next].sort((a, b) => a - b),
      };
    });
    clearError("answer");
  };

  const updateOption = (index: number, value: string) => {
    setAnswer((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) =>
        optionIndex === index ? value : option,
      ),
    }));
    clearError("options");
  };

  const addOption = () => {
    if (answer.options.length >= rule.maxOptions) return;
    setAnswer((current) => ({
      ...current,
      options: [...current.options, ""],
    }));
    clearError("options");
  };

  const removeOption = (index: number) => {
    if (rule.fixedCount !== undefined || answer.options.length <= rule.minOptions) {
      return;
    }
    setAnswer((current) => {
      const options = current.options.filter(
        (_, optionIndex) => optionIndex !== index,
      );
      const correctIndexes = current.correctIndexes
        .filter((optionIndex) => optionIndex !== index)
        .map((optionIndex) =>
          optionIndex > index ? optionIndex - 1 : optionIndex,
        );
      return {
        options,
        correctIndexes:
          correctIndexes.length > 0
            ? correctIndexes
            : options.length > 0
              ? [0]
              : [],
      };
    });
    clearError("options");
  };

  const trimmedOptions = answer.options.map((option) => option.trim());
  const uniqueOptions = new Set(
    trimmedOptions.filter(Boolean).map((option) => option.toLowerCase()),
  );
  const optionsReady =
    trimmedOptions.length >= rule.minOptions &&
    trimmedOptions.length <= rule.maxOptions &&
    trimmedOptions.every(
      (option) => option.length > 0 && option.length <= 500,
    ) &&
    uniqueOptions.size === trimmedOptions.length;
  const answerReady =
    optionsReady &&
    answer.correctIndexes.length >= 1 &&
    (rule.singleAnswer
      ? answer.correctIndexes.length === 1
      : answer.correctIndexes.length >= 1) &&
    answer.correctIndexes.every(
      (index) => index >= 0 && index < trimmedOptions.length,
    );
  const questionLength = questionText.trim().length;
  const explanationLength = explanation.trim().length;
  const parsedMarks = Number(marksInput);
  const marksReady =
    Number.isInteger(parsedMarks) && parsedMarks >= 1 && parsedMarks <= 100;
  const taxonomyReady = Boolean(classId && subjectId);

  const checklist = useMemo(
    () => [
      {
        key: "question",
        label: t("checkQuestion"),
        done: questionLength >= 5 && questionLength <= 3000,
      },
      {
        key: "options",
        label: t("checkOptions"),
        done: optionsReady,
      },
      {
        key: "answer",
        label: t("checkAnswer"),
        done: answerReady,
      },
      {
        key: "explanation",
        label: t("checkExplanation"),
        done: explanationLength >= 10 && explanationLength <= 5000,
      },
      {
        key: "taxonomy",
        label: t("checkTaxonomy"),
        done: taxonomyReady,
      },
    ],
    [
      answerReady,
      explanationLength,
      optionsReady,
      questionLength,
      t,
      taxonomyReady,
    ],
  );
  const completedChecks = checklist.filter((item) => item.done).length;
  const examSourcesReady =
    examSources.length <= 50 &&
    examSources.every((source) => {
      const trimmed = source.trim();
      return trimmed.length >= 1 && trimmed.length <= 120;
    });
  const readyToPublish =
    completedChecks === checklist.length &&
    marksReady &&
    code.trim().length <= 60 &&
    tags.length <= 20 &&
    examSourcesReady;

  const validateForSubmit = (): AdminQuestionInput | null => {
    const nextErrors: FormErrors = {};
    const questionValue = questionText.trim();

    if (questionValue.length < 5) {
      nextErrors.question = t("validationQuestion");
    } else if (questionValue.length > 3000) {
      nextErrors.question = t("validationQuestionLength");
    }

    if (trimmedOptions.some((option) => option.length === 0)) {
      nextErrors.options = t("validationOptions");
    } else if (trimmedOptions.some((option) => option.length > 500)) {
      nextErrors.options = t("validationOptionLength");
    } else if (uniqueOptions.size !== trimmedOptions.length) {
      nextErrors.options = t("validationOptionsDistinct");
    } else if (rule.fixedCount === 4 && trimmedOptions.length !== 4) {
      nextErrors.options = t("validationFourOptions");
    } else if (rule.fixedCount === 2 && trimmedOptions.length !== 2) {
      nextErrors.options = t("validationTwoOptions");
    } else if (
      rule.fixedCount === undefined &&
      (trimmedOptions.length < rule.minOptions ||
        trimmedOptions.length > rule.maxOptions)
    ) {
      nextErrors.options = t("validationOptionsRange");
    }

    const validCorrect = answer.correctIndexes.filter(
      (index) => index >= 0 && index < trimmedOptions.length,
    );
    if (validCorrect.length === 0) {
      nextErrors.answer = t("validationAnswer");
    } else if (rule.singleAnswer && validCorrect.length !== 1) {
      nextErrors.answer = t("validationAnswerCount");
    }

    const explanationValue = explanation.trim();
    if (explanationValue.length < 10) {
      nextErrors.explanation = t("validationExplanation");
    } else if (explanationValue.length > 5000) {
      nextErrors.explanation = t("validationExplanationLength");
    }

    if (!marksReady) {
      nextErrors.marks = t("validationMarks");
    }

    const codeValue = code.trim();
    if (codeValue.length > 60) {
      nextErrors.code = t("validationCode");
    }

    if (tags.length > 20 || tags.some((tag) => tag.length > 40)) {
      nextErrors.tags = t("validationTags");
    }

    const normalizedExamSources = examSources.map((source) => source.trim());
    if (
      examSources.length > 50 ||
      normalizedExamSources.some(
        (source) => source.length === 0 || source.length > 120,
      )
    ) {
      nextErrors.examSources = t("validationExamSources");
    }

    if (!classId) {
      nextErrors.taxonomy = t("validationClass");
    } else if (!subjectId) {
      nextErrors.taxonomy = t("validationSubject");
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return null;
    }

    return {
      classId,
      subjectId,
      chapterId: chapterId || null,
      type,
      question: questionValue,
      options: trimmedOptions,
      correctIndexes: [...validCorrect].sort((a, b) => a - b),
      explanation: explanationValue,
      difficulty,
      marks: parsedMarks,
      ...(codeValue ? { code: codeValue } : {}),
      tags,
      examSources: normalizedExamSources,
    };
  };

  const save = async (target: SaveTarget) => {
    if (saving) return;
    const input = validateForSubmit();
    if (!input) return;

    const nextStatus: AdminQuestionStatus =
      target === "publish"
        ? "published"
        : target === "draft"
          ? "draft"
          : (existing?.status ?? "draft");

    setSaving(target);
    setErrors((current) => ({ ...current, form: undefined }));

    try {
      const payload: AdminQuestionInput = { ...input, status: nextStatus };
      const saved = existing
        ? await updateAdminQuestion(existing.id, payload)
        : await createAdminQuestion(payload);

      if (target === "publish") {
        toast.success(t("publishSuccess"), {
          description: t("publishSuccessHint"),
        });
      } else {
        toast.success(t("saveSuccess"), {
          description: t("saveSuccessHint"),
        });
      }

      if (existing) {
        onSaved(saved);
      } else {
        router.replace(`/admin/questions/${saved.id}`);
      }
    } catch (error) {
      if (error instanceof DashboardApiError) {
        const fieldErrors: FormErrors = {};
        for (const detail of error.details ?? []) {
          const path = detail.path.split(".")[0];
          if (path === "question") fieldErrors.question = detail.message;
          else if (path === "options") fieldErrors.options = detail.message;
          else if (path === "correctIndexes") fieldErrors.answer = detail.message;
          else if (path === "explanation")
            fieldErrors.explanation = detail.message;
          else if (path === "marks") fieldErrors.marks = detail.message;
          else if (path === "code") fieldErrors.code = detail.message;
          else if (path === "tags") fieldErrors.tags = detail.message;
          else if (path === "examSources")
            fieldErrors.examSources = detail.message;
          else if (
            path === "classId" ||
            path === "subjectId" ||
            path === "chapterId"
          ) {
            fieldErrors.taxonomy = detail.message;
          }
        }
        const message =
          error.code === "DUPLICATE_QUESTION"
            ? t("validationDuplicate")
            : error.message || t("validationGeneric");
        setErrors((current) => ({
          ...current,
          ...fieldErrors,
          form: message,
        }));
        toast.error(t("saveError"), { description: message });
      } else {
        const message = t("validationGeneric");
        setErrors((current) => ({ ...current, form: message }));
        toast.error(t("saveError"), { description: message });
      }
    } finally {
      setSaving(null);
    }
  };

  const createCustomSubject = async () => {
    if (creatingSubject) return;
    if (!classId) {
      setErrors((current) => ({ ...current, taxonomy: t("validationClass") }));
      return;
    }
    const name = newSubjectName.trim();
    if (name.length < 2) {
      toast.error(t("validationCustomName"));
      return;
    }
    setCreatingSubject(true);
    try {
      const created = await createAdminAcademicSubject(classId, name);
      setAcademics((current) => ({
        ...current,
        subjects: current.subjects.some((item) => item.id === created.id)
          ? current.subjects
          : [...current.subjects, created],
      }));
      setSubjectId(created.id);
      setChapterId("");
      setNewSubjectName("");
      setShowNewSubject(false);
      clearError("taxonomy");
      toast.success(t("subjectCreated"));
    } catch (error) {
      toast.error(t("customSaveError"), {
        description:
          error instanceof DashboardApiError ? error.message : t("validationGeneric"),
      });
    } finally {
      setCreatingSubject(false);
    }
  };

  const createCustomChapter = async () => {
    if (creatingChapter) return;
    if (!subjectId) {
      setErrors((current) => ({ ...current, taxonomy: t("validationSubject") }));
      return;
    }
    const name = newChapterName.trim();
    if (name.length < 2) {
      toast.error(t("validationCustomName"));
      return;
    }
    setCreatingChapter(true);
    try {
      const created = await createAdminAcademicChapter(subjectId, name);
      setAcademics((current) => ({
        ...current,
        chapters: current.chapters.some((item) => item.id === created.id)
          ? current.chapters
          : [...current.chapters, created],
      }));
      setChapterId(created.id);
      setNewChapterName("");
      setShowNewChapter(false);
      clearError("taxonomy");
      toast.success(t("chapterCreated"));
    } catch (error) {
      toast.error(t("customSaveError"), {
        description:
          error instanceof DashboardApiError ? error.message : t("validationGeneric"),
      });
    } finally {
      setCreatingChapter(false);
    }
  };

  const selectedClassName =
    classes.find((item) => item.id === classId)?.name ?? "—";
  const selectedSubjectName =
    subjects.find((item) => item.id === subjectId)?.name ?? "—";
  const selectedChapterName = chapterId
    ? (chapters.find((item) => item.id === chapterId)?.name ?? "—")
    : null;
  const currentStatus: AdminQuestionStatus = existing?.status ?? "draft";
  const correctAnswers = answer.options.filter((_, index) =>
    answer.correctIndexes.includes(index),
  );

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
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              disabled={Boolean(saving)}
              onClick={resetForm}
            >
              <RotateCcwIcon aria-hidden="true" />
              {tActions("reset")}
            </Button>
            {existing ? (
              <Link
                href="/admin/questions/new"
                onClick={() => speech.stop()}
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "h-9 gap-1.5",
                })}
              >
                <PlusIcon aria-hidden="true" />
                {t("addNewQuestion")}
              </Link>
            ) : null}
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => setPreviewOpen(true)}
            >
              <EyeIcon aria-hidden="true" />
              {t("preview")}
            </Button>
            {existing ? (
              <Button
                variant={existing.status === "published" ? "default" : "outline"}
                size="sm"
                className="h-9 gap-1.5"
                disabled={Boolean(saving)}
                onClick={() => void save("save")}
              >
                <SaveIcon
                  aria-hidden="true"
                  className={saving === "save" ? "animate-pulse" : undefined}
                />
                {saving === "save" ? t("saving") : t("saveChanges")}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
                disabled={Boolean(saving)}
                onClick={() => void save("draft")}
              >
                <SaveIcon
                  aria-hidden="true"
                  className={saving === "draft" ? "animate-pulse" : undefined}
                />
                {saving === "draft" ? t("saving") : t("saveDraft")}
              </Button>
            )}
            {!existing || existing.status !== "published" ? (
              <Button
                size="sm"
                className="h-9 gap-1.5"
                disabled={Boolean(saving)}
                onClick={() => void save("publish")}
              >
                <CheckCircle2Icon aria-hidden="true" />
                {saving === "publish" ? t("saving") : t("publish")}
              </Button>
            ) : null}
          </>
        }
      />

      {errors.form ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/[0.06] px-3 py-2.5 text-xs text-destructive"
        >
          <CircleAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <p className="leading-relaxed">{errors.form}</p>
        </div>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel title={t("detailsTitle")} description={t("detailsDesc")}>
            <div className="space-y-4">
              <VoiceLanguageBar
                isSupported={speech.isSupported}
                language={speech.language}
                onLanguageChange={speech.setLanguage}
                isListening={speech.isListening}
                interimTranscript={speech.interimTranscript}
                error={speech.error}
                onStop={speech.stop}
                onClearError={speech.clearError}
              />

              <Field label={t("typeLabel")} hint={t("typeHelp")}>
                <SegmentedControl<QuestionType>
                  value={type}
                  onChange={handleTypeChange}
                  ariaLabel={t("typeLabel")}
                  options={QUESTION_TYPES.map((item) => ({
                    value: item,
                    label: tEnums(`questionType.${item}`),
                  }))}
                />
              </Field>

              <Field
                label={t("questionLabel")}
                htmlFor="question-text"
                required
                error={errors.question}
                hint={t("questionHint")}
              >
                <div className="flex items-start gap-2">
                  <Textarea
                    id="question-text"
                    value={questionText}
                    onChange={(event) => {
                      setQuestionText(event.target.value);
                      clearError("question");
                    }}
                    placeholder={t("questionPlaceholder")}
                    rows={5}
                    maxLength={3000}
                    aria-invalid={Boolean(errors.question)}
                    className="min-w-0 flex-1"
                  />
                  <VoiceMicButton
                    isSupported={speech.isSupported}
                    isActive={speech.activeFieldId === "question"}
                    language={speech.language}
                    fieldLabel={t("questionLabel")}
                    onClick={() =>
                      speech.toggle("question", (spoken) => {
                        setQuestionText((current) =>
                          appendRecognizedText(current, spoken).slice(0, 3000),
                        );
                        clearError("question");
                      })
                    }
                    className="mt-1"
                  />
                </div>
              </Field>
              <p className="-mt-2 text-right text-[11px] text-muted-foreground tabular-nums">
                {questionText.trim().length}/3000
              </p>
            </div>
          </Panel>

          <Panel title={t("optionsTitle")} description={t("optionsDesc")}>
            <div className="space-y-3">
              <p className="text-[11px] text-muted-foreground">
                {rule.singleAnswer ? t("correctAnswer") : t("correctAnswers")}
                {" · "}
                {t("optionCorrectHint")}
              </p>
              <ul className="space-y-2.5">
                {answer.options.map((option, index) => {
                  const correct = answer.correctIndexes.includes(index);
                  return (
                    <li
                      key={index}
                      className={cn(
                        "rounded-xl border p-3 transition-colors",
                        correct
                          ? "border-emerald-500/40 bg-emerald-500/[0.05]"
                          : "border-border/70 bg-background/50",
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          aria-pressed={correct}
                          aria-label={`${t("correctAnswer")} ${OPTION_LETTERS[index] ?? index + 1}`}
                          onClick={() => toggleCorrect(index)}
                          className={cn(
                            "inline-flex size-5 shrink-0 cursor-pointer items-center justify-center border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            rule.singleAnswer ? "rounded-full" : "rounded-md",
                            correct
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-border bg-background text-transparent hover:border-emerald-500/50",
                          )}
                        >
                          <CheckCircle2Icon
                            aria-hidden="true"
                            className="size-3.5"
                          />
                        </button>
                        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                          {OPTION_LETTERS[index] ?? index + 1}
                        </span>
                        <Input
                          value={option}
                          onChange={(event) =>
                            updateOption(index, event.target.value)
                          }
                          placeholder={t("optionPlaceholder")}
                          aria-label={`${t("optionPlaceholder")} ${OPTION_LETTERS[index] ?? index + 1}`}
                          maxLength={500}
                          aria-invalid={Boolean(errors.options)}
                          className="min-w-0 flex-1"
                        />
                        <VoiceMicButton
                          isSupported={speech.isSupported}
                          isActive={speech.activeFieldId === `option-${index}`}
                          language={speech.language}
                          fieldLabel={`${t("optionPlaceholder")} ${OPTION_LETTERS[index] ?? index + 1}`}
                          onClick={() =>
                            speech.toggle(`option-${index}`, (spoken) => {
                              setAnswer((current) => ({
                                ...current,
                                options: current.options.map((opt, optIdx) =>
                                  optIdx === index
                                    ? appendRecognizedText(opt, spoken).slice(0, 500)
                                    : opt,
                                ),
                              }));
                              clearError("options");
                            })
                          }
                        />
                        {correct ? (
                          <span className="hidden shrink-0 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase sm:inline dark:text-emerald-300">
                            {t("correctAnswer")}
                          </span>
                        ) : null}
                        {rule.fixedCount === undefined ? (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t("removeOption")}
                            disabled={answer.options.length <= rule.minOptions}
                            onClick={() => removeOption(index)}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2Icon aria-hidden="true" />
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {errors.options ? (
                <p className="text-xs text-destructive">{errors.options}</p>
              ) : null}
              {errors.answer ? (
                <p className="text-xs text-destructive">{errors.answer}</p>
              ) : null}

              {rule.fixedCount === undefined ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    disabled={answer.options.length >= rule.maxOptions}
                    onClick={addOption}
                  >
                    <PlusIcon aria-hidden="true" />
                    {t("addOption")}
                  </Button>
                  <span className="text-[11px] text-muted-foreground">
                    {t("optionsRangeHint", {
                      min: rule.minOptions,
                      max: rule.maxOptions,
                    })}
                  </span>
                </div>
              ) : rule.fixedCount === 4 ? (
                <p className="text-[11px] text-muted-foreground">
                  {t("fourOptionsHint")}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {t("twoOptionsHint")}
                </p>
              )}
            </div>
          </Panel>

          <Panel
            title={t("explanationTitle")}
            description={t("explanationDesc")}
          >
            <Field
              label={t("explanationLabel")}
              htmlFor="question-explanation"
              required
              error={errors.explanation}
              hint={t("explanationHint")}
            >
              <div className="flex items-start gap-2">
                <Textarea
                  id="question-explanation"
                  value={explanation}
                  onChange={(event) => {
                    setExplanation(event.target.value);
                    clearError("explanation");
                  }}
                  placeholder={t("explanationPlaceholder")}
                  rows={4}
                  maxLength={5000}
                  aria-invalid={Boolean(errors.explanation)}
                  className="min-w-0 flex-1"
                />
                <VoiceMicButton
                  isSupported={speech.isSupported}
                  isActive={speech.activeFieldId === "explanation"}
                  language={speech.language}
                  fieldLabel={t("explanationLabel")}
                  onClick={() =>
                    speech.toggle("explanation", (spoken) => {
                      setExplanation((current) =>
                        appendRecognizedText(current, spoken).slice(0, 5000),
                      );
                      clearError("explanation");
                    })
                  }
                  className="mt-1"
                />
              </div>
            </Field>
            <p className="mt-1.5 text-right text-[11px] text-muted-foreground tabular-nums">
              {explanationLength}/5000
            </p>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel
            title={t("organizationTitle")}
            description={t("organizationDesc")}
          >
            <div className="space-y-3.5">
              <Field label={t("classLabel")} htmlFor="question-class" required>
                <FilterSelect
                  value={classId}
                  onChange={(value) => {
                    setClassId(value);
                    setSubjectId("");
                    setChapterId("");
                    clearError("taxonomy");
                  }}
                  options={[
                    { value: "", label: t("selectClass") },
                    ...classes.map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ]}
                  ariaLabel={t("classLabel")}
                  className="w-full"
                />
              </Field>
              <Field
                label={t("subjectLabel")}
                htmlFor="question-subject"
                required
              >
                <FilterSelect
                  value={subjectId}
                  onChange={(value) => {
                    setSubjectId(value);
                    setChapterId("");
                    clearError("taxonomy");
                  }}
                  options={[
                    {
                      value: "",
                      label: classId
                        ? t("selectSubject")
                        : t("selectClassFirst"),
                    },
                    ...subjects.map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ]}
                  ariaLabel={t("subjectLabel")}
                  className="w-full"
                />
                {!showNewSubject ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="mt-2 gap-1"
                    disabled={!classId || creatingSubject}
                    onClick={() => setShowNewSubject(true)}
                  >
                    <PlusIcon aria-hidden="true" className="size-3.5" />
                    {t("addCustomSubject")}
                  </Button>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Input
                      value={newSubjectName}
                      onChange={(event) =>
                        setNewSubjectName(event.target.value)
                      }
                      placeholder={t("customSubjectPlaceholder")}
                      aria-label={t("customSubjectPlaceholder")}
                      maxLength={160}
                      className="min-w-0 flex-1"
                    />
                    <Button
                      type="button"
                      size="xs"
                      disabled={creatingSubject}
                      onClick={() => void createCustomSubject()}
                    >
                      {creatingSubject ? t("creatingCustom") : t("createCustom")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={creatingSubject}
                      onClick={() => {
                        setShowNewSubject(false);
                        setNewSubjectName("");
                      }}
                    >
                      {tActions("cancel")}
                    </Button>
                  </div>
                )}
              </Field>
              <Field label={t("chapterLabel")} htmlFor="question-chapter">
                <FilterSelect
                  value={chapterId}
                  onChange={(value) => {
                    setChapterId(value);
                    clearError("taxonomy");
                  }}
                  options={[
                    {
                      value: "",
                      label: subjectId
                        ? t("noChapterOption")
                        : t("selectSubjectFirst"),
                    },
                    ...chapters.map((item) => ({
                      value: item.id,
                      label: item.name,
                    })),
                  ]}
                  ariaLabel={t("chapterLabel")}
                  className="w-full"
                />
                {!showNewChapter ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="mt-2 gap-1"
                    disabled={!subjectId || creatingChapter}
                    onClick={() => setShowNewChapter(true)}
                  >
                    <PlusIcon aria-hidden="true" className="size-3.5" />
                    {t("addCustomChapter")}
                  </Button>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Input
                      value={newChapterName}
                      onChange={(event) =>
                        setNewChapterName(event.target.value)
                      }
                      placeholder={t("customChapterPlaceholder")}
                      aria-label={t("customChapterPlaceholder")}
                      maxLength={160}
                      className="min-w-0 flex-1"
                    />
                    <Button
                      type="button"
                      size="xs"
                      disabled={creatingChapter}
                      onClick={() => void createCustomChapter()}
                    >
                      {creatingChapter ? t("creatingCustom") : t("createCustom")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={creatingChapter}
                      onClick={() => {
                        setShowNewChapter(false);
                        setNewChapterName("");
                      }}
                    >
                      {tActions("cancel")}
                    </Button>
                  </div>
                )}
              </Field>
              {errors.taxonomy ? (
                <p className="text-xs text-destructive">{errors.taxonomy}</p>
              ) : null}
              <p className="rounded-lg bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                {t("organizationHint")}
              </p>
            </div>
          </Panel>

          <Panel>
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <Field
                  label={t("marksLabel")}
                  htmlFor="question-marks"
                  error={errors.marks}
                >
                  <Input
                    id="question-marks"
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={marksInput}
                    onChange={(event) => {
                      setMarksInput(event.target.value);
                      clearError("marks");
                    }}
                    aria-invalid={Boolean(errors.marks)}
                  />
                </Field>
                <Field
                  label={t("codeLabel")}
                  htmlFor="question-code"
                  error={errors.code}
                >
                  <Input
                    id="question-code"
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value);
                      clearError("code");
                    }}
                    placeholder={t("codePlaceholder")}
                    maxLength={60}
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
              <Field
                label={t("tagsLabel")}
                hint={t("tagsHint")}
                error={errors.tags}
              >
                <TagInput
                  value={tags}
                  onChange={(nextTags) => {
                    setTags(
                      nextTags
                        .map((tag) => tag.trim().slice(0, 40))
                        .filter(Boolean)
                        .slice(0, 20),
                    );
                    clearError("tags");
                  }}
                  placeholder={t("tagsPlaceholder")}
                  addLabel={t("tagsLabel")}
                />
              </Field>
              <Field
                label={t("examSourcesLabel")}
                hint={t("examSourcesHint")}
                error={errors.examSources}
              >
                <TagInput
                  value={examSources}
                  onChange={(nextSources) => {
                    const normalized = nextSources
                      .map((source) => source.trim().slice(0, 120))
                      .filter(Boolean)
                      .filter(
                        (source, index, list) =>
                          list.findIndex(
                            (item) =>
                              item.toLowerCase() === source.toLowerCase(),
                          ) === index,
                      )
                      .slice(0, 50);
                    setExamSources(normalized);
                    clearError("examSources");
                  }}
                  placeholder={t("examSourcesPlaceholder")}
                  addLabel={t("examSourcesLabel")}
                />
              </Field>
            </div>
          </Panel>

          <Panel title={t("metadataTitle")} description={t("metadataDesc")}>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{t("statusLabel")}</dt>
                <dd>
                  <StatusBadge status={currentStatus} group="questionStatus" />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{t("authorLabel")}</dt>
                <dd className="max-w-[190px] truncate text-right font-mono text-[11px] font-medium">
                  {existing?.createdBy ?? "—"}
                </dd>
              </div>
              {existing?.createdAt ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{t("createdLabel")}</dt>
                  <dd className="text-right font-medium">
                    {formatDateTime(existing.createdAt, locale)}
                  </dd>
                </div>
              ) : null}
              {existing?.updatedAt ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">{t("updatedLabel")}</dt>
                  <dd className="text-right font-medium">
                    {formatDateTime(existing.updatedAt, locale)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Panel>

          <Panel title={t("checklistTitle")} description={t("checklistDesc")}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3 py-2.5">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    {t("qualityScore")}
                  </p>
                  <p className="text-sm font-semibold">
                    {readyToPublish ? t("excellent") : t("needsWork")}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    readyToPublish
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400",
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
                    <span
                      className={
                        item.done ? "text-foreground" : "text-muted-foreground"
                      }
                    >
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
            <QuestionMetaBadges
              subjectName={selectedSubjectName}
              chapterName={selectedChapterName}
              examSources={examSources}
              marksLabel={`${marksInput || "0"} ${tCommon("marks")}`}
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                {tEnums(`questionType.${type}`)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {tEnums(`difficulty.${difficulty}`)}
              </span>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
              <p className="text-sm leading-relaxed font-medium">
                {questionText.trim() || t("questionPlaceholder")}
              </p>
            </div>
            <ul className="space-y-2">
              {answer.options.map((option, index) => {
                const correct = answer.correctIndexes.includes(index);
                return (
                  <li
                    key={index}
                    className={cn(
                      "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm",
                      correct
                        ? "border-emerald-500/40 bg-emerald-500/[0.07]"
                        : "border-border/70",
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                        correct
                          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {OPTION_LETTERS[index] ?? index + 1}
                    </span>
                    <span className="min-w-0 flex-1 leading-relaxed">
                      {option.trim() || "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="space-y-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] p-3">
              <p className="text-[11px] font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                {rule.singleAnswer ? t("correctAnswer") : t("correctAnswers")}
              </p>
              <p className="text-xs leading-relaxed">
                {correctAnswers.length > 0
                  ? correctAnswers.map((option) => option.trim() || "—").join(" · ")
                  : "—"}
              </p>
              {explanation.trim() ? (
                <p className="border-t border-emerald-500/20 pt-2 text-xs leading-relaxed text-muted-foreground">
                  {explanation.trim()}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
              <span>{selectedClassName}</span>
              {tags.length > 0 ? (
                <>
                  <span>·</span>
                  <span>{tags.map((tag) => `#${tag}`).join(" ")}</span>
                </>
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
