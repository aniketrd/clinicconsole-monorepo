import React from 'react';
import { View } from 'react-native';

import {
  Activity,
  Baby,
  Bone,
  CalendarArrowUp,
  CalendarClock,
  CalendarSync,
  CircleX,
  Ellipsis,
  Hospital,
  IdCard,
  KeyRound,
  Languages,
  Monitor,
  Moon,
  Settings,
  ShieldCheck,
  Stethoscope,
  Sun,
  Sunset,
  UserX,
  type LucideIcon,
} from '@/components/icons';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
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

// xs: compact option rows (15, 16); md: list rows (11, 19 Others); lg: the Patient card (19).
function PatientIcon({ group, size = 'md' }: { group: PatientGroup; size?: 'xs' | 'md' | 'lg' }) {
  const tone = PATIENT_TONES[group];
  const [ink] = useTokenColors([tone.ink]);
  const box = size === 'lg' ? 'h-16 w-16' : size === 'xs' ? 'h-[30px] w-[30px]' : 'h-12 w-12';
  return (
    <View className={`${box} items-center justify-center rounded-full ${tone.bg}`}>
      <PersonFigure group={group} size={size === 'xs' ? 15 : 24} color={ink} />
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

// Staff roles (23, 24, 25): the same tile on every staff screen. A doctor shows
// their specialty tile instead once it is set.
const ROLE_TONES: Record<'doctor' | 'staff' | 'admin' | 'display', Tone> = {
  doctor: { icon: Stethoscope, bg: 'bg-sky', ink: 'text-sky-foreground' },
  staff: { icon: IdCard, bg: 'bg-mint', ink: 'text-mint-foreground' },
  admin: { icon: ShieldCheck, bg: 'bg-lilac', ink: 'text-lilac-foreground' },
  display: { icon: Monitor, bg: 'bg-neutral', ink: 'text-neutral-foreground' },
};

// row: staff list rows (23). hero: the staff member header card (25, 25b).
const TILE_SIZES = {
  // mini: the doctor line on booking rows that mix doctors (28, 19; plan 24).
  mini: { tile: 'h-5 w-5', icon: 'xs', iconClass: 'h-3 w-3' },
  // xs: compact option rows (reasons on 15, 16).
  xs: { tile: 'h-[30px] w-[30px]', icon: 'sm', iconClass: 'h-[15px] w-[15px]' },
  sm: { tile: 'h-9 w-9', icon: 'md', iconClass: '' },
  md: { tile: 'h-[42px] w-[42px]', icon: 'lg', iconClass: '' },
  row: { tile: 'h-12 w-12', icon: 'lg', iconClass: '' },
  lg: { tile: 'h-[52px] w-[52px]', icon: 'xl', iconClass: '' },
  hero: { tile: 'h-16 w-16', icon: 'xl', iconClass: 'h-[30px] w-[30px]' },
} as const;

type TileSize = keyof typeof TILE_SIZES;

function Tile({ tone, size }: { tone: Tone; size: TileSize }) {
  const { tile, icon, iconClass } = TILE_SIZES[size];
  return (
    <View className={`items-center justify-center rounded-full ${tile} ${tone.bg}`}>
      <Icon as={tone.icon} size={icon} className={`${tone.ink} ${iconClass}`} />
    </View>
  );
}

function SpecialtyTile({ specialty, size = 'md' }: { specialty: string; size?: TileSize }) {
  return <Tile tone={SPECIALTY_TONES[specialty] ?? UNKNOWN_SPECIALTY} size={size} />;
}

type StaffRole = keyof typeof ROLE_TONES;

function RoleTile({ role, size = 'md' }: { role: StaffRole; size?: TileSize }) {
  return <Tile tone={ROLE_TONES[role]} size={size} />;
}

// 02b hospital cards: a peach tile, the same in every hospital.
const HOSPITAL_TONE: Tone = { icon: Hospital, bg: 'bg-tint', ink: 'text-strong' };

function HospitalTile({ size = 'md' }: { size?: TileSize }) {
  return <Tile tone={HOSPITAL_TONE} size={size} />;
}

// 22 Move booked patients: Reschedule All (mint, moved) and Cancel All (rose, cancelled).
// 18 End Session: Move to a later session (mint) and Mark Not Seen (rose).
const ACTION_TONES: Record<'reschedule' | 'cancel' | 'move' | 'notSeen', Tone> = {
  reschedule: { icon: CalendarSync, bg: 'bg-mint', ink: 'text-mint-foreground' },
  cancel: { icon: CircleX, bg: 'bg-rose', ink: 'text-rose-foreground' },
  move: { icon: CalendarArrowUp, bg: 'bg-mint', ink: 'text-mint-foreground' },
  notSeen: { icon: UserX, bg: 'bg-rose', ink: 'text-rose-foreground' },
};

function ActionTile({ action, size = 'md' }: { action: keyof typeof ACTION_TONES; size?: TileSize }) {
  return <Tile tone={ACTION_TONES[action]} size={size} />;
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

// md: session cards, session options, Schedule rows; sm: secondary lines in rows and
// tickets (Bookings, the Booking ticket, Cancel and Reschedule, visits, Other sessions).
function PartTag({ part, label, size = 'md' }: { part: keyof typeof SESSION_TONES; label: string; size?: 'md' | 'sm' }) {
  const tone = SESSION_TONES[part];
  const sm = size === 'sm';
  return (
    <View
      className={`flex-row items-center rounded-full bg-neutral ${sm ? 'gap-1 py-0.5 pl-0.5 pr-2' : 'gap-1.5 py-[3px] pl-[3px] pr-2.5'}`}
    >
      <View className={`${sm ? 'h-4 w-4' : 'h-[22px] w-[22px]'} items-center justify-center rounded-full bg-card`}>
        <Icon as={tone.icon} size="xs" className={`${sm ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} ${tone.ink}`} />
      </View>
      <Text variant={sm ? 'badge' : 'label'} maxFontSizeMultiplier={1.3} className="text-neutral-foreground">
        {label}
      </Text>
    </View>
  );
}

// 16 Mark Priority: Emergency (rose), Pregnancy or Infant (butter), Other (neutral).
// Elderly or Mobility uses the senior patient figure (PatientIcon group "senior").
const PRIORITY_TONES: Record<'emergency' | 'pregnancy' | 'other', Tone> = {
  emergency: { icon: Activity, bg: 'bg-rose', ink: 'text-rose-foreground' },
  pregnancy: { icon: Baby, bg: 'bg-butter', ink: 'text-butter-foreground' },
  other: { icon: Ellipsis, bg: 'bg-neutral', ink: 'text-neutral-foreground' },
};

function PriorityTile({ reason, size = 'md' }: { reason: keyof typeof PRIORITY_TONES; size?: TileSize }) {
  return <Tile tone={PRIORITY_TONES[reason]} size={size} />;
}

// Account rows (26, plan 26): the tile names the setting. Identity colours only.
const SETTING_TONES = {
  language: { icon: Languages, bg: 'bg-sky', ink: 'text-sky-foreground' },
  appearance: { icon: Sun, bg: 'bg-butter', ink: 'text-butter-foreground' },
  alsoDoctor: { icon: Stethoscope, bg: 'bg-mint', ink: 'text-mint-foreground' },
  doctorProfile: { icon: CalendarClock, bg: 'bg-sky', ink: 'text-sky-foreground' },
  hospitalSettings: { icon: Settings, bg: 'bg-lilac', ink: 'text-lilac-foreground' },
  hospitalDetails: { icon: Hospital, bg: 'bg-lilac', ink: 'text-lilac-foreground' },
  password: { icon: KeyRound, bg: 'bg-tint', ink: 'text-strong' },
} satisfies Record<string, Tone>;
type Setting = keyof typeof SETTING_TONES;

function SettingTile({ setting, size = 'md' }: { setting: Setting; size?: TileSize }) {
  return <Tile tone={SETTING_TONES[setting]} size={size} />;
}

export { ActionTile, HospitalTile, PartTag, PatientIcon, PriorityTile, RoleTile, SessionTile, SettingTile, SpecialtyTile, type Setting, type StaffRole };
