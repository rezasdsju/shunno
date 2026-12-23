import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";

export type ServerSession = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof getAuth>>["api"]["getSession"]>>
>;

export async function getServerSession(): Promise<ServerSession | null> {
  try {
    const auth = await getAuth();
    return await auth.api.getSession({ headers: await headers() });
  } catch {
    return null;
  }
}
