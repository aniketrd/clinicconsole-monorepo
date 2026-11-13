import { useLocalSearchParams } from "expo-router";

import { ChangeDay } from "@/components/doctor/change-day";

// 22 Change a Day for owners and admins (from 20d or 30): `date` with `session`
// (and the ⋮ menu's `option`) or `add` opens that card.
export default function StaffDoctorDay() {
  const { doctor, date, session, add, option } = useLocalSearchParams<{
    doctor: string;
    date?: string;
    session?: string;
    add?: string;
    option?: string;
  }>();
  return (
    <ChangeDay
      doctorId={doctor}
      initialDate={date}
      initialSession={session}
      initialAdd={add}
      initialOption={option}
    />
  );
}
