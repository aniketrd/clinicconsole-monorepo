import { getLocales } from "expo-localization";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { savedStorage } from "@/lib/saved-storage";

export const LANGUAGES = ["en", "hi", "mr"] as const;
export type Language = (typeof LANGUAGES)[number];
// Each name in its own script, so it reads the same in every UI language.
export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", hi: "हिंदी", mr: "मराठी" };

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
    { name: "clinicconsole-language", storage: createJSONStorage(() => savedStorage) },
  ),
);
