"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type {
  PracticeAttempt,
  PracticeTest,
  Question,
} from "@/lib/student/types";
import { cn } from "@/lib/utils";

type PracticeRunnerDialogProps = {
  test: PracticeTest;
  questions: Question[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete: (attempt: PracticeAttempt) => void;
};

function isCorrect(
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

export function PracticeRunnerDialog({
  test,
  questions,
  open,
  onOpenChange,
  onComplete,
}: PracticeRunnerDialogProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{
    correct: number;
    total: number;
    percent: number;
  } | null>(null);
  const t = useTranslations("Student.practice");

  const current = questions[index];
  const selected = current ? (answers[current.id] ?? []) : [];
  const isMultiple = current?.type === "multiple";

  const chooseOption = (optionIndex: number) => {
    if (!current || submitted) {
      return;
    }
    setAnswers((currentAnswers) => {
      const previous = currentAnswers[current.id] ?? [];
      if (isMultiple) {
        const next = previous.includes(optionIndex)
          ? previous.filter((value) => value !== optionIndex)
          : [...previous, optionIndex];
        return { ...currentAnswers, [current.id]: next };
      }
      return { ...currentAnswers, [current.id]: [optionIndex] };
    });
  };

  const submit = () => {
    if (!current || submitted) {
      return;
    }
    const correctCount = questions.filter((question) =>
      isCorrect(question, answers[question.id] ?? []),
    ).length;
    const total = questions.length;
    const percent = total ? Math.round((correctCount / total) * 100) : 0;
    const attempt: PracticeAttempt = {
      id: `a-${Date.now()}`,
      testId: test.id,
      testTitle: test.title,
      kind: test.kind,
      subject: test.subject,
      date: new Date().toISOString(),
      correct: correctCount,
      total,
      percent,
    };

    onComplete(attempt);
    setResult({ correct: correctCount, total, percent });
    setSubmitted(true);
  };

  if (submitted && result) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogPopup className="max-w-xl">
          <div className="space-y-3 text-center">
            <span className="bg-primary/10 text-primary mx-auto flex size-12 items-center justify-center rounded-2xl">
              <CheckIcon aria-hidden="true" className="size-6" />
            </span>
            <DialogTitle>{t("result")}</DialogTitle>
            <DialogDescription>
              {t("testCompleted")}
            </DialogDescription>
            <div className="bg-muted/50 rounded-xl p-4">
              <p className="text-3xl font-semibold tabular-nums">
                {result.correct}/{result.total}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("percent")}: {result.percent}%
              </p>
            </div>
          </div>
          <DialogFooter className="sm:justify-center">
            <Link
              href="/dashboard/student/results"
              onClick={() => onOpenChange(false)}
              className={buttonVariants({ variant: "outline" })}
            >
              {t("viewResults")}
            </Link>
            <Button onClick={() => onOpenChange(false)}>
              {t("done")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-2xl">
        <div className="space-y-2">
          <DialogTitle>{test.title}</DialogTitle>
          <DialogDescription>{test.description}</DialogDescription>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">
            {t(`types.${test.kind}`)}
          </Badge>
          <Badge variant="outline">{test.subject}</Badge>
          <Badge variant="secondary">{t("difficulty")}: {test.difficulty}</Badge>
          <Badge variant="secondary">
            {t("duration", { minutes: test.durationMin })}
          </Badge>
          <Badge variant="secondary">
            {t("questions", { count: questions.length })}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {t("questionOf", {
                current: index + 1,
                total: questions.length,
              })}
            </span>
            <span>
              {index + 1}/{questions.length}
            </span>
          </div>
          <Progress
            value={questions.length ? ((index + 1) / questions.length) * 100 : 0}
          />
        </div>

        {current ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed">{current.prompt}</p>
            <div className="space-y-2">
              {current.options.map((option, optionIndex) => {
                const isSelected = selected.includes(optionIndex);
                return (
                  <button
                    key={`${current.id}-option-${optionIndex}`}
                    type="button"
                    onClick={() => chooseOption(optionIndex)}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      isSelected
                        ? "border-primary/50 bg-primary/10"
                        : "border-border bg-background hover:border-primary/25 hover:bg-muted/40",
                    )}
                  >
                    <span className="bg-muted text-muted-foreground flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold">
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    <span className="flex-1">{option}</span>
                    {isSelected ? (
                      <CheckIcon
                        aria-hidden="true"
                        className="size-4 text-primary"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <DialogFooter className="flex-col-reverse sm:flex-row">
          <Button
            variant="outline"
            onClick={() => setIndex((currentIndex) => Math.max(0, currentIndex - 1))}
            disabled={index === 0}
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            {t("previous")}
          </Button>
          {index < questions.length - 1 ? (
            <Button
              onClick={() =>
                setIndex((currentIndex) =>
                  Math.min(questions.length - 1, currentIndex + 1),
                )
              }
            >
              {t("next")}
              <ArrowRightIcon aria-hidden="true" className="size-4" />
            </Button>
          ) : (
            <Button onClick={submit}>
              {t("submitTest")}
              <CheckIcon aria-hidden="true" className="size-4" />
            </Button>
          )}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}