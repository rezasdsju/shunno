"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogFooter,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Exam } from "@/lib/student/types";
import { formatDate } from "@/lib/student/format";

type ExamInstructionsDialogProps = {
  exam: Exam;
  open: boolean;
  registered: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleRegistration: () => void;
};

export function ExamInstructionsDialog({
  exam,
  open,
  registered,
  onOpenChange,
  onToggleRegistration,
}: ExamInstructionsDialogProps) {
  const t = useTranslations("Student.exams");
  const tActions = useTranslations("Student.actions");
  const locale = useLocale();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-xl">
        <div className="space-y-2">
          <DialogTitle>{t("instructionsTitle")}</DialogTitle>
          <p className="text-lg font-semibold">{exam.title}</p>
        </div>

        <p className="text-sm leading-relaxed">{exam.instructions}</p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("duration")}
            </p>
            <p className="mt-1 text-sm font-medium">
              {exam.durationMin} min
            </p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("totalMarks")}
            </p>
            <p className="mt-1 text-sm font-medium">{exam.totalMarks}</p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("questions")}
            </p>
            <p className="mt-1 text-sm font-medium">{exam.questionCount}</p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("startsAt")}
            </p>
            <p className="mt-1 text-sm font-medium">
              {formatDate(exam.startsAt, locale)}
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tActions("close")}
          </Button>
          {exam.status === "closed" ? (
            <Link
              href="/dashboard/student/results"
              onClick={() => onOpenChange(false)}
              className={buttonVariants()}
            >
              {t("viewResults")}
            </Link>
          ) : registered ? (
            <Button disabled>{tActions("registered")}</Button>
          ) : (
            <Button onClick={onToggleRegistration}>
              {tActions("register")}
            </Button>
          )}
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}