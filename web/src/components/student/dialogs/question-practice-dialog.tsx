"use client";

import { useState } from "react";
import {
  BookmarkCheckIcon,
  BookmarkIcon,
  CheckIcon,
  XIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { Question } from "@/lib/student/types";
import { cn } from "@/lib/utils";

type QuestionPracticeDialogProps = {
  question: Question;
  open: boolean;
  bookmarked: boolean;
  onOpenChange: (open: boolean) => void;
  onBookmark: () => void;
};

function isAnswerCorrect(
  question: Question,
  selected: number[],
): boolean {
  if (question.type === "multiple") {
    if (selected.length !== question.correctAnswers.length) {
      return false;
    }
    const selectedSorted = [...selected].sort((a, b) => a - b);
    const correctSorted = [...question.correctAnswers].sort((a, b) => a - b);
    return selectedSorted.every(
      (value, index) => value === correctSorted[index],
    );
  }

  return (
    selected.length === 1 && selected[0] === question.correctAnswers[0]
  );
}

export function QuestionPracticeDialog({
  question,
  open,
  bookmarked,
  onOpenChange,
  onBookmark,
}: QuestionPracticeDialogProps) {
  const [selected, setSelected] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const t = useTranslations("Student.questions");
  const tActions = useTranslations("Student.actions");

  const isMultiple = question.type === "multiple";
  const correct = submitted && isAnswerCorrect(question, selected);
  const score = correct ? question.marks : 0;

  const toggleOption = (index: number) => {
    if (submitted) {
      return;
    }
    if (isMultiple) {
      setSelected((current) =>
        current.includes(index)
          ? current.filter((value) => value !== index)
          : [...current, index],
      );
      return;
    }
    setSelected([index]);
  };

  const reset = () => {
    setSelected([]);
    setSubmitted(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-2xl">
        <div className="flex items-start justify-between gap-4 pr-8">
          <div className="space-y-1.5">
            <DialogTitle>{t("practiceTitle")}</DialogTitle>
            <DialogDescription>
              {t("questionOf", { current: 1, total: 1 })}
            </DialogDescription>
          </div>
          <Button
            type="button"
            variant={bookmarked ? "secondary" : "outline"}
            size="sm"
            onClick={onBookmark}
            aria-pressed={bookmarked}
          >
            {bookmarked ? (
              <BookmarkCheckIcon aria-hidden="true" className="size-4" />
            ) : (
              <BookmarkIcon aria-hidden="true" className="size-4" />
            )}
            {bookmarked ? t("bookmarked") : t("bookmark")}
          </Button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{question.subject}</Badge>
          <Badge variant="secondary">
            {t(question.type === "single" ? "single" : question.type === "multiple" ? "multiple" : "trueFalse")}
          </Badge>
          <Badge variant="secondary">
            {t(question.difficulty)}
          </Badge>
          <Badge variant="secondary">
            {t("marks", { count: question.marks })}
          </Badge>
        </div>

        <p className="text-sm leading-relaxed">{question.prompt}</p>

        <div className="space-y-2">
          {question.options.map((option, index) => {
            const isSelected = selected.includes(index);
            const isCorrectOption = question.correctAnswers.includes(index);
            const showCorrect = submitted && isCorrectOption;
            const showWrong = submitted && isSelected && !isCorrectOption;

            return (
              <button
                key={`${question.id}-option-${index}`}
                type="button"
                onClick={() => toggleOption(index)}
                disabled={submitted}
                aria-pressed={isSelected}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-default",
                  isSelected && !submitted
                    ? "border-primary/50 bg-primary/10"
                    : "border-border bg-background hover:border-primary/25 hover:bg-muted/40",
                  showCorrect && "border-emerald-500/50 bg-emerald-500/10",
                  showWrong && "border-destructive/50 bg-destructive/10",
                )}
              >
                <span className="bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold">
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="flex-1">{option}</span>
                {showCorrect ? (
                  <CheckIcon
                    aria-hidden="true"
                    className="size-4 text-emerald-600 dark:text-emerald-400"
                  />
                ) : null}
                {showWrong ? (
                  <XIcon
                    aria-hidden="true"
                    className="size-4 text-destructive"
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {submitted ? (
          <div
            className={cn(
              "rounded-xl border p-3 text-sm",
              correct
                ? "border-emerald-500/25 bg-emerald-500/10"
                : "border-destructive/25 bg-destructive/10",
            )}
          >
            <p className="font-semibold">
              {correct ? t("correct") : t("incorrect")} ·{" "}
              {t("yourScore")}: {score}/{question.marks}
            </p>
            <p className="mt-1 text-muted-foreground">
              {t("explanation")}: {question.explanation}
            </p>
          </div>
        ) : null}

        <DialogFooter className="flex-col-reverse sm:flex-row">
          {submitted ? (
            <Button variant="outline" onClick={reset}>
              {t("tryAgain")}
            </Button>
          ) : null}
          <div className="flex gap-2 sm:ml-auto">
            {!submitted ? (
              <Button
                onClick={() => setSubmitted(true)}
                disabled={selected.length === 0}
              >
                {t("submitAnswer")}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {tActions("close")}
            </Button>
          </div>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}