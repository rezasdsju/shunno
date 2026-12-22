"use client";

import { useTranslations } from "next-intl";
import { CheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogFooter,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { Course } from "@/lib/student/types";

type CourseDialogProps = {
  course: Course;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompleteLesson: (options: {
    courseId: string;
    courseTitle: string;
    lessonId: string;
    lessonTitle: string;
  }) => void;
};

export function CourseDialog({
  course,
  open,
  onOpenChange,
  onCompleteLesson,
}: CourseDialogProps) {
  const t = useTranslations("Student.learning");
  const tActions = useTranslations("Student.actions");
  const completed = course.completedLessonIds.length;
  const total = course.lessons.length;
  const progress = total ? (completed / total) * 100 : 0;
  const allCompleted = completed === total;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-2xl">
        <div className="space-y-2">
          <DialogTitle>{course.title}</DialogTitle>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {course.description}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">{course.subject}</Badge>
          <Badge variant="outline">{course.level}</Badge>
          <Badge variant="secondary">
            {t("lessonsCount", { completed, total })}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("progress")}</span>
            <span className="tabular-nums">{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t("lessons")}
          </p>
          <ul className="space-y-2">
            {course.lessons.map((lesson, index) => {
              const isCompleted = course.completedLessonIds.includes(lesson.id);
              return (
                <li
                  key={lesson.id}
                  className="flex items-center gap-3 rounded-xl border border-border/70 px-3 py-2.5"
                >
                  <span
                    className={
                      isCompleted
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex size-7 shrink-0 items-center justify-center rounded-full"
                        : "bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center text-xs font-semibold"
                    }
                  >
                    {isCompleted ? (
                      <CheckIcon aria-hidden="true" className="size-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{lesson.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {lesson.duration}
                    </p>
                  </div>
                  {isCompleted ? (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {t("completed")}
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        onCompleteLesson({
                          courseId: course.id,
                          courseTitle: course.title,
                          lessonId: lesson.id,
                          lessonTitle: lesson.title,
                        })
                      }
                    >
                      {t("markComplete")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {allCompleted ? (
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {t("courseCompleted")}
          </p>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tActions("close")}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}