import React from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from "react-native-reanimated";

import { Lock, MapPin, X } from "@/components/icons";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Button, ButtonIcon } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { HospitalTile } from "@/components/ui/person-icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Text } from "@/components/ui/text";

type OptionCardProps = {
  title: string;
  caption?: string;
  selected: boolean;
  onPress: () => void;
  // A PatientIcon, SpecialtyTile, HospitalTile or reason tile.
  leading?: React.ReactNode;
  // Richer lines under the title, e.g. a hospital's city and role badge.
  children?: React.ReactNode;
  titleLines?: number;
  // Compact (15, 16 reasons): one line, no caption, 30pt tile, at least 48pt tall.
  compact?: boolean;
  className?: string;
};

// Radio card for patients, doctors, reasons, roles and hospitals. Selected is
// a 2px strong border on selected-fill; the padding drops by the extra half
// pixel so the card doesn't grow.
function OptionCard({
  title,
  caption,
  selected,
  onPress,
  leading,
  children,
  titleLines = 1,
  compact = false,
  className,
}: OptionCardProps) {
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      pressedScale={0.98}
      className={`w-full flex-row items-center gap-3 rounded-xl ${
        compact
          ? selected
            ? "min-h-12 border-2 border-strong bg-selected-fill px-[11.5px] py-[7.5px]"
            : "min-h-12 border-[1.5px] border-transparent bg-card px-3 py-2 shadow-rest"
          : selected
            ? "border-2 border-strong bg-selected-fill p-[13.5px]"
            : "border-[1.5px] border-transparent bg-card p-3.5 shadow-rest"
      } ${className ?? ""}`}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text variant="row-title" numberOfLines={titleLines}>
          {title}
        </Text>
        {caption ? (
          <Text variant="caption" className="text-muted-foreground">
            {caption}
          </Text>
        ) : null}
        {children}
      </View>
      <View
        className={`h-6 w-6 items-center justify-center rounded-full border-2 bg-card ${
          selected ? "border-strong" : "border-switch-off"
        }`}
      >
        {selected ? <View className="h-3 w-3 rounded-full bg-strong" /> : null}
      </View>
    </PressableScale>
  );
}

// Role badges as on 02b and 23: Owner peach, Doctor sky, Staff mint, Admin
// lilac, Display neutral.
const ROLE_LOOK = {
  owner: { badge: "peach", label: "register.roleOwner" },
  admin: { badge: "lilac", label: "register.roleAdmin" },
  doctor: { badge: "sky", label: "register.roleDoctor" },
  staff: { badge: "mint", label: "register.roleStaff" },
  display: { badge: "neutral", label: "register.roleDisplay" },
} as const;

type HospitalOptionProps = {
  name: string;
  city: string;
  role: keyof typeof ROLE_LOOK;
  selected: boolean;
  onPress: () => void;
};

// 02b hospital card: peach hospital tile, name, pin + city, role badge.
function HospitalOption({
  name,
  city,
  role,
  selected,
  onPress,
}: HospitalOptionProps) {
  const { t } = useTranslation();
  const look = ROLE_LOOK[role];
  return (
    <OptionCard
      title={name}
      titleLines={2}
      selected={selected}
      onPress={onPress}
      leading={<HospitalTile />}
    >
      <View className="mt-0.5 flex-row items-center gap-1.5">
        <Icon as={MapPin} size="sm" className="text-muted-foreground" />
        <Text
          variant="caption"
          className="flex-1 text-muted-foreground"
          numberOfLines={1}
        >
          {city}
        </Text>
      </View>
      <View className="mt-1 flex-row">
        <Badge variant={look.badge}>
          <BadgeText>{t(look.label)}</BadgeText>
        </Badge>
      </View>
    </OptionCard>
  );
}

