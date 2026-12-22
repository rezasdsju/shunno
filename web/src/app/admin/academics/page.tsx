"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRightIcon,
  BookOpenIcon,
  BriefcaseIcon,
  Building2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  FileTextIcon,
  FolderTreeIcon,
  GraduationCapIcon,
  HashIcon,
  LayersIcon,
  PencilIcon,
  PlusIcon,
  ShieldCheckIcon,
  TargetIcon,
  Trash2Icon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { Field } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Panel } from "@/components/admin/ui/panel";
import { EmptyState, PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { TabList } from "@/components/admin/ui/tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, localized } from "@/lib/admin/format";
import {
  countNodeContent,
  getDescendantIds,
  getNodeChildren,
  getNodePath,
  searchText,
} from "@/lib/admin/selectors";
import { useAdminStore } from "@/lib/admin/store";
import type {
  AcademicNode,
  AcademicNodeKind,
  Language,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const NODE_KINDS: AcademicNodeKind[] = [
  "level",
  "class",
  "group",
  "subject",
  "chapter",
  "topic",
  "department",
  "admission",
  "job",
  "bcs",
];

const NODE_ICONS: Record<AcademicNodeKind, LucideIcon> = {
  level: GraduationCapIcon,
  class: LayersIcon,
  group: UsersIcon,
  subject: BookOpenIcon,
  chapter: FileTextIcon,
  topic: HashIcon,
  department: Building2Icon,
  admission: TargetIcon,
  job: BriefcaseIcon,
  bcs: ShieldCheckIcon,
};

type NodeFormState = {
  kind: AcademicNodeKind;
  nameEn: string;
  nameBn: string;
  parentId: string;
  code: string;
  descEn: string;
  descBn: string;
};

const EMPTY_FORM: NodeFormState = {
  kind: "level",
  nameEn: "",
  nameBn: "",
  parentId: "",
  code: "",
  descEn: "",
  descBn: "",
};

export default function AcademicsPage() {
  const t = useTranslations("Admin.academics");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const {
    hydrated,
    academicNodes,
    questions,
    exams,
    materials,
    upsertAcademicNode,
    deleteAcademicNode,
  } = useAdminStore();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [expanded, setExpanded] = useState<Set<string>>(
    () =>
      new Set(
        academicNodes
          .filter((node) => academicNodes.some((child) => child.parentId === node.id))
          .map((node) => node.id),
      ),
  );
  const [tab, setTab] = useState("overview");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicNode | null>(null);
  const [form, setForm] = useState<NodeFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, AcademicNode[]>();
    for (const node of academicNodes) {
      const list = map.get(node.parentId) ?? [];
      list.push(node);
      map.set(node.parentId, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    return map;
  }, [academicNodes]);

  const query = search.trim().toLocaleLowerCase();
  const filterActive = query.length > 0 || kindFilter !== "all";

  const visibleIds = useMemo(() => {
    if (!filterActive) {
      return null;
    }
    const ids = new Set<string>();
    const matches = academicNodes.filter((node) => {
      if (kindFilter !== "all" && node.kind !== kindFilter) return false;
      if (
        query &&
        !searchText(node.name.en, node.name.bn, node.code, node.kind).includes(query)
      ) {
        return false;
      }
      return true;
    });
    for (const node of matches) {
      let current: AcademicNode | undefined = node;
      let guard = 0;
      while (current && guard < 30) {
        ids.add(current.id);
        current = current.parentId
          ? academicNodes.find((item) => item.id === current?.parentId)
          : undefined;
        guard += 1;
      }
    }
    return ids;
  }, [academicNodes, filterActive, kindFilter, query]);

  const selected = selectedId
    ? academicNodes.find((node) => node.id === selectedId)
    : undefined;

  const selectedPath = selected ? getNodePath(academicNodes, selected.id) : [];
  const selectedChildren = selected
    ? getNodeChildren(academicNodes, selected.id)
    : [];
  const selectedCounts = selected
    ? countNodeContent(academicNodes, selected.id, questions, exams, materials)
    : { questions: 0, exams: 0, materials: 0 };

  const linkedContent = (() => {
    if (!selected) {
      return { questions: [], exams: [], materials: [] };
    }
    const ids = getDescendantIds(academicNodes, selected.id);
    return {
      questions: questions.filter(
        (item) =>
          ids.has(item.levelId) ||
          (item.classId ? ids.has(item.classId) : false) ||
          ids.has(item.subjectId) ||
          (item.chapterId ? ids.has(item.chapterId) : false) ||
          (item.topicId ? ids.has(item.topicId) : false),
      ),
      exams: exams.filter(
        (item) =>
          ids.has(item.levelId) ||
          (item.classId ? ids.has(item.classId) : false) ||
          (item.subjectId ? ids.has(item.subjectId) : false) ||
          (item.examCategoryId ? ids.has(item.examCategoryId) : false),
      ),
      materials: materials.filter(
        (item) =>
          ids.has(item.levelId) ||
          ids.has(item.subjectId) ||
          (item.chapterId ? ids.has(item.chapterId) : false),
      ),
    };
  })();

  const toggleExpanded = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openAddDialog = (parent?: AcademicNode) => {
    setEditing(null);
    setFormError(null);
    const defaultKind: AcademicNodeKind = parent
      ? parent.kind === "subject" || parent.kind === "bcs"
        ? "chapter"
        : parent.kind === "chapter"
          ? "topic"
          : parent.kind === "level"
            ? "class"
            : "subject"
      : "level";
    setForm({
      ...EMPTY_FORM,
      kind: defaultKind,
      parentId: parent?.id ?? "",
    });
    if (parent) {
      setExpanded((current) => new Set(current).add(parent.id));
    }
    setDialogOpen(true);
  };

  const openEditDialog = (node: AcademicNode) => {
    setEditing(node);
    setFormError(null);
    setForm({
      kind: node.kind,
      nameEn: node.name.en,
      nameBn: node.name.bn,
      parentId: node.parentId ?? "",
      code: node.code ?? "",
      descEn: node.description?.en ?? "",
      descBn: node.description?.bn ?? "",
    });
    setDialogOpen(true);
  };

  const parentOptions = useMemo(() => {
    const excluded = editing
      ? getDescendantIds(academicNodes, editing.id)
      : new Set<string>();
    return academicNodes.filter((node) => !excluded.has(node.id));
  }, [academicNodes, editing]);

  const handleSaveNode = () => {
    if (!form.nameEn.trim() || !form.nameBn.trim()) {
      setFormError(t("validationName"));
      return;
    }
    const parentId = form.parentId || null;
    const siblings = academicNodes.filter(
      (node) => node.parentId === parentId && node.id !== editing?.id,
    );
    const nextId = editing?.id ?? `node-${Date.now().toString(36)}`;
    const nextNode: AcademicNode = {
      id: nextId,
      kind: form.kind,
      name: { en: form.nameEn.trim(), bn: form.nameBn.trim() },
      parentId,
      code: form.code.trim() || undefined,
      description:
        form.descEn.trim() || form.descBn.trim()
          ? { en: form.descEn.trim(), bn: form.descBn.trim() }
          : undefined,
      order: editing?.order ?? siblings.length + 1,
    };
    upsertAcademicNode(nextNode);
    setSelectedId(nextId);
    if (parentId) {
      setExpanded((current) => new Set(current).add(parentId));
      setExpanded((current) => new Set(current).add(nextId));
    }
    toast.success(editing ? t("nodeUpdated") : t("nodeAdded"));
    setDialogOpen(false);
  };

  const requestDelete = () => {
    if (!selected) return;
    const childCount = selectedChildren.length;
    const blocked =
      childCount > 0 ||
      selectedCounts.questions > 0 ||
      selectedCounts.exams > 0 ||
      selectedCounts.materials > 0;
    if (blocked) {
      toast.error(t("deleteBlockedTitle"), {
        description: t("deleteBlockedDesc", {
          children: childCount,
          questions: selectedCounts.questions,
          exams: selectedCounts.exams,
          materials: selectedCounts.materials,
        }),
      });
      return;
    }
    setDeleteOpen(true);
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const roots = (childrenByParent.get(null) ?? []).filter(
    (node) => !visibleIds || visibleIds.has(node.id),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button size="sm" className="h-9 gap-1.5" onClick={() => openAddDialog()}>
            <PlusIcon aria-hidden="true" />
            {t("addNode")}
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <Panel
          title={t("treeTitle")}
          description={t("treeDesc", { count: academicNodes.length })}
          contentClassName="p-3"
        >
          <div className="space-y-3">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t("searchPlaceholder")}
              className="sm:max-w-none"
            />
            <FilterSelect
              value={kindFilter}
              onChange={setKindFilter}
              options={[
                { value: "all", label: t("allKinds") },
                ...NODE_KINDS.map((kind) => ({
                  value: kind,
                  label: tEnums(`nodeKind.${kind}`),
                })),
              ]}
              ariaLabel={t("nodeKind")}
              className="w-full"
            />

            <div className="max-h-[60vh] overflow-y-auto pr-1 [scrollbar-width:thin]">
              {roots.length === 0 ? (
                <EmptyState
                  icon={FolderTreeIcon}
                  title={t("noNodes")}
                  description={t("noNodesHint")}
                />
              ) : (
                <ul className="space-y-0.5">
                  {roots.map((root) => (
                    <TreeNode
                      key={root.id}
                      node={root}
                      childrenByParent={childrenByParent}
                      visibleIds={visibleIds}
                      expanded={expanded}
                      filterActive={filterActive}
                      selectedId={selectedId}
                      onToggle={toggleExpanded}
                      onSelect={(id) => {
                        setSelectedId(id);
                        setTab("overview");
                      }}
                      locale={locale}
                    />
                  ))}
                </ul>
              )}
            </div>

            <p className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              {t("hierarchyNote")}
            </p>
          </div>
        </Panel>

        {selected ? (
          <Panel
            title={
              <span className="flex flex-wrap items-center gap-2">
                {localized(selected.name, locale)}
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {tEnums(`nodeKind.${selected.kind}`)}
                </span>
                {selected.code ? (
                  <span className="font-mono text-[10px] font-normal text-muted-foreground">
                    {selected.code}
                  </span>
                ) : null}
              </span>
            }
            description={selectedPath
              .map((node) => localized(node.name, locale))
              .join(" / ")}
            action={
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => openAddDialog(selected)}
                >
                  <PlusIcon aria-hidden="true" />
                  {t("addChild")}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("edit")}
                  onClick={() => openEditDialog(selected)}
                >
                  <PencilIcon aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("delete")}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={requestDelete}
                >
                  <Trash2Icon aria-hidden="true" />
                </Button>
              </div>
            }
            contentClassName="space-y-4"
          >
            <TabList
              items={[
                { id: "overview", label: t("tabsOverview") },
                {
                  id: "content",
                  label: t("tabsContent"),
                  count:
                    selectedCounts.questions +
                    selectedCounts.exams +
                    selectedCounts.materials,
                },
              ]}
              value={tab}
              onChange={setTab}
            />

            {tab === "overview" ? (
              <div className="space-y-4">
                {selected.description &&
                localized(selected.description, locale) ? (
                  <p className="rounded-xl border border-border/70 bg-muted/25 px-4 py-3 text-sm leading-relaxed">
                    {localized(selected.description, locale)}
                  </p>
                ) : null}

                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        key: "linkedQuestions",
                        value: selectedCounts.questions,
                        href: "/admin/questions",
                        cta: t("viewQuestions"),
                        icon: FileTextIcon,
                      },
                      {
                        key: "linkedExams",
                        value: selectedCounts.exams,
                        href: "/admin/exams",
                        cta: t("viewExams"),
                        icon: GraduationCapIcon,
                      },
                      {
                        key: "linkedMaterials",
                        value: selectedCounts.materials,
                        href: "/admin/materials",
                        cta: t("viewMaterials"),
                        icon: BookOpenIcon,
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.key}
                      className="flex flex-col rounded-xl border border-border/70 bg-background/50 p-3.5"
                    >
                      <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <item.icon aria-hidden="true" className="size-4" />
                      </span>
                      <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums">
                        {item.value}
                      </p>
                      <p className="text-xs text-muted-foreground">{t(item.key)}</p>
                      <Link
                        href={item.href}
                        className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-primary outline-none hover:underline focus-visible:underline"
                      >
                        {item.cta}
                        <ArrowRightIcon aria-hidden="true" className="size-3" />
                      </Link>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <div>
                    <h3 className="text-sm font-semibold">{t("children")}</h3>
                    <p className="text-xs text-muted-foreground">{t("childrenDesc")}</p>
                  </div>
                  {selectedChildren.length === 0 ? (
                    <EmptyState
                      icon={FolderTreeIcon}
                      title={t("noChildren")}
                      description={t("noChildrenHint")}
                      className="rounded-xl border border-dashed border-border/70 py-8"
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5"
                          onClick={() => openAddDialog(selected)}
                        >
                          <PlusIcon aria-hidden="true" />
                          {t("addChild")}
                        </Button>
                      }
                    />
                  ) : (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {selectedChildren.map((child) => {
                        const Icon = NODE_ICONS[child.kind];
                        return (
                          <li key={child.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(child.id);
                                setTab("overview");
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl border border-border/70 bg-background/50 px-3 py-2.5 text-left outline-none transition-colors hover:border-primary/30 hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                <Icon aria-hidden="true" className="size-3.5" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-medium">
                                  {localized(child.name, locale)}
                                </span>
                                <span className="block text-[10px] text-muted-foreground">
                                  {tEnums(`nodeKind.${child.kind}`)}
                                  {child.code ? ` · ${child.code}` : ""}
                                </span>
                              </span>
                              <ChevronRightIcon
                                aria-hidden="true"
                                className="size-3.5 shrink-0 text-muted-foreground"
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <LinkedSection
                  title={t("linkedQuestions")}
                  count={linkedContent.questions.length}
                  viewAllHref="/admin/questions"
                  emptyText={t("noLinkedQuestions")}
                  viewAllLabel={t("viewQuestions")}
                >
                  {linkedContent.questions.slice(0, 6).map((question) => (
                    <li key={question.id}>
                      <Link
                        href={`/admin/questions/${question.id}`}
                        className="flex items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
                      >
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {question.code}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {localized(question.prompt, locale)}
                        </span>
                        <StatusBadge
                          status={question.status}
                          group="questionStatus"
                        />
                      </Link>
                    </li>
                  ))}
                </LinkedSection>

                <LinkedSection
                  title={t("linkedExams")}
                  count={linkedContent.exams.length}
                  viewAllHref="/admin/exams"
                  emptyText={t("noLinkedExams")}
                  viewAllLabel={t("viewExams")}
                >
                  {linkedContent.exams.slice(0, 6).map((exam) => (
                    <li key={exam.id}>
                      <Link
                        href={`/admin/exams/${exam.id}`}
                        className="flex items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
                      >
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {localized(exam.title, locale)}
                        </span>
                        <span className="hidden text-[11px] text-muted-foreground sm:inline">
                          {formatDate(exam.updatedAt, locale)}
                        </span>
                        <StatusBadge status={exam.status} group="examStatus" />
                      </Link>
                    </li>
                  ))}
                </LinkedSection>

                <LinkedSection
                  title={t("linkedMaterials")}
                  count={linkedContent.materials.length}
                  viewAllHref="/admin/materials"
                  emptyText={t("noLinkedMaterials")}
                  viewAllLabel={t("viewMaterials")}
                >
                  {linkedContent.materials.slice(0, 6).map((material) => (
                    <li key={material.id}>
                      <Link
                        href={`/admin/materials?preview=${material.id}`}
                        className="flex items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors hover:bg-muted/50 focus-visible:bg-muted/50"
                      >
                        <span className="min-w-0 flex-1 truncate text-xs font-medium">
                          {localized(material.title, locale)}
                        </span>
                        <span className="hidden text-[11px] text-muted-foreground sm:inline">
                          {tEnums(`materialType.${material.type}`)}
                        </span>
                        <StatusBadge
                          status={material.status}
                          group="materialStatus"
                        />
                      </Link>
                    </li>
                  ))}
                </LinkedSection>
              </div>
            )}
          </Panel>
        ) : (
          <Panel>
            <EmptyState
              icon={FolderTreeIcon}
              title={t("selectNodeTitle")}
              description={t("selectNodeDesc")}
              className="py-20"
            />
          </Panel>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogPopup className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? t("editTitle") : t("addTitle")}</DialogTitle>
            <DialogDescription>
              {editing ? t("editDesc") : t("addDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("type")} htmlFor="node-kind">
                <FilterSelect
                  value={form.kind}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      kind: value as AcademicNodeKind,
                    }))
                  }
                  options={NODE_KINDS.map((kind) => ({
                    value: kind,
                    label: tEnums(`nodeKind.${kind}`),
                  }))}
                  ariaLabel={t("type")}
                  className="w-full"
                />
              </Field>
              <Field label={t("code")} htmlFor="node-code">
                <Input
                  id="node-code"
                  value={form.code}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, code: event.target.value }))
                  }
                  placeholder={t("codePlaceholder")}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t("nameEn")}
                htmlFor="node-name-en"
                required
                error={formError ?? undefined}
              >
                <Input
                  id="node-name-en"
                  value={form.nameEn}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, nameEn: event.target.value }));
                    setFormError(null);
                  }}
                  placeholder={t("namePlaceholderEn")}
                  aria-invalid={Boolean(formError)}
                />
              </Field>
              <Field label={t("nameBn")} htmlFor="node-name-bn" required>
                <Input
                  id="node-name-bn"
                  value={form.nameBn}
                  onChange={(event) => {
                    setForm((current) => ({ ...current, nameBn: event.target.value }));
                    setFormError(null);
                  }}
                  placeholder={t("namePlaceholderBn")}
                  aria-invalid={Boolean(formError)}
                />
              </Field>
            </div>

            <Field label={t("parent")} htmlFor="node-parent">
              <FilterSelect
                value={form.parentId}
                onChange={(value) =>
                  setForm((current) => ({ ...current, parentId: value }))
                }
                options={[
                  { value: "", label: t("parentNone") },
                  ...parentOptions.map((node) => ({
                    value: node.id,
                    label: `${localized(node.name, locale)} (${tEnums(`nodeKind.${node.kind}`)})`,
                  })),
                ]}
                ariaLabel={t("parent")}
                className="w-full"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("nodeDesc")} htmlFor="node-desc-en">
                <Textarea
                  id="node-desc-en"
                  value={form.descEn}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, descEn: event.target.value }))
                  }
                  placeholder={t("descPlaceholderEn")}
                  rows={3}
                />
              </Field>
              <Field label={t("nodeDescBn")} htmlFor="node-desc-bn">
                <Textarea
                  id="node-desc-bn"
                  value={form.descBn}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, descBn: event.target.value }))
                  }
                  placeholder={t("descPlaceholderBn")}
                  rows={3}
                />
              </Field>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {tActions("cancel")}
            </Button>
            <Button onClick={handleSaveNode} className="gap-1.5">
              {editing ? tActions("save") : t("addNode")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("deleteConfirmTitle")}
        description={t("deleteConfirmDesc")}
        confirmLabel={tActions("delete")}
        destructive
        onConfirm={() => {
          if (!selected) return;
          deleteAcademicNode(selected.id);
          setSelectedId(null);
          toast.success(t("nodeDeleted"));
        }}
      />
    </div>
  );
}

