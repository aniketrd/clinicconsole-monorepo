import { useRecyclingState } from "@shopify/flash-list";
import { router, type Href } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { canCancel, canReschedule } from "@/components/booking/booking-detail";
import { CalendarSync, CircleX, EllipsisVertical, Eye, Undo2, Zap, ZapOff, type LucideIcon } from "@/components/icons";
import { Icon } from "@/components/ui/icon";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";
import { HIT_SLOP } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";
import type { BoardRow } from "@/hooks/use-today";

type Option = { key: string; icon: LucideIcon; label: string; onPress: () => void; destructive?: boolean };

export type RowMenuActions = {
  onUndoCheckIn: (row: BoardRow) => void;
  onUndoPriority: (row: BoardRow) => void;
};

// View booking, then the changes that booking allows (plan 22, 07g), in this order.
export function rowMenuOptions(
  row: BoardRow,
  t: (key: string) => string,
  bookingRoot: string,
  { onUndoCheckIn, onUndoPriority }: RowMenuActions,
): Option[] {
  const go = (path: string) => () => router.push(`${bookingRoot}/${row.id}${path ? `/${path}` : ""}` as Href);
  const checkedIn = row.status === "checked_in";
  return [
    { key: "view", icon: Eye, label: t("rowMenu.view"), onPress: go("") },
    ...(checkedIn
      ? row.priority_at
        ? [{ key: "unpriority", icon: ZapOff, label: t("rowMenu.undoPriority"), onPress: () => onUndoPriority(row) }]
        : [{ key: "priority", icon: Zap, label: t("rowMenu.markPriority"), onPress: go("priority") }]
      : []),
    ...(canReschedule(row.status)
      ? [{ key: "reschedule", icon: CalendarSync, label: t("rowMenu.reschedule"), onPress: go("reschedule") }]
      : []),
    ...(checkedIn
      ? [{ key: "undo", icon: Undo2, label: t("rowMenu.undoCheckIn"), onPress: () => onUndoCheckIn(row) }]
      : []),
    ...(canCancel(row.status)
      ? [{ key: "cancel", icon: CircleX, label: t("rowMenu.cancel"), onPress: go("cancel"), destructive: true }]
      : []),
  ];
}

// 07g: the ⋮ at the end of every live queue row. Same look as the session card's menu (29d).
export function RowMenu({ row, bookingRoot, actions }: { row: BoardRow; bookingRoot: string; actions: RowMenuActions }) {
  const { t } = useTranslation();
  // Rows are recycled by FlashList: the open state belongs to this booking only.
  const [open, setOpen] = useRecyclingState(false, [row.id]);
  const options = rowMenuOptions(row, t, bookingRoot, actions);

  return (
    <Menu
      placement="bottom right"
      offset={6}
      isOpen={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      trigger={(triggerProps) => (
        <Pressable
          {...triggerProps}
          hitSlop={HIT_SLOP}
          accessibilityRole="button"
          accessibilityLabel={t("rowMenu.label", { name: row.patient.full_name })}
          className={`-ml-1 -mr-1.5 h-8 w-8 items-center justify-center rounded-full ${open ? "bg-tonal" : ""}`}
        >
          <Icon as={EllipsisVertical} size="lg" className="text-muted-foreground" />
        </Pressable>
      )}
    >
      {options.flatMap((option) => [
        ...(option.destructive ? [<MenuSeparator key={`${option.key}-line`} />] : []),
        <MenuItem key={option.key} textValue={option.label} onPress={option.onPress}>
          <Icon as={option.icon} className={`h-5 w-5 ${option.destructive ? "text-rose-foreground" : "text-strong"}`} />
          <Text variant="body" className={option.destructive ? "text-rose-foreground" : "text-foreground"}>
            {option.label}
          </Text>
        </MenuItem>,
      ])}
    </Menu>
  );
}
