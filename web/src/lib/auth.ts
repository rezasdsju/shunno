import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { expo } from "@better-auth/expo";
import { getDb } from "@/lib/mongo";
import { getSiteUrl } from "@/lib/site";

async function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;

  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is required.");
  }

  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const googleProvider =
    googleClientId && googleClientSecret
      ? {
        google: {
          clientId: googleClientId,
          clientSecret: googleClientSecret,
        },
      }
      : undefined;

  const db = await getDb();

  return betterAuth({
    appName: "SHUNNO",
    baseURL: getSiteUrl(),
    secret,
    database: mongodbAdapter(db, { transaction: false }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: true,
      requireEmailVerification: false,
    },
    emailVerification: {
      sendOnSignUp: false,
      sendOnSignIn: false,
    },
    user: {
      additionalFields: {
        role: {
          type: ["student", "admin"],
          defaultValue: "student",
          input: false,
        },
      },
    },
    socialProviders: googleProvider,
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      storage: "database",
    },
    // Native Expo app auth uses the same Better Auth server and session cookie
    // store. The Expo plugin only handles native origin/callback behavior; the
    // BFF and Express RBAC remain the authorization boundary.
    plugins: [expo()],
    trustedOrigins: [
      getSiteUrl(),
      "shunno://",
      "shunno://*",
      "exp://",
      "exp://*",
    ],
  });
}

type Auth = Awaited<ReturnType<typeof createAuth>>;

let authPromise: Promise<Auth> | undefined;

export function getAuth() {
  authPromise ??= createAuth().catch((error) => {
    authPromise = undefined;
    throw error;
  });

  return authPromise;
}