import { router } from "expo-router";
import { useTranslation } from "react-i18next";

import { BookingForm } from "@/components/booking/booking-form";
import { InnerScreen } from "@/components/staff/inner-screen";
import { StatusScreen } from "@/components/system/status-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { useBooking } from "@/hooks/use-booking";
import { errorMessage } from "@/lib/error-message";

// 12b Reschedule: loads the booking, then New Booking's form with the patient fixed.
// Only a booking still waiting (booked or not here) can move.
export function RescheduleBooking({ id, root }: { id: string; root: string }) {
  const { t } = useTranslation();
  const booking = useBooking(id);

  if (booking.data && (booking.data.status === "booked" || booking.data.status === "skipped")) {
    return <BookingForm root={root} booking={booking.data} />;
  }
  if (booking.error || booking.data) {
    return (
      <StatusScreen
        title={t("booking.notAvailable")}
        body={booking.error ? errorMessage(booking.error, t) : t("errors.status_changed")}
        actionLabel={t("common.back")}
        onAction={() => router.back()}
      />
    );
  }
  return (
    <InnerScreen title={t("booking.reschedule")}>
      <Skeleton className="h-[220px] rounded-2xl" />
    </InnerScreen>
  );
}
