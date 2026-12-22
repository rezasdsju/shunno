"use client";

import { useMemo, useState } from "react";
import {
  BookmarkCheckIcon,
  BookmarkIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/student/ui/page-header";
import { EmptyState } from "@/components/student/ui/empty-state";
import { StatusBadge } from "@/components/student/ui/status-badge";
import { QuestionPracticeDialog } from "@/components/student/dialogs/question-practice-dialog";
import { useStudentData } from "@/lib/student/store";
import type { Difficulty, Question, QuestionType } from "@/lib/student/types";

const TYPE_LABELS = {
  single: "single",
  multiple: "multiple",
  "true-false": "trueFalse",
} as const satisfies Record<
  QuestionType,
  "single" | "multiple" | "trueFalse"
>;

const DIFFICULTY_LABELS = {
  easy: "easy",
  medium: "medium",
  hard: "hard",
} as const satisfies Record<Difficulty, "easy" | "medium" | "hard">;

export default function QuestionsPage() {
  const { data, actions } = useStudentData();
  const t = useTranslations("Student.questions");
  const tActions = useTranslations("Student.actions");

  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [subject, setSubject] = useState("");
  const [chapter, setChapter] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);

  const levels = useMemo(
    () => Array.from(new Set(data.questions.map((question) => question.level))),
    [data.questions],
  );
  const subjects = useMemo(
    () =>
      Array.from(
        new Set(
          data.questions
            .filter(
              (question) => !level || question.level === level,
            )
            .map((question) => question.subject),
        ),
      ),
    [data.questions, level],
  );
  const chapters = useMemo(
    () =>
      Array.from(
        new Set(
          data.questions
            .filter(
              (question) =>
                (!level || question.level === level) &&
                (!subject || question.subject === subject),
            )
            .map((question) => question.chapter),
        ),
      ),
    [data.questions, level, subject],
  );
  const topics = useMemo(
    () =>
      Array.from(
        new Set(
          data.questions
            .filter(
              (question) =>
                (!level || question.level === level) &&
                (!subject || question.subject === subject) &&
                (!chapter || question.chapter === chapter),
            )
            .map((question) => question.topic),
        ),
      ),
    [data.questions, level, subject, chapter],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.questions.filter((question) => {
      const matchesQuery =
        query.length === 0 ||
        [
          question.prompt,
          question.subject,
          question.chapter,
          question.topic,
          question.tags.join(" "),
        ].some((value) => value.toLowerCase().includes(query));
      return (
        matchesQuery &&
        (!level || question.level === level) &&
        (!subject || question.subject === subject) &&
        (!chapter || question.chapter === chapter) &&
        (!topic || question.topic === topic) &&
        (!type || question.type === type) &&
        (!difficulty || question.difficulty === difficulty)
      );
    });
  }, [data.questions, search, level, subject, chapter, topic, type, difficulty]);

  const clearFilters = () => {
    setSearch("");
    setLevel("");
    setSubject("");
    setChapter("");
    setTopic("");
    setType("");
    setDifficulty("");
  };

  const changeLevel = (value: string) => {
    setLevel(value);
    setSubject("");
    setChapter("");
    setTopic("");
  };

  const changeSubject = (value: string) => {
    setSubject(value);
    setChapter("");
    setTopic("");
  };

  const changeChapter = (value: string) => {
    setChapter(value);
    setTopic("");
  };

  const activeQuestionData = activeQuestion
    ? data.questions.find((question) => question.id === activeQuestion.id)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("filters")}
        title={t("title")}
        description={t("description")}
        actions={
          <Badge variant="secondary">
            {t("questionsCount", { count: filtered.length })}
          </Badge>
        }
      />

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">{t("filters")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5 xl:col-span-2">
            <label htmlFor="question-search" className="text-xs font-medium">
              {t("search")}
            </label>
            <div className="relative">
              <SearchIcon
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                id="question-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchPlaceholder")}
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="question-level" className="text-xs font-medium">
              {t("level")}
            </label>
            <select
              id="question-level"
              value={level}
              onChange={(event) => changeLevel(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{t("allLevels")}</option>
              {levels.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="question-subject" className="text-xs font-medium">
              {t("subject")}
            </label>
            <select
              id="question-subject"
              value={subject}
              onChange={(event) => changeSubject(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{t("allSubjects")}</option>
              {subjects.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="question-chapter" className="text-xs font-medium">
              {t("chapter")}
            </label>
            <select
              id="question-chapter"
              value={chapter}
              onChange={(event) => changeChapter(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{t("allChapters")}</option>
              {chapters.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="question-topic" className="text-xs font-medium">
              {t("topic")}
            </label>
            <select
              id="question-topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{t("allTopics")}</option>
              {topics.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="question-type" className="text-xs font-medium">
              {t("typeLabel")}
            </label>
            <select
              id="question-type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{t("allTypes")}</option>
              {(Object.keys(TYPE_LABELS) as QuestionType[]).map((value) => (
                <option key={value} value={value}>
                  {t(TYPE_LABELS[value])}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="question-difficulty" className="text-xs font-medium">
              {t("difficulty")}
            </label>
            <select
              id="question-difficulty"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{t("allDifficulties")}</option>
              {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((value) => (
                <option key={value} value={value}>
                  {t(DIFFICULTY_LABELS[value])}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              onClick={clearFilters}
              className="w-full"
            >
              <RotateCcwIcon aria-hidden="true" className="size-4" />
              {tActions("clearFilters")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={SearchIcon}
            title={t("noQuestions")}
            description={t("noQuestionsDescription")}
            action={
              <Button type="button" variant="outline" onClick={clearFilters}>
                {tActions("clearFilters")}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((question) => {
            const bookmarked =
              data.bookmarkedQuestionIds.includes(question.id);
            return (
              <Card
                key={question.id}
                className="flex flex-col gap-3 py-4 transition-colors hover:border-primary/25"
              >
                <CardContent className="flex flex-col gap-3 py-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{question.subject}</Badge>
                    <Badge variant="outline">
                      {question.chapter} · {question.topic}
                    </Badge>
                    <StatusBadge tone="neutral">
                      {t(DIFFICULTY_LABELS[question.difficulty])}
                    </StatusBadge>
                    <StatusBadge tone="info">
                      {t(TYPE_LABELS[question.type])}
                    </StatusBadge>
                    <Badge variant="secondary">
                      {t("marks", { count: question.marks })}
                    </Badge>
                  </div>

                  <p className="text-sm leading-relaxed">{question.prompt}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setActiveQuestion(question)}
                      >
                        {tActions("practice")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          actions.toggleQuestionBookmark(question.id)
                        }
                        aria-pressed={bookmarked}
                      >
                        {bookmarked ? (
                          <BookmarkCheckIcon aria-hidden="true" className="size-4" />
                        ) : (
                          <BookmarkIcon aria-hidden="true" className="size-4" />
                        )}
                        {bookmarked
                          ? tActions("bookmarked")
                          : tActions("bookmark")}
                      </Button>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {question.level}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {activeQuestionData ? (
        <QuestionPracticeDialog
          key={activeQuestionData.id}
          question={activeQuestionData}
          open={Boolean(activeQuestion)}
          bookmarked={data.bookmarkedQuestionIds.includes(activeQuestionData.id)}
          onOpenChange={(open) => {
            if (!open) {
              setActiveQuestion(null);
            }
          }}
          onBookmark={() =>
            actions.toggleQuestionBookmark(activeQuestionData.id)
          }
        />
      ) : null}
    </div>
  );
}