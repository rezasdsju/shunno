"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SendIcon } from "lucide-react";
import { toast } from "sonner";
import { Field } from "@/components/admin/ui/form";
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

export function StudentMessageDialog({
  studentName,
  open,
  onOpenChange,
}: {
  studentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-lg">
        <MessageForm
          studentName={studentName}
          onDone={() => onOpenChange(false)}
        />
      </DialogPopup>
    </Dialog>
  );
}

function MessageForm({
  studentName,
  onDone,
}: {
  studentName: string;
  onDone: () => void;
}) {
  const t = useTranslations("Admin.students");
  const tActions = useTranslations("Admin.actions");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const trimmed = message.trim();

  const handleSend = () => {
    if (!trimmed) {
      return;
    }
    toast.success(t("notificationSuccess", { name: studentName }));
    onDone();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("sendNotification")}</DialogTitle>
        <DialogDescription>{t("sendNotificationDesc")}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Field label={t("notificationTitle")} htmlFor="student-message-title">
          <Input
            id="student-message-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t("notificationTitlePlaceholder")}
          />
        </Field>
        <Field label={t("messageLabel")} htmlFor="student-message-body" required>
          <Textarea
            id="student-message-body"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={t("notificationPlaceholder")}
            rows={4}
          />
        </Field>
        <p className="text-[11px] text-muted-foreground">
          {t("messageDesc", { name: studentName })}
        </p>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {tActions("cancel")}
        </Button>
        <Button className="gap-1.5" disabled={!trimmed} onClick={handleSend}>
          <SendIcon aria-hidden="true" />
          {t("sendNotification")}
        </Button>
      </DialogFooter>
    </>
  );
}
