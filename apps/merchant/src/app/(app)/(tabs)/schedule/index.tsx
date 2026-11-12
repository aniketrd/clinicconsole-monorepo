import { MyDoctor } from "@/components/doctor/my-doctor";
import { ScheduleScreen } from "@/components/doctor/schedule-screen";

// 29 Schedule.
export default function ScheduleTab() {
  return <MyDoctor>{(doctorId) => <ScheduleScreen doctorId={doctorId} />}</MyDoctor>;
}
