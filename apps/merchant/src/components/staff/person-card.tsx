import { View } from "react-native";

import { StaffTile, type StaffLook } from "@/components/staff/staff-look";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";

type PersonCardProps = {
  person: StaffLook;
  name: string;
  email: string;
  badge: React.ReactNode;
  // "Joined 15 Sep · Last active 5 min ago" or "Invited 2 days ago by …".
  footer: string;
};

// The header card on 25 and 25b: 64px tile, name, email, status badge, then
// a caption line under it.
export function PersonCard({ person, name, email, badge, footer }: PersonCardProps) {
  return (
    <Card variant="focus" className="gap-4 p-4">
      <View className="flex-row items-center gap-4">
        <StaffTile person={person} size="hero" />
        <View className="flex-1 items-start gap-1">
          <Text variant="inner-title" numberOfLines={2}>
            {name}
          </Text>
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {email}
          </Text>
          <View className="mt-1">{badge}</View>
        </View>
      </View>
      <Text variant="caption" className="text-muted-foreground">
        {footer}
      </Text>
    </Card>
  );
}

export function PersonCardSkeleton() {
  return <Skeleton className="h-[150px] rounded-2xl" />;
}
