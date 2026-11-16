import React from 'react';
import { View } from 'react-native';

import { Divider } from '@/components/ui/divider';
import { SessionTile } from '@/components/ui/person-icon';
import { SessionProgress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';

type SessionSummaryProps = {
  part: 'morning' | 'afternoon' | 'evening';
  // "Morning Session"
  title: string;
  // "09:00 – 13:00", then "Fri, 13 Nov · Chamber 101"
  lines: string[];
  badge?: React.ReactNode;
  done: number;
  waiting: number;
  booked: number;
  limit?: number | null;
  labels: { done: string; waiting: string; booked: string };
  // Under a divider: 30's "Change this session" row.
  footer?: React.ReactNode;
  // 07i (the board seen by its doctor): the 6px status edges of the session card.
  status?: 'live' | 'paused' | 'upcoming' | 'ended';
};

const EDGES = {
  live: 'border-x-[6px] border-live-edge',
  paused: 'border-x-[6px] border-paused-edge',
  upcoming: 'border-x-[6px] border-upcoming-edge',
  ended: 'border-x-[6px] border-upcoming-edge',
} as const;

// 07i / 07 Session Board header card, first used by the interim session
// screen (30): tile, name, times, badge; a progress bar (done : waiting : booked
// not yet seen : free) and the Done / Waiting / Booked tiles.
function SessionSummary({ part, title, lines, badge, done, waiting, booked, limit, labels, footer, status }: SessionSummaryProps) {
  // Done, waiting and not yet seen; the progress bar works out the free part.
  const pending = Math.max(booked - done - waiting, 0);

  return (
    <View className={`w-full gap-3.5 rounded-2xl bg-card p-4 ${status ? `${EDGES[status]} shadow-card` : 'shadow-rest'}`}>
      <View className="flex-row items-start gap-3">
        <SessionTile part={part} size="lg" />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title">{title}</Text>
          {lines.map((line) => (
            <Text key={line} variant="caption" className="text-muted-foreground">
              {line}
            </Text>
          ))}
        </View>
        {badge}
      </View>
      <SessionProgress done={done} waiting={waiting} booked={pending} capacity={limit ?? 0} />
      <View className="flex-row gap-2">
        <Count value={`${done}`} label={labels.done} tone="bg-mint" ink="text-mint-foreground" dot="bg-mint-foreground" />
        <Count value={`${waiting}`} label={labels.waiting} tone="bg-butter" ink="text-butter-foreground" dot="bg-butter-foreground" />
        <Count
          value={limit ? `${booked}/${limit}` : `${booked}`}
          label={labels.booked}
          tone="bg-tint"
          ink="text-strong"
          dot="bg-primary"
        />
      </View>
      {footer ? (
        <>
          <Divider />
          {footer}
        </>
      ) : null}
    </View>
  );
}

function Count({ value, label, tone, ink, dot }: { value: string; label: string; tone: string; ink: string; dot: string }) {
  return (
    <View className={`min-h-16 flex-1 justify-center gap-0.5 rounded-lg px-2.5 py-2 ${tone}`}>
      <Text variant="row-title" className={ink}>
        {value}
      </Text>
      <View className="flex-row items-center gap-1.5">
        <View className={`h-2 w-2 rounded-full ${dot}`} />
        <Text variant="caption" className={ink} numberOfLines={1}>
          {label}
        </Text>
      </View>
    </View>
  );
}

export { SessionSummary };
