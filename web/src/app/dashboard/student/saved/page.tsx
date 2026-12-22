"use client";

import Link from "next/link";
import {
  BookmarkCheckIcon,
  BookmarkIcon,
  FileTextIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { useStudentData } from "@/lib/student/store";
import { formatDate } from "@/lib/student/format";

export default function SavedPage() {
  const { data, actions } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.saved");
  const tMaterials = useTranslations("Student.materials");
  const tActions = useTranslations("Student.actions");
  const tLevels = useTranslations("Student.profile.levels") as (
    key: string,
  ) => string;
  const savedQuestions = data.questions.filter((question) =>
    data.bookmarkedQuestionIds.includes(question.id),
  );
  const savedMaterials = data.materials.filter((material) =>
    data.bookmarkedMaterialIds.includes(material.id),
  );

  const removeQuestion = (id: string) => {
    actions.toggleQuestionBookmark(id);
    toast.success(tActions("bookmarkRemoved"));
  };

  const removeMaterial = (id: string) => {
    actions.toggleMaterialBookmark(id);
    toast.success(tActions("bookmarkRemoved"));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("questions")}
        title={t("title")}
        description={t("description")}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                <BookmarkIcon aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{t("questions")}</p>
                <p className="text-xs text-muted-foreground">
                  {savedQuestions.length} {tActions("bookmarked")}
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/student/questions"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("browseQuestions")}
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-3">
              <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                <FileTextIcon aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">{t("materials")}</p>
                <p className="text-xs text-muted-foreground">
                  {savedMaterials.length} {tActions("bookmarked")}
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/student/materials"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("browseMaterials")}
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">{t("questions")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {savedQuestions.length === 0 ? (
              <EmptyState
                icon={BookmarkIcon}
                title={t("emptyQuestions")}
                description={t("emptyQuestionsDescription")}
                action={
                  <Link
                    href="/dashboard/student/questions"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {t("browseQuestions")}
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-3">
                {savedQuestions.map((question) => (
                  <li
                    key={question.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 p-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">
                          {question.subject}
                        </Badge>
                        <StatusBadge tone="neutral">
                          {question.chapter} · {question.topic}
                        </StatusBadge>
                      </div>
                      <p className="text-sm leading-relaxed">
                        {question.prompt}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeQuestion(question.id)}
                      aria-label={t("removeSaved")}
                    >
                      <BookmarkIcon aria-hidden="true" className="size-4" />
                      {t("remove")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">{t("materials")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {savedMaterials.length === 0 ? (
              <EmptyState
                icon={FileTextIcon}
                title={t("emptyMaterials")}
                description={t("emptyMaterialsDescription")}
                action={
                  <Link
                    href="/dashboard/student/materials"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {t("browseMaterials")}
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-3">
                {savedMaterials.map((material) => (
                  <li
                    key={material.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 p-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">
                          {tMaterials(material.type)}
                        </Badge>
                        <StatusBadge tone="neutral">
                          {material.subject}
                        </StatusBadge>
                        <StatusBadge tone="info">
                          {tLevels(material.level)}
                        </StatusBadge>
                      </div>
                      <p className="text-sm font-medium">
                        {material.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(material.updatedAt, locale)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeMaterial(material.id)}
                      aria-label={t("removeSaved")}
                    >
                      <BookmarkIcon aria-hidden="true" className="size-4" />
                      {t("remove")}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {savedQuestions.length === 0 && savedMaterials.length === 0 ? (
        <Card>
          <EmptyState
            icon={BookmarkCheckIcon}
            title={t("emptyQuestions")}
            description={t("emptyQuestionsDescription")}
          />
        </Card>
      ) : null}
    </div>
  );
}