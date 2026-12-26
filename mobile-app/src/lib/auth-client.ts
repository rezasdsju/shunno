import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { APP_SCHEME, WEB_BASE_URL } from "@/lib/config";

export const authClient = createAuthClient({
  baseURL: WEB_BASE_URL,
  plugins: [
    expoClient({
      scheme: APP_SCHEME,
      storage: SecureStore,
      storagePrefix: "shunno",
    }),
  ],
});
