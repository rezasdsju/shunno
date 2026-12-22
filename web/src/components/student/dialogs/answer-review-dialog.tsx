"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogFooter,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/student/ui/status-badge";
import type { Question, Result } from "@/lib/student/types";
import { formatDate, formatPercent } from "@/lib/student/format";

type AnswerReviewDialogProps = {
  result: Result;
  questions: Question[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function optionText(
  question: Question | undefined,
  indices: number[] | null,
  fallback: string,
) {
  if (!question || !indices || indices.length === 0) {
    return fallback;
  }
  return indices
    .map((index) => question.options[index] ?? String(index + 1))
    .join(", ");
}

export function AnswerReviewDialog({
  result,
  questions,
  open,
  onOpenChange,
}: AnswerReviewDialogProps) {
  const t = useTranslations("Student.results");
  const tActions = useTranslations("Student.actions");
  const locale = useLocale();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-3xl">
        <div className="space-y-2">
          <DialogTitle>{t("reviewTitle")}</DialogTitle>
          <p className="text-lg font-semibold">{result.examTitle}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("score")}
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {result.score}/{result.totalMarks}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("percent")}
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {formatPercent(result.percent)}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("rank")}
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {result.rank}/{result.totalStudents}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("date")}
            </p>
            <p className="mt-1 text-sm font-medium">
              {formatDate(result.date, locale)}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t("question")}
          </p>
          {result.answers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("noAnswer")}
            </p>
          ) : (
            result.answers.map((answer) => {
              const question = questions.find(
                (item) => item.id === answer.questionId,
              );
              const hasAnswer = Boolean(answer.selected?.length);
              const isFullMarks =
                hasAnswer && answer.marks === answer.maxMarks;
              const correctText = optionText(
                question,
                answer.correctAnswers,
                t("noAnswer"),
              );

              return (
                <div
                  key={answer.questionId}
                  className="space-y-2 rounded-xl border border-border/70 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium">
                      {question?.prompt ?? `Question ${answer.questionId}`}
                    </p>
                    <StatusBadge
                      tone={
                        !hasAnswer
                          ? "neutral"
                          : isFullMarks
                            ? "success"
                            : "danger"
                      }
                    >
                      {!hasAnswer
                        ? t("notAnswered")
                        : isFullMarks
                          ? t("correct")
                          : t("incorrect")}
                    </StatusBadge>
                  </div>
                  <div className="grid gap-1 text-xs sm:grid-cols-2">
                    <p className="text-muted-foreground">
                      {t("yourAnswer")}:{" "}
                      {hasAnswer
                        ? optionText(question, answer.selected, t("noAnswer"))
                        : t("notAnswered")}
                    </p>
                    <p className="text-muted-foreground">
                      {t("correctAnswer")}: {correctText}
                    </p>
                    <p className="text-muted-foreground">
                      {t("marks")}: {answer.marks}/{answer.maxMarks}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tActions("close")}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}