import React from 'react';
import { View } from 'react-native';

import { Clock, DoorOpen } from '@/components/icons';
import { Badge, BadgeText } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { PartTag, SpecialtyTile } from '@/components/ui/person-icon';
import { SessionProgress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';

type SessionStatus = 'live' | 'paused' | 'upcoming' | 'ended';

const EDGES: Record<SessionStatus, string> = {
  live: 'border-x-[6px] border-live-edge',
  paused: 'border-x-[6px] border-paused-edge',
  upcoming: 'border-x-[6px] border-upcoming-edge',
  ended: 'border-x-[6px] border-upcoming-edge',
};

const BADGES = { live: 'mint', paused: 'butter', upcoming: 'neutral', ended: 'neutral' } as const;

type SessionCardProps = {
  status: SessionStatus;
  statusLabel: string;
  specialty: string;
  specialtyLabel: string;
  doctorName: string;
  // "09:00 – 13:00"
  time: string;
  chamber: string;
  // limit null: no token limit, so the Booked tile has no "/limit" and the bar no free part.
  counts: { done: number; waiting: number; booked: number; limit: number | null };
  countLabels: { done: string; waiting: string; booked: string };
  // Now-serving panel, next in line and session actions.
  children?: React.ReactNode;
  // Today's short card (plan 24): the header only, with "specialty · times" as its caption;
  // the caller adds its one-line summary and, when open, the details.
  short?: boolean;
  // Which part of the day (plan 24, "Part tag"): shown as a tag before the times.
  part?: { code: 'morning' | 'afternoon' | 'evening'; label: string };
};

function CountTile({
  value,
  limit,
  label,
  tone,
}: {
  value: number;
  limit?: number;
  label: string;
  tone: 'mint' | 'butter' | 'tint';
}) {
  const fill = { mint: 'bg-mint', butter: 'bg-butter', tint: 'bg-tint' }[tone];
  const ink = {
    mint: 'text-mint-foreground',
    butter: 'text-butter-foreground',
    tint: 'text-strong',
  }[tone];
  const dot = { mint: 'bg-mint-foreground', butter: 'bg-butter-foreground', tint: 'bg-strong' }[
    tone
  ];
  return (
    <View className={`flex-1 gap-0.5 rounded-lg px-3 py-2.5 ${fill}`}>
      <Text variant="section" className={ink}>
        {value}
        {limit === undefined ? null : (
          <Text variant="caption" className={ink}>
            /{limit}
          </Text>
        )}
      </Text>
      <View className="flex-row items-center gap-1.5">
        <View className={`h-[7px] w-[7px] rounded-full ${dot}`} />
        <Text variant="caption" numberOfLines={1} className={ink}>
          {label}
        </Text>
      </View>
    </View>
  );
}

// A doctor's session at a glance: status edges on both sides, progress bar
// and three count tiles. Names stay on one line.
function SessionCard({
  status,
  statusLabel,
  specialty,
  specialtyLabel,
  doctorName,
  time,
  chamber,
  counts,
  countLabels,
  children,
  short = false,
  part,
}: SessionCardProps) {
  // The part tag line: tag, times, chamber. Every doctor session card shows it (plan 24).
  const partLine = part ? (
    <View className="flex-row flex-wrap items-center gap-x-2.5 gap-y-1">
      <PartTag part={part.code} label={part.label} />
      <Text variant="label">{time}</Text>
      {chamber ? (
        <View className="ml-auto flex-row items-center gap-1.5">
          <Icon as={DoorOpen} size="sm" className="text-muted-foreground" />
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {chamber}
          </Text>
        </View>
      ) : null}
    </View>
  ) : null;
  return (
    <View className={`${short ? 'gap-2.5' : 'gap-3.5'} rounded-3xl bg-card px-3 py-3.5 shadow-card ${EDGES[status]}`}>
      <View className="flex-row items-center gap-3">
        <SpecialtyTile specialty={specialty} />
        <View className="flex-1 gap-0.5">
          <Text variant="row-title" numberOfLines={1}>
            {doctorName}
          </Text>
          <Text variant="caption" numberOfLines={1} className="text-muted-foreground">
            {short && !part ? [specialtyLabel, time].filter(Boolean).join(' · ') : specialtyLabel}
          </Text>
        </View>
        <Badge variant={BADGES[status]} dot>
          <BadgeText>{statusLabel}</BadgeText>
        </Badge>
      </View>
      {partLine}
      {short ? null : (
        <>
        {part ? null : (
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-1.5">
            <Icon as={Clock} size="sm" className="text-muted-foreground" />
            <Text variant="body">{time}</Text>
          </View>
          {chamber ? (
            <View className="flex-row items-center gap-1.5">
              <Icon as={DoorOpen} size="sm" className="text-muted-foreground" />
              <Text variant="body" numberOfLines={1}>
                {chamber}
              </Text>
            </View>
          ) : null}
        </View>
        )}
        <SessionProgress
          done={counts.done}
          waiting={counts.waiting}
          booked={counts.booked}
          capacity={counts.limit ?? 0}
        />
        <View className="flex-row gap-2">
          <CountTile value={counts.done} label={countLabels.done} tone="mint" />
          <CountTile value={counts.waiting} label={countLabels.waiting} tone="butter" />
          <CountTile
            value={counts.done + counts.waiting + counts.booked}
            limit={counts.limit ?? undefined}
            label={countLabels.booked}
            tone="tint"
          />
        </View>
        </>
      )}
      {children}
    </View>
  );
}

export { SessionCard, type SessionStatus };
