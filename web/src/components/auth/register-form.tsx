"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getDashboardRoute } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleIcon } from "@/components/auth/google-icon";

type RegisterValues = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const t = useTranslations("Auth");
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [googlePending, setGooglePending] = useState(false);

  const registerSchema = useMemo(
    () =>
      z
        .object({
          name: z
            .string()
            .trim()
            .min(2, t("register.nameRequired"))
            .max(80, t("register.nameTooLong")),
          email: z
            .string()
            .trim()
            .toLowerCase()
            .email(t("register.emailInvalid")),
          password: z
            .string()
            .min(8, t("register.passwordMin"))
            .max(128, t("register.passwordMax")),
          confirmPassword: z.string().min(1, t("register.confirmRequired")),
        })
        .refine((value) => value.password === value.confirmPassword, {
          message: t("register.passwordsMismatch"),
          path: ["confirmPassword"],
        }),
    [t],
  );

  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  useEffect(() => {
    if (isPending) {
      return;
    }

    if (session) {
      const role = (session.user as { role?: string | null }).role;
      void router.replace(getDashboardRoute(role));
      router.refresh();
    }
  }, [isPending, session, router]);

  if (isPending) {
    return (
      <Card className="w-full">
        <CardContent className="flex h-48 items-center justify-center">
          <Loader2Icon className="text-muted-foreground size-6 animate-spin" />
          <span className="sr-only">{t("common.loadingSession")}</span>
        </CardContent>
      </Card>
    );
  }

  if (session) {
    return null;
  }

  async function onSubmit(values: RegisterValues) {
    try {
      const { data, error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      });

      if (error) {
        toast.error(t("register.failedTitle"), {
          description: error.message ?? t("register.failedFallback"),
          duration: 5000,
        });
        return;
      }

      toast.success(t("register.successTitle"), {
        description: t("register.successDescription"),
      });

      const registeredUser = (
        data as { user?: { role?: string | null } } | null
      )?.user;
      router.replace(getDashboardRoute(registeredUser?.role ?? "student"));
      router.refresh();
    } catch {
      toast.error(t("register.failedTitle"), {
        description: t("register.failedGeneric"),
        duration: 5000,
      });
    }
  }

  async function onGoogle() {
    setGooglePending(true);

    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
    } catch {
      toast.error(t("common.googleFailedTitle"), {
        description: t("common.googleFailedDescription"),
        duration: 5000,
      });
      setGooglePending(false);
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">{t("register.title")}</CardTitle>
        <CardDescription>{t("register.description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {googleEnabled ? (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || googlePending}
              onClick={onGoogle}
            >
              {googlePending ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {t("common.continueWithGoogle")}
            </Button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="h-px w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-card text-muted-foreground px-2">
                  {t("common.or")}
                </span>
              </div>
            </div>
          </>
        ) : null}
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name">{t("register.name")}</Label>
            <Input
              id="name"
              autoComplete="name"
              placeholder={t("register.namePlaceholder")}
              disabled={isSubmitting || googlePending}
              aria-invalid={form.formState.errors.name ? true : undefined}
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-destructive text-sm">
                {form.formState.errors.name.message}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">{t("register.email")}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t("register.emailPlaceholder")}
              disabled={isSubmitting || googlePending}
              aria-invalid={form.formState.errors.email ? true : undefined}
              {...form.register("email")}
            />
            {form.formState.errors.email ? (
              <p className="text-destructive text-sm">
                {form.formState.errors.email.message}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t("register.password")}</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              disabled={isSubmitting || googlePending}
              aria-invalid={form.formState.errors.password ? true : undefined}
              {...form.register("password")}
            />
            {form.formState.errors.password ? (
              <p className="text-destructive text-sm">
                {form.formState.errors.password.message}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirmPassword">
              {t("register.confirmPassword")}
            </Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              disabled={isSubmitting || googlePending}
              aria-invalid={
                form.formState.errors.confirmPassword ? true : undefined
              }
              {...form.register("confirmPassword")}
            />
            {form.formState.errors.confirmPassword ? (
              <p className="text-destructive text-sm">
                {form.formState.errors.confirmPassword.message}
              </p>
            ) : null}
          </div>
          <Button type="submit" disabled={isSubmitting || googlePending}>
            {isSubmitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                {t("register.submitting")}
              </>
            ) : (
              t("register.submit")
            )}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center border-t px-6 py-4 text-sm text-muted-foreground">
        {t("register.existingAccount")}{" "}
        <a
          href="/login"
          className="text-primary font-medium underline-offset-4 hover:underline"
        >
          {t("register.signIn")}
        </a>
      </CardFooter>
    </Card>
  );
}
