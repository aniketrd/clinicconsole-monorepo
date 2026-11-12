import { DoctorScreen } from "@/components/doctor/doctor-screen";
import { MyDoctor } from "@/components/doctor/my-doctor";

// 20 for the doctor themselves (Edit Weekly).
export default function MyWeekly() {
  return <MyDoctor>{(doctorId) => <DoctorScreen doctorId={doctorId} base="/schedule" />}</MyDoctor>;
}