// Choose, then lock (DESIGN.md): the fold's motion. Other rows fade out (150ms) while the
// content below moves up; × brings them back (200ms). Reduce motion keeps the fades only.
const FOLD = {
  entering: FadeIn.duration(200).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(150).reduceMotion(ReduceMotion.Never),
  layout: LinearTransition.duration(200),
};

function Fold({ children }: { children: React.ReactNode }) {
  return (
    <Animated.View
      entering={FOLD.entering}
      exiting={FOLD.exiting}
      layout={FOLD.layout}
    >
      {children}
    </Animated.View>
  );
}

// The section title, with "🔒 Chosen" once something is chosen (12, 15, 16).
function ChoiceHeader({ title, chosen }: { title: string; chosen: boolean }) {
  const { t } = useTranslation();
  return (
    <View className="min-h-7 flex-row items-center justify-between gap-3">
      <Text variant="section" accessibilityRole="header">
        {title}
      </Text>
      {chosen ? (
        <View className="flex-row items-center gap-1">
          <Icon as={Lock} size="xs" className="text-muted-foreground" />
          <Text variant="caption" className="text-muted-foreground">
            {t("booking.chosen")}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

type ChosenCardProps = {
  title: string;
  caption?: string;
  leading?: React.ReactNode;
  children?: React.ReactNode;
  titleLines?: number;
  compact?: boolean;
  // × changes the choice; without it the choice is fixed (a hospital's only doctor).
  onClear?: () => void;
  clearLabel: string;
};

// The chosen item, folded: strong border on selected-fill, × in place of the radio.
function ChosenCard({
  title,
  caption,
  leading,
  children,
  titleLines = 2,
  compact = false,
  onClear,
  clearLabel,
}: ChosenCardProps) {
  return (
    <Fold>
      <View
        accessibilityLabel={title}
        className={`w-full flex-row items-center gap-3 rounded-xl border-2 border-strong bg-selected-fill ${
          compact ? "min-h-12 py-[3.5px] pl-[11.5px] pr-[5.5px]" : "p-[13.5px]"
        }`}
      >
        {leading}
        <View className="flex-1 gap-0.5">
          <Text variant="row-title" numberOfLines={titleLines}>
            {title}
          </Text>
          {caption ? (
            <Text variant="caption" className="text-muted-foreground">
              {caption}
            </Text>
          ) : null}
          {children}
        </View>
        {onClear ? (
          <Button
            variant="surface"
            size="icon"
            onPress={onClear}
            accessibilityLabel={clearLabel}
          >
            <ButtonIcon as={X} />
          </Button>
        ) : null}
      </View>
    </Fold>
  );
}

type Choice<T extends string> = {
  value: T;
  title: string;
  leading: React.ReactNode;
};

type ChoiceGroupProps<T extends string> = {
  title: string;
  choices: Choice<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  clearLabel: string;
};

// A compact reason list that folds to the chosen row (15, 16). Nothing starts chosen.
function ChoiceGroup<T extends string>({
  title,
  choices,
  value,
  onChange,
  clearLabel,
}: ChoiceGroupProps<T>) {
  const chosen = choices.find((choice) => choice.value === value);
  return (
    <Animated.View layout={FOLD.layout} className="gap-2">
      <ChoiceHeader title={title} chosen={Boolean(chosen)} />
      {chosen ? (
        <ChosenCard
          key={chosen.value}
          compact
          titleLines={2}
          title={chosen.title}
          leading={chosen.leading}
          onClear={() => onChange(null)}
          clearLabel={clearLabel}
        />
      ) : (
        <View className="gap-1.5" accessibilityRole="radiogroup">
          {choices.map((choice) => (
            <Fold key={choice.value}>
              <OptionCard
                compact
                titleLines={2}
                title={choice.title}
                selected={false}
                onPress={() => onChange(choice.value)}
                leading={choice.leading}
              />
            </Fold>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

export {
  ChoiceGroup,
  ChoiceHeader,
  ChosenCard,
  Fold,
  HospitalOption,
  OptionCard,
};
