"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookOpenIcon,
  CheckIcon,
  FlaskConicalIcon,
  LanguagesIcon,
  LaptopIcon,
  GlobeIcon,
  ArrowRightIcon,
  TrendingUpIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { StatCard } from "@/components/admin/ui/stat-card";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { CourseDialog } from "@/components/student/dialogs/course-dialog";
import type { ProfileView } from "@/lib/api/types";
import { fetchProfile } from "@/lib/dashboard-api";
import { useStudentData } from "@/lib/student/store";
import type { Course } from "@/lib/student/types";
import { cn } from "@/lib/utils";

const SUBJECT_ICONS: Record<string, typeof BookOpenIcon> = {
  Mathematics: BookOpenIcon,
  Physics: FlaskConicalIcon,
  English: LanguagesIcon,
  ICT: LaptopIcon,
  General: GlobeIcon,
};

function courseProgress(course: Course) {
  if (course.lessons.length === 0) {
    return 0;
  }
  return (course.completedLessonIds.length / course.lessons.length) * 100;
}

export default function LearningPage() {
  const { data, actions } = useStudentData();
  const t = useTranslations("Student.learning");
  const tActions = useTranslations("Student.actions");
  const tLevels = useTranslations("Student.profile.levels") as (
    key: string,
  ) => string;
  const [selectedCourse, setSelectedCourse] =
    useState<Course | null>(null);
  const [profile, setProfile] = useState<ProfileView | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchProfile()
      .then((result) => {
        if (!cancelled) {
          setProfile(result);
        }
      })
      .catch(() => {
        // Profile details are optional for the learning view.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalLessons = data.courses.reduce(
    (total, course) => total + course.lessons.length,
    0,
  );
  const completedLessons = data.courses.reduce(
    (total, course) => total + course.completedLessonIds.length,
    0,
  );
  const averageProgress =
    data.courses.length === 0
      ? 0
      : data.courses.reduce(
          (total, course) => total + courseProgress(course),
          0,
        ) / data.courses.length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("courses")}
        title={t("title")}
        description={t("description")}
        actions={
          <Link
            href="/dashboard/student/questions"
            className={buttonVariants({
              variant: "outline",
              className: "rounded-xl",
            })}
          >
            {tActions("practice")}
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      {profile?.className || profile?.institution ? (
        <div className="flex flex-wrap items-center gap-2">
          {profile.className ? (
            <StatusBadge tone="primary">{profile.className}</StatusBadge>
          ) : null}
          {profile.institution ? (
            <StatusBadge tone="neutral">{profile.institution}</StatusBadge>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t("courses")}
          value={String(data.courses.length)}
          icon={BookOpenIcon}
          accent="primary"
        />
        <StatCard
          label={t("averageProgress")}
          value={`${Math.round(averageProgress)}%`}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("completedLessons")}
          value={`${completedLessons}/${totalLessons}`}
          icon={CheckIcon}
          accent="sky"
        />
      </div>

      {data.courses.length === 0 ? (
        <Card>
          <EmptyState
            icon={BookOpenIcon}
            title={t("noCourses")}
            description={t("noCoursesDescription")}
            action={
              <Link
                href="/question-bank"
                className={buttonVariants({
                  size: "sm",
                  className: "gap-2 rounded-lg",
                })}
              >
                {tActions("practice")}
                <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.courses.map((course) => {
          const progress = courseProgress(course);
          const Icon = SUBJECT_ICONS[course.subject] ?? BookOpenIcon;
          return (
            <Card
              key={course.id}
              className={cn(
                "overflow-hidden",
                progress === 100 && "border-emerald-500/25",
              )}
            >
              <CardHeader className="flex-row items-start justify-between space-x-0 pb-3">
                <div className="flex items-start gap-3">
                  <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle className="text-base">
                      {course.title}
                    </CardTitle>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <StatusBadge tone="neutral">
                        {course.subject}
                      </StatusBadge>
                      <StatusBadge tone="primary">
                        {tLevels(course.level)}
                      </StatusBadge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {course.description}
                </p>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t("progress")}</span>
                    <span className="tabular-nums">
                      {Math.round(progress)}%
                    </span>
                  </div>
                  <Progress value={progress} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    {t("lessonsCount", {
                      completed: course.completedLessonIds.length,
                      total: course.lessons.length,
                    })}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCourse(course)}
                  >
                    {t("viewCourse")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        </div>
      )}

      {selectedCourse ? (
        <CourseDialog
          course={selectedCourse}
          open={Boolean(selectedCourse)}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedCourse(null);
            }
          }}
          onCompleteLesson={(options) => {
            actions.completeLesson(options);
            toast.success(t("lessonCompletedToast"));
          }}
        />
      ) : null}
    </div>
  );
}