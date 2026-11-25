import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentMember, type Membership } from "@/hooks/use-current-member";
import { useDoneToast } from "@/hooks/use-done-toast";
import { callRpc } from "@/lib/rpc";
import { membershipsKey } from "@/lib/data-keys";
import { LANGUAGES, useLanguageStore, type Language } from "@/stores/language-store";

// Plan 28: the app follows the person's language on any phone. It is saved on their
// staff record (hospital_members.app_language) and applied once signed in; before
// sign-in the phone's last choice is used.

const isLanguage = (value: string | null | undefined): value is Language =>
  Boolean(value) && (LANGUAGES as readonly string[]).includes(value as string);

const saveLanguage = (hospitalId: string, language: Language) =>
  callRpc("member_update_self", { p_hospital: hospitalId, p_fields: { app_language: language } });

// Used once, in the signed-in layout. When a staff record becomes current (sign-in, or
// choosing another hospital) its saved language wins; with nothing saved yet, the phone's
// choice is saved so it follows the person from now on.
export function useMemberLanguage() {
  const { member } = useCurrentMember();
  const queryClient = useQueryClient();
  const applied = useRef<string | null>(null);

  useEffect(() => {
    if (!member) return;
    // Re-run when the record or its saved value changes: memberships are cached for
    // offline starts, so the fresh value (maybe changed on another phone) comes later.
    const key = `${member.member_id}:${member.app_language ?? ""}`;
    if (applied.current === key) return;
    applied.current = key;
    const { language, setLanguage } = useLanguageStore.getState();
    if (isLanguage(member.app_language)) {
      if (member.app_language !== language) setLanguage(member.app_language);
      return;
    }
    // First sign-in: keep the phone's choice. A failure is harmless; the next change saves.
    saveLanguage(member.hospital_id, language)
      .then(() => queryClient.invalidateQueries({ queryKey: membershipsKey() }))
      .catch(() => undefined);
  }, [member, queryClient]);
}

// Account's Language control: change the app at once and save it to the staff record.
export function useSetAppLanguage() {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const setLanguage = useLanguageStore((state) => state.setLanguage);

  return useCallback(
    (language: Language) => {
      setLanguage(language);
      if (!member) return;
      // Update the cached memberships at once, so a refetch that lands before the save
      // can't switch the app back to the old saved language.
      queryClient.setQueriesData<Membership[]>({ queryKey: membershipsKey() }, (list) =>
        list?.map((item) => (item.member_id === member.member_id ? { ...item, app_language: language } : item)),
      );
      saveLanguage(member.hospital_id, language)
        .then(() => queryClient.invalidateQueries({ queryKey: membershipsKey() }))
        .catch(() => toast(t("account.languageNotSaved"), "error"));
    },
    [member, queryClient, setLanguage, t, toast],
  );
}
