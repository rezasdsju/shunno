"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ChartColumnIcon,
  PencilIcon,
  PlusIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCogIcon,
  UserPlusIcon,
  UsersIcon,
  UserXIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { ActionMenu } from "@/components/admin/ui/action-menu";
import { ConfirmDialog } from "@/components/admin/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/ui/data-table";
import { FilterBar, FilterSelect, SearchInput } from "@/components/admin/ui/filters";
import { Field } from "@/components/admin/ui/form";
import { PageHeader } from "@/components/admin/ui/page-header";
import { Pagination } from "@/components/admin/ui/pagination";
import { Panel } from "@/components/admin/ui/panel";
import { StatCard } from "@/components/admin/ui/stat-card";
import { PageSkeleton } from "@/components/admin/ui/states";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { TabList } from "@/components/admin/ui/tabs";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePagination } from "@/hooks/use-pagination";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  getInitials,
} from "@/lib/admin/format";
import { searchText } from "@/lib/admin/selectors";
import { useAdminActor } from "@/lib/admin/use-admin-actor";
import { useAdminStore } from "@/lib/admin/store";
import type { AdminRole, TeamMember } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

const ROLES: AdminRole[] = [
  "super_admin",
  "admin",
  "editor",
  "moderator",
  "analyst",
];

const ROLE_META: Record<
  AdminRole,
  {
    label: "superAdmin" | "admin" | "editor" | "moderator" | "analyst";
    desc:
      | "superAdminDesc"
      | "adminDesc"
      | "editorDesc"
      | "moderatorDesc"
      | "analystDesc";
    icon: LucideIcon;
    accent: string;
  }
> = {
  super_admin: {
    label: "superAdmin",
    desc: "superAdminDesc",
    icon: ShieldCheckIcon,
    accent: "bg-primary/10 text-primary",
  },
  admin: {
    label: "admin",
    desc: "adminDesc",
    icon: UserCogIcon,
    accent: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
  },
  editor: {
    label: "editor",
    desc: "editorDesc",
    icon: PencilIcon,
    accent: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  },
  moderator: {
    label: "moderator",
    desc: "moderatorDesc",
    icon: UsersIcon,
    accent: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
  },
  analyst: {
    label: "analyst",
    desc: "analystDesc",
    icon: ChartColumnIcon,
    accent: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
  },
};

type PermissionKey =
  | "viewPermission"
  | "manageQuestions"
  | "manageExams"
  | "manageStudents"
  | "manageMaterials"
  | "moderateContent"
  | "sendAnnouncements"
  | "manageTeam"
  | "manageSettings"
  | "viewAudit";

const PERMISSIONS: PermissionKey[] = [
  "viewPermission",
  "manageQuestions",
  "manageExams",
  "manageStudents",
  "manageMaterials",
  "moderateContent",
  "sendAnnouncements",
  "manageTeam",
  "manageSettings",
  "viewAudit",
];

type AccessLevel = "full" | "limited" | "read" | "none";

const PERMISSION_MATRIX: Record<
  AdminRole,
  Record<PermissionKey, AccessLevel>
> = {
  super_admin: {
    viewPermission: "full",
    manageQuestions: "full",
    manageExams: "full",
    manageStudents: "full",
    manageMaterials: "full",
    moderateContent: "full",
    sendAnnouncements: "full",
    manageTeam: "full",
    manageSettings: "full",
    viewAudit: "full",
  },
  admin: {
    viewPermission: "full",
    manageQuestions: "full",
    manageExams: "full",
    manageStudents: "full",
    manageMaterials: "full",
    moderateContent: "full",
    sendAnnouncements: "full",
    manageTeam: "limited",
    manageSettings: "limited",
    viewAudit: "limited",
  },
  editor: {
    viewPermission: "limited",
    manageQuestions: "full",
    manageExams: "limited",
    manageStudents: "none",
    manageMaterials: "full",
    moderateContent: "none",
    sendAnnouncements: "none",
    manageTeam: "none",
    manageSettings: "none",
    viewAudit: "none",
  },
  moderator: {
    viewPermission: "limited",
    manageQuestions: "limited",
    manageExams: "none",
    manageStudents: "limited",
    manageMaterials: "limited",
    moderateContent: "full",
    sendAnnouncements: "none",
    manageTeam: "none",
    manageSettings: "none",
    viewAudit: "limited",
  },
  analyst: {
    viewPermission: "full",
    manageQuestions: "read",
    manageExams: "read",
    manageStudents: "read",
    manageMaterials: "read",
    moderateContent: "read",
    sendAnnouncements: "read",
    manageTeam: "read",
    manageSettings: "read",
    viewAudit: "full",
  },
};

