"use client";

import { useLocale, useTranslations } from "next-intl";
import { BookmarkCheckIcon, BookmarkIcon, DownloadIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogFooter,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { Material } from "@/lib/student/types";
import { formatDateTime } from "@/lib/student/format";

type MaterialPreviewDialogProps = {
  material: Material;
  open: boolean;
  bookmarked: boolean;
  onOpenChange: (open: boolean) => void;
  onBookmark: () => void;
};

export function MaterialPreviewDialog({
  material,
  open,
  bookmarked,
  onOpenChange,
  onBookmark,
}: MaterialPreviewDialogProps) {
  const t = useTranslations("Student.materials");
  const tActions = useTranslations("Student.actions");
  const locale = useLocale();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-xl">
        <div className="space-y-2">
          <DialogTitle>{t("previewTitle")}</DialogTitle>
          <p className="text-lg font-semibold">{material.title}</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Badge variant="secondary">{t(material.type)}</Badge>
          <Badge variant="outline">{material.subject}</Badge>
          <Badge variant="secondary">{material.level}</Badge>
        </div>

        <p className="text-sm leading-relaxed">{material.description}</p>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("size")}
            </p>
            <p className="mt-1 text-sm font-medium">{material.sizeLabel}</p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("downloads")}
            </p>
            <p className="mt-1 text-sm font-medium tabular-nums">
              {material.downloads.toLocaleString(locale)}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 px-3 py-2.5">
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("updated")}
            </p>
            <p className="mt-1 text-sm font-medium">
              {formatDateTime(material.updatedAt, locale)}
            </p>
          </div>
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tActions("close")}
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant={bookmarked ? "secondary" : "outline"}
              onClick={onBookmark}
              aria-pressed={bookmarked}
            >
              {bookmarked ? (
                <BookmarkCheckIcon aria-hidden="true" className="size-4" />
              ) : (
                <BookmarkIcon aria-hidden="true" className="size-4" />
              )}
              {bookmarked ? tActions("bookmarked") : t("bookmark")}
            </Button>
            <Button
              onClick={() => toast.info(t("downloadToast"))}
            >
              <DownloadIcon aria-hidden="true" className="size-4" />
              {t("download")}
            </Button>
          </div>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}