function TreeNode({
  node,
  childrenByParent,
  visibleIds,
  expanded,
  filterActive,
  selectedId,
  onToggle,
  onSelect,
  locale,
}: {
  node: AcademicNode;
  childrenByParent: Map<string | null, AcademicNode[]>;
  visibleIds: Set<string> | null;
  expanded: Set<string>;
  filterActive: boolean;
  selectedId: string | null;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
  locale: Language;
}) {
  const allChildren = childrenByParent.get(node.id) ?? [];
  const children = visibleIds
    ? allChildren.filter((child) => visibleIds.has(child.id))
    : allChildren;
  const hasChildren = children.length > 0;
  const open = filterActive || expanded.has(node.id);
  const selected = selectedId === node.id;
  const Icon = NODE_ICONS[node.kind];

  return (
    <li>
      <div
        className={cn(
          "flex items-center gap-0.5 rounded-lg pr-1.5 transition-colors",
          selected ? "bg-primary/10 text-primary" : "hover:bg-muted/60",
        )}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle(node.id)}
            aria-label={localized(node.name, locale)}
            aria-expanded={open}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {open ? (
              <ChevronDownIcon aria-hidden="true" className="size-3.5" />
            ) : (
              <ChevronRightIcon aria-hidden="true" className="size-3.5" />
            )}
          </button>
        ) : (
          <span aria-hidden="true" className="size-6 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onSelect(node.id)}
          aria-current={selected ? "true" : undefined}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md py-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon
            aria-hidden="true"
            className={cn(
              "size-3.5 shrink-0",
              selected ? "text-primary" : "text-muted-foreground",
            )}
          />
          <span className={cn("min-w-0 flex-1 truncate", selected && "font-semibold")}>
            {localized(node.name, locale)}
          </span>
          {node.code ? (
            <span className="shrink-0 font-mono text-[9px] text-muted-foreground">
              {node.code}
            </span>
          ) : null}
        </button>
      </div>
      {hasChildren && open ? (
        <ul className="ml-[13px] border-l border-border/60 pl-1.5">
          {children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              childrenByParent={childrenByParent}
              visibleIds={visibleIds}
              expanded={expanded}
              filterActive={filterActive}
              selectedId={selectedId}
              onToggle={onToggle}
              onSelect={onSelect}
              locale={locale}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function LinkedSection({
  title,
  count,
  viewAllHref,
  viewAllLabel,
  emptyText,
  children,
}: {
  title: string;
  count: number;
  viewAllHref: string;
  viewAllLabel: string;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          {title}
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
            {count}
          </span>
        </h3>
        {count > 0 ? (
          <Link
            href={viewAllHref}
            className={buttonVariants({ variant: "ghost", size: "xs", className: "gap-1" })}
          >
            {viewAllLabel}
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      {count === 0 ? (
        <p className="rounded-xl border border-dashed border-border/70 px-3 py-4 text-center text-xs text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-border/50 rounded-xl border border-border/70 bg-background/50 p-1">
          {children}
        </ul>
      )}
    </section>
  );
}
