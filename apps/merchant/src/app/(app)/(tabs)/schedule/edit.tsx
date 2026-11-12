import { DoctorEdit } from "@/components/doctor/doctor-edit";
import { MyDoctor } from "@/components/doctor/my-doctor";

// 20b for the doctor themselves.
export default function MyDoctorEdit() {
  return <MyDoctor>{(doctorId) => <DoctorEdit doctorId={doctorId} />}</MyDoctor>;
}