const STATUS_KEYS = {
  active: "statusActive",
  invited: "statusInvited",
  suspended: "statusSuspended",
} as const;

const TEAM_STATUSES: Array<TeamMember["status"]> = [
  "active",
  "invited",
  "suspended",
];

type TeamTab = "members" | "roles";
type RoleChoice = TeamMember["role"];

function accessVariant(level: AccessLevel) {
  if (level === "full") return "success" as const;
  if (level === "limited") return "warning" as const;
  if (level === "read") return "muted" as const;
  return "outline" as const;
}

function accessKey(level: AccessLevel) {
  if (level === "full") return "fullAccess" as const;
  if (level === "limited") return "limited" as const;
  if (level === "read") return "readOnly" as const;
  return null;
}

export default function TeamPage() {
  const t = useTranslations("Admin.team");
  const tCommon = useTranslations("Admin.common");
  const tEnums = useTranslations("Admin.enums");
  const locale = useLocale();
  const { hydrated, team, upsertTeamMember, deleteTeamMember } =
    useAdminStore();
  const actor = useAdminActor();
  const isSelfMember = (member: TeamMember) =>
    actor.isAuthenticated &&
    (member.id === actor.id ||
      (actor.email !== "" &&
        member.email.toLowerCase() === actor.email.toLowerCase()));

  const [tab, setTab] = useState<TeamTab>("members");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);

  const stats = useMemo(
    () => ({
      total: team.length,
      active: team.filter((member) => member.status === "active").length,
      invited: team.filter((member) => member.status === "invited").length,
    }),
    [team],
  );

  const filterKey = `${search}|${roleFilter}|${statusFilter}`;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return team
      .filter((member) => {
        if (roleFilter !== "all" && member.role !== roleFilter) return false;
        if (statusFilter !== "all" && member.status !== statusFilter) {
          return false;
        }
        if (query) {
          const haystack = searchText(
            member.name,
            member.email,
            member.id,
            tEnums(`role.${member.role}`),
          );
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime(),
      );
  }, [roleFilter, search, statusFilter, tEnums, team]);

  const pagination = usePagination(filtered, PAGE_SIZE, filterKey);

  const activeFilterCount = [
    search.trim(),
    roleFilter !== "all" ? roleFilter : "",
    statusFilter !== "all" ? statusFilter : "",
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("all");
    setStatusFilter("all");
  };

  if (!hydrated) {
    return <PageSkeleton />;
  }

  const handleRemove = () => {
    if (!removeTarget) return;
    if (isSelfMember(removeTarget)) {
      toast.error(t("cannotRemoveSelf"));
      setRemoveTarget(null);
      return;
    }
    deleteTeamMember(removeTarget.id);
    toast.success(t("removeSuccess"), {
      description: t("memberRemovedHint"),
    });
    setRemoveTarget(null);
  };

  const columns: DataTableColumn<TeamMember>[] = [
    {
      id: "member",
      header: t("tableMember"),
      sortable: true,
      sortValue: (row) => row.name,
      className: "min-w-[220px]",
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary"
          >
            {getInitials(row.name)}
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-medium">{row.name}</p>
              {isSelfMember(row) ? (
                <Badge variant="info">{t("you")}</Badge>
              ) : null}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "role",
      header: t("tableRole"),
      sortable: true,
      sortValue: (row) => row.role,
      cell: (row) => (
        <div className="space-y-0.5">
          <Badge variant="outline">{tEnums(`role.${row.role}`)}</Badge>
          <p className="text-[10px] text-muted-foreground">{row.id}</p>
        </div>
      ),
    },
    {
      id: "status",
      header: t("tableStatus"),
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge status={row.status} group="status" />,
    },
    {
      id: "lastActive",
      header: t("tableLastActive"),
      sortable: true,
      sortValue: (row) => new Date(row.lastActive).getTime(),
      className: "min-w-[140px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDateTime(row.lastActive, locale)}
        </span>
      ),
    },
    {
      id: "joined",
      header: t("tableJoined"),
      sortable: true,
      sortValue: (row) => new Date(row.joinedAt).getTime(),
      className: "min-w-[110px]",
      cell: (row) => (
        <span className="text-[11px] whitespace-nowrap text-muted-foreground">
          {formatDate(row.joinedAt, locale)}
        </span>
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
              label: t("edit"),
              icon: PencilIcon,
              onSelect: () => setEditing(row),
            },
            ...(isSelfMember(row)
              ? []
              : [
                  {
                    label: t("remove"),
                    icon: Trash2Icon,
                    variant: "destructive" as const,
                    separatorBefore: true,
                    onSelect: () => setRemoveTarget(row),
                  },
                ]),
          ]}
        />
      ),
    },
  ];

  const matrixColumns: DataTableColumn<{ id: PermissionKey }>[] = [
    {
      id: "permission",
      header: t("permission"),
      className: "min-w-[220px] font-medium",
      cell: (row) => t(row.id),
    },
    ...ROLES.map<DataTableColumn<{ id: PermissionKey }>>((role) => ({
      id: role,
      header: tEnums(`role.${role}`),
      align: "center",
      headerClassName: "min-w-[120px]",
      cell: (row) => {
        const level = PERMISSION_MATRIX[role][row.id];
        const key = accessKey(level);
        if (!key) {
          return <span className="text-muted-foreground">—</span>;
        }
        return (
          <Badge variant={accessVariant(level)} className="mx-auto">
            {t(key)}
          </Badge>
        );
      },
    })),
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        actions={
          <Button
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => setInviteOpen(true)}
          >
            <UserPlusIcon aria-hidden="true" />
            {t("invite")}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("totalAdmins")}
          value={formatNumber(stats.total, locale)}
          hint={t("members", { count: formatNumber(stats.total, locale) })}
          icon={UsersIcon}
          accent="primary"
        />
        <StatCard
          label={t("activeAdmins")}
          value={formatNumber(stats.active, locale)}
          hint={t("statusActive")}
          icon={ShieldCheckIcon}
          accent="emerald"
        />
        <StatCard
          label={t("pendingInvites")}
          value={formatNumber(stats.invited, locale)}
          hint={t("statusInvited")}
          icon={UserPlusIcon}
          accent="amber"
        />
        <StatCard
          label={t("roles")}
          value={formatNumber(ROLES.length, locale)}
          hint={t("stamp")}
          icon={UserCogIcon}
          accent="violet"
        />
      </div>

      <TabList
        value={tab}
        onChange={(value) => setTab(value as TeamTab)}
        items={[
          {
            id: "members",
            label: t("teamTab"),
            count: filtered.length,
          },
          {
            id: "roles",
            label: t("rolesTab"),
            count: ROLES.length,
          },
        ]}
      />

      {tab === "members" ? (
        <>
          <FilterBar
            actions={
              activeFilterCount > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                  onClick={clearFilters}
                >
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
              className="sm:w-64"
            />
            <FilterSelect
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: "all", label: tCommon("allRoles") },
                ...ROLES.map((role) => ({
                  value: role,
                  label: tEnums(`role.${role}`),
                })),
              ]}
              ariaLabel={t("filterRole")}
              className="w-full sm:w-44"
            />
            <FilterSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: tCommon("allStatuses") },
                ...TEAM_STATUSES.map((status) => ({
                  value: status,
                  label: t(STATUS_KEYS[status]),
                })),
              ]}
              ariaLabel={t("filterStatus")}
              className="w-full sm:w-36"
            />
          </FilterBar>

          <Panel flush>
            <DataTable
              columns={columns}
              rows={pagination.pageItems}
              getRowId={(row) => row.id}
              caption={t("teamTab")}
              emptyTitle={
                activeFilterCount > 0
                  ? t("noMembersFiltered")
                  : t("noMembers")
              }
              emptyDescription={
                activeFilterCount > 0
                  ? t("noMembersFilteredHint")
                  : t("noMembersHint")
              }
              emptyAction={
                activeFilterCount > 0 ? (
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    {tCommon("clearSelection")}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setInviteOpen(true)}
                  >
                    <PlusIcon aria-hidden="true" />
                    {t("invite")}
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
        </>
      ) : null}

      {tab === "roles" ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">
              {t("rolesTitle")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("rolesDesc")}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {ROLES.map((role) => {
              const meta = ROLE_META[role];
              const Icon = meta.icon;
              const members = team.filter((member) => member.role === role);
              const isCurrent = team.some(
                (member) => isSelfMember(member) && member.role === role,
              );
              return (
                <div
                  key={role}
                  className={cn(
                    "flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs",
                    isCurrent
                      ? "border-primary/40 ring-1 ring-primary/15"
                      : "border-border/70",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "inline-flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-4",
                        meta.accent,
                      )}
                    >
                      <Icon aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-semibold">
                          {t(meta.label)}
                        </h3>
                        {isCurrent ? (
                          <Badge variant="info">{t("currentUser")}</Badge>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {t("roleMembers", {
                          count: formatNumber(members.length, locale),
                        })}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t(meta.desc)}
                  </p>
                  <div className="mt-auto space-y-2 border-t border-border/60 pt-3">
                    <div className="flex flex-wrap gap-1">
                      {members.length > 0 ? (
                        members.map((member) => (
                          <span
                            key={member.id}
                            className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium"
                          >
                            {isSelfMember(member) ? t("you") : member.name}
                          </span>
                        ))
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          <UserXIcon aria-hidden="true" className="size-3" />
                          {t("noMembers")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <Panel
            flush
            title={t("permissionsTitle")}
            description={t("permissionsDesc")}
          >
            <DataTable
              columns={matrixColumns}
              rows={PERMISSIONS.map((id) => ({ id }))}
              getRowId={(row) => row.id}
              caption={t("permissionsTitle")}
            />
            <p className="border-t border-border/60 bg-muted/25 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground sm:px-5">
              {t("matrixNote")}
            </p>
          </Panel>
        </div>
      ) : null}

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogPopup className="max-w-lg">
          {inviteOpen ? (
            <InviteForm
              onDone={() => setInviteOpen(false)}
              onInvite={(member) => {
                upsertTeamMember(member);
                toast.success(t("inviteSuccess"), {
                  description: t("inviteSuccessHint"),
                });
                setInviteOpen(false);
              }}
            />
          ) : null}
        </DialogPopup>
      </Dialog>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogPopup className="max-w-lg">
          {editing ? (
            <EditForm
              key={editing.id}
              member={editing}
              isSelf={isSelfMember(editing)}
              onDone={() => setEditing(null)}
              onSave={(member) => {
                upsertTeamMember(member);
                toast.success(t("roleUpdated"), {
                  description: t("memberUpdatedHint"),
                });
                setEditing(null);
              }}
            />
          ) : null}
        </DialogPopup>
      </Dialog>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => {
          if (!open) setRemoveTarget(null);
        }}
        title={t("removeTitle")}
        description={
          removeTarget
            ? isSelfMember(removeTarget)
              ? t("cannotRemoveSelf")
              : t("removeDesc", { name: removeTarget.name })
            : ""
        }
        confirmLabel={t("remove")}
        destructive
        onConfirm={handleRemove}
      />
    </div>
  );
}

function InviteForm({
  onDone,
  onInvite,
}: {
  onDone: () => void;
  onInvite: (member: TeamMember) => void;
}) {
  const t = useTranslations("Admin.team");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<RoleChoice>("editor");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const submit = () => {
    const nextErrors: { name?: string; email?: string } = {};
    if (!name.trim()) nextErrors.name = t("validationName");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t("validationEmail");
    }
    setErrors(nextErrors);
    const firstError = Object.values(nextErrors).find(Boolean);
    if (firstError) {
      toast.error(firstError);
      return;
    }
    const now = new Date().toISOString();
    onInvite({
      id: `team-${Date.now().toString(36)}`,
      name: name.trim(),
      email: email.trim(),
      role,
      status: "invited",
      lastActive: now,
      joinedAt: now,
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("inviteTitle")}</DialogTitle>
        <DialogDescription>{t("inviteDesc")}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field
          label={t("nameLabel")}
          htmlFor="team-invite-name"
          required
          error={errors.name}
        >
          <Input
            id="team-invite-name"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: undefined }));
            }}
            placeholder={t("namePlaceholder")}
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field
          label={t("emailLabel")}
          htmlFor="team-invite-email"
          required
          hint={t("emailHint")}
          error={errors.email}
        >
          <Input
            id="team-invite-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            placeholder={t("emailPlaceholder")}
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Field
          label={t("roleLabel")}
          htmlFor="team-invite-role"
          hint={t("roleHint")}
        >
          <FilterSelect
            value={role}
            onChange={(value) => setRole(value as RoleChoice)}
            options={ROLES.map((value) => ({
              value,
              label: tEnums(`role.${value}`),
            }))}
            ariaLabel={t("roleLabel")}
            className="w-full"
          />
        </Field>
        <Field label={t("noteLabel")} htmlFor="team-invite-note">
          <Textarea
            id="team-invite-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={t("notePlaceholder")}
            rows={2}
          />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {tActions("cancel")}
        </Button>
        <Button className="gap-1.5" onClick={submit}>
          <UserPlusIcon aria-hidden="true" />
          {t("sendInvite")}
        </Button>
      </DialogFooter>
    </>
  );
}

