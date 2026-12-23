"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your name.")
      .max(80, "Keep your name under 80 characters."),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(128, "Keep your password under 128 characters."),
    confirmPassword: z.string().min(1, "Confirm your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [googlePending, setGooglePending] = useState(false);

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
          <span className="sr-only">Loading session</span>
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
        toast.error("Could not create account", {
          description:
            error.message ?? "Check your details and try again.",
          duration: 5000,
        });
        return;
      }

      toast.success("Account created successfully", {
        description: "Taking you to your student dashboard.",
      });

      const registeredUser = (
        data as { user?: { role?: string | null } } | null
      )?.user;
      router.replace(getDashboardRoute(registeredUser?.role ?? "student"));
      router.refresh();
    } catch {
      toast.error("Could not create account", {
        description: "Something went wrong. Please try again.",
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
      toast.error("Google sign-in failed", {
        description: "You could not start Google sign-in. Please try again.",
        duration: 5000,
      });
      setGooglePending(false);
    }
  }

  return (
    <Card className="w-full">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">Create an account</CardTitle>
        <CardDescription>
          Register with email or continue with Google.
        </CardDescription>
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
              Continue with Google
            </Button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="h-px w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-card text-muted-foreground px-2">or</span>
              </div>
            </div>
          </>
        ) : null}
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Full name</Label>
            <Input
              id="name"
              autoComplete="name"
              placeholder="Your name"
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
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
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
            <Label htmlFor="password">Password</Label>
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
            <Label htmlFor="confirmPassword">Confirm password</Label>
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
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center border-t px-6 py-4 text-sm text-muted-foreground">
        Already have an account?{" "}
        <a
          href="/login"
          className="text-primary font-medium underline-offset-4 hover:underline"
        >
          Sign in
        </a>
      </CardFooter>
    </Card>
  );
}