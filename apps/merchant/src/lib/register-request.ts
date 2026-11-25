import { randomUUID } from "expo-crypto";

import { savedStorage } from "@/lib/saved-storage";

const KEY = "clinicconsole-register-request";

// One client_request_id per registration, kept until the summary (04d), so a
// retry or a restart returns the same hospital instead of making a second one.
export async function registerRequestId(): Promise<string> {
  const saved = await savedStorage.getItem(KEY);
  if (saved) return saved;
  const id = randomUUID();
  await savedStorage.setItem(KEY, id);
  return id;
}

export async function finishRegisterRequest(): Promise<void> {
  await savedStorage.removeItem(KEY);
}
