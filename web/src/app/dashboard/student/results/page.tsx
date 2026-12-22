"use client";

import { useMemo, useState } from "react";
import {
  AwardIcon,
  ClipboardCheckIcon,
  RotateCcwIcon,
  SearchIcon,
  TrendingUpIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { StatCard } from "@/components/admin/ui/stat-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { AnswerReviewDialog } from "@/components/student/dialogs/answer-review-dialog";
import { useStudentData } from "@/lib/student/store";
import type { Result } from "@/lib/student/types";
import { formatDate, formatPercent } from "@/lib/student/format";

type Sort = "date-desc" | "score-desc";

export default function ResultsPage() {
  const { data } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.results");
  const tActions = useTranslations("Student.actions");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<Sort>("date-desc");
  const [activeResult, setActiveResult] = useState<Result | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(data.results.map((result) => result.category))),
    [data.results],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.results
      .filter((result) => {
        const matchesQuery =
          query.length === 0 ||
          result.examTitle.toLowerCase().includes(query);
        return (
          matchesQuery &&
          (!category || result.category === category)
        );
      })
      .sort((a, b) => {
        if (sort === "score-desc") {
          return b.percent - a.percent;
        }
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      });
  }, [data.results, search, category, sort]);

  const averageScore =
    data.results.length === 0
      ? 0
      : Math.round(
          data.results.reduce((total, result) => total + result.percent, 0) /
            data.results.length,
        );
  const bestScore =
    data.results.reduce((best, result) => Math.max(best, result.percent), 0);
  const averageRank =
    data.results.length === 0
      ? 0
      : Math.round(
          data.results.reduce((total, result) => total + result.rank, 0) /
            data.results.length,
        );

  const clearFilters = () => {
    setSearch("");
    setCategory("");
    setSort("date-desc");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("examsTaken")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={clearFilters}
          >
            <RotateCcwIcon aria-hidden="true" className="size-4" />
            {tActions("clearFilters")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("examsTaken")}
          value={String(data.results.length)}
          icon={ClipboardCheckIcon}
          accent="primary"
        />
        <StatCard
          label={t("averageScore")}
          value={formatPercent(averageScore)}
          icon={TrendingUpIcon}
          accent="emerald"
        />
        <StatCard
          label={t("bestScore")}
          value={formatPercent(bestScore)}
          icon={AwardIcon}
          accent="sky"
        />
        <StatCard
          label={t("averageRank")}
          value={String(averageRank)}
          icon={AwardIcon}
          accent="violet"
        />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-x-0 pb-4">
          <div>
            <CardTitle className="text-base">{t("title")}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {t("examsTaken")}: {data.results.length}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5 md:col-span-2">
              <label htmlFor="result-search" className="text-xs font-medium">
                {tActions("search")}
              </label>
              <div className="relative">
                <SearchIcon
                  aria-hidden="true"
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                />
                <Input
                  id="result-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="result-category" className="text-xs font-medium">
                {t("category")}
              </label>
              <select
                id="result-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
              >
                <option value="">{t("allCategories")}</option>
                {categories.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 md:col-span-3">
              <label htmlFor="result-sort" className="text-xs font-medium">
                {t("date")}
              </label>
              <select
                id="result-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
                className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
              >
                <option value="date-desc">
                  {t("date")} · {tActions("latest")}
                </option>
                <option value="score-desc">{t("score")} · high to low</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={ClipboardCheckIcon}
              title={t("noResults")}
              description={t("noResultsDescription")}
              action={
                <Button type="button" variant="outline" onClick={clearFilters}>
                  {tActions("clearFilters")}
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <caption className="sr-only">{t("title")}</caption>
                <thead>
                  <tr className="border-b border-border/70 text-xs text-muted-foreground">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      {t("exam")}
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      {t("date")}
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      {t("score")}
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      {t("percent")}
                    </th>
                    <th scope="col" className="py-2 pr-3 font-medium">
                      {t("rank")}
                    </th>
                    <th scope="col" className="py-2 text-right font-medium">
                      {tActions("actions")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {filtered.map((result) => (
                    <tr key={result.id} className="align-middle">
                      <td className="py-3 pr-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">
                            {result.examTitle}
                          </span>
                          <Badge variant="secondary">
                            {result.category}
                          </Badge>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-muted-foreground">
                        {formatDate(result.date, locale)}
                      </td>
                      <td className="py-3 pr-3 tabular-nums">
                        {result.score}/{result.totalMarks}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge
                          tone={
                            result.percent >= 80
                              ? "success"
                              : result.percent >= 60
                                ? "warning"
                                : "danger"
                          }
                        >
                          {formatPercent(result.percent)}
                        </StatusBadge>
                      </td>
                      <td className="py-3 pr-3 tabular-nums">
                        #{result.rank}/
                        {result.totalStudents.toLocaleString()}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setActiveResult(result)}
                        >
                          {t("reviewAnswers")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {activeResult ? (
        <AnswerReviewDialog
          result={activeResult}
          questions={data.questions}
          open={Boolean(activeResult)}
          onOpenChange={(open) => {
            if (!open) {
              setActiveResult(null);
            }
          }}
        />
      ) : null}
    </div>
  );
}