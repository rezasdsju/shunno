"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarClockIcon,
  ClockIcon,
  CopyIcon,
  EyeIcon,
  FileTextIcon,
  MegaphoneIcon,
  PencilIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  AnnouncementComposer,
  AnnouncementPreviewBody,
  AUDIENCE_REACH,
  AUDIENCES,
  CHANNELS,
} from "@/components/admin/announcements/announcement-composer";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { InfoRow } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePagination } from "@/hooks/use-pagination";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  localized,
} from "@/lib/admin/format";
import { searchText } from "@/lib/admin/selectors";
import { useAdminActor } from "@/lib/admin/use-admin-actor";
import { useAdminStore } from "@/lib/admin/store";
import { ADMIN_NOW } from "@/lib/admin/time";
import type { Announcement } from "@/lib/admin/types";

const PAGE_SIZE = 8;

export default function AnnouncementsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnnouncementsContent />
    </Suspense>
  );
}

function AnnouncementsContent() {
  const t = useTranslations("Admin.announcements");
  const tCommon = useTranslations("Admin.common");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hydrated, announcements, upsertAnnouncement, deleteAnnouncement } =
    useAdminStore();
  const actor = useAdminActor();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [audience, setAudience] = useState("all");
  const [channel, setChannel] = useState("all");
  const [composerOpen, setComposerOpen] = useState(
    () => searchParams.get("create") === "1",
  );
  const [editing, setEditing] = useState<Announcement | undefined>(undefined);
  const [previewTarget, setPreviewTarget] = useState<Announcement | null>(null);
  const [sendTarget, setSendTarget] = useState<Announcement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);

  const stats = useMemo(() => {
    const monthAgo = ADMIN_NOW - 30 * 86_400_000;
    const sent = announcements.filter((item) => item.status === "sent");
    const sentThisMonth = sent.filter(
      (item) =>
        item.sentAt !== undefined &&
        new Date(item.sentAt).getTime() >= monthAgo,
    ).length;
    const totalReach = sent.reduce((sum, item) => sum + item.reach, 0);
    const scheduled = announcements.filter(
      (item) => item.status === "scheduled",
    ).length;
    const drafts = announcements.filter((item) => item.status === "draft").length;
    const rated = sent.filter((item) => item.openRate > 0);
    const openRate =
      rated.length > 0
        ? rated.reduce((sum, item) => sum + item.openRate, 0) / rated.length
        : 0;
    return { sentThisMonth, totalReach, scheduled, drafts, openRate };
  }, [announcements]);

  const filterKey = `${search}|${status}|${audience}|${channel}`;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return announcements
      .filter((item) => {
        if (status !== "all" && item.status !== status) return false;
        if (audience !== "all" && item.audience !== audience) return false;
        if (channel !== "all" && item.channel !== channel) return false;
        if (query) {
          const haystack = searchText(
            item.id,
            item.title.en,
            item.title.bn,
            item.message.en,
            item.message.bn,
            item.author,
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [announcements, audience, channel, search, status]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    status !== "all" ? status : "",
    audience !== "all" ? audience : "",
    channel !== "all" ? channel : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setStatus("all");
    setAudience("all");
    setChannel("all");
  };

  const openCreate = () => {
    setEditing(undefined);
    setComposerOpen(true);
  };

  const openEdit = (announcement: Announcement) => {
    setEditing(announcement);
    setComposerOpen(true);
  };

  const handleComposerChange = (open: boolean) => {
    setComposerOpen(open);
    if (!open) {
      setEditing(undefined);
      if (searchParams.get("create")) {
        const next = new URLSearchParams(searchParams.toString());
        next.delete("create");
        const query = next.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, {
          scroll: false,
        });
      }
    }
  };

  const handleSendNow = () => {
    if (!sendTarget) return;
    upsertAnnouncement({
      ...sendTarget,
      status: "sent",
      sentAt: new Date().toISOString(),
      scheduledAt: undefined,
      reach: AUDIENCE_REACH[sendTarget.audience],
    });
    toast.success(t("sendSuccess"), { description: t("sendSuccessHint") });
    setSendTarget(null);
  };

  const handleDuplicate = (announcement: Announcement) => {
    const now = new Date().toISOString();
    upsertAnnouncement({
      ...announcement,
      id: `ann-${Date.now().toString(36)}`,
      title: {
        en: `${announcement.title.en} (copy)`,
        bn: announcement.title.bn,
      },
      status: "draft",
      scheduledAt: undefined,
      sentAt: undefined,
      reach: 0,
      openRate: 0,
      author: actor.name,
      createdAt: now,
    });
    toast.success(t("duplicateSuccess"), {
      description: t("duplicateSuccessHint"),
    });
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const columns: DataTableColumn<Announcement>[] = [
    {
      id: "announcement",
      header: t("tableAnnouncement"),
      sortable: true,
      sortValue: (row) => row.title.en,
      className: "min-w-[260px] max-w-[360px]",
      cell: (row) => (
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setPreviewTarget(row)}
            className="line-clamp-2 cursor-pointer text-left text-sm font-medium outline-none hover:text-primary focus-visible:underline"
          >
            {localized(row.title, locale)}
          </button>
          <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {localized(row.message, locale)}
          </p>
          <p className="font-mono text-[10px] text-muted-foreground">
            {row.id}
          </p>
        </div>
      ),
    },
    {
      id: "audience",
      header: t("tableAudience"),
      sortable: true,
      sortValue: (row) => row.audience,
      cell: (row) => (
        <div className="space-y-1">
          <Badge variant="outline">{tEnums(`audience.${row.audience}`)}</Badge>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {formatNumber(AUDIENCE_REACH[row.audience], locale)}
          </p>
        </div>
      ),
    },
    {
      id: "channel",
      header: t("tableChannel"),
      sortable: true,
      sortValue: (row) => row.channel,
      cell: (row) => (
        <Badge variant="info">{tEnums(`channel.${row.channel}`)}</Badge>
      ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => (
        <StatusBadge status={row.status} group="announcementStatus" />
      ),
    },
    {
      id: "date",
      header: t("tableDate"),
      sortable: true,
      sortValue: (row) =>
        new Date(row.sentAt ?? row.scheduledAt ?? row.createdAt).getTime(),
      className: "min-w-[140px]",
      cell: (row) => {
        const value = row.sentAt ?? row.scheduledAt ?? row.createdAt;
        return (
          <div className="space-y-0.5">
            <p className="text-[11px] whitespace-nowrap text-muted-foreground">
              {formatDateTime(value, locale)}
            </p>
            {row.status === "scheduled" ? (
              <p className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <CalendarClockIcon aria-hidden="true" className="size-3" />
                {t("scheduled")}
              </p>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "reach",
      header: t("tableReach"),
      sortable: true,
      sortValue: (row) => row.reach,
      align: "right",
      cell: (row) => (
        <div className="space-y-0.5">
          <p className="text-xs font-medium tabular-nums">
            {row.reach > 0 ? formatNumber(row.reach, locale) : "—"}
          </p>
          {row.reach > 0 && row.openRate > 0 ? (
            <p className="text-[10px] text-muted-foreground tabular-nums">
              {formatPercent(row.openRate, locale)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "actions",
      header: t("tableActions"),
      align: "right",
      headerClassName: "w-12",
      cell: (row) => (
        <ActionMenu
          label={tCommon("moreActions")}
          items={[
            {
              label: t("preview"),
              icon: EyeIcon,
              onSelect: () => setPreviewTarget(row),
            },
            ...(row.status !== "sent"
              ? [
                  {
                    label: t("edit"),
                    icon: PencilIcon,
                    onSelect: () => openEdit(row),
                  },
                  {
                    label: t("sendNow"),
                    icon: SendIcon,
                    onSelect: () => setSendTarget(row),
                  },
                ]
              : []),
            {
              label: t("duplicate"),
              icon: CopyIcon,
              onSelect: () => handleDuplicate(row),
            },
            {
              label: t("delete"),
              icon: Trash2Icon,
              variant: "destructive" as const,
              separatorBefore: true,
              onSelect: () => setDeleteTarget(row),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button size="sm" className="h-9 gap-1.5" onClick={openCreate}>
            <PlusIcon aria-hidden="true" />
            {t("new")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label={t("totalSent")}
          value={formatNumber(stats.sentThisMonth, locale)}
          hint={t("totalSentHint")}
          icon={SendIcon}
          accent="primary"
        />
        <StatCard
          label={t("reach")}
          value={formatNumber(stats.totalReach, locale)}
          hint={t("reachHint")}
          icon={UsersIcon}
          accent="emerald"
        />
        <StatCard
          label={t("scheduled")}
          value={formatNumber(stats.scheduled, locale)}
          hint={t("scheduledHint")}
          icon={CalendarClockIcon}
          accent="sky"
        />
        <StatCard
          label={t("drafts")}
          value={formatNumber(stats.drafts, locale)}
          icon={FileTextIcon}
          accent="amber"
        />
        <StatCard
          label={t("openRate")}
          value={formatPercent(stats.openRate, locale)}
          hint={t("openRateHint")}
          icon={MegaphoneIcon}
          accent="violet"
        />
      </div>

      <FilterBar
        actions={
          activeFilterCount > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5"
              onClick={clearFilters}
            >
              <XIcon aria-hidden="true" />
              {tCommon("clearSelection")}
              <span className="rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary tabular-nums">
                {activeFilterCount}
              </span>
            </Button>
          ) : undefined
        }
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("searchPlaceholder")}
          className="sm:w-60"
        />
        <FilterSelect
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: tCommon("allStatuses") },
            { value: "sent", label: tEnums("announcementStatus.sent") },
            {
              value: "scheduled",
              label: tEnums("announcementStatus.scheduled"),
            },
            { value: "draft", label: tEnums("announcementStatus.draft") },
          ]}
          ariaLabel={t("filterStatus")}
          className="w-full sm:w-36"
        />
        <FilterSelect
          value={audience}
          onChange={setAudience}
          options={[
            { value: "all", label: tCommon("allAudiences") },
            ...AUDIENCES.map((value) => ({
              value,
              label: tEnums(`audience.${value}`),
            })),
          ]}
          ariaLabel={t("filterAudience")}
          className="w-full sm:w-44"
        />
        <FilterSelect
          value={channel}
          onChange={setChannel}
          options={[
            { value: "all", label: tCommon("allChannels") },
            ...CHANNELS.map((value) => ({
              value,
              label: tEnums(`channel.${value}`),
            })),
          ]}
          ariaLabel={t("filterChannel")}
          className="w-full sm:w-36"
        />
      </FilterBar>

      <Panel flush>
        <DataTable
          columns={columns}
          rows={pagination.pageItems}
          getRowId={(row) => row.id}
          caption={t("title")}
          emptyTitle={
            activeFilterCount > 0
              ? t("noAnnouncementsFiltered")
              : t("noAnnouncements")
          }
          emptyDescription={
            activeFilterCount > 0
              ? t("noAnnouncementsFilteredHint")
              : t("noAnnouncementsHint")
          }
          emptyAction={
            activeFilterCount > 0 ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                {tCommon("clearSelection")}
              </Button>
            ) : (
              <Button size="sm" className="gap-1.5" onClick={openCreate}>
                <PlusIcon aria-hidden="true" />
                {t("new")}
              </Button>
            )
          }
        />
        {filtered.length > 0 ? (
          <Pagination
            page={pagination.page}
            pageCount={pagination.pageCount}
            total={pagination.total}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
          />
        ) : null}
      </Panel>

      <p className="flex items-start gap-1.5 rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <ClockIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {t("localOnlyHint")}
      </p>

      <AnnouncementComposer
        open={composerOpen}
        onOpenChange={handleComposerChange}
        announcement={editing}
      />

      <Dialog
        open={Boolean(previewTarget)}
        onOpenChange={(open) => {
          if (!open) setPreviewTarget(null);
        }}
      >
        <DialogPopup className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("previewTitle")}</DialogTitle>
            <DialogDescription>{t("targetedNote")}</DialogDescription>
          </DialogHeader>
          {previewTarget ? (
            <div className="space-y-4">
              <AnnouncementPreviewBody announcement={previewTarget} />
              <dl className="rounded-xl border border-border/70 px-3.5 py-1">
                <InfoRow label={t("status")}>
                  <StatusBadge
                    status={previewTarget.status}
                    group="announcementStatus"
                  />
                </InfoRow>
                <InfoRow label={t("tableAudience")}>
                  {tEnums(`audience.${previewTarget.audience}`)}
                </InfoRow>
                <InfoRow label={t("tableChannel")}>
                  {tEnums(`channel.${previewTarget.channel}`)}
                </InfoRow>
                <InfoRow label={t("tableReach")}>
                  {previewTarget.reach > 0
                    ? formatNumber(previewTarget.reach, locale)
                    : formatNumber(
                        AUDIENCE_REACH[previewTarget.audience],
                        locale,
                      )}
                </InfoRow>
                {previewTarget.sentAt ? (
                  <InfoRow label={t("sentAt")}>
                    {formatDateTime(previewTarget.sentAt, locale)}
                  </InfoRow>
                ) : null}
                {previewTarget.scheduledAt ? (
                  <InfoRow label={t("scheduled")}>
                    {formatDateTime(previewTarget.scheduledAt, locale)}
                  </InfoRow>
                ) : null}
                <InfoRow label={t("createdBy")}>{previewTarget.author}</InfoRow>
                <InfoRow label={tCommon("date")}>
                  {formatDateTime(previewTarget.createdAt, locale)}
                </InfoRow>
              </dl>
            </div>
          ) : null}
          <DialogFooter>
            {previewTarget && previewTarget.status !== "sent" ? (
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={() => {
                  const target = previewTarget;
                  setPreviewTarget(null);
                  openEdit(target);
                }}
              >
                <PencilIcon aria-hidden="true" />
                {t("edit")}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setPreviewTarget(null)}>
              {tActions("close")}
            </Button>
          </DialogFooter>
        </DialogPopup>
      </Dialog>

      <ConfirmDialog
        open={Boolean(sendTarget)}
        onOpenChange={(open) => {
          if (!open) setSendTarget(null);
        }}
        title={t("sendConfirmTitle")}
        description={t("sendConfirmDesc")}
        confirmLabel={t("sendConfirm")}
        onConfirm={handleSendNow}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("deleteTitle")}
        description={t("deleteDesc")}
        confirmLabel={tActions("delete")}
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteAnnouncement(deleteTarget.id);
          setDeleteTarget(null);
          toast.success(t("deleteSuccess"));
        }}
      />
    </div>
  );
}
