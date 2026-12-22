"use client";

import { useMemo, useState } from "react";
import {
  BookmarkCheckIcon,
  BookmarkIcon,
  FileIcon,
  FileTextIcon,
  RotateCcwIcon,
  SearchIcon,
  VideoIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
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
import { MaterialPreviewDialog } from "@/components/student/dialogs/material-preview-dialog";
import { useStudentData } from "@/lib/student/store";
import type { Material, MaterialType } from "@/lib/student/types";
import { formatDate } from "@/lib/student/format";

const TYPE_ICONS: Record<MaterialType, typeof FileTextIcon> = {
  notes: FileTextIcon,
  pdf: FileIcon,
  document: FileTextIcon,
  video: VideoIcon,
};

export default function MaterialsPage() {
  const { data, actions } = useStudentData();
  const locale = useLocale();
  const t = useTranslations("Student.materials");
  const tActions = useTranslations("Student.actions");
  const tLevels = useTranslations("Student.profile.levels") as (
    key: string,
  ) => string;
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState("");
  const [activeMaterial, setActiveMaterial] = useState<Material | null>(null);

  const types = useMemo(
    () => Array.from(new Set(data.materials.map((item) => item.type))),
    [data.materials],
  );
  const subjects = useMemo(
    () => Array.from(new Set(data.materials.map((item) => item.subject))),
    [data.materials],
  );
  const levels = useMemo(
    () => Array.from(new Set(data.materials.map((item) => item.level))),
    [data.materials],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.materials.filter((material) => {
      const matchesQuery =
        query.length === 0 ||
        [
          material.title,
          material.subject,
          material.description,
          material.type,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return (
        matchesQuery &&
        (!type || material.type === type) &&
        (!subject || material.subject === subject) &&
        (!level || material.level === level)
      );
    });
  }, [data.materials, search, type, subject, level]);

  const clearFilters = () => {
    setSearch("");
    setType("");
    setSubject("");
    setLevel("");
  };

  const toggleBookmark = (material: Material) => {
    const bookmarked = data.bookmarkedMaterialIds.includes(material.id);
    actions.toggleMaterialBookmark(material.id);
    toast.success(
      bookmarked ? tActions("bookmarkRemoved") : tActions("bookmarkAdded"),
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("materials")}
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

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label={t("materials")}
          value={String(data.materials.length)}
          icon={FileTextIcon}
          accent="primary"
        />
        <StatCard
          label={tActions("bookmarked")}
          value={String(data.bookmarkedMaterialIds.length)}
          icon={BookmarkIcon}
          accent="violet"
        />
        <StatCard
          label={t("downloads")}
          value={String(
            data.materials.reduce((total, item) => total + item.downloads, 0),
          )}
          icon={FileIcon}
          accent="sky"
        />
      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">{t("filters")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-1.5 xl:col-span-2">
            <label htmlFor="material-search" className="text-xs font-medium">
              {tActions("search")}
            </label>
            <div className="relative">
              <SearchIcon
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <Input
                id="material-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={tActions("search")}
                className="pl-9"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="material-type" className="text-xs font-medium">
              {tActions("type")}
            </label>
            <select
              id="material-type"
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{tActions("all")}</option>
              {types.map((value) => (
                <option key={value} value={value}>
                  {t(value)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="material-subject" className="text-xs font-medium">
              {tActions("subject")}
            </label>
            <select
              id="material-subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{tActions("all")}</option>
              {subjects.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 md:col-span-2 xl:col-span-1">
            <label htmlFor="material-level" className="text-xs font-medium">
              {tActions("level")}
            </label>
            <select
              id="material-level"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className="bg-background h-9 w-full rounded-md border border-border px-2 text-sm"
            >
              <option value="">{tActions("all")}</option>
              {levels.map((value) => (
                <option key={value} value={value}>
                  {tLevels(value)}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={SearchIcon}
            title={t("noMaterials")}
            description={t("noMaterialsDescription")}
            action={
              <Button type="button" variant="outline" onClick={clearFilters}>
                {tActions("clearFilters")}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((material) => {
            const bookmarked =
              data.bookmarkedMaterialIds.includes(material.id);
            const Icon = TYPE_ICONS[material.type] ?? FileTextIcon;
            return (
              <Card
                key={material.id}
                className="flex flex-col justify-between py-4"
              >
                <CardHeader className="flex-row items-start justify-between space-x-0 pb-3">
                  <div className="flex items-start gap-3">
                    <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="text-base">
                        {material.title}
                      </CardTitle>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge variant="secondary">
                          {t(material.type)}
                        </Badge>
                        <StatusBadge tone="neutral">
                          {material.subject}
                        </StatusBadge>
                        <StatusBadge tone="info">
                          {tLevels(material.level)}
                        </StatusBadge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {material.description}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>
                      {t("size")}: {material.sizeLabel}
                    </span>
                    <span>
                      {t("downloads")}: {material.downloads.toLocaleString(locale)}
                    </span>
                    <span>
                      {t("updated")}: {formatDate(material.updatedAt, locale)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveMaterial(material)}
                    >
                      {tActions("preview")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => toggleBookmark(material)}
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
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {activeMaterial ? (
        <MaterialPreviewDialog
          material={activeMaterial}
          open={Boolean(activeMaterial)}
          bookmarked={data.bookmarkedMaterialIds.includes(activeMaterial.id)}
          onOpenChange={(open) => {
            if (!open) {
              setActiveMaterial(null);
            }
          }}
          onBookmark={() => toggleBookmark(activeMaterial)}
        />
      ) : null}
    </div>
  );
}