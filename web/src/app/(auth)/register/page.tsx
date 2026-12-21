import { connection } from "next/server";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = {
  title: "Create account | SHUNNO",
};

export const instant = false;

export default async function RegisterPage() {
  await connection();

  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return <RegisterForm googleEnabled={googleEnabled} />;
}