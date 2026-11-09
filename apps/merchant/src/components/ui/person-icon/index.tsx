import React from 'react';
import { View } from 'react-native';

import {
  Baby,
  Bone,
  Hospital,
  Moon,
  Stethoscope,
  Sun,
  Sunset,
  type LucideIcon,
} from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { PersonFigure, type PatientGroup } from '@/components/ui/person-figure';
import { useTokenColors } from '@/hooks/use-token-colors';

// Identity colours, never status: patient group, doctor specialty and
// session part of day.
const PATIENT_TONES: Record<PatientGroup, { bg: string; ink: string }> = {
  man: { bg: 'bg-sky', ink: '--color-sky-foreground' },
  woman: { bg: 'bg-rose', ink: '--color-rose-foreground' },
  child: { bg: 'bg-butter', ink: '--color-butter-foreground' },
  senior: { bg: 'bg-lilac', ink: '--color-lilac-foreground' },
};

function PatientIcon({ group }: { group: PatientGroup }) {
  const tone = PATIENT_TONES[group];
  const [ink] = useTokenColors([tone.ink]);
  return (
    <View className={`h-12 w-12 items-center justify-center rounded-full ${tone.bg}`}>
      <PersonFigure group={group} size={24} color={ink} />
    </View>
  );
}

type Tone = { icon: LucideIcon; bg: string; ink: string };

const SPECIALTY_TONES: Record<string, Tone> = {
  general_medicine: { icon: Stethoscope, bg: 'bg-sky', ink: 'text-sky-foreground' },
  pediatrics: { icon: Baby, bg: 'bg-rose', ink: 'text-rose-foreground' },
  orthopedics: { icon: Bone, bg: 'bg-butter', ink: 'text-butter-foreground' },
};
const UNKNOWN_SPECIALTY: Tone = { icon: Stethoscope, bg: 'bg-tint', ink: 'text-strong' };

const SESSION_TONES: Record<'morning' | 'afternoon' | 'evening', Tone> = {
  morning: { icon: Sun, bg: 'bg-butter', ink: 'text-butter-foreground' },
  afternoon: { icon: Sunset, bg: 'bg-tint', ink: 'text-strong' },
  evening: { icon: Moon, bg: 'bg-lilac', ink: 'text-lilac-foreground' },
};

const TILE_SIZES = {
  sm: { tile: 'h-9 w-9', icon: 'md' },
  md: { tile: 'h-[42px] w-[42px]', icon: 'lg' },
  lg: { tile: 'h-[52px] w-[52px]', icon: 'xl' },
} as const;

type TileSize = keyof typeof TILE_SIZES;

function Tile({ tone, size }: { tone: Tone; size: TileSize }) {
  const { tile, icon } = TILE_SIZES[size];
  return (
    <View className={`items-center justify-center rounded-full ${tile} ${tone.bg}`}>
      <Icon as={tone.icon} size={icon} className={tone.ink} />
    </View>
  );
}

function SpecialtyTile({ specialty, size = 'md' }: { specialty: string; size?: TileSize }) {
  return <Tile tone={SPECIALTY_TONES[specialty] ?? UNKNOWN_SPECIALTY} size={size} />;
}

// 02b hospital cards: a peach tile, the same in every hospital.
const HOSPITAL_TONE: Tone = { icon: Hospital, bg: 'bg-tint', ink: 'text-strong' };

function HospitalTile({ size = 'md' }: { size?: TileSize }) {
  return <Tile tone={HOSPITAL_TONE} size={size} />;
}

function SessionTile({
  part,
  size = 'md',
}: {
  part: keyof typeof SESSION_TONES;
  size?: TileSize;
}) {
  return <Tile tone={SESSION_TONES[part]} size={size} />;
}

export { HospitalTile, PatientIcon, SessionTile, SpecialtyTile };
