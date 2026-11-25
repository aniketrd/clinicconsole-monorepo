import { router, type Href } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrowLeft, ChevronDown, Languages } from '@/components/icons';
import { Avatar, AvatarFallbackText } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icon';
import { LanguageSheet } from '@/components/ui/language-sheet';
import { LogoMark, Wordmark } from '@/components/ui/logo';
import { HIT_SLOP, PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { useCurrentMember } from '@/hooks/use-current-member';

// Headers sit on a solid bg: the design's translucent blur is skipped, since
// Android can't blur and reduced transparency wants it solid anyway.

function BackButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('common.back')}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-tonal"
    >
      <Icon as={ArrowLeft} size="lg" className="text-foreground" />
    </PressableScale>
  );
}

// Header text grows with the system text size only to 1.3x, like tab labels; past
// that the brand, title and pills stop fitting one row (break-ui, plan 15).
const HEADER_FONT_SCALE = 1.3;

function LanguagePill({ onPress }: { onPress?: () => void }) {
  const { t, i18n } = useTranslation();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={t('common.language')}
      hitSlop={HIT_SLOP}
      onPress={onPress}
      className="h-10 flex-row items-center gap-1.5 rounded-full bg-tint-2 px-3"
    >
      <Icon as={Languages} size="md" className="text-strong" />
      <Text variant="button-sm" maxFontSizeMultiplier={HEADER_FONT_SCALE}>{i18n.language.split('-')[0].toUpperCase()}</Text>
      <Icon as={ChevronDown} size="sm" className="text-foreground" />
    </PressableScale>
  );
}

// Opens Account (26; a placeholder until its plan) unless the screen passes its own.
function AccountAvatar({ name, onPress }: { name?: string; onPress?: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.account')}
      hitSlop={HIT_SLOP}
      onPress={onPress ?? (() => router.push('/account' as Href))}
    >
      <Avatar>
        <AvatarFallbackText>{name}</AvatarFallbackText>
      </Avatar>
    </Pressable>
  );
}

type AppHeaderProps = {
  // Off when the header isn't at the top of the screen (the gallery).
  topInset?: boolean;
} & (
  | {
      variant: 'auth';
      onBack?: () => void;
      onLanguagePress?: () => void;
      // Off when the screen shows the brand large under the header (hero).
      brand?: boolean;
    }
  | {
      variant: 'tab';
      hospitalName?: string;
      title: string;
      // The date or a count, on the right of the title.
      aside?: string;
      userName?: string;
      onAvatarPress?: () => void;
      // Tapping the title (29: back to Today).
      onTitlePress?: () => void;
      titleHint?: string;
    }
  | {
      variant: 'inner';
      hospitalName?: string;
      title: string;
      onBack: () => void;
      userName?: string;
      onAvatarPress?: () => void;
    }
);

// Auth screens (04*): back, round mark and wordmark (centred when there's a
// back button), and the language pill (文A EN ⌄, 02e), which opens the language
// sheet unless the screen handles it. Before sign-in only (plan 28).
function AuthHeader({
  onBack,
  onLanguagePress,
  brand = true,
  frame,
  top,
}: {
  onBack?: () => void;
  onLanguagePress?: () => void;
  brand?: boolean;
  frame: string;
  top: { paddingTop: number };
}) {
  const [languageOpen, setLanguageOpen] = useState(false);
  return (
    <View className={`min-h-16 flex-row items-center gap-2.5 pb-2.5 ${frame}`} style={top}>
      {onBack ? <BackButton onPress={onBack} /> : null}
      <View className={`flex-1 flex-row items-center gap-2 ${onBack ? 'justify-center' : ''}`}>
        {brand ? (
          <>
            <LogoMark size="mini" />
            <Wordmark />
          </>
        ) : null}
      </View>
      <LanguagePill onPress={onLanguagePress ?? (() => setLanguageOpen(true))} />
      <LanguageSheet isOpen={languageOpen} onClose={() => setLanguageOpen(false)} />
    </View>
  );
}

function AppHeader(props: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  const frame = 'bg-background px-4';
  const top = { paddingTop: (props.topInset === false ? 0 : insets.top) + 10 };

  if (props.variant === 'auth') {
    return <AuthHeader {...props} frame={frame} top={top} />;
  }

  // Inner screens carry the same brand row as the tabs (logo, name, hospital,
  // avatar) with the back button in front, then the screen's title on its own
  // row, smaller than a tab's page title.
  if (props.variant === 'inner') {
    return (
      <View className={`gap-3 pb-2.5 ${frame}`} style={top}>
        <View className="flex-row items-center gap-2.5">
          <BackButton onPress={props.onBack} />
          <LogoMark />
          <View className="flex-1">
            <Wordmark />
            {props.hospitalName ? (
              <Text variant="caption" numberOfLines={1} maxFontSizeMultiplier={HEADER_FONT_SCALE} className="text-muted-foreground">
                {props.hospitalName}
              </Text>
            ) : null}
          </View>
          <AccountAvatar name={props.userName} onPress={props.onAvatarPress} />
        </View>
        <Text variant="inner-title" numberOfLines={1} maxFontSizeMultiplier={HEADER_FONT_SCALE} accessibilityRole="header">
          {props.title}
        </Text>
      </View>
    );
  }

  return (
    <View className={`gap-5 pb-2 ${frame}`} style={top}>
      <View className="flex-row items-center gap-2.5">
        <LogoMark />
        <View className="flex-1">
          <Wordmark />
          {props.hospitalName ? (
            <Text variant="caption" numberOfLines={1} maxFontSizeMultiplier={HEADER_FONT_SCALE} className="text-muted-foreground">
              {props.hospitalName}
            </Text>
          ) : null}
        </View>
        {/* No language pill once signed in: the language is set on Account (plan 28). */}
        <AccountAvatar name={props.userName} onPress={props.onAvatarPress} />
      </View>
      <View className="flex-row items-baseline justify-between gap-3">
        {props.onTitlePress ? (
          <Pressable
            onPress={props.onTitlePress}
            hitSlop={HIT_SLOP}
            accessibilityRole="button"
            accessibilityHint={props.titleHint}
            className="shrink"
          >
            <Text variant="page-title" numberOfLines={1} maxFontSizeMultiplier={HEADER_FONT_SCALE} accessibilityRole="header">
              {props.title}
            </Text>
          </Pressable>
        ) : (
          <Text variant="page-title" numberOfLines={1} maxFontSizeMultiplier={HEADER_FONT_SCALE} accessibilityRole="header" className="shrink">
            {props.title}
          </Text>
        )}
        {props.aside ? (
          // Fixed-width digits so a changing count doesn't jitter.
          <Text
            variant="caption"
            numberOfLines={1}
            maxFontSizeMultiplier={HEADER_FONT_SCALE}
            className="text-muted-foreground"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {props.aside}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

type TabHeaderProps = {
  title: string;
  // The date or a count, on the right of the title.
  aside?: string;
  onTitlePress?: () => void;
  titleHint?: string;
};

// Every tab screen's header (plan 36): one look for Today, Bookings, Schedule,
// Staff and Patients. The hospital and avatar come from the signed-in member.
function TabHeader({ title, aside, onTitlePress, titleHint }: TabHeaderProps) {
  const { member } = useCurrentMember();
  return (
    <AppHeader
      variant="tab"
      hospitalName={member?.hospital_name}
      title={title}
      aside={aside}
      userName={member?.hospital_name}
      onTitlePress={onTitlePress}
      titleHint={titleHint}
    />
  );
}

export { AppHeader, TabHeader };
