import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ChevronRight, CircleStop, ClipboardCheck, Pause, Play, UserPlus } from "@/components/icons";
import { Button, ButtonIcon, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import type { BoardStatus } from "@/hooks/use-today";

type SessionControlsProps = {
  status: BoardStatus;
  // The token with the doctor, if any: Pause and End wait for its Checkout.
  withDoctor: number | null;
  // Live or paused after the session's end time: a note, not a block.
  pastEnd: boolean;
  // Why Start is off (the doctor's other session is running), with a link to that board.
  blocked?: { reason: string; action: string; onPress: () => void } | null;
  pausing: boolean;
  resuming: boolean;
  onWalkIn: () => void;
  onCheckIn: () => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
};

// Session controls (plan 25; DESIGN.md "Session controls"): one row on Today's open card
// (06), the board dock (07) and its doctor view (07i): Walk In · Check In · Pause/Resume · End.
// Pause and Resume share slot 3 and flip in place, with no motion beyond press feedback.
// A control that can't be used greys in place, and one line under the row says why.
export function SessionControls({
  status,
  withDoctor,
  pastEnd,
  blocked,
  pausing,
  resuming,
  onWalkIn,
  onCheckIn,
  onPause,
  onResume,
  onEnd,
}: SessionControlsProps) {
  const { t } = useTranslation();
  const paused = status === "paused";
  const running = status === "live" || paused;
  const inside = withDoctor != null;

  return (
    // Full width: the dock lays its secondary slot out in a row.
    <View className="w-full gap-2">
      <View className="flex-row gap-2">
        <Tile icon={UserPlus} label={t("today.walkIn")} onPress={onWalkIn} />
        <Tile icon={ClipboardCheck} label={t("today.checkIn")} onPress={onCheckIn} />
        {paused ? (
          <Tile icon={Play} label={t("controls.resume")} busy={resuming} onPress={onResume} />
        ) : (
          <Tile
            icon={Pause}
            label={t("controls.pause")}
            busy={pausing}
            disabled={status !== "live" || inside}
            onPress={onPause}
          />
        )}
        <Tile icon={CircleStop} label={t("controls.end")} destructive disabled={!running || inside} onPress={onEnd} />
      </View>
      {running && inside ? (
        <Text variant="caption" className="text-center text-muted-foreground">
          {t("controls.withDoctor", { token: withDoctor })}
        </Text>
      ) : running && pastEnd ? (
        <Text variant="caption" className="text-center text-butter-foreground">
          {t("controls.pastEnd")}
        </Text>
      ) : null}
      {blocked ? (
        <View className="items-center">
          <Text variant="caption" className="text-center text-muted-foreground">
            {blocked.reason}
          </Text>
          <Button variant="ghost" onPress={blocked.onPress}>
            <ButtonText>{blocked.action}</ButtonText>
            <ButtonIcon as={ChevronRight} />
          </Button>
        </View>
      ) : null}
    </View>
  );
}

type TileProps = {
  icon: React.ComponentProps<typeof ButtonIcon>["as"];
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  destructive?: boolean;
};

function Tile({ icon, label, onPress, busy = false, disabled = false, destructive = false }: TileProps) {
  return (
    <Button
      variant={destructive ? "destructive" : "tonal"}
      size="tile"
      className="flex-1"
      isDisabled={disabled || busy}
      onPress={onPress}
    >
      {busy ? <ButtonSpinner /> : <ButtonIcon as={icon} />}
      <ButtonText numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {label}
      </ButtonText>
    </Button>
  );
}
