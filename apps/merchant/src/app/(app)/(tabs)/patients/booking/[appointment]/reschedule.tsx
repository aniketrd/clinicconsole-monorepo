import { useLocalSearchParams } from "expo-router";

import { RescheduleBooking } from "@/components/booking/reschedule-booking";

// 12b Reschedule.
export default function RescheduleScreen() {
  const { appointment } = useLocalSearchParams<{ appointment: string }>();
  return <RescheduleBooking id={appointment} root="/patients/booking" />;
}
