import type { Metadata } from "next";
import { PrivacyPolicyContent } from "@/components/privacy/privacy-policy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How SHUNNO collects, uses, stores, and secures user data across MongoDB, Supabase Storage, Better Auth, and AI services.",
};

export default function PrivacyPolicyPage() {
  return <PrivacyPolicyContent />;
}
