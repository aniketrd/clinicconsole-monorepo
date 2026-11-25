import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { useDoneToast } from "@/hooks/use-done-toast";
import { bookingKey, bookingsKey, todayBoardKey } from "@/lib/data-keys";
import { errorMessage } from "@/lib/error-message";

// One-tap queue actions on Today and the board (Check In, Call Next, Checkout, Start,
// Pause, Resume). Tracks which button is busy, so it shows a spinner and can't be
// tapped twice; on failure shows the translated code; always refetches the board.
export function useQueueAction() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const toast = useDoneToast();
  const [busy, setBusy] = useState<string | null>(null);

  const run = useCallback(
    async (key: string, action: () => Promise<unknown>, done?: string) => {
      setBusy(key);
      try {
        await action();
        if (done) toast(done);
      } catch (caught) {
        toast(errorMessage(caught, t), "error");
      } finally {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: todayBoardKey(undefined) }),
          queryClient.invalidateQueries({ queryKey: bookingKey(undefined) }),
          queryClient.invalidateQueries({ queryKey: bookingsKey(undefined) }),
        ]);
        setBusy(null);
      }
    },
    [queryClient, t, toast],
  );

  return { busy, run };
}
