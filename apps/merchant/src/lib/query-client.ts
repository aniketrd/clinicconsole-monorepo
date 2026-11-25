import NetInfo from "@react-native-community/netinfo";
import {
  defaultShouldDehydrateQuery,
  focusManager,
  MutationCache,
  onlineManager,
  QueryCache,
  QueryClient,
} from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { AppState, Platform } from "react-native";

import { AppError } from "@/lib/app-error";
import { membershipsKey } from "@/lib/data-keys";
import { savedStorage } from "@/lib/saved-storage";

declare module "@tanstack/react-query" {
  interface Register {
    queryMeta: { persist?: boolean };
  }
}

const MAX_SAVED_AGE = 1000 * 60 * 60 * 24;

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected ?? true)),
);

// Network events can be missed while the app is in the background.
export const recheckConnection = () => NetInfo.refresh();

if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    focusManager.setFocused(state === "active");
    if (state === "active") recheckConnection();
  });
}

// A refusal may mean access was removed, so check before the next screen loads.
function recheckAccess(error: Error) {
  if (error instanceof AppError && error.code === "not_allowed") {
    queryClient.invalidateQueries({ queryKey: membershipsKey() });
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: recheckAccess }),
  mutationCache: new MutationCache({ onError: recheckAccess }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      gcTime: MAX_SAVED_AGE,
      retry: (failures, error) =>
        failures < 2 && (!(error instanceof AppError) || error.isNetwork),
    },
    // Writes never retry by themselves. Only people retry, with the same request id.
    mutations: { retry: false },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: savedStorage,
  key: "clinicconsole-query-cache",
});

// Only queries marked meta: { persist: true } reach the disk. Never mark patient data.
export const persistOptions = {
  persister: queryPersister,
  maxAge: MAX_SAVED_AGE,
  buster: "1",
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Parameters<typeof defaultShouldDehydrateQuery>[0]) =>
      query.meta?.persist === true && defaultShouldDehydrateQuery(query),
  },
};
