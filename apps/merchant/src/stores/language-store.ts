import { getLocales } from "expo-localization";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { savedStorage } from "@/lib/saved-storage";

export const LANGUAGES = ["en", "hi", "mr"] as const;
export type Language = (typeof LANGUAGES)[number];

export function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return LANGUAGES.find((language) => language === code) ?? "en";
}

type LanguageState = {
  language: Language;
  setLanguage: (language: Language) => void;
};

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: deviceLanguage(),
      setLanguage: (language) => set({ language }),
    }),
    { name: "arogyasetu-language", storage: createJSONStorage(() => savedStorage) },
  ),
);
