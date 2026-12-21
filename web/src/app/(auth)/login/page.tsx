import { connection } from "next/server";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Sign in | SHUNNO",
};

export const instant = false;

export default async function LoginPage() {
  await connection();

  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return <LoginForm googleEnabled={googleEnabled} />;
}