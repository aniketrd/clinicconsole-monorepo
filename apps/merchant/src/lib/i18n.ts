import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import mr from "@/locales/mr.json";
import { deviceLanguage, useLanguageStore } from "@/stores/language-store";

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    mr: { translation: mr },
  },
  lng: deviceLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

useLanguageStore.subscribe(({ language }) => {
  if (i18n.language !== language) i18n.changeLanguage(language);
});

export default i18n;
