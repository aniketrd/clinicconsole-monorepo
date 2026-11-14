import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Check, Megaphone, Pencil } from "@/components/icons";
import { ageGender, ageOf } from "@/components/patient/patient-format";
import { Badge, BadgeIcon, BadgeText } from "@/components/ui/badge";
import { ConfirmSheet, type ConfirmRow } from "@/components/ui/confirm-sheet";
import { Text } from "@/components/ui/text";
import { TokenStub } from "@/components/ui/token-stub";
import { useDoneToast } from "@/hooks/use-done-toast";
import { callNext, markDone, saveNote, summarise, type BoardSession } from "@/hooks/use-today";
import { errorMessage } from "@/lib/error-message";
import { formatToken } from "@/lib/format-token";

type CallNextConfirmProps = {
  isOpen: boolean;
  // callNext: finish the patient with the doctor and call the next (Call Next).
  // checkout: finish the visit only (Checkout on Today and the board, Done on My Queue).
  mode?: "callNext" | "checkout";
  // The session asking; the parent keeps it after closing so the sheet can animate out.
  session: BoardSession | null;
  onClose: () => void;
  // My Queue only: the doctor's note, its check, and Add a Note (08d, 08e). Today and
  // the board leave these out: notes are the doctor's.
  note?: string;
  onAddNote?: () => void;
  // After a successful call (My Queue clears the note box).
  onCalled?: () => void;
};

// 08d / 08e: before a visit is finished (Call Next, Checkout, Done), say who is done,
// whether there's a note (the doctor only), and who is called next. Every role gets it
// (user, 15 Nov). Saves the note first, then call_next(p_finish_current) or mark_done.
export function CallNextConfirm({
  isOpen,
  mode = "callNext",
  session,
  onClose,
  note,
  onAddNote,
  onCalled,
}: CallNextConfirmProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summary = session ? summarise(session) : null;
  const current = summary?.nowServing ?? null;
  const next = mode === "callNext" ? (summary?.callOrder[0] ?? null) : null;
  const token = (value: number) => formatToken(value, i18n.language);
  const noteCheck = onAddNote !== undefined;
  const text = note?.trim() ?? "";
  const missing = noteCheck && !text;

  const close = () => {
    setError(null);
    onClose();
  };

  if (!session || !current) return null;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      if (text) await saveNote(current.id, text);
      if (mode === "callNext") await callNext(session.id);
      else await markDone(current.id);
      await queryClient.invalidateQueries({ queryKey: ["today-board"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      onCalled?.();
      onClose();
      toast(next ? t("myQueue.called", { done: token(current.token), next: token(next.token) }) : t("today.checkedOut"));
    } catch (caught) {
      setError(errorMessage(caught, t));
      void queryClient.invalidateQueries({ queryKey: ["today-board"] });
    } finally {
      setBusy(false);
    }
  };

  const rows: ConfirmRow[] = [
    {
      leading: <TokenStub value={current.token} now notchClassName="bg-tint-2" />,
      title: current.patient.full_name,
      caption: t("confirm.markedDone"),
      trailing: (
        <Badge variant="mint">
          <BadgeIcon as={Check} />
          <BadgeText>{t("enums.appointment_status.completed")}</BadgeText>
        </Badge>
      ),
    },
  ];
  if (next) {
    rows.push({
      leading: <TokenStub value={next.token} notchClassName="bg-tint-2" />,
      title: next.patient.full_name,
      caption: ageGender(t, next.patient.gender, ageOf(next.patient)),
      trailing: (
        <Badge variant="peach">
          <BadgeText>{t("confirm.next")}</BadgeText>
        </Badge>
      ),
    });
  }

  const firstName = current.patient.full_name.split(/\s+/)[0];
  const actionLabel = next
    ? missing
      ? t("confirm.callWithoutNote", { next: token(next.token) })
      : t("confirm.doneAndCall", { next: token(next.token) })
    : missing
      ? t("confirm.doneWithoutNote")
      : t("confirm.doneOnly");

  return (
    <ConfirmSheet
      isOpen={isOpen}
      onClose={close}
      title={
        next
          ? t("confirm.title", { now: token(current.token), next: token(next.token) })
          : t("confirm.titleOnly", { now: token(current.token) })
      }
      warning={missing ? { title: t("confirm.noNoteTitle", { name: firstName }), body: t("confirm.noNoteBody") } : undefined}
      rows={rows}
      extra={
        noteCheck && text ? (
          <Text variant="caption" numberOfLines={1} className="text-mint-foreground">
            {t("confirm.noteAdded", { note: text.length > 40 ? `${text.slice(0, 40)}…` : text })}
          </Text>
        ) : undefined
      }
      error={error}
      action={{ label: actionLabel, icon: next ? Megaphone : Check, onPress: confirm, busy }}
      cancel={
        missing
          ? {
              label: t("confirm.addNote"),
              icon: Pencil,
              onPress: () => {
                close();
                onAddNote?.();
              },
            }
          : { label: t("confirm.notYet"), onPress: close }
      }
    />
  );
}
