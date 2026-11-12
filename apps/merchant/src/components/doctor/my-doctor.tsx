import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { StatusScreen } from "@/components/system/status-screen";
import { Button, ButtonText } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useCurrentMember } from "@/hooks/use-current-member";
import { useDoctorForMember } from "@/hooks/use-doctor";
import { errorMessage } from "@/lib/error-message";

// The Schedule tab's screens run on the signed-in doctor's own record.
export function MyDoctor({ children }: { children: (doctorId: string) => React.ReactNode }) {
  const { t } = useTranslation();
  const { member } = useCurrentMember();
  const doctor = useDoctorForMember(member?.member_id);

  if (doctor.data) return <>{children(doctor.data.id)}</>;
  if (doctor.error) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-5">
        <Text variant="body" className="text-center">
          {errorMessage(doctor.error, t)}
        </Text>
        <Button variant="tonal" size="sm" onPress={() => doctor.refetch()}>
          <ButtonText>{t("common.retry")}</ButtonText>
        </Button>
      </View>
    );
  }
  if (doctor.isPending) {
    return (
      <View className="flex-1 gap-3 bg-background px-4 pt-24">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </View>
    );
  }
  return <StatusScreen title={t("schedule.title")} body={t("schedule.notDoctor")} />;
}
