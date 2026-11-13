import React from 'react';
import { Pressable, View } from 'react-native';

import { Moon, Sun, Sunset, type LucideIcon } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { SessionTile } from '@/components/ui/person-icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

const PART_ICONS: Record<'morning' | 'afternoon' | 'evening', LucideIcon> = {
  morning: Sun,
  afternoon: Sunset,
  evening: Moon,
};

type DaySessionCardProps = {
  part: keyof typeof PART_ICONS;
  // "Morning"
  title: string;
  // The times line; a struck old time may lead it.
  times: React.ReactNode;
  // "12/35 booked"
  count?: string;
  // 29 shows the part as a coloured tile; 22 as a plain icon.
  tile?: boolean;
  // The planned or applied change (Cancel, New Time …).
  badge?: React.ReactNode;
  // The card being changed: strong border on selected-fill, times in strong.
  open?: boolean;
  // Closed: what will happen ("No change", "Starts 1 hour late") and the Change button.
  // Open: the Close button, in the same bottom-right slot.
  caption?: string;
  action?: React.ReactNode;
  // Open: the options and their fields.
  children?: React.ReactNode;
  // Closed: the whole card opens it (22) or opens 22 on it (29).
  onPress?: () => void;
  // Open: the header row folds it.
  onHeaderPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  // Beside the badge: 29's pencil to 22 (DESIGN.md "Pencil vs chevron").
  trailing?: React.ReactNode;
  // empty: a part with no session on that date (29), greyed on field, no shadow.
  look?: 'default' | 'empty';
};

// 22 Change a Day and 29 Schedule: one session on the chosen date.
function DaySessionCard({
  part,
  title,
  times,
  count,
  tile = false,
  badge,
  open = false,
  caption,
  action,
  children,
  onPress,
  onHeaderPress,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  trailing,
  look = 'default',
}: DaySessionCardProps) {
  const header = (
    <View className="min-h-7 flex-row items-center justify-between gap-2">
      <View className={`flex-row items-center ${tile ? 'gap-2.5' : 'gap-2'} ${look === 'empty' ? 'opacity-50' : ''}`}>
        {tile ? <SessionTile part={part} size="sm" /> : <Icon as={PART_ICONS[part]} className="h-5 w-5 text-foreground" />}
        <Text variant="row-title">{title}</Text>
      </View>
      {badge || trailing ? (
        <View className="flex-row items-center gap-2">
          {badge}
          {trailing}
        </View>
      ) : null}
    </View>
  );
  const body = (
    <>
      {open && onHeaderPress ? (
        <Pressable onPress={onHeaderPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
          {header}
        </Pressable>
      ) : (
        header
      )}
      <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <View className="flex-row flex-wrap items-center gap-x-1.5">{times}</View>
        {count ? (
          <Text variant="caption" className="text-muted-foreground">
            {count}
          </Text>
        ) : null}
      </View>
      {open ? children : null}
      {open && action ? <View className="flex-row justify-end">{action}</View> : null}
      {!open && (caption || action) ? (
        <View className={`flex-row items-center justify-between gap-3 ${action ? 'min-h-10' : ''}`}>
          <Text variant="caption" className="flex-1 text-muted-foreground">
            {caption}
          </Text>
          {action}
        </View>
      ) : null}
    </>
  );
  const frame = `w-full rounded-2xl ${
    open
      ? 'gap-2.5 border-2 border-strong bg-selected-fill p-[13.5px]'
      : look === 'empty'
        ? 'gap-1.5 bg-field p-3.5'
        : 'gap-1.5 bg-card p-3.5 shadow-rest'
  }`;

  if (!open && onPress) {
    return (
      <PressableScale
        pressedScale={0.98}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        className={frame}
      >
        {body}
      </PressableScale>
    );
  }
  return <View className={frame}>{body}</View>;
}

// The times line: an optional struck old start, then the range. Strong when open;
// muted for a part with no session ("Not scheduled", 22b).
function DaySessionTimes({
  range,
  old,
  open = false,
  muted = false,
}: {
  range: string;
  old?: string;
  open?: boolean;
  muted?: boolean;
}) {
  return (
    <>
      {old ? (
        <Text variant="row-title" className="text-muted-foreground line-through">
          {old}
        </Text>
      ) : null}
      <Text variant="row-title" className={open ? 'text-strong' : muted ? 'text-muted-foreground' : 'text-foreground'}>
        {range}
      </Text>
    </>
  );
}

export { DaySessionCard, DaySessionTimes };