function EditForm({
  member,
  isSelf,
  onDone,
  onSave,
}: {
  member: TeamMember;
  isSelf: boolean;
  onDone: () => void;
  onSave: (member: TeamMember) => void;
}) {
  const t = useTranslations("Admin.team");
  const tActions = useTranslations("Admin.actions");
  const tEnums = useTranslations("Admin.enums");
  const [role, setRole] = useState<RoleChoice>(member.role);
  const [status, setStatus] = useState<TeamMember["status"]>(member.status);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("editTitle")}</DialogTitle>
        <DialogDescription>{t("editDesc")}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <div className="rounded-xl border border-border/70 bg-muted/25 px-3.5 py-3">
          <p className="text-sm font-semibold">{member.name}</p>
          <p className="text-xs text-muted-foreground">{member.email}</p>
          {isSelf ? (
            <Badge variant="info" className="mt-1.5">
              {t("currentUser")}
            </Badge>
          ) : null}
        </div>
        <Field label={t("roleLabel")} htmlFor="team-edit-role" hint={t("roleHint")}>
          <FilterSelect
            value={role}
            onChange={(value) => setRole(value as RoleChoice)}
            options={ROLES.map((value) => ({
              value,
              label: tEnums(`role.${value}`),
            }))}
            ariaLabel={t("roleLabel")}
            className="w-full"
          />
        </Field>
        <Field label={t("tableStatus")} htmlFor="team-edit-status">
          <FilterSelect
            value={status}
            onChange={(value) =>
              setStatus(value as TeamMember["status"])
            }
            options={TEAM_STATUSES.map((value) => ({
              value,
              label: t(STATUS_KEYS[value]),
            }))}
            ariaLabel={t("tableStatus")}
            className="w-full"
          />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {tActions("cancel")}
        </Button>
        <Button
          className="gap-1.5"
          onClick={() => onSave({ ...member, role, status })}
        >
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}
