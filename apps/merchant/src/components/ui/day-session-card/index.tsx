import React from 'react';
import { View } from 'react-native';

import { Moon, Sun, Sunset, type LucideIcon } from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { SessionTile } from '@/components/ui/person-icon';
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
  caption?: string;
  action?: React.ReactNode;
  // Open: the options and their fields.
  children?: React.ReactNode;
};

// 22 Change a Day and 29 Schedule: one session on the chosen date.
function DaySessionCard({ part, title, times, count, tile = false, badge, open = false, caption, action, children }: DaySessionCardProps) {
  return (
    <View
      className={`w-full rounded-2xl ${
        open ? 'gap-2.5 border-2 border-strong bg-selected-fill p-[13.5px]' : 'gap-1.5 bg-card p-3.5 shadow-rest'
      }`}
    >
      <View className="min-h-7 flex-row items-center justify-between gap-2">
        <View className={`flex-row items-center ${tile ? 'gap-2.5' : 'gap-2'}`}>
          {tile ? <SessionTile part={part} size="sm" /> : <Icon as={PART_ICONS[part]} className="h-5 w-5 text-foreground" />}
          <Text variant="row-title">{title}</Text>
        </View>
        {badge}
      </View>
      <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <View className="flex-row flex-wrap items-center gap-x-1.5">{times}</View>
        {count ? (
          <Text variant="caption" className="text-muted-foreground">
            {count}
          </Text>
        ) : null}
      </View>
      {open ? children : null}
      {!open && (caption || action) ? (
        <View className="min-h-10 flex-row items-center justify-between gap-3">
          <Text variant="caption" className="flex-1 text-muted-foreground">
            {caption}
          </Text>
          {action}
        </View>
      ) : null}
    </View>
  );
}

// The times line: an optional struck old start, then the range. Strong when open.
function DaySessionTimes({ range, old, open = false }: { range: string; old?: string; open?: boolean }) {
  return (
    <>
      {old ? (
        <Text variant="row-title" className="text-muted-foreground line-through">
          {old}
        </Text>
      ) : null}
      <Text variant="row-title" className={open ? 'text-strong' : 'text-foreground'}>
        {range}
      </Text>
    </>
  );
}

export { DaySessionCard, DaySessionTimes };
