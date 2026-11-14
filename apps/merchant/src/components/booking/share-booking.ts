import type { i18n as I18n } from "i18next";
import { Share } from "react-native";

import { formatBookingCode, sessionLine } from "@/components/booking/booking-format";
import { formatPatientId } from "@/components/patient/patient-format";
import type { Booking } from "@/hooks/use-booking";
import { formatToken } from "@/lib/format-token";

// Notify Patient (13) and the cancellation notice (15): the phone's share sheet, in the
// patient's preferred language. Nothing is sent by the app itself (SMS later).
export async function shareBooking(
  i18n: I18n,
  booking: Booking,
  hospitalName: string,
  today: string,
  kind: "slip" | "cancelled",
) {
  const language = booking.patient.preferred_language;
  const t = i18n.getFixedT(language);
  const message = t(kind === "slip" ? "booking.shareSlip" : "booking.shareCancelled", {
    hospital: hospitalName,
    token: formatToken(booking.token, language),
    doctor: booking.doctor.full_name,
    when: sessionLine(t, booking.session, today, language),
    patient: booking.patient.full_name,
    id: formatPatientId(booking.patient.patient_code),
    code: formatBookingCode(booking.booking_code),
  });
  await Share.share({ message });
}
