import { ChangeDay } from "@/components/doctor/change-day";
import { MyDoctor } from "@/components/doctor/my-doctor";

// 22 for the doctor themselves.
export default function MyChangeDay() {
  return <MyDoctor>{(doctorId) => <ChangeDay doctorId={doctorId} />}</MyDoctor>;
}